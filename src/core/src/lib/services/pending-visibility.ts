import { effect, Injector, isSignal, untracked } from '@angular/core';
import { isObservable } from 'rxjs';
import type { FieldExpressionExtension } from '../extensions/field-expression-legacy/field-expression';
import { FormlyFieldConfig, FormlyFieldConfigCache } from '../models';
import { getKeyPath, hasKey } from '../utils';
import type { FormlyConfig } from './formly.config';
import { getFullKeyPath, getRoot } from './pending-field';

interface HideWatcher {
  hide: unknown;
  /** The last value of an Observable. */
  hidden?: boolean;
  stop: () => void;
}

/** Follows whether pending fields are hidden. Their expressions are not evaluated yet, because they are not built. */
export class PendingVisibility {
  /** Follows the `hide` expression of fields that failed to load, which are never built. */
  private readonly watchers = new Map<FormlyFieldConfigCache, HideWatcher>();

  constructor(
    private readonly config: FormlyConfig,
    private readonly injector: Injector | null,
    private readonly onChange: () => void,
  ) {}

  isHidden(field: FormlyFieldConfigCache): boolean {
    return (!!field.parent && this.isHidden(field.parent)) || this.isHiddenItself(field);
  }

  private isHiddenItself(field: FormlyFieldConfigCache): boolean {
    const hide: unknown = field.expressions?.hide;
    if (!field._expressions && isObservable(hide)) {
      return this.watchers.get(field)?.hidden ?? !!field.hide;
    }
    if (field._expressions || (typeof hide !== 'string' && typeof hide !== 'function')) {
      return !!field.hide;
    }

    // The expressions of a field that is not built are not evaluated yet.
    const extension = this.config.extensions['field-expression'] as FieldExpressionExtension | undefined;
    try {
      return extension?.isHidden ? extension.isHidden(field) : !!field.hide;
    } catch {
      // The build of the field reports the error.
      return false;
    }
  }

  /** Whether a visible field uses the value at this path, or a part of it. */
  hasVisibleOwner(root: FormlyFieldConfigCache, path: string[]): boolean {
    const isPrefix = (a: string[], b: string[]) => a.length <= b.length && a.every((key, i) => `${key}` === `${b[i]}`);
    const isOwner = (field: FormlyFieldConfigCache, parentPath: string[]): boolean => {
      if (!field || this.isHiddenItself(field)) {
        return false;
      }

      const fieldPath = [...parentPath, ...getKeyPath(field)];
      return (
        (hasKey(field) && isPrefix(path, fieldPath)) ||
        (isPrefix(fieldPath, path) && !!field.fieldGroup?.some((f) => isOwner(f, fieldPath)))
      );
    };

    return isOwner(root, []);
  }

  /** Observables and signals can change without a check of the form. The other expressions are evaluated by `isHidden()`. */
  watch(fields: FormlyFieldConfigCache[]) {
    this.stop((field, { hide }) => !fields.includes(field) || field.expressions?.hide !== hide);
    fields
      .filter((field) => !this.watchers.has(field))
      .forEach((field) => untracked(() => this.watchHideExpression(field)));
  }

  private watchHideExpression(field: FormlyFieldConfigCache) {
    const hide: unknown = field.expressions?.hide;
    if (field._expressions) {
      // The field is built but not rendered, which would subscribe to its expression.
      const { value$ } = field._expressions.hide ?? {};
      if (value$ && (field._expressions.hide.subscription?.closed ?? true)) {
        const subscription = value$.subscribe(() => {
          // Without a rendered field, nothing else checks the form after a new value.
          field.options.detectChanges(field);
          this.onChange();
        });
        this.watchers.set(field, { hide, stop: () => subscription.unsubscribe() });
      }
    } else if (isSignal(hide)) {
      const ref = effect(
        () => {
          hide();
          this.onChange();
        },
        { injector: this.injector },
      );
      this.watchers.set(field, { hide, stop: () => ref.destroy() });
    } else if (isObservable(hide)) {
      const watcher: HideWatcher = { hide, stop: () => subscription.unsubscribe() };
      this.watchers.set(field, watcher);
      const subscription = hide.subscribe((hidden) => {
        watcher.hidden = !!hidden;
        this.onChange();
      });
    }
  }

  stop(filter?: (field: FormlyFieldConfigCache, watcher: HideWatcher) => boolean) {
    this.watchers.forEach((watcher, field) => {
      if (!filter || filter(field, watcher)) {
        watcher.stop();
        this.watchers.delete(field);
      }
    });
  }

  /** Clears the model of a field that was hidden, like a field that is built. */
  resetModel(field: FormlyFieldConfigCache) {
    this.resetField(field, field.parent ? getFullKeyPath(field.parent) : [], field);
  }

  // The children of a pending field are not built, so they do not know their model.
  private resetField(field: FormlyFieldConfig, parentPath: string[], pendingField: FormlyFieldConfigCache) {
    if (!field || !(field.resetOnHide ?? this.config.extras.resetFieldOnHide)) {
      return;
    }

    const path = [...parentPath, ...getKeyPath(field)];
    const root = getRoot(pendingField);
    if (!hasKey(field) || this.hasVisibleOwner(root, path)) {
      field.fieldGroup?.forEach((f) => this.resetField(f, path, pendingField));
      return;
    }

    const key = path.pop();
    const target = path.reduce(
      (value, k) => value?.[k] as Record<string, unknown>,
      root.model as Record<string, unknown>,
    );
    if (target?.[key] === undefined) {
      return;
    }

    delete target[key];
    pendingField.options.fieldChanges.next({ field, value: undefined, type: 'valueChanges' });
  }
}
