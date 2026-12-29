/* eslint-disable @typescript-eslint/no-explicit-any -- Legacy expressions support arbitrary model values, callback arguments, and thrown errors. */
import { effect, isSignal, untracked } from '@angular/core';
import { FormlyValueChangeEvent, FormlyFieldConfigCache } from '../../models';
import {
  isObject,
  isNil,
  isUndefined,
  isFunction,
  defineHiddenProp,
  IObserver,
  observe,
  getFieldValue,
  assignFieldValue,
  hasKey,
} from '../../utils';
import { evalStringExpressionLegacy } from './utils';
import { isObservable, Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { FormlyExtension } from '../../models';
import {
  unregisterControl,
  registerControl,
  updateValidity,
  shouldDisable,
  acceptsImperativeApi,
} from '../field-form/utils';
import { isUsedByPendingField } from '../../services/field-loader';
import { AbstractControl, UntypedFormArray } from '@angular/forms';

const UNREADABLE = Symbol('unreadable');
const expressionBindings = new WeakMap<
  FormlyFieldConfigCache,
  { extension: FieldExpressionExtension; observers: IObserver<unknown>[] }
>();

// Maps and Sets serialize as `{}` by default, which hides in-place mutations from the content comparison.
function snapshotReplacer(_key: string, value: unknown) {
  if (value instanceof Map) {
    return { __map: [...value] };
  }

  return value instanceof Set ? { __set: [...value] } : value;
}

function snapshot(value: unknown): string | undefined {
  // The replacer is several times slower than native serialization, so only a directly returned Map or Set uses it.
  if (!(value instanceof Map || value instanceof Set)) {
    return JSON.stringify(value);
  }

  try {
    return JSON.stringify(value, snapshotReplacer);
  } catch {
    // Map and Set contents may not be serializable (cycles, BigInt); fall back to the plain comparison, which
    // only throws for values that already failed before Maps and Sets were inspected.
    return JSON.stringify(value);
  }
}

export class FieldExpressionExtension implements FormlyExtension {
  onPopulate(field: FormlyFieldConfigCache) {
    const previous = expressionBindings.get(field);
    if (previous?.extension === this) {
      return;
    }

    const removeExpression = (key: string) => {
      field._expressions[key]?.subscription?.unsubscribe();
      delete field._expressions[key];
    };

    field.expressions ??= {};
    if (previous) {
      // Both compiled expressions and their edit observers capture the previous configuration.
      previous.observers.forEach((observer) => observer.unsubscribe());
      for (const key of Object.keys(field._expressions)) {
        if (!Object.hasOwn(field.expressions, key)) {
          removeExpression(key);
        }
      }
    } else {
      defineHiddenProp(field, '_expressions', {});
      observe(field, ['hide'], ({ currentValue, firstChange }) => {
        defineHiddenProp(field, '_hide', !!currentValue);
        if (!firstChange || (firstChange && currentValue === true)) {
          field.props.hidden = currentValue;
          field.options._hiddenFieldsForCheck.push({ field });
        }
      });
    }

    const evalExpr = (key: string, expr: any) => {
      if (isSignal(expr)) {
        field._expressions[key] = {
          ...this.parseExpressions(field, key, expr),
          // The signal only triggers the usual check, so hide and disabled behave as in function expressions.
          value$: new Observable(() => {
            const ref = effect(
              () => {
                expr();
                untracked(() => field.options.detectChanges(field));
              },
              { injector: field.options._injector },
            );

            return () => ref.destroy();
          }),
        };
      } else if (typeof expr === 'string' || isFunction(expr)) {
        field._expressions[key] = this.parseExpressions(field, key, expr);
      } else if (expr instanceof Observable) {
        field._expressions[key] = {
          value$: (expr as Observable<unknown>).pipe(
            tap((v) => {
              if (key === 'props.disabled') {
                field._expressions[key].callback = this.parseExpressions(field, key, () => v).callback;
                field._expressions[key].callback(true);
              } else {
                this.evalExpr(field, key, v);
                this.emitExpressionChanges(field, key, v);
              }
              field.options._detectChanges(field);
            }),
          ),
        };
      } else {
        removeExpression(key);
      }
    };

    const observers = Object.keys(field.expressions).map((key) =>
      observe(field, ['expressions', key], ({ currentValue }) => evalExpr(key, currentValue)),
    );
    expressionBindings.set(field, { extension: this, observers });
  }

  /** @internal Evaluates the `hide` expression of a field that is not built, unless it is an Observable. */
  isHidden(field: FormlyFieldConfigCache): boolean {
    const hide: unknown = field.expressions?.hide;
    if (typeof hide === 'string') {
      const evaluate = this._evalStringExpression(hide || 'false', ['model', 'formState', 'field']);

      return !!evaluate?.(field.model, field.options.formState, field);
    }

    return isFunction(hide) && !!hide(field);
  }

  postPopulate(field: FormlyFieldConfigCache) {
    if (field.parent) {
      return;
    }

    if (!field.options.checkExpressions) {
      let checkLocked = false;
      field.options.checkExpressions = (f, ignoreCache) => {
        if (checkLocked || !f) {
          return;
        }

        checkLocked = true;
        try {
          // Shared options can outlive the root that first installed this callback.
          let root: FormlyFieldConfigCache = f;
          while (root.parent) {
            root = root.parent;
          }
          const maxPasses = Math.max(100, 2 * this.countFields(root));
          const options = root.options;
          // Rebuilds preserve supplied values, but defaults may need clearing after visibility changes.
          const restoredDefaults = ignoreCache ? new Set<AbstractControl>() : undefined;
          const fieldChanged = this.checkExpressions(f, ignoreCache) || options._hiddenFieldsForCheck.length > 0;
          let passes = 0;
          do {
            if (passes++ === maxPasses) {
              console.warn('[Formly] The form may be inconsistent. Check for circular hide expressions');
              throw new Error(`[Formly Error] Expressions did not settle after ${maxPasses} passes.`);
            }

            options._hiddenFieldsForCheck
              .sort((f) => (f.field.hide ? -1 : 1))
              .forEach((f) =>
                this.changeHideState(f.field, f.field.hide ?? f.default, !ignoreCache, f.emitEvent, restoredDefaults),
              );
            options._hiddenFieldsForCheck = [];
            if (fieldChanged) {
              this.checkExpressions(root);
            }
          } while (options._hiddenFieldsForCheck.length > 0);
        } finally {
          checkLocked = false;
        }
      };
    }
  }

  protected parseExpressions(field: FormlyFieldConfigCache, path: string, expr: any) {
    const isDisabledExpression = path === 'props.disabled';
    let parentExpression: () => boolean;
    if (field.parent && (path === 'hide' || isDisabledExpression)) {
      parentExpression = () => {
        if (isDisabledExpression) {
          let root = field.parent;
          while (root) {
            if (root.cascadeDisabled === false) {
              return false;
            }
            if (root.props?.disabled) {
              return true;
            }
            root = root.parent;
          }

          return false;
        }

        let root = field.parent;
        while (root.parent && !root.hide) {
          root = root.parent;
        }

        return root.hide;
      };
    }

    if (typeof expr === 'string') {
      const evaluate = this._evalStringExpression(expr || 'false', ['model', 'formState', 'field']);
      if (!evaluate) {
        // Finish registering observers so a later edit can correct the expression.
        return {
          callback: () => {
            throw new Error(`[Formly Error] [Expression "${path}"] Invalid expression: ${expr}`);
          },
        };
      }
      expr = (field: FormlyFieldConfigCache, ignoreCache: boolean) =>
        evaluate(field.model, field.options.formState, field, ignoreCache);
    }

    let currentValue: any;
    let currentValueSnapshot: string | undefined | null = null;
    let initialized = false;
    let appliedValue: unknown = UNREADABLE;

    return {
      callback: (ignoreCache?: boolean) => {
        try {
          const exprValue = parentExpression?.() || expr(field, ignoreCache);

          // `NaN !== NaN`, so an unchanged NaN result would otherwise count as a change on every check.
          let valueChanged = currentValue !== exprValue && !(Number.isNaN(currentValue) && Number.isNaN(exprValue));
          let valueSnapshot: string | undefined | null = null;
          if ((ignoreCache || valueChanged) && isObject(exprValue) && !isObservable(exprValue)) {
            try {
              valueSnapshot = snapshot(exprValue);
              // Rebuilds need the previous content because the object itself may have been mutated.
              valueChanged =
                valueSnapshot !==
                (ignoreCache && currentValueSnapshot !== null ? currentValueSnapshot : snapshot(currentValue));
            } catch (error) {
              // Rebuilds previously skipped serialization; retain reference equality when it fails.
              if (!ignoreCache) {
                throw error;
              }
            }
          }

          const needsDisabledSync =
            isDisabledExpression &&
            (field.props.disabled !== !!exprValue || (exprValue && hasKey(field) && shouldDisable(field)));

          // A rebuild restores the expression value, so report it when something else changed the property since it
          // was applied. The applied value is compared, not the expression result, because applying may normalize it.
          const liveValue = ignoreCache && initialized && !valueChanged ? this.readTarget(field, path) : UNREADABLE;
          const targetDrifted =
            liveValue !== UNREADABLE && appliedValue !== UNREADABLE && !Object.is(liveValue, appliedValue);

          if (ignoreCache || needsDisabledSync || valueChanged) {
            const emit = !ignoreCache || !initialized || valueChanged || needsDisabledSync || targetDrifted;
            this.evalExpr(field, path, exprValue);
            initialized = true;
            appliedValue = isObject(exprValue) ? UNREADABLE : this.readTarget(field, path);
            currentValue = exprValue;
            currentValueSnapshot = valueSnapshot;
            if (emit) {
              this.emitExpressionChanges(field, path, exprValue);
            }

            return true;
          }

          // A successful check also counts when the initial value needs no assignment.
          initialized = true;
          return false;
        } catch (error: any) {
          error.message = `[Formly Error] [Expression "${path}"] ${error.message}`;
          throw error;
        }
      },
    };
  }

  protected _evalStringExpression(expression: string, argNames: string[]) {
    return evalStringExpressionLegacy(expression, argNames);
  }

  private countFields(field: FormlyFieldConfigCache): number {
    return field ? 1 + (field.fieldGroup?.reduce((count, f) => count + this.countFields(f), 0) ?? 0) : 0;
  }

  private checkExpressions(field: FormlyFieldConfigCache, ignoreCache = false) {
    if (!field) {
      return false;
    }

    let fieldChanged = false;
    if (field._expressions) {
      const hide = field.hide;
      for (const key of Object.keys(field._expressions)) {
        if (field._expressions[key].callback?.(ignoreCache)) {
          fieldChanged = true;
        }
      }

      if (ignoreCache && field._expressions.hide && hide === false && field.hide === false) {
        let parent = field.parent;
        while (parent && !parent.hide) {
          parent = parent.parent;
        }
        if (!parent) {
          // Restore defaults after rebuilding without reporting a visibility change.
          field.options._hiddenFieldsForCheck.push({ field, emitEvent: false });
        }
      }
    }
    field.fieldGroup?.forEach((f) => this.checkExpressions(f, ignoreCache) && (fieldChanged = true));

    return fieldChanged;
  }

  private changeDisabledState(field: FormlyFieldConfigCache, value: boolean) {
    if (field.fieldGroup && field.cascadeDisabled !== false) {
      field.fieldGroup
        .filter((f: FormlyFieldConfigCache) => f?._expressions && !f._expressions.hasOwnProperty('props.disabled'))
        .forEach((f) => this.changeDisabledState(f, value));
    }

    if (hasKey(field) && field.props.disabled !== value && acceptsImperativeApi(field.formControl)) {
      field.props.disabled = value;
    }
  }

  private changeHideState(
    field: FormlyFieldConfigCache,
    hide: boolean,
    resetOnHide: boolean,
    emitEvent = true,
    restoredDefaults?: Set<AbstractControl>,
  ) {
    hide = field.hide || hide;
    if (field.fieldGroup) {
      field.fieldGroup
        .filter((f: FormlyFieldConfigCache) => f?._expressions && !f._expressions.hide)
        .forEach((f) => this.changeHideState(f, hide, resetOnHide, emitEvent, restoredDefaults));
    }

    if (field.formControl && hasKey(field)) {
      defineHiddenProp(field, '_hide', !!(hide || field.hide));
      const c = field.formControl;
      if (c._fields?.length > 1) {
        updateValidity(c);
      }

      if (field._waitingRow || field._placeholder) {
        // Its temporary control is not part of the form.
      } else if (hide === true && (!c._fields || c._fields.every((f) => !!f._hide))) {
        unregisterControl(field, true);
        if ((resetOnHide || restoredDefaults?.has(c)) && field.resetOnHide && !isUsedByPendingField(field)) {
          assignFieldValue(field, undefined);
          restoredDefaults?.delete(c);
          if (acceptsImperativeApi(c)) {
            c.reset({ value: undefined, disabled: c.disabled });
          } else {
            // A supplied SignalFormControl rejects boxed state and reset(undefined) restores its initial value.
            c.reset();
            c.setValue(undefined);
          }
          field.options.fieldChanges.next({ value: undefined, field, type: 'valueChanges' });
          if (field.fieldGroup && field.formControl instanceof UntypedFormArray) {
            field.fieldGroup.length = 0;
          }
        }
      } else if (hide === false) {
        if (
          field.resetOnHide &&
          !field._keepEmpty &&
          !isUndefined(field.defaultValue) &&
          isUndefined(getFieldValue(field))
        ) {
          assignFieldValue(field, field.defaultValue);
          restoredDefaults?.add(c);
        }
        registerControl(field, undefined, true);
        if (field.resetOnHide && field.fieldArray && field.fieldGroup?.length !== field.model?.length) {
          field.options.build(field);
        }
      }
    }

    if (emitEvent && field.options.fieldChanges) {
      field.options.fieldChanges.next(<FormlyValueChangeEvent>{ field, type: 'hidden', value: hide });
    }
  }

  private evalExpr(field: FormlyFieldConfigCache, prop: string, value: any) {
    if (prop.indexOf('model.') === 0) {
      const key = prop.replace(/^model\./, ''),
        parent = field.fieldGroup ? field : field.parent;

      let control = field?.key === key ? field.formControl : field.form.get(key);
      if (!control && field.get(key)) {
        control = field.get(key).formControl;
      }
      assignFieldValue({ key, parent, model: field.model }, value);
      if (control && !(isNil(control.value) && isNil(value)) && control.value !== value) {
        control.patchValue(value);
      }
    } else {
      try {
        let target: any = field;
        const paths = this._evalExpressionPath(field, prop);
        const lastIndex = paths.length - 1;
        for (let i = 0; i < lastIndex; i++) {
          target = target[paths[i]];
        }

        target[paths[lastIndex]] = value;
      } catch (error: any) {
        error.message = `[Formly Error] [Expression "${prop}"] ${error.message}`;
        throw error;
      }

      if (prop === 'props.disabled' && hasKey(field)) {
        // Angular enables descendants without updating a group's disabled property.
        if (value && shouldDisable(field)) {
          field.formControl.disable();
        }
        this.changeDisabledState(field, value);
      }
    }
  }

  /** The value currently held by the property an expression writes to, or `UNREADABLE` if it cannot be read. */
  private readTarget(field: FormlyFieldConfigCache, prop: string): unknown {
    if (prop.indexOf('model.') === 0) {
      return UNREADABLE;
    }

    try {
      let target: any = field;
      for (const path of this._evalExpressionPath(field, prop)) {
        target = target[path];
      }

      return target;
    } catch {
      // An unreachable target is reported by `evalExpr` when the value is applied.
      return UNREADABLE;
    }
  }

  private emitExpressionChanges(field: FormlyFieldConfigCache, property: string, value: any) {
    if (!field.options.fieldChanges) {
      return;
    }

    field.options.fieldChanges.next({
      field,
      type: 'expressionChanges',
      property,
      value,
    });
  }

  private _evalExpressionPath(field: FormlyFieldConfigCache, prop: string) {
    if (field._expressions[prop] && field._expressions[prop].paths) {
      return field._expressions[prop].paths;
    }

    let paths: string[] = [];
    if (prop.indexOf('[') === -1) {
      paths = prop.split('.');
    } else {
      prop
        .split(/[[\]]{1,2}/) // https://stackoverflow.com/a/20198206
        .filter((p) => p)
        .forEach((path) => {
          const arrayPath = path.match(/['|"](.*?)['|"]/);
          if (arrayPath) {
            paths.push(arrayPath[1]);
          } else {
            paths.push(...path.split('.').filter((p) => p));
          }
        });
    }

    if (field._expressions[prop]) {
      field._expressions[prop].paths = paths;
    }

    return paths;
  }
}
