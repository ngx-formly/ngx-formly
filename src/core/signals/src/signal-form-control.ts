import { DestroyRef, effect, inject, Injector, linkedSignal, signal, untracked, WritableSignal } from '@angular/core';
import {
  AbstractControl,
  AbstractControlOptions,
  AsyncValidatorFn,
  ControlEvent,
  FormArray,
  FormControlState,
  FormControlStatus,
  FormGroup,
  FormResetEvent,
  PristineChangeEvent,
  StatusChangeEvent,
  TouchedChangeEvent,
  ValidationErrors,
  ValidatorFn,
  ValueChangeEvent,
} from '@angular/forms';
import { disabled, SchemaFn, validate, ValidationError } from '@angular/forms/signals';
import { CompatValidationError, SignalFormControl } from '@angular/forms/signals/compat';
import type { ɵFormlySignalControl, ɵParentInternals as ParentInternals } from '@ngx-formly/core';
import { Subject } from 'rxjs';

type UpdateOn = NonNullable<AbstractControlOptions['updateOn']>;
type EventOptions = { onlySelf?: boolean; emitEvent?: boolean };
type ValueOptions = Parameters<SignalFormControl<unknown>['setValue']>[1];

// Set on the control by Angular's forms directives while a typed value waits for blur or submit.
interface PendingState {
  _pendingValue: unknown;
  _pendingChange: boolean;
  _pendingDirty: boolean;
  _pendingTouched: boolean;
}

// Angular registers the control's effects with the supplied injector. A row can disappear before the form does.
function createControlScope(parent: Injector) {
  const injector = Injector.create({ parent, providers: [] });
  const owner = injector.get(DestroyRef);
  const unregister = parent.get(DestroyRef).onDestroy(() => injector.destroy());
  owner.onDestroy(unregister);
  return { injector, owner };
}

/**
 * `SignalFormControl` rejects the imperative `AbstractControl` API with NG01920.
 * This control forwards it to signals read by Signal Forms rules, so code written
 * for Reactive Forms (Formly itself, `FormGroup.disable()`, consumers) keeps working.
 */
export class FormlySignalFormControl extends SignalFormControl<unknown> implements ɵFormlySignalControl {
  readonly _formlySignalControl = true;
  private scope: ReturnType<typeof createControlScope>;
  private readonly disabledState: WritableSignal<boolean>;
  private readonly disabledChanges = new Set<(disabled: boolean) => void>();
  // Validators are plain functions: bumping this signal re-runs the rule that calls them.
  private readonly revalidate: WritableSignal<number>;
  // Errors set with setErrors(); they replace the validators until the next validation run, as on a FormControl.
  private readonly manualErrors: WritableSignal<ValidationErrors | null | undefined>;
  // Last status that statusChanges emitted, or that a call with `emitEvent: false` asked not to emit.
  private lastStatus?: FormControlStatus;
  // A call that did not pass `emitEvent: false` changed the status, and the status effect has not emitted it yet.
  private statusEmitPending = false;
  // Last value that valueChanges emitted, or that a call with `emitEvent: false` asked not to emit.
  private handledValue: unknown;
  private readonly emitValue: (value: unknown) => void;
  readonly emitStatus: (status: FormControlStatus) => void;
  // Above 0 while valueChanges emits: subscriber calls belong to the change being emitted.
  private valueEmitDepth = 0;
  // Status the parent was already updated for by the call that changed it.
  private parentSyncedStatus?: FormControlStatus;
  // Dirty and touched states the parent already reflects.
  private readonly synced = { dirty: false, touched: false };
  // Event a dirty or touched effect of SignalFormControl just emitted, before it reads `parent`.
  private effectEvent?: PristineChangeEvent | TouchedChangeEvent;

  constructor(
    public defaultValue: unknown,
    isDisabled: boolean,
    // `validated` is read by rules that must re-run on every validation run, as the validators do.
    schema: (p: Parameters<SchemaFn<unknown>>[0], validated: () => void) => void,
    injector: Injector = inject(Injector),
    private readonly updateStrategy?: UpdateOn,
  ) {
    // `this` is not available before super(), so the rules close over locals.
    const scope = createControlScope(injector);
    const disabledState = signal(isDisabled);
    const revalidate = signal(0);
    const self: { control?: FormlySignalFormControl } = {};
    super(
      defaultValue,
      (p) => {
        disabled(p, { when: () => disabledState() });
        validate(p, () => {
          revalidate();
          const control = self.control;
          if (!control) {
            return undefined;
          }

          const manual = control.manualErrors();
          const errors = manual !== undefined ? manual : (control.validator?.(control) ?? null);

          return toSignalErrors(errors, control);
        });
        schema(p, revalidate);
      },
      { injector: scope.injector },
    );
    this.scope = scope;
    this.disabledState = disabledState;
    this.revalidate = revalidate;
    this.manualErrors = linkedSignal({ source: this.sourceValue, computation: (): undefined => undefined });
    self.control = this;

    // SignalFormControl emits its status from an effect, after the call that asked for `emitEvent: false` returned.
    // The effect also runs again when the status was read between two writes that cancel out (a group validator
    // that clears and sets an error on this control), so an unchanged status is not emitted.
    const statusChanges = this.statusChanges;
    const emit = statusChanges.emit.bind(statusChanges);
    this.emitStatus = (status) => untracked(() => emit(status));
    statusChanges.emit = (status: FormControlStatus) => {
      const parentSynced = status === this.parentSyncedStatus;
      this.parentSyncedStatus = undefined;
      this.statusEmitPending = false;
      if (status !== this.lastStatus) {
        this.lastStatus = status;
        if (!parentSynced) {
          // Status only, as FormControl.setErrors() does: the parent's own validators and errors are kept.
          (this.parent as unknown as ParentInternals | null)?._updateControlsErrors(true, this);
        }
        this.emitStatus(status);
      }
    };

    // SignalFormControl emits valueChanges from an effect, after the call that set the value returned. setValue()
    // emits it instead, as on a FormControl; the effect only emits values written to the signal or the field tree.
    const base = this as unknown as PendingState & {
      onChangeCallbacks: ((value: unknown, emitModelEvent: boolean) => void)[];
      emitControlEvent(event: ControlEvent): void;
      notifyParentUnlessPending(): void;
    };
    // The value effect below handles parent updates on both the initial mount and remounts.
    base.notifyParentUnlessPending = () => {};
    this.handledValue = defaultValue;
    const valueChanges = this.valueChanges;
    const emitValue = valueChanges.emit.bind(valueChanges);
    this.emitValue = (value: unknown) => {
      this.valueEmitDepth++;
      try {
        untracked(() => emitValue(value));
      } finally {
        this.valueEmitDepth--;
      }
    };
    valueChanges.emit = (value: unknown) => {
      if (!Object.is(value, this.handledValue)) {
        this.handledValue = value;
        base._pendingValue = value;
        this.syncParentValue(value);
        // Direct signal writes bypass the model-to-view callbacks in SignalFormControl.setValue().
        for (const onChange of base.onChangeCallbacks) {
          onChange(value, true);
        }
        this.emitValue(value);
        this.emitValidationRun();
      }
    };

    // The dirty and touched effects of SignalFormControl emit their event, then call markAsPristine() or
    // markAsUntouched() on `parent`, which also resets every sibling. That `parent` read returns null and the
    // ancestors are recomputed instead, as a FormControl does.
    const emitControlEvent = base.emitControlEvent.bind(this);
    base.emitControlEvent = (event: ControlEvent) => {
      emitControlEvent(event);
      if ((event instanceof PristineChangeEvent || event instanceof TouchedChangeEvent) && event.source === this) {
        this.effectEvent = event;
      }
    };
  }

  // Field-tree writes already refresh the parent synchronously. Raw sourceValue writes bypass that step.
  private syncParentValue(value: unknown): void {
    const parent = this.parent;
    if (!parent || (this.disabled && parent.enabled)) {
      return;
    }

    const key =
      parent instanceof FormArray
        ? parent.controls.filter((control) => control.enabled || parent.disabled).indexOf(this)
        : Object.keys(parent.controls).find((key) => parent.controls[key] === this);
    if (key !== undefined && key !== -1 && !Object.is(parent.value[key], value)) {
      parent.updateValueAndValidity({ sourceControl: this } as EventOptions);
    }
  }

  disconnect(): void {
    if (!this.scope.owner.destroyed) {
      this.scope.injector.destroy();
    }
  }

  // Angular destroyed the original effects with the previous view. Keep the app's control and subscriptions.
  reconnect(parent: Injector): void {
    if (!this.scope.owner.destroyed) {
      return;
    }

    this.scope = createControlScope(parent);
    const events = (this as unknown as { _events: Subject<ControlEvent> })._events;
    const watch = <T>(read: () => T, notify: (value: T) => ControlEvent): void => {
      effect(
        () => {
          const value = read();
          untracked(() => events.next(notify(value)));
        },
        { injector: this.scope.injector },
      );
    };

    watch(this.sourceValue, (value) => {
      this.valueChanges.emit(value);
      return new ValueChangeEvent(value, this);
    });
    watch(
      () => this.status,
      (status) => {
        this.statusChanges.emit(status);
        return new StatusChangeEvent(status, this);
      },
    );
    watch(
      () => this.touched,
      (touched) => {
        if (touched !== this.synced.touched) {
          this.syncParent('touched');
        }
        return new TouchedChangeEvent(touched, this);
      },
    );
    watch(
      () => this.dirty,
      (dirty) => {
        if (dirty !== this.synced.dirty) {
          this.syncParent('dirty');
        }
        return new PristineChangeEvent(!dirty, this);
      },
    );
  }

  override get parent(): FormGroup | FormArray | null {
    const event = this.effectEvent;
    if (!event) {
      return super.parent;
    }

    this.effectEvent = undefined;
    const state = event instanceof PristineChangeEvent ? 'dirty' : 'touched';
    if (this[state] !== this.synced[state]) {
      this.syncParent(state);
    }

    return null;
  }

  // Angular 22.3 rejects delayed updates on a SignalFormControl's parent. Formly handles them below.
  override setParent(parent: FormGroup | FormArray | null): void {
    AbstractControl.prototype.setParent.call(this, parent);
  }

  // The forms directives read `updateOn` to decide when a typed value reaches the control.
  override get updateOn(): UpdateOn {
    return this.updateStrategy ?? this.parent?.updateOn ?? 'change';
  }

  // Called by FormGroupDirective on submit; same steps as FormControl, which SignalFormControl skips.
  _syncPendingControls(): boolean {
    const pending = this as unknown as PendingState;
    if (this.updateOn !== 'submit') {
      return false;
    }
    if (pending._pendingDirty) {
      this.markAsDirty();
    }
    if (pending._pendingTouched) {
      this.markAsTouched();
    }
    if (!pending._pendingChange) {
      return false;
    }
    this.setValue(pending._pendingValue, { onlySelf: true, emitModelToViewChange: false });

    return true;
  }

  // Reactive Forms expects synchronous callbacks. Registering with the base effect would notify twice.
  override registerOnDisabledChange(fn: (disabled: boolean) => void): void {
    this.disabledChanges.add(fn);
  }

  _unregisterOnDisabledChange(fn: (disabled: boolean) => void): void {
    this.disabledChanges.delete(fn);
  }

  override disable(opts?: EventOptions): void {
    this.setDisabled(true, opts);
  }

  override enable(opts?: EventOptions): void {
    this.setDisabled(false, opts);
  }

  private setDisabled(disabled: boolean, opts?: EventOptions): void {
    untracked(() => {
      this.disabledState.set(disabled);
      this.resetValidation();
      if (opts?.emitEvent !== false) {
        this.emitValue(this.value);
      }
      this.emitValidationRun(opts);
      this.updateParent(opts);
      // Disabling a signal field masks dirty and touched. Honor onlySelf before the effects run.
      if (this.dirty || this.synced.dirty) {
        this.syncParent('dirty', opts);
      }
      this.syncParent('touched', opts);
      this.disabledChanges.forEach((fn) => fn(disabled));
    });
  }

  private resetValidation(): void {
    this.manualErrors.set(undefined);
    this.revalidate.update((count) => count + 1);
  }

  // The status effect only runs when the status changes; a FormControl emits it after every validation run.
  private emitValidationRun(opts?: EventOptions): void {
    if (opts?.emitEvent !== false) {
      this.lastStatus = this.status;
      this.statusEmitPending = false;
      this.emitStatus(this.status);
    }
  }

  // The status effect emits this control's status unless `emitEvent: false`; the parent is updated here.
  private updateParent(opts?: EventOptions, sourceControl?: AbstractControl): void {
    this.trackStatusOptions(opts);
    if (!opts?.onlySelf) {
      this.parent?.updateValueAndValidity({ emitEvent: opts?.emitEvent, sourceControl } as EventOptions);
    }
  }

  // When it is unclear whether a status should be emitted, it is emitted.
  private trackStatusOptions(opts?: EventOptions): void {
    if (this.valueEmitDepth > 0) {
      return;
    }

    this.parentSyncedStatus = this.status;
    if (opts?.emitEvent !== false) {
      this.statusEmitPending = this.status !== this.lastStatus;
    } else if (!this.statusEmitPending) {
      this.lastStatus = this.status;
    }
  }

  override markAsDirty(opts?: EventOptions): void {
    super.markAsDirty(opts);
    this.synced.dirty = true;
  }

  override markAsTouched(opts?: EventOptions): void {
    super.markAsTouched(opts);
    this.synced.touched = true;
  }

  // SignalFormControl calls markAsPristine() and markAsUntouched() on the parent, which resets the siblings.
  override markAsPristine(opts?: EventOptions): void {
    super.markAsPristine({ onlySelf: true });
    (this as unknown as PendingState)._pendingDirty = false;
    this.syncParent('dirty', opts);
  }

  override markAsUntouched(opts?: EventOptions): void {
    super.markAsUntouched({ onlySelf: true });
    (this as unknown as PendingState)._pendingTouched = false;
    this.syncParent('touched', opts);
  }

  private syncParent(state: 'dirty' | 'touched', opts: EventOptions = {}): void {
    this.synced[state] = this[state];
    if (opts.onlySelf) {
      return;
    }

    const update = state === 'dirty' ? '_updatePristine' : '_updateTouched';
    (this.parent as unknown as ParentInternals | null)?.[update](opts, this);
  }

  // As on a FormControl, a programmatic value replaces the typed value that waits for blur or submit.
  override setValue(value: unknown, options?: ValueOptions): void {
    // Keep validation and parent state out of the calling effect's dependencies.
    untracked(() => {
      (this as unknown as PendingState)._pendingValue = value;
      // Setting an array or object that was mutated in place does not notify the signal.
      this.resetValidation();
      super.setValue(value, { ...options, onlySelf: true });
      this.handledValue = value;
      if (options?.emitEvent !== false) {
        this.emitValue(value);
      }
      this.emitValidationRun(options);
      this.updateParent(options, this);
    });
  }

  override patchValue(value: unknown, options?: ValueOptions): void {
    this.setValue(value, options);
  }

  override setValidators(validators: ValidatorFn | ValidatorFn[] | null): void {
    // AbstractControl stores them and exposes the composed function as `validator`.
    AbstractControl.prototype.setValidators.call(this, validators);
  }

  // AbstractControl implements these on top of setValidators(), which this control forwards.
  override addValidators(validators: ValidatorFn | ValidatorFn[]): void {
    AbstractControl.prototype.addValidators.call(this, validators);
  }

  override removeValidators(validators: ValidatorFn | ValidatorFn[]): void {
    AbstractControl.prototype.removeValidators.call(this, validators);
  }

  override clearValidators(): void {
    this.setValidators(null);
  }

  override addAsyncValidators(validators: AsyncValidatorFn | AsyncValidatorFn[]): void {
    this.setAsyncValidators(validators);
  }

  override removeAsyncValidators(_validators: AsyncValidatorFn | AsyncValidatorFn[]): void {}

  override clearAsyncValidators(): void {}

  override setAsyncValidators(validators: AsyncValidatorFn | AsyncValidatorFn[] | null): void {
    if (validators && (!Array.isArray(validators) || validators.length)) {
      throw new Error('[Formly Error] Async validators are not supported on a signal form control.');
    }
  }

  override setErrors(errors: ValidationErrors | null, opts?: { emitEvent?: boolean }): void {
    // Tracking the status in a calling effect would restore a stale error after the next edit.
    untracked(() => {
      this.manualErrors.set(errors);
      this.emitValidationRun(opts);
      this.trackStatusOptions(opts);
      (this.parent as unknown as ParentInternals | null)?._updateControlsErrors(opts?.emitEvent !== false, this);
    });
  }

  override updateValueAndValidity(opts?: EventOptions): void {
    this.resetValidation();
    this.emitValidationRun(opts);
    this.updateParent(opts, this);
  }

  // SignalFormControl rejects the `{ value, disabled }` form, which Formly uses when hiding a field.
  override reset(value?: unknown, options?: ValueOptions & { overwriteDefaultValue?: boolean }): void {
    const state = isFormControlState(value) ? value : undefined;
    if (state) {
      this.setDisabled(state.disabled, { onlySelf: true, emitEvent: false });
    }

    const next = state ? state.value : value === undefined ? this.defaultValue : value;
    // A value passed to the field-tree reset notifies the parent without respecting control options.
    this.fieldTree().reset();
    this.markAsPristine(options);
    this.markAsUntouched(options);
    this.setValue(next, options);

    if (options?.overwriteDefaultValue) {
      this.defaultValue = this.value;
    }
    (this as unknown as PendingState)._pendingChange = false;
    if (options?.emitEvent !== false) {
      untracked(() => (this as unknown as { _events: Subject<FormResetEvent> })._events.next(new FormResetEvent(this)));
    }
  }
}

// Same check as Angular's internal `isFormControlState`.
function isFormControlState(value: unknown): value is FormControlState<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.keys(value).length === 2 &&
    'value' in value &&
    'disabled' in value
  );
}

// CompatValidationError round-trips: `control.errors` returns the original `{ [kind]: context }`.
function toSignalErrors(
  errors: ValidationErrors | null,
  control: AbstractControl,
): ValidationError.WithoutFieldTree[] | undefined {
  if (!errors) {
    return undefined;
  }

  // The class declares `fieldTree`, but it is only assigned by Signal Forms after the rule returns.
  return Object.entries(errors).map(
    ([kind, context]: [string, unknown]) => new CompatValidationError({ kind, context, control }),
  ) as unknown as ValidationError.WithoutFieldTree[];
}
