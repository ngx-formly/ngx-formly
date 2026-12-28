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
  Signal,
  untracked,
  effect,
  isWritableSignal,
} from '@angular/core';
import { UntypedFormGroup, UntypedFormArray } from '@angular/forms';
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
  /**
   * Whether the form waits for the components of its fields before it is first displayed.
   * It stays `false` when no field uses a type or wrapper that still has to be loaded.
   */
  readonly initializing: Signal<boolean>;
  /** The controls still belong to the previous fields. */
  private hasPreviousFields = false;
  private emitBuildEvent = false;
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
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
    this.updateLoading();
    this.checkWebMcp();
  };

  constructor(
    private builder: FormlyFormBuilder,
    private config: FormlyConfig,
    private ngZone: NgZone,
    protected fieldTemplates: FormlyFieldTemplates,
  ) {
    this.initializing = this.builder.loader.initializing;
    this.builder.loader.onLoad = () => {
      this.updateLoading();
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
    if (this.builder.loader.visibilityChanged) {
      this.builder.loader.updateFormLater();
    }
    this.checkWebMcp();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes.fields) {
      this.hasPreviousFields = true;
      this.builder.loader.reset();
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

    if (this.builder.loader.loadForm(this.field, () => this.buildLoadedForm())) {
      // The tools describe the fields of the previous build.
      this.webMcp?.destroy();
      this.webMcp = undefined;
      return;
    }

    const disabled = this.builder.loader.formState.isDisabledDuringLoad(this.form);
    // The application can use the previous controls until the new fields are built.
    const cleared = this.hasPreviousFields && this.form ? clearControl(this.form) : undefined;
    this.hasPreviousFields = false;
    this.builder.build(this.field);
    this.valueChangesUnsubscribe = this.valueChanges();
    if (cleared?.size) {
      refreshRemovedControls(this.form.root, cleared);
    }
    if (disabled) {
      this.builder.loader.formState.disableForm(this.form);
    }
    const change = this.builder.loader.formState.takeLastChange();
    if (change) {
      this.options.fieldChanges.next(change);
    }
  }

  private buildLoadedForm() {
    this.build();
    this.notifyBuild();
    this.changeDetectorRef.markForCheck();
  }

  private updateLoading() {
    this.builder.loader.updateForm();
    this.notifyBuild();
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
    if (
      !this.webMcpLoader ||
      this.builder.loader.waitingToBuild ||
      this.destroyRef.destroyed ||
      !this.options?.fieldChanges
    )
      return;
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
            !this.builder.loader.waitingToBuild &&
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
