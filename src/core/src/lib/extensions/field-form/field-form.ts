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
import { metadata, REQUIRED } from '@angular/forms/signals';
import { getFieldValue, defineHiddenProp, hasKey, getKeyPath } from '../../utils';
import {
  registerControl,
  findControl,
  updateValidity,
  isSignalFormControl,
  acceptsImperativeApi,
  isLeafControl,
} from './utils';
import { FormlySignalFormControl } from './signal-form-control';
import { of } from 'rxjs';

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
    } else if (isLeafControl(control)) {
      if (control instanceof FormlySignalFormControl) {
        control.reconnect(field.options._injector);
      }
      const value = hasKey(field) ? getFieldValue(field) : field.defaultValue;
      (control as { defaultValue: unknown }).defaultValue = value;
    }

    registerControl(field, control);
  }

  private createSignalFormControl(field: FormlyFieldConfigCache): AbstractControl {
    // Validation runs through Formly's validators; this only exposes `required()` on the field tree,
    // merged over the visible fields that share the control.
    const control: FormlyFieldConfigCache['formControl'] = new FormlySignalFormControl(
      getFieldValue(field),
      !!field.props.disabled,
      (p, validated) =>
        metadata(p, REQUIRED, () => {
          validated();
          return !!control._fields?.some((f) => !f._hide && f.props?.required);
        }),
      field.options._injector,
      field.modelOptions.updateOn,
    );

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
        if (hasKey(field) && isLeafControl(c)) {
          if (disabled && c.enabled) {
            c.disable({ emitEvent: false, onlySelf: true });
            markForCheck = true;
          }

          if (!disabled && c.disabled) {
            c.enable({ emitEvent: false, onlySelf: true });
            markForCheck = true;
          }
        }

        if (
          acceptsImperativeApi(c) &&
          (!c._formlyValidator || !c.hasValidator(c._formlyValidator)) &&
          this.hasValidators(field, '_validators')
        ) {
          // An application can retain a previous callback inside a composed validator.
          const validate: ValidatorFn = () => {
            if (c._formlyValidator !== validate) {
              return null;
            }

            const validator = Validators.compose(this.mergeValidators<ValidatorFn>(field, '_validators'));
            return validator ? validator(c) : null;
          };
          defineHiddenProp(c, '_formlyValidator', validate);
          c.addValidators(validate);
          // Revalidating would silently cancel a pending application check.
          const pending = c instanceof FormControl && c.pending && c.asyncValidator;
          if (!pending || validate(c)) {
            markForCheck = true;
          }
        }

        if (
          (!c._formlyAsyncValidator || !c.hasAsyncValidator(c._formlyAsyncValidator)) &&
          this.hasValidators(field, '_asyncValidators')
        ) {
          if (isSignalFormControl(c)) {
            throw new Error(
              `[Formly Error] Async validators are not supported with signalForms (field "${getKeyPath(field).join('.')}").`,
            );
          }

          const validate: AsyncValidatorFn = () => {
            if (c._formlyAsyncValidator !== validate) {
              return of(null);
            }

            const validator = Validators.composeAsync(
              this.mergeValidators<AsyncValidatorFn>(field, '_asyncValidators'),
            );
            return validator ? validator(c) : of(null);
          };
          defineHiddenProp(c, '_formlyAsyncValidator', validate);
          c.addAsyncValidators(validate);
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
    if (hasKey(field) && c?._fields?.length === 1) {
      field = c._fields[0];
    }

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
