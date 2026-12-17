import { InjectionToken, Injector } from '@angular/core';
import { AbstractControl, FormControlStatus } from '@angular/forms';
import type { FormlyFieldConfigCache } from './models';

/** The control created by `@ngx-formly/core/signals`. Core must not import its class or `@angular/forms/signals`. */
export interface FormlySignalControl extends AbstractControl {
  readonly _formlySignalControl: true;
  defaultValue: unknown;
  readonly emitStatus: (status: FormControlStatus) => void;
  disconnect(): void;
  reconnect(injector: Injector): void;
  registerOnDisabledChange(fn: (disabled: boolean) => void): void;
  _unregisterOnDisabledChange(fn: (disabled: boolean) => void): void;
}

type EventOptions = { onlySelf?: boolean; emitEvent?: boolean };

// What a FormControl calls on its parent to recompute it without resetting the siblings.
export interface ParentInternals {
  _updateControlsErrors(emitEvent: boolean, changed: AbstractControl): void;
  _updatePristine(opts: EventOptions, changed: AbstractControl): void;
  _updateTouched(opts: EventOptions, changed: AbstractControl): void;
}

export const FORMLY_SIGNAL_FORMS = new InjectionToken<(field: FormlyFieldConfigCache) => FormlySignalControl>(
  'FORMLY_SIGNAL_FORMS',
);
