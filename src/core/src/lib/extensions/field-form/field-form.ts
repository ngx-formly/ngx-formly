import { FormlyExtension, FormlyFieldConfigCache } from '../../models';
import {
  UntypedFormGroup,
  UntypedFormControl,
  AbstractControlOptions,
  Validators,
  ValidatorFn,
  AsyncValidatorFn,
  FormControl,
  AbstractControl,
} from '@angular/forms';
import { signal } from '@angular/core';
import { metadata, REQUIRED } from '@angular/forms/signals';
import { getFieldValue, defineHiddenProp, hasKey, getKeyPath, observe } from '../../utils';
import { registerControl, findControl, updateValidity, isSignalFormControl, acceptsImperativeApi } from './utils';
import { FormlySignalFormControl } from './signal-form-control';
import { of } from 'rxjs';

// Formly reuses the control when the fields input is replaced, so `required()` must follow
// whichever field currently owns it, not the one that created it.
const requiredMetadata = new WeakMap<AbstractControl, (change: { currentValue: unknown }) => void>();

export class FieldFormExtension implements FormlyExtension {
  private root: FormlyFieldConfigCache;
  prePopulate(field: FormlyFieldConfigCache) {
    if (!this.root) {
      this.root = field;
    }

    if (field.parent) {
      Object.defineProperty(field, 'form', {
        get: () => field.parent!.formControl,
        configurable: true,
      });
    }
  }

  onPopulate(field: FormlyFieldConfigCache) {
    if (field.hasOwnProperty('fieldGroup') && !hasKey(field)) {
      defineHiddenProp(field, 'formControl', field.form);
    } else {
      this.addFormControl(field);
    }
  }

  postPopulate(field: FormlyFieldConfigCache) {
    if (this.root !== field) {
      return;
    }

    this.root = null;
    const markForCheck = this.setValidators(field);
    if (markForCheck && field.parent) {
      let parent = field.parent;
      while (parent) {
        if (hasKey(parent) || !parent.parent) {
          updateValidity(parent.formControl, true);
        }
        parent = parent.parent;
      }
    }
  }

  private addFormControl(field: FormlyFieldConfigCache) {
    let control = findControl(field);
    if (field.fieldArray) {
      return;
    }

    if (!control) {
      const controlOptions: AbstractControlOptions = { updateOn: field.modelOptions.updateOn };

      if (field.fieldGroup) {
        control = new UntypedFormGroup({}, controlOptions);
      } else if (field.options.signalForms && hasKey(field)) {
        control = this.createSignalFormControl(field);
      } else {
        const value = hasKey(field) ? getFieldValue(field) : field.defaultValue;
        control = new UntypedFormControl(
          { value, disabled: !!field.props.disabled },
          { ...controlOptions, initialValueIsDefault: true },
        );
      }
    } else if (control instanceof FormControl || control instanceof FormlySignalFormControl) {
      const value = hasKey(field) ? getFieldValue(field) : field.defaultValue;
      (control as { defaultValue: unknown }).defaultValue = value;
    }

    const setRequired = requiredMetadata.get(control);
    if (setRequired) {
      observe(field, ['props', 'required'], setRequired);
    }

    registerControl(field, control);
  }

  private createSignalFormControl(field: FormlyFieldConfigCache): AbstractControl {
    // Validation runs through Formly's validators; this only exposes `required()` on the field tree.
    const isRequired = signal(!!field.props.required);
    const control = new FormlySignalFormControl(
      getFieldValue(field),
      !!field.props.disabled,
      (p) => metadata(p, REQUIRED, () => isRequired()),
      field.options._injector,
      field.modelOptions.updateOn,
    );
    requiredMetadata.set(control, ({ currentValue }) => isRequired.set(!!currentValue));

    return control;
  }

  private setValidators(field: FormlyFieldConfigCache, disabled = false) {
    if (disabled === false && field.cascadeDisabled !== false && hasKey(field) && field.props?.disabled) {
      disabled = true;
    }

    let markForCheck = false;
    field.fieldGroup?.forEach(
      (f) => f && this.setValidators(f, field.cascadeDisabled === false ? false : disabled) && (markForCheck = true),
    );
    if (hasKey(field) || !field.parent || (!hasKey(field) && !field.fieldGroup)) {
      const { formControl: c } = field;
      if (c) {
        if (hasKey(field) && (c instanceof FormControl || c instanceof FormlySignalFormControl)) {
          if (disabled && c.enabled) {
            c.disable({ emitEvent: false, onlySelf: true });
            markForCheck = true;
          }

          if (!disabled && c.disabled) {
            c.enable({ emitEvent: false, onlySelf: true });
            markForCheck = true;
          }
        }

        if (acceptsImperativeApi(c) && null === c.validator && this.hasValidators(field, '_validators')) {
          c.setValidators(() => {
            const v = Validators.compose(this.mergeValidators<ValidatorFn>(field, '_validators'));

            return v ? v(c) : null;
          });
          markForCheck = true;
        }

        if (null === c.asyncValidator && this.hasValidators(field, '_asyncValidators')) {
          if (isSignalFormControl(c)) {
            throw new Error(
              `[Formly Error] Async validators are not supported with signalForms (field "${getKeyPath(field).join('.')}").`,
            );
          }

          c.setAsyncValidators(() => {
            const v = Validators.composeAsync(this.mergeValidators<AsyncValidatorFn>(field, '_asyncValidators'));
            return v ? v(c) : of(null);
          });
          markForCheck = true;
        }

        if (markForCheck) {
          updateValidity(c, true);

          // update validity of `FormGroup` instance created by field with nested key.
          let parent = c.parent;
          for (let i = 1; i < getKeyPath(field).length; i++) {
            if (parent) {
              updateValidity(parent, true);
              parent = parent.parent;
            }
          }
        }
      }
    }

    return markForCheck;
  }

  private hasValidators(field: FormlyFieldConfigCache, type: '_validators' | '_asyncValidators'): boolean {
    const c = field.formControl;
    if (c?._fields?.length > 1 && c._fields.some((f) => f[type].length > 0)) {
      return true;
    } else if (field[type].length > 0) {
      return true;
    }

    return field.fieldGroup?.some((f) => f?.fieldGroup && !hasKey(f) && this.hasValidators(f, type));
  }

  private mergeValidators<T extends ValidatorFn | AsyncValidatorFn>(
    field: FormlyFieldConfigCache,
    type: '_validators' | '_asyncValidators',
  ): T[] {
    const validators: (ValidatorFn | AsyncValidatorFn)[] = [];
    const c = field.formControl;
    if (c?._fields?.length > 1) {
      c._fields
        .filter((f: FormlyFieldConfigCache) => !f._hide)
        .forEach((f: FormlyFieldConfigCache) => validators.push(...f[type]));
    } else if (!field._hide && field[type]) {
      validators.push(...field[type]);
    }

    if (field.fieldGroup) {
      field.fieldGroup
        .filter((f) => f?.fieldGroup && !hasKey(f))
        .forEach((f) => validators.push(...this.mergeValidators(f, type)));
    }

    return validators as T[];
  }
}
