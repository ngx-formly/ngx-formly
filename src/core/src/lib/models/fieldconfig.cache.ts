import { ComponentRef, DestroyRef, ElementRef, EmbeddedViewRef, Injector, ViewContainerRef } from '@angular/core';
import { AsyncValidatorFn, ValidatorFn, UntypedFormArray, UntypedFormGroup, AbstractControl } from '@angular/forms';
import { Observable, Subscription } from 'rxjs';
import { FieldType } from '../templates/field.type';
import { FormlyExtension } from './config';
import { FormlyFieldConfig, FormlyFormOptions } from './fieldconfig';
import type { FormlySignalControl } from '../signal-forms';

export interface FormlyFieldConfigCache extends FormlyFieldConfig {
  form?: UntypedFormGroup | UntypedFormArray;
  model?: FormlyFieldConfig['model'];
  formControl?: AbstractControl & {
    _fields?: FormlyFieldConfigCache[];
    _formlyValidator?: ValidatorFn;
    _formlyAsyncValidator?: AsyncValidatorFn;
    _childrenErrors?: { [id: string]: () => void };
  };
  parent?: FormlyFieldConfigCache;
  options?: FormlyFormOptionsCache;
  _controlActive?: boolean;
  _controlOwner?: DestroyRef;
  index?: number;
  _localFields?: FormlyFieldConfigCache[];
  _elementRefs?: ElementRef[];
  _expressions?: {
    [property: string]: {
      callback?: (ingoreCache: boolean) => boolean;
      paths?: string[];
      subscription?: Subscription | null;
      value$?: Observable<unknown>;
    };
  };
  _hide?: boolean;
  /** The field cannot be rendered yet because its type or a wrapper is not loaded. */
  _pending?: boolean;
  /** `formControl` only stands in for the control that is created once the component is loaded. */
  _placeholder?: boolean;
  /** The array row that is not built yet, whose control this field shares through a fixed path. */
  _waitingRow?: FormlyFieldConfigCache;
  /** Called when the component of a pending field is loaded, to display the field. */
  _onLoaded?: () => void;
  /** The field was cleared by the user, so a build after a load must not apply the default value again. */
  _keepEmpty?: boolean;
  _validators?: ValidatorFn[];
  _asyncValidators?: AsyncValidatorFn[];
  _componentRefs?: (ComponentRef<FieldType> | EmbeddedViewRef<FieldType>)[];
  _proxyInstance?: FormlyExtension;
  _keyPath?: {
    key: FormlyFieldConfig['key'];
    path: string[];
  };
}

export interface FormlyFormOptionsCache extends FormlyFormOptions {
  checkExpressions?: (field: FormlyFieldConfig, ingoreCache?: boolean) => void;
  _viewContainerRef?: ViewContainerRef;
  _injector?: Injector;
  _createSignalControl?: ((field: FormlyFieldConfigCache) => FormlySignalControl) | null;
  _hiddenFieldsForCheck?: { field: FormlyFieldConfigCache; default?: boolean; emitEvent?: boolean }[];
  _initialModel?: FormlyFieldConfig['model'];
  _formControlsForCheck?: Set<FormlyFieldConfigCache>;
  _detectChanges?: (field: FormlyFieldConfig) => void;
  _afterBuild?: Set<() => void>;
}
