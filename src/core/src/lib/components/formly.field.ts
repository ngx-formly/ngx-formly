import {
  ChangeDetectorRef,
  Component,
  inject,
  Input,
  ViewContainerRef,
  ViewChild,
  ComponentRef,
  SimpleChanges,
  DoCheck,
  OnInit,
  OnChanges,
  OnDestroy,
  AfterContentChecked,
  AfterContentInit,
  AfterViewChecked,
  AfterViewInit,
  Renderer2,
  ElementRef,
  EmbeddedViewRef,
  Optional,
  Injector,
} from '@angular/core';
import { isLeafControl } from '../extensions/field-form/utils';
import { FormlyConfig } from '../services/formly.config';
import { loadRenderedField } from '../services/field-loader';
import { FormlyFieldConfig, FormlyFieldConfigCache, FormlyHookConfig } from '../models';
import {
  defineHiddenProp,
  observe,
  observeDeep,
  getFieldValue,
  assignFieldValue,
  isObject,
  markFieldForCheck,
  hasKey,
  isSignalRequired,
} from '../utils';
import { FieldWrapper } from '../templates/field.wrapper';
import { FieldType } from '../templates/field.type';
import { Subscription, Unsubscribable, isObservable } from 'rxjs';
import { debounceTime, distinctUntilChanged, filter, map, skip, startWith } from 'rxjs/operators';
import { FormlyFieldTemplates } from './formly.template';

/**
 * The `<formly-field>` component is used to render the UI widget (layout + type) of a given `field`.
 */
@Component({
  selector: 'formly-field',
  template: '<ng-template #container></ng-template>',
  styleUrls: ['./formly.field.scss'],
  standalone: true,
})
export class FormlyField
  implements
    DoCheck,
    OnInit,
    OnChanges,
    AfterContentInit,
    AfterContentChecked,
    AfterViewInit,
    AfterViewChecked,
    OnDestroy
{
  /** The field config. */
  @Input() field: FormlyFieldConfig;
  @ViewChild('container', { read: ViewContainerRef, static: true }) viewContainerRef!: ViewContainerRef;

  private hostObservers: Unsubscribable[] = [];
  private componentRefs: (ComponentRef<FieldType> | EmbeddedViewRef<FieldType>)[] = [];
  private hooksObservers: (() => void)[] = [];
  private detectFieldBuild = false;
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  private pendingHooks: [name: keyof FormlyHookConfig, changes?: SimpleChanges][] = [];

  private get containerRef() {
    return this.config.extras.renderFormlyFieldElement ? this.viewContainerRef : this.hostContainerRef;
  }

  private get elementRef() {
    if (this.config.extras.renderFormlyFieldElement) {
      return this._elementRef;
    }
    if (this.componentRefs?.[0] instanceof ComponentRef) {
      return this.componentRefs[0].location;
    }

    return null;
  }

  valueChangesUnsubscribe = () => {};

  constructor(
    private config: FormlyConfig,
    private renderer: Renderer2,
    private _elementRef: ElementRef,
    private hostContainerRef: ViewContainerRef,
    private injector: Injector,
    @Optional() private form: FormlyFieldTemplates,
  ) {}

  ngAfterContentInit() {
    this.triggerHook('afterContentInit');
  }

  ngAfterContentChecked() {
    if (!this.detectFieldBuild) {
      this.runPendingHooks(['afterContentInit']);
    }
  }

  ngAfterViewInit() {
    this.triggerHook('afterViewInit');
  }

  ngAfterViewChecked() {
    if (!this.detectFieldBuild) {
      this.runPendingHooks(['afterContentInit', 'afterViewInit']);
    }
  }

  ngDoCheck() {
    this.runPendingHooks(['onChanges', 'onInit']);
    if (this.detectFieldBuild && this.field && this.field.options) {
      this.render();
    }
  }

  ngOnInit() {
    this.triggerHook('onInit');
  }

  ngOnChanges(changes: SimpleChanges) {
    this.triggerHook('onChanges', changes);
  }

  ngOnDestroy() {
    const initialized = !this.pendingHooks.some(([name]) => name === 'onInit');
    this.pendingHooks = [];
    this.resetRefs(this.field);
    this.hostObservers.forEach((hostObserver) => hostObserver.unsubscribe());
    this.hooksObservers.forEach((unsubscribe) => unsubscribe());
    this.valueChangesUnsubscribe();
    if (initialized) {
      this.field?.hooks?.onDestroy?.(this.field);
    }
  }

  private renderField(
    containerRef: ViewContainerRef,
    f: FormlyFieldConfigCache,
    wrappers: FormlyFieldConfig['wrappers'] = [],
  ) {
    if (this.containerRef === containerRef) {
      this.resetRefs(this.field);
      this.containerRef.clear();
      wrappers = this.field?.wrappers;
    }

    if (wrappers?.length > 0) {
      const [wrapper, ...wps] = wrappers;
      const { component } = this.config.getWrapper(wrapper);

      const ref = containerRef.createComponent<FieldWrapper>(component);
      this.attachComponentRef(ref, f);
      observe<ViewContainerRef & { _lContainer: unknown }>(
        ref.instance,
        ['fieldComponent'],
        ({ currentValue, previousValue, firstChange }) => {
          if (currentValue) {
            if (previousValue && previousValue._lContainer === currentValue._lContainer) {
              return;
            }

            const viewRef = previousValue ? previousValue.detach() : null;
            if (viewRef && !viewRef.destroyed) {
              currentValue.insert(viewRef);
            } else {
              this.renderField(currentValue, f, wps);
            }

            if (!firstChange) {
              ref.changeDetectorRef.detectChanges();
            }
          }
        },
      );
    } else if (f?.type) {
      const inlineType = this.form?.templates?.find((ref) => ref.name === f.type);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Component instances and inline-template contexts have different runtime shapes.
      let ref: ComponentRef<any> | EmbeddedViewRef<any>;
      if (inlineType) {
        ref = containerRef.createEmbeddedView(
          inlineType.ref,
          { $implicit: f },
          { injector: this.createFieldInjector() },
        );
      } else {
        const { component } = this.config.getType(f.type, true);
        ref = containerRef.createComponent(component);
      }
      this.attachComponentRef(ref, f);
    }
  }

  private get isPending() {
    return !!(this.field as FormlyFieldConfigCache)?._pending;
  }

  /** A load marks the form for check, but not an OnPush component that displays the field. */
  private checkOnceLoaded() {
    if (this.isPending) {
      defineHiddenProp(this.field, '_onLoaded', () => this.changeDetectorRef.markForCheck());
    }
  }

  /** Runs the postponed hooks with one of these names. */
  private runPendingHooks(names: (keyof FormlyHookConfig)[]) {
    if (!this.pendingHooks.length || this.isPending) {
      return;
    }

    const hooks = this.pendingHooks.filter(([name]) => names.includes(name));
    this.pendingHooks = this.pendingHooks.filter(([name]) => !names.includes(name));
    hooks.forEach(([name, changes]) => this.runHook(name, changes));
  }

  private triggerHook(name: keyof FormlyHookConfig, changes?: SimpleChanges) {
    if (this.isPending) {
      // The field is not built, so its hooks and value changes start when its component is loaded.
      this.pendingHooks.push([name, changes]);
      this.checkOnceLoaded();
      if (name === 'onChanges' && changes.field && !changes.field.firstChange) {
        this.valueChangesUnsubscribe();
        this.hostObservers.forEach((hostObserver) => hostObserver.unsubscribe());
        this.containerRef.clear();
      }
      return;
    }
    this.runPendingHooks(['onChanges', 'onInit']);
    this.runHook(name, changes);
  }

  private runHook(name: keyof FormlyHookConfig, changes?: SimpleChanges) {
    if (name === 'onInit' || (name === 'onChanges' && changes.field && !changes.field.firstChange)) {
      this.valueChangesUnsubscribe();
      this.valueChangesUnsubscribe = this.fieldChanges(this.field);
    }

    if (this.field?.hooks?.[name]) {
      if (!changes || changes.field) {
        const r = this.field.hooks[name](this.field);
        if (isObservable(r) && ['onInit', 'afterContentInit', 'afterViewInit'].indexOf(name) !== -1) {
          const sub = r.subscribe();
          this.hooksObservers.push(() => sub.unsubscribe());
        }
      }
    }

    if (name === 'onChanges' && changes.field) {
      this.resetRefs(changes.field.previousValue);
      this.render();
    }
  }

  attachLocalField(field?: FormlyFieldConfigCache, previousField?: FormlyFieldConfigCache) {
    const currentField = this.field as FormlyFieldConfigCache;
    if (!currentField) {
      return;
    }

    const localFields = (currentField._localFields || []).filter((f) => f !== field && f !== previousField);

    if (field && field !== currentField) {
      localFields.push(field);
    }

    if (currentField._localFields) {
      currentField._localFields = localFields;
    } else if (localFields.length > 0) {
      defineHiddenProp(currentField, '_localFields', localFields);
    }
  }

  private createFieldInjector() {
    return Injector.create({
      providers: [{ provide: FormlyField, useValue: this }],
      parent: this.injector,
    });
  }

  private attachComponentRef<T extends FieldType>(
    ref: ComponentRef<T> | EmbeddedViewRef<T>,
    field: FormlyFieldConfigCache,
  ) {
    this.componentRefs.push(ref);
    field._componentRefs.push(ref);
    if (ref instanceof ComponentRef) {
      Object.assign(ref.instance, { field });
    }
  }

  private render() {
    if (!this.field) {
      return;
    }

    // require Formly build
    if (!this.field.options || this.isPending || (!this.field.hide && loadRenderedField(this.field))) {
      this.detectFieldBuild = true;
      this.checkOnceLoaded();

      return;
    }

    this.detectFieldBuild = false;
    this.hostObservers.forEach((hostObserver) => hostObserver.unsubscribe());
    this.hostObservers = [
      observe<boolean>(this.field, ['hide'], ({ firstChange, currentValue }) => {
        const containerRef = this.containerRef;
        if (this.config.extras.lazyRender === false) {
          if (firstChange) {
            this.renderField(containerRef, this.field);
          }
          if (!firstChange || (firstChange && currentValue)) {
            if (this.elementRef) {
              this.renderer.setStyle(this.elementRef.nativeElement, 'display', currentValue ? 'none' : '');
            }
          }
        } else {
          if (currentValue) {
            containerRef.clear();
            if (this.field.className) {
              this.renderer.removeAttribute(this.elementRef.nativeElement, 'class');
            }
          } else {
            if (!firstChange && loadRenderedField(this.field)) {
              this.render();
              return;
            }
            this.renderField(containerRef, this.field);
            if (this.field.className) {
              this.renderer.setAttribute(this.elementRef.nativeElement, 'class', this.field.className);
            }
          }
        }

        if (!firstChange) {
          this.field.options.detectChanges(this.field);
        }
      }),
      observe<string>(this.field, ['className'], ({ firstChange, currentValue }) => {
        if (
          (!firstChange || (firstChange && currentValue)) &&
          (!this.config.extras.lazyRender || this.field.hide !== true)
        ) {
          if (this.elementRef) {
            this.renderer.setAttribute(this.elementRef.nativeElement, 'class', currentValue);
          }
        }
      }),
    ];

    if (!isSignalRequired()) {
      ['touched', 'pristine', 'status'].forEach((prop) =>
        this.hostObservers.push(
          observe<string>(
            this.field,
            ['formControl', prop],
            ({ firstChange }) => !firstChange && markFieldForCheck(this.field),
          ),
        ),
      );
    } else {
      let events: Subscription;
      this.hostObservers.push(
        observe<FormlyFieldConfig['formControl']>(this.field, ['formControl'], ({ currentValue }) => {
          events?.unsubscribe();
          events = currentValue?.events.subscribe(() => markFieldForCheck(this.field));
        }),
        new Subscription(() => events?.unsubscribe()),
      );
    }
  }

  private resetRefs(field: FormlyFieldConfigCache) {
    if (field) {
      if (field._localFields) {
        field._localFields = [];
      } else {
        defineHiddenProp(this.field, '_localFields', []);
      }

      if (field._componentRefs) {
        field._componentRefs = field._componentRefs.filter((ref) => this.componentRefs.indexOf(ref) === -1);
      } else {
        defineHiddenProp(this.field, '_componentRefs', []);
      }
    }

    this.componentRefs = [];
  }

  private fieldChanges(field: FormlyFieldConfigCache | undefined) {
    if (!field) {
      return () => {};
    }

    const propsObserver = observeDeep(field, ['props'], () => field.options.detectChanges(field));
    const subscribes = [
      () => {
        propsObserver();
      },
    ];

    for (const key of Object.keys(field._expressions || {})) {
      const expressionObserver = observe<FormlyFieldConfigCache['_expressions']['key']>(
        field,
        ['_expressions', key],
        ({ currentValue, previousValue }) => {
          if (previousValue?.subscription) {
            previousValue.subscription.unsubscribe();
            previousValue.subscription = null;
          }
          if (isObservable(currentValue.value$)) {
            currentValue.subscription = currentValue.value$.subscribe();
          }
        },
      );
      subscribes.push(() => {
        if (field._expressions[key]?.subscription) {
          field._expressions[key].subscription.unsubscribe();
        }
        expressionObserver.unsubscribe();
      });
    }

    for (const path of [['focus'], ['template'], ['fieldGroupClassName'], ['validation', 'show']]) {
      const fieldObserver = observe(
        field,
        path,
        ({ firstChange }) => !firstChange && field.options.detectChanges(field),
      );
      subscribes.push(() => fieldObserver.unsubscribe());
    }

    if (!field.fieldGroup) {
      let unsubscribe = () => {};
      const controlObserver = observe<FormlyFieldConfigCache['formControl']>(
        field,
        ['formControl'],
        ({ currentValue: control }) => {
          unsubscribe();
          unsubscribe = () => {};
          if (!control || field.fieldGroup) {
            return;
          }
          const independent = field.shareFormControl === false && hasKey(field);
          const subscribe = () => {
            let valueChanges = control.valueChanges.pipe(
              startWith(control.value),
              filter(() => !independent || !field._hide),
              map((value) => {
                field.parsers?.map(
                  (parserFn) =>
                    (value = (parserFn as (value: unknown, field: FormlyFieldConfig) => unknown)(value, field)),
                );
                if (!Object.is(value, control.value)) {
                  control.setValue(value, { emitEvent: !independent });
                }

                return value;
              }),
              distinctUntilChanged((x, y) => {
                if (x !== y || Array.isArray(x) || isObject(x)) {
                  return false;
                }

                return true;
              }),
              skip(independent ? 0 : 1),
            );

            if (!independent && control.value !== getFieldValue(field)) {
              valueChanges = valueChanges.pipe(startWith(control.value));
            }

            const { updateOn, debounce } = field.modelOptions;
            if ((!updateOn || updateOn === 'change') && debounce?.default > 0) {
              valueChanges = valueChanges.pipe(debounceTime(debounce.default));
            }

            if (independent) {
              valueChanges = valueChanges.pipe(
                filter((value) => value !== getFieldValue(field) || Array.isArray(value) || isObject(value)),
              );
            }

            return valueChanges.subscribe((value) => {
              // workaround for https://github.com/angular/angular/issues/13792
              if (control._fields?.length > 1 && isLeafControl(control)) {
                control.patchValue(value, { emitEvent: false, onlySelf: true });
              }

              if (hasKey(field)) {
                assignFieldValue(field, value);
              }
              field.options.fieldChanges.next({ value, field, type: 'valueChanges' });
            });
          };

          if (independent) {
            let sub: Subscription;
            const observer = observe<boolean>(field, ['_controlActive'], ({ currentValue }) => {
              sub?.unsubscribe();
              sub = new Subscription();
              if (currentValue) {
                sub.add(subscribe());
              }
            });
            unsubscribe = () => {
              observer.unsubscribe();
              sub?.unsubscribe();
            };
          } else {
            const sub = subscribe();
            unsubscribe = () => sub.unsubscribe();
          }
        },
      );
      subscribes.push(() => {
        controlObserver.unsubscribe();
        unsubscribe();
      });
    }

    let templateFieldsSubs: (() => void)[] = [];
    observe(field, ['_localFields'], ({ currentValue }) => {
      templateFieldsSubs.forEach((unsubscribe) => unsubscribe());
      templateFieldsSubs = (currentValue || []).map((f: FormlyFieldConfigCache) => this.fieldChanges(f));
    });

    return () => {
      subscribes.forEach((unsubscribe) => unsubscribe());
      templateFieldsSubs.forEach((unsubscribe) => unsubscribe());
    };
  }
}

@Component({
  selector: 'formly-field',
  template: '<ng-template #container></ng-template>',
  styleUrls: ['./formly.field.scss'],
  standalone: false,
})
export class LegacyFormlyField extends FormlyField {}
