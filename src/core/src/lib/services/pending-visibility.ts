import { effect, Injector, isSignal, untracked } from '@angular/core';
import { isObservable } from 'rxjs';
import type { FieldExpressionExtension } from '../extensions/field-expression-legacy/field-expression';
import { FormlyFieldConfig, FormlyFieldConfigCache } from '../models';
import { getKeyPath, hasKey } from '../utils';
import type { FormlyConfig } from './formly.config';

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
    if (field.hide || (field.parent && this.isHidden(field.parent))) {
      return true;
    }
    if (field._expressions) {
      return false;
    }

    // The expressions of a field that is not built are not evaluated yet.
    const extension = this.config.extensions['field-expression'] as FieldExpressionExtension | undefined;
    try {
      return this.watchers.get(field)?.hidden ?? !!extension?.isHidden?.(field);
    } catch {
      // The build of the field reports the error.
      return false;
    }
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
    if (isSignal(hide)) {
      const ref = effect(
        () => {
          hide();
          this.onChange();
        },
        { injector: this.injector },
      );
      this.watchers.set(field, { hide, stop: () => ref.destroy() });
    } else if (isObservable(hide)) {
      const watcher: HideWatcher = { hide, hidden: false, stop: () => subscription.unsubscribe() };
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
    this.resetField(field, field.parent?.model, field);
  }

  // The children of a pending field are not built, so they do not know their model.
  private resetField(field: FormlyFieldConfig, model: unknown, pendingField: FormlyFieldConfigCache) {
    if (!field || !(field.resetOnHide ?? this.config.extras.resetFieldOnHide)) {
      return;
    }
    if (!hasKey(field)) {
      field.fieldGroup?.forEach((f) => this.resetField(f, model, pendingField));
      return;
    }

    const path = getKeyPath(field);
    const key = path.pop();
    const target = path.reduce((value, k) => value?.[k] as Record<string, unknown>, model as Record<string, unknown>);
    if (target?.[key] === undefined) {
      return;
    }

    delete target[key];
    pendingField.options.fieldChanges.next({ field, value: undefined, type: 'valueChanges' });
  }
}
