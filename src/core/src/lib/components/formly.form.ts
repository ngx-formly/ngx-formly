import {
  Component,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  DoCheck,
  OnChanges,
  Input,
  SimpleChanges,
  EventEmitter,
  Output,
  OnDestroy,
  NgZone,
  ContentChildren,
  QueryList,
  DestroyRef,
  PendingTasks,
  inject,
  Injector,
  WritableSignal,
  EffectRef,
  untracked,
  effect,
  ErrorHandler,
  signal,
  isWritableSignal,
} from '@angular/core';
import { AbstractControl, UntypedFormGroup, UntypedFormArray } from '@angular/forms';
import { FormlyFieldConfig, FormlyFormOptions, FormlyFieldConfigCache, FormlyValueChangeEvent } from '../models';
import { FormlyFormBuilder } from '../services/formly.builder';
import { FormlyConfig } from '../services/formly.config';
import { clone, defineHiddenProp, hasKey, isEqualValue, isNoopNgZone, isSignalRequired, observeDeep } from '../utils';
import { switchMap, filter, take, tap } from 'rxjs/operators';
import { clearControl, refreshRemovedControls } from '../extensions/field-form/utils';
import { FormlyFieldTemplates, FormlyTemplate, LegacyFormlyTemplate } from './formly.template';
import { of, Subscription } from 'rxjs';
import { FormlyField } from './formly.field';
import { FORMLY_WEB_MCP } from '../web-mcp-loader';

/**
 * The `<form-form>` component is the main container of the form,
 * which takes care of managing the form state
 * and delegates the rendering of each field to `<formly-field>` component.
 */
@Component({
  selector: 'formly-form',
  template: '@if (!initializing()) {<formly-field [field]="field"></formly-field>}',
  providers: [FormlyFormBuilder, FormlyFieldTemplates],
  standalone: true,
  imports: [FormlyField],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormlyForm implements DoCheck, OnChanges, OnDestroy {
  /** The form instance which allow to track model value and validation status. */
  @Input()
  set form(form: UntypedFormGroup | UntypedFormArray) {
    this.field.form = form;
  }
  get form(): UntypedFormGroup | UntypedFormArray {
    return this.field.form;
  }

  /**
   * The model to be represented by the form.
   * The form sets a `WritableSignal` to a copy of the model after each change.
   */
  @Input()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- The public form model accepts consumer-defined values and writable signals of those values.
  set model(model: any) {
    this.modelSignalEffect?.destroy();
    this.modelSignal = undefined;
    if (isWritableSignal(model)) {
      this.bindModelSignal(model);
      return;
    }
    if (this.config.extras.immutable && this._modelChangeValue === model) {
      return;
    }

    this.setField({ model });
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- The public form model accepts consumer-defined values and writable signals of those values.
  get model(): any {
    return this.field.model;
  }

  /** The field configurations for building the form. */
  @Input()
  set fields(fieldGroup: FormlyFieldConfig[]) {
    this.setField({ fieldGroup });
  }
  get fields(): FormlyFieldConfig[] {
    return this.field.fieldGroup;
  }

  /** Options for the form. */
  @Input()
  set options(options: FormlyFormOptions) {
    this.field.options?._afterBuild?.delete(this.afterBuild);
    this.setField({ options });
  }
  get options(): FormlyFormOptions {
    return this.field.options;
  }

  /** Event that is emitted when the model value is changed */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- The public form model accepts consumer-defined values and writable signals of those values.
  @Output() modelChange = new EventEmitter<any>();
  /** Emits a build event asynchronously when the fields or form input changes. */
  @Output() fieldChange = new EventEmitter<FormlyValueChangeEvent>();
  @ContentChildren(FormlyTemplate) set templates(templates: QueryList<FormlyTemplate>) {
    this.fieldTemplates.templates = templates;
  }

  field: FormlyFieldConfigCache = { type: 'formly-group' };
  private readonly _initializing = signal(false);
  /**
   * Whether the form waits for the components of its fields before it is first displayed.
   * It stays `false` when no field uses a type or wrapper that still has to be loaded.
   */
  readonly initializing = this._initializing.asReadonly();
  private waiting = false;
  private loadId = 0;
  private invalidatedForm?: AbstractControl;
  // Every form component adds its own validator, because several of them can share a form.
  private readonly loadingValidator = () => ({ formlyLoading: true });
  private clearedControls: ReturnType<typeof clearControl> = new Map();
  private emitBuildEvent = false;
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  private readonly errorHandler = inject(ErrorHandler);
  private readonly destroyRef = inject(DestroyRef);
  private readonly pendingTasks = inject(PendingTasks);
  private readonly injector = inject(Injector);
  private readonly webMcpLoader = inject(FORMLY_WEB_MCP, { optional: true });
  private webMcp?: { refresh(): void; destroy(): void };
  private webMcpLoading = false;
  private _modelChangeValue: unknown = {};
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- The public form model accepts consumer-defined values and writable signals of those values.
  private modelSignal?: WritableSignal<any>;
  private modelSignalValue: unknown;
  private modelSignalEffect?: EffectRef;
  private valueChangesUnsubscribe = () => {};
  private readonly afterBuild = () => {
    if (this.modelSignal) {
      this.syncModelSignal(this.modelSignal);
    }
    this.checkPendingFields();
    this.checkWebMcp();
  };

  constructor(
    private builder: FormlyFormBuilder,
    private config: FormlyConfig,
    private ngZone: NgZone,
    protected fieldTemplates: FormlyFieldTemplates,
  ) {
    this.builder.onLoad = () => {
      this.checkPendingFields();
      this.changeDetectorRef.markForCheck();
    };
  }

  ngDoCheck() {
    if (this.initializing()) {
      return;
    }
    if (this.config.extras.checkExpressionOn === 'changeDetectionCheck') {
      this.checkExpressionChange();
    }
    this.checkWebMcp();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.fields) {
      if (this.form) {
        clearControl(this.form, this.clearedControls);
      }
      this.builder.resetPending();
    }
    this.emitBuildEvent ||= !!(changes.fields || changes.form);

    if (
      changes.fields ||
      changes.form ||
      (changes.options && this.webMcp) ||
      (changes.model && this._modelChangeValue !== changes.model.currentValue)
    ) {
      this.build();
    }
    this.notifyBuild();
  }

  ngOnDestroy() {
    this.webMcp?.destroy();
    this.valueChangesUnsubscribe();
    this.loadId++;
    this.setFormLoading(false);
    this.config.clearRefs();
    this.field.options?._afterBuild?.delete(this.afterBuild);
  }

  private checkExpressionChange() {
    this.field.options.checkExpressions?.(this.field);
  }

  private valueChanges() {
    this.valueChangesUnsubscribe();

    let formEvents: Subscription | null = null;
    if (isSignalRequired()) {
      let submitted = this.options?.parentForm?.submitted;
      formEvents = this.form.events.subscribe(() => {
        if (submitted !== this.options?.parentForm?.submitted) {
          this.options.detectChanges(this.field);
          submitted = this.options?.parentForm?.submitted;
        }
      });
    }

    const fieldChangesDetection: (() => void)[] = [
      observeDeep(this.field.options, ['formState'], () => this.field.options.detectChanges(this.field)),
    ];
    const valueChanges = this.field.options.fieldChanges
      .pipe(
        filter(({ field, type }) => hasKey(field) && type === 'valueChanges'),
        // keep the signal current for expressions and host code that run before the zone is stable
        tap(() => {
          if (this.modelSignal) {
            this.syncModelSignal(this.modelSignal);
          }
        }),
        switchMap(() => (isNoopNgZone(this.ngZone) ? of(null) : this.ngZone.onStable.asObservable().pipe(take(1)))),
      )
      .subscribe(() =>
        this.ngZone.runGuarded(() => {
          // runGuarded is used to keep in sync the expression changes
          // https://github.com/ngx-formly/ngx-formly/issues/2095
          this.checkExpressionChange();
          this._modelChangeValue = clone(this.model);
          if (this.modelSignal) {
            this.syncModelSignal(this.modelSignal, this._modelChangeValue);
          }
          this.modelChange.emit(this._modelChangeValue);
        }),
      );

    return () => {
      fieldChangesDetection.forEach((fnc) => fnc());
      formEvents?.unsubscribe();
      valueChanges.unsubscribe();
    };
  }

  private setField(field: FormlyFieldConfigCache) {
    if (this.config.extras.immutable) {
      this.field = { ...this.field, ...clone(field) };
    } else {
      Object.keys(field).forEach(
        (p) => ((this.field as Record<string, unknown>)[p] = (field as Record<string, unknown>)[p]),
      );
    }
  }

  private build() {
    this.valueChangesUnsubscribe();
    const options = (this.field.options ??= {});
    if (!options._afterBuild) {
      defineHiddenProp(options, '_afterBuild', new Set());
    }
    options._afterBuild.add(this.afterBuild);

    const loadId = ++this.loadId;
    const load = this.builder.initialized ? null : this.builder.loadFields(this.field);
    if (load) {
      this.waitFor(load, loadId);
      return;
    }
    this.waiting = false;

    this.builder.root = this.field;
    this.builder.build(this.field);
    this.valueChangesUnsubscribe = this.valueChanges();
    if (this.clearedControls.size) {
      refreshRemovedControls(this.form.root, this.clearedControls);
      this.clearedControls = new Map();
    }
  }

  private waitFor(load: Promise<void>, loadId: number) {
    this.waiting = true;
    this._initializing.set(true);
    this.setFormLoading(true);
    // The tools describe the fields of the previous build.
    this.webMcp?.destroy();
    this.webMcp = undefined;

    void this.pendingTasks.run(async () => {
      await load;
      if (loadId !== this.loadId) {
        return;
      }

      try {
        this.build();
        this.notifyBuild();
        this.changeDetectorRef.markForCheck();
      } catch (error) {
        this.errorHandler.handleError(error);
      }
    });
  }

  /** Updates the form after a build or a load, either of which can change the fields that wait for a component. */
  private checkPendingFields() {
    if (this.waiting) {
      // Another form with the same options was built.
      return;
    }
    if (!this.builder.initialized) {
      // The first build can reveal more types: display the form once these are loaded too.
      this.builder.initialized = !this.builder.isLoading;
      this._initializing.set(!this.builder.initialized);
      this.notifyBuild();
    }
    this.setFormLoading(this.builder.hasPendingFields);
  }

  private setFormLoading(loading: boolean) {
    const form = loading ? this.form : undefined;
    if (this.invalidatedForm === form) {
      return;
    }

    const previous = this.invalidatedForm;
    this.invalidatedForm = form;
    if (previous) {
      previous.removeValidators(this.loadingValidator);
      if (previous.asyncValidator) {
        previous.updateValueAndValidity();
      } else if (!previous.validator?.(previous)?.formlyLoading) {
        const { formlyLoading: _, ...errors } = previous.errors ?? {};
        previous.setErrors(Object.keys(errors).length ? errors : null);
      }
    }
    if (form) {
      const { errors } = form;
      form.addValidators(this.loadingValidator);
      if (form.asyncValidator) {
        // Stop a running check, whose result would replace the error.
        form.updateValueAndValidity({ emitEvent: false });
      }
      form.setErrors({ ...errors, ...form.errors, ...this.loadingValidator() });
    }
  }

  private notifyBuild() {
    if (!this.emitBuildEvent || this.initializing()) {
      return;
    }

    this.emitBuildEvent = false;
    this.pendingTasks.run(async () => {
      await Promise.resolve();
      if (!this.destroyRef.destroyed) {
        this.fieldChange.emit({ field: this.field, type: 'build', value: this.form });
      }
    });
  }

  private checkWebMcp() {
    if (!this.webMcpLoader || this.waiting || this.destroyRef.destroyed || !this.options?.fieldChanges) return;
    if (this.webMcp) {
      this.webMcp.refresh();
      return;
    }
    if (this.webMcpLoading || !this.webMcpLoader.canLoad(this.field, !!this.config.extras.webMcp)) return;
    this.webMcpLoading = true;
    this.ngZone.runOutsideAngular(() => {
      void this.webMcpLoader
        .load()
        .then(({ createWebMcp }) => {
          this.webMcpLoading = false;
          if (
            !this.waiting &&
            !this.destroyRef.destroyed &&
            this.webMcpLoader.canLoad(this.field, !!this.config.extras.webMcp)
          ) {
            this.webMcp = createWebMcp(() => this.field, this.config, this.ngZone);
          }
        })
        .catch(() => console.error('Formly could not load WebMCP support.'));
    });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- The public form model accepts consumer-defined values and writable signals of those values.
  private bindModelSignal(model: WritableSignal<any>) {
    this.modelSignal = model;
    this.modelSignalValue = model();
    this.useSignalValue(this.modelSignalValue);
    this.modelSignalEffect = effect(
      () => {
        const value = model();
        if (value === this.modelSignalValue) {
          return;
        }
        this.modelSignalValue = value;
        untracked(() => {
          this.useSignalValue(value);
          this.build();
        });
      },
      { injector: this.injector },
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- The public form model accepts consumer-defined values and writable signals of those values.
  private syncModelSignal(modelSignal: WritableSignal<any>, copy?: unknown) {
    const current = untracked(modelSignal);

    if (current !== this.modelSignalValue || isEqualValue(this.model, current ?? {})) {
      return;
    }

    modelSignal.set(copy ?? clone(this.model));
    // a signal with a custom `equal` can keep its previous value
    this.modelSignalValue = untracked(modelSignal);
  }

  // Formly mutates the root model, so bind a copy and leave the host's object untouched.
  private useSignalValue(model: unknown) {
    this.setField({ model: this.config.extras.immutable ? model : clone(model) });
  }
}

@Component({
  selector: 'formly-form',
  template: '@if (!initializing()) {<formly-field [field]="field"></formly-field>}',
  providers: [FormlyFormBuilder, FormlyFieldTemplates],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class LegacyFormlyForm extends FormlyForm {
  @ContentChildren(LegacyFormlyTemplate) override set templates(templates: QueryList<FormlyTemplate>) {
    this.fieldTemplates.templates = templates;
  }
}
