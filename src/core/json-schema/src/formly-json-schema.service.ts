import { Injectable } from '@angular/core';
import { AbstractControl, UntypedFormArray, UntypedFormGroup } from '@angular/forms';
import {
  ɵclone as clone,
  FormlyFieldConfig,
  ɵgetFieldValue as getFieldValue,
  ɵhasKey as hasKey,
  ɵreverseDeepMerge as reverseDeepMerge,
} from '@ngx-formly/core';
import { JSONSchema7, JSONSchema7Definition } from 'json-schema';
import { tap } from 'rxjs/operators';

export interface FormlyJsonschemaOptions {
  /**
   * Leave required strings without a schema default undefined instead of defaulting to ''.
   * Defaults to false. Explicit schema defaults and other types are unaffected.
   */
  ignoreImplicitStringDefaults?: boolean;

  /**
   * Preserve required-ness of child fields inside optional objects, multischemas, and arrays
   * instead of marking them optional when the parent model is empty.
   * Defaults to false.
   */
  strictRequired?: boolean;

  /**
   * allows to intercept the mapping, taking the already mapped
   * formly field and the original JSONSchema source from which it
   * was mapped.
   */
  map?: (mappedField: FormlyFieldConfig, mapSource: JSONSchema7) => FormlyFieldConfig;
}

interface FormlyJSONSchema7 extends JSONSchema7 {
  widget?: { formlyConfig: FormlyFieldConfig };
  _ifCondition?: { property: string; value: JSONSchema7['const']; negate?: boolean };
}

// https://stackoverflow.com/a/27865285
function decimalPlaces(a: number) {
  if (!isFinite(a)) {
    return 0;
  }

  let e = 1,
    p = 0;
  while (Math.round(a * e) / e !== a) {
    e *= 10;
    p++;
  }

  return p;
}

function isEmpty(v: unknown) {
  return v === '' || v == null;
}

function isObject(v: unknown) {
  return v != null && typeof v === 'object' && !Array.isArray(v);
}

function isInteger(value: unknown) {
  return Number.isInteger ? Number.isInteger(value) : typeof value === 'number' && Math.floor(value) === value;
}

function isConst(schema: JSONSchema7Definition) {
  return typeof schema === 'object' && (schema.hasOwnProperty('const') || (schema.enum && schema.enum.length === 1));
}

function toNumber(value: string | number | null) {
  if (value === '' || value === undefined) {
    return undefined;
  }

  if (value === null) {
    return null;
  }

  if (typeof value === 'number') {
    return value;
  }

  const val = parseFloat(value);
  return !isNaN(val) ? val : value;
}

function totalMatchedFields(field: FormlyFieldConfig): number {
  if (!field.fieldGroup) {
    return hasKey(field) && getFieldValue(field) !== undefined ? 1 : 0;
  }

  const total = field.fieldGroup.reduce((s, f) => totalMatchedFields(f) + s, 0);
  if (total === 0 && hasKey(field)) {
    const value = getFieldValue(field);
    if (
      value === null ||
      (value !== undefined && ((field.fieldArray && Array.isArray(value)) || (!field.fieldArray && isObject(value))))
    ) {
      return 1;
    }
  }

  return total;
}

interface IOptions extends FormlyJsonschemaOptions {
  schema: FormlyJSONSchema7;
  resetOnHide?: boolean;
  shareFormControl?: boolean;
  ignoreDefault?: boolean;
  strict?: boolean;
  readOnly?: boolean;
  key?: FormlyFieldConfig['key'];
  isOptional?: boolean;
  conditionalSchemas?: FormlyJSONSchema7[];
  skipMultiSchemaValidation?: boolean;
}

@Injectable({ providedIn: 'root' })
export class FormlyJsonschema {
  toFieldConfig(schema: JSONSchema7, options?: FormlyJsonschemaOptions): FormlyFieldConfig {
    schema = clone(schema);
    return this._toFieldConfig(schema, { schema, ...(options || {}) });
  }

  private _toFieldConfig(schema: FormlyJSONSchema7, { key, isOptional, ...options }: IOptions): FormlyFieldConfig {
    schema = this.resolveSchema(schema, options);
    const types = this.guessSchemaType(schema);

    let field: FormlyFieldConfig = {
      type: types[0],
      defaultValue: schema.default,
      props: {
        label: schema.title,
        readonly: schema.readOnly,
        description: schema.description,
      },
    };

    if (key != null) {
      field.key = key;
    }

    if (!options.ignoreDefault && (schema.readOnly || options.readOnly)) {
      field.props.disabled = true;
      options = { ...options, readOnly: true };
    }

    if (options.resetOnHide) {
      field.resetOnHide = true;
    }

    if (options.shareFormControl === false) {
      field.shareFormControl = false;
    }

    if (field.defaultValue === undefined && types.length === 1 && isOptional === false) {
      switch (types[0]) {
        case 'null': {
          field.defaultValue = null;
          break;
        }
        case 'string': {
          if (!options.ignoreImplicitStringDefaults) {
            field.defaultValue = '';
          }
          break;
        }
        case 'object': {
          field.defaultValue = {};
          break;
        }
        case 'array': {
          field.defaultValue = schema.minItems > 0 ? Array.from(new Array(schema.minItems)) : [];
          break;
        }
      }
    }

    if (options.ignoreDefault) {
      delete field.defaultValue;
    }

    this.addValidator(field, 'type', {
      schemaType: types,
      expression: ({ value }: AbstractControl) => {
        if (value === undefined) {
          return true;
        }

        if (value === null && types.indexOf('null') !== -1) {
          return true;
        }

        switch (types[0]) {
          case 'null': {
            return typeof value === null;
          }
          case 'string': {
            return typeof value === 'string';
          }
          case 'integer': {
            return isInteger(value);
          }
          case 'number': {
            return typeof value === 'number';
          }
          case 'object': {
            return isObject(value);
          }
          case 'array': {
            return Array.isArray(value);
          }
        }

        return true;
      },
    });

    switch (field.type) {
      case 'number':
      case 'integer': {
        field.parsers = [
          (v: string | number, f: FormlyFieldConfig) => {
            v = v === '' && types.includes('null') ? null : toNumber(v);

            if (v === null && f) {
              const input =
                typeof document !== 'undefined' && f.id
                  ? document.querySelector<HTMLInputElement>(`#${f.id}`)
                  : undefined;
              if (input && input.validity && !input.validity.badInput && !types.includes('null')) {
                v = undefined;
              }

              if (v !== f.formControl.value) {
                f.formControl.setValue(v, { emitModelToViewChange: false });
              }
            }

            return v;
          },
        ] as ((value: unknown, f?: FormlyFieldConfig) => unknown)[];

        if (schema.hasOwnProperty('minimum')) {
          field.props.min = schema.minimum;
        }

        if (schema.hasOwnProperty('maximum')) {
          field.props.max = schema.maximum;
        }

        if (schema.hasOwnProperty('exclusiveMinimum')) {
          field.props.exclusiveMinimum = schema.exclusiveMinimum;
          this.addValidator(
            field,
            'exclusiveMinimum',
            ({ value }: AbstractControl) => isEmpty(value) || value > schema.exclusiveMinimum,
          );
        }

        if (schema.hasOwnProperty('exclusiveMaximum')) {
          field.props.exclusiveMaximum = schema.exclusiveMaximum;
          this.addValidator(
            field,
            'exclusiveMaximum',
            ({ value }: AbstractControl) => isEmpty(value) || value < schema.exclusiveMaximum,
          );
        }

        if (schema.hasOwnProperty('multipleOf')) {
          field.props.step = schema.multipleOf;
          this.addValidator(field, 'multipleOf', ({ value }: AbstractControl) => {
            if (isEmpty(value) || typeof value !== 'number' || value === 0 || schema.multipleOf <= 0) {
              return true;
            }

            // https://github.com/ajv-validator/ajv/issues/652#issue-283610859
            const multiplier = Math.pow(10, decimalPlaces(schema.multipleOf));
            return Math.round(value * multiplier) % Math.round(schema.multipleOf * multiplier) === 0;
          });
        }
        break;
      }
      case 'string': {
        field.parsers = [
          (v, f: FormlyFieldConfig) => {
            if (types.indexOf('null') !== -1) {
              v = isEmpty(v) ? null : v;
            } else if (f && !f.props.required) {
              v = v === '' ? undefined : v;
            }

            return v;
          },
        ] as ((value: unknown, f?: FormlyFieldConfig) => unknown)[];

        (['minLength', 'maxLength', 'pattern'] as const).forEach((prop) => {
          if (schema.hasOwnProperty(prop)) {
            (field.props as Record<string, unknown>)[prop] = schema[prop];
          }
        });
        break;
      }
      case 'object': {
        if (!field.fieldGroup) {
          field.fieldGroup = [];
        }

        const { propDeps, schemaDeps } = this.resolveDependencies(schema);
        Object.keys(schema.properties || {}).forEach((property) => {
          const isRequired = Array.isArray(schema.required) && schema.required.indexOf(property) !== -1;
          const f = this._toFieldConfig(<JSONSchema7>schema.properties[property], {
            ...options,
            key: property,
            isOptional: isOptional || !isRequired,
          });

          field.fieldGroup.push(f);
          if (isRequired || propDeps[property]) {
            if (options.strictRequired && isRequired) {
              f.props.required ??= true;
            } else {
              f.expressions = {
                ...(f.expressions || {}),
                'props.required': (f) => {
                  let parent = f.parent;
                  const model = f.fieldGroup && f.key != null ? parent.model : f.model;
                  while (parent.key == null && parent.parent) {
                    parent = parent.parent;
                  }

                  const required = parent && parent.props ? parent.props.required : false;
                  if (!model && !required) {
                    return false;
                  }

                  if (Array.isArray(schema.required) && schema.required.indexOf(property) !== -1) {
                    return true;
                  }

                  return propDeps[property] && f.model && propDeps[property].some((k) => !isEmpty(f.model[k]));
                },
              };
            }
          }

          if (schemaDeps[property]) {
            const getConstValue = (s: JSONSchema7) => {
              return s.hasOwnProperty('const') ? s.const : s.enum[0];
            };

            const oneOfSchema = schemaDeps[property].oneOf as JSONSchema7[];
            if (
              oneOfSchema &&
              oneOfSchema.every((o) => o.properties && o.properties[property] && isConst(o.properties[property]))
            ) {
              oneOfSchema.forEach((oneOfSchemaItem) => {
                const { [property]: constSchema, ...properties } = oneOfSchemaItem.properties;
                field.fieldGroup.push({
                  ...this._toFieldConfig(
                    { ...oneOfSchemaItem, properties },
                    { ...options, shareFormControl: false, resetOnHide: true },
                  ),
                  expressions: {
                    hide: (f) => !f.model || getConstValue(constSchema as JSONSchema7) !== f.model[property],
                  },
                });
              });
            } else {
              field.fieldGroup.push({
                ...this._toFieldConfig(schemaDeps[property], options),
                expressions: {
                  hide: (f) => !f.model || isEmpty(f.model[property]),
                },
              });
            }
          }
        });

        if (schema.oneOf) {
          field.fieldGroup.push(
            this.resolveMultiSchema('oneOf', <JSONSchema7[]>schema.oneOf, { ...options, shareFormControl: false }),
          );
        }

        if (schema.anyOf) {
          field.fieldGroup.push(this.resolveMultiSchema('anyOf', <JSONSchema7[]>schema.anyOf, options));
        }

        // Process if/then/else conditional schemas
        if (options.conditionalSchemas) {
          const conditionalSchemas = options.conditionalSchemas;
          conditionalSchemas.forEach((conditionalSchema) => {
            const condition = conditionalSchema._ifCondition;
            if (condition && conditionalSchema.properties) {
              // Create a field group with the conditional fields
              const conditionalFieldGroup: FormlyFieldConfig = {
                fieldGroup: [],
                expressions: {
                  hide: (f) => {
                    if (!f.model) {
                      return true;
                    }
                    const modelValue = f.model[condition.property];
                    const matches = modelValue === condition.value;
                    // If negate is true (for "else" case), invert the condition
                    return condition.negate ? matches : !matches;
                  },
                },
              };

              // Add each property from the conditional schema to the field group
              Object.keys(conditionalSchema.properties).forEach((property) => {
                const propSchema = conditionalSchema.properties[property] as JSONSchema7;
                if (!propSchema) {
                  return;
                }
                const isRequired =
                  Array.isArray(conditionalSchema.required) && conditionalSchema.required.indexOf(property) !== -1;
                const conditionalField = this._toFieldConfig(propSchema, {
                  ...options,
                  key: property,
                  isOptional: !isRequired,
                  resetOnHide: true,
                });
                if (options.strictRequired && isRequired) {
                  conditionalField.props.required ??= true;
                }
                conditionalFieldGroup.fieldGroup.push(conditionalField);
              });

              field.fieldGroup.push(conditionalFieldGroup);
            }
          });
        }
        break;
      }
      case 'array': {
        if (schema.hasOwnProperty('minItems')) {
          field.props.minItems = schema.minItems;
          this.addValidator(field, 'minItems', ({ value }: AbstractControl) => {
            return isEmpty(value) || value.length >= schema.minItems;
          });
          if (!isOptional && schema.minItems > 0 && field.defaultValue === undefined) {
            field.defaultValue = Array.from(new Array(schema.minItems));
          }
        }
        if (schema.hasOwnProperty('maxItems')) {
          field.props.maxItems = schema.maxItems;
          this.addValidator(field, 'maxItems', ({ value }: AbstractControl) => {
            return isEmpty(value) || value.length <= schema.maxItems;
          });
        }
        if (schema.hasOwnProperty('uniqueItems')) {
          field.props.uniqueItems = schema.uniqueItems;
          this.addValidator(field, 'uniqueItems', ({ value }: AbstractControl) => {
            if (isEmpty(value) || !schema.uniqueItems) {
              return true;
            }

            const uniqueItems = Array.from(
              new Set(
                value.map((v: unknown) =>
                  JSON.stringify(v, (k, o) => {
                    if (isObject(o)) {
                      return Object.keys(o)
                        .sort()
                        .reduce((obj: Record<string, unknown>, key) => {
                          obj[key] = o[key];
                          return obj;
                        }, {});
                    }

                    return o;
                  }),
                ),
              ),
            );

            return uniqueItems.length === value.length;
          });
        }

        // resolve items schema needed for isEnum check
        if (schema.items && !Array.isArray(schema.items)) {
          schema.items = this.resolveSchema(<JSONSchema7>schema.items, options);
        }

        // TODO: remove isEnum check once adding an option to skip extension
        if (!this.isEnum(schema)) {
          if (Array.isArray(schema.items)) {
            field.props.trackByIndex = true;
          }
          field.fieldArray = (root: FormlyFieldConfig) => {
            const length = root.fieldGroup ? root.fieldGroup.length : 0;
            const items = schema.items as JSONSchema7 | JSONSchema7[];
            if (!Array.isArray(items)) {
              if (!items) {
                return {};
              }

              const isMultiSchema = items.oneOf || items.anyOf;

              // When items is a single schema, the additionalItems keyword is meaningless, and it should not be used.
              const f = this._toFieldConfig(
                items,
                isMultiSchema ? { ...options, key: `${length}`, isOptional: false } : { ...options, isOptional: false },
              );

              if (isMultiSchema && !hasKey(f)) {
                f.key = null;
              }

              return f;
            }

            const itemSchema = items[length] ? items[length] : schema.additionalItems;
            const f = itemSchema ? this._toFieldConfig(<JSONSchema7>itemSchema, options) : {};
            if (f.props) {
              f.props.required = true;
            }
            if (items[length]) {
              f.props.removable = false;
            }

            return f;
          };
        }
        break;
      }
    }

    if (schema.hasOwnProperty('const')) {
      field.props.const = schema.const;
      this.addValidator(field, 'const', ({ value }: AbstractControl) => value === schema.const);
      if (!field.type) {
        field.defaultValue = schema.const;
      }
    }

    if (this.isEnum(schema)) {
      const enumOptions = this.toEnumOptions(schema);
      const multiple = field.type === 'array';

      field.type = 'enum';
      field.props.multiple = multiple;
      field.props.options = enumOptions;

      const enumValues = enumOptions.map((o) => o.value);
      this.addValidator(field, 'enum', ({ value }: AbstractControl) => {
        if (value === undefined) {
          return true;
        }

        if (multiple) {
          return Array.isArray(value) ? value.every((o) => enumValues.includes(o)) : false;
        }

        return enumValues.includes(value);
      });
    }

    if (schema.oneOf && !field.type) {
      delete field.key;
      field.fieldGroup = [
        this.resolveMultiSchema('oneOf', <JSONSchema7[]>schema.oneOf, { ...options, key, shareFormControl: false }),
      ];
    }

    if (schema.anyOf && !field.type) {
      delete field.key;
      field.fieldGroup = [
        this.resolveMultiSchema('anyOf', <JSONSchema7[]>schema.anyOf, { ...options, key, shareFormControl: false }),
      ];
    }

    // map in possible formlyConfig options from the widget property
    if (schema.widget?.formlyConfig) {
      field = this.mergeFields(field, schema.widget.formlyConfig);
    }

    field.templateOptions = field.props;
    // if there is a map function passed in, use it to allow the user to
    // further customize how fields are being mapped
    return options.map ? options.map(field, schema) : field;
  }

  private resolveSchema(schema: JSONSchema7, options: IOptions): JSONSchema7 {
    if (schema && schema.$ref) {
      schema = this.resolveDefinition(schema, options);
    }

    if (schema && schema.allOf) {
      schema = this.resolveAllOf(schema, options);
    }

    // Process if/then/else and store conditionals in options for later processing
    if (schema && (schema.if || schema.then || schema.else)) {
      const conditionalSchemas = this.resolveIfThenElse(schema, options);
      if (conditionalSchemas.length > 0) {
        // Store conditional schemas in options for processing in _toFieldConfig
        options.conditionalSchemas = conditionalSchemas;
      }
    }

    return schema;
  }

  private resolveAllOf({ allOf, ...baseSchema }: FormlyJSONSchema7, options: IOptions) {
    if (!allOf.length) {
      throw Error(`allOf array can not be empty ${allOf}.`);
    }

    return (allOf as FormlyJSONSchema7[]).reduce((base: FormlyJSONSchema7, schema: FormlyJSONSchema7) => {
      schema = this.resolveSchema(schema, options);
      if (base.required && schema.required) {
        base.required = [...base.required, ...schema.required];
      }

      if (schema.uniqueItems) {
        base.uniqueItems = schema.uniqueItems;
      }

      // resolve to min value
      (['maxLength', 'maximum', 'exclusiveMaximum', 'maxItems', 'maxProperties'] as const).forEach((prop) => {
        if (!isEmpty(base[prop]) && !isEmpty(schema[prop])) {
          base[prop] = base[prop] < schema[prop] ? base[prop] : schema[prop];
        }
      });

      // resolve to max value
      (['minLength', 'minimum', 'exclusiveMinimum', 'minItems', 'minProperties'] as const).forEach((prop) => {
        if (!isEmpty(base[prop]) && !isEmpty(schema[prop])) {
          base[prop] = base[prop] > schema[prop] ? base[prop] : schema[prop];
        }
      });

      return reverseDeepMerge(base, schema);
    }, baseSchema);
  }

  private resolveMultiSchema(mode: 'oneOf' | 'anyOf', schemas: JSONSchema7[], options: IOptions): FormlyFieldConfig {
    const isRecursive = this.isRecursiveMultiSchema(schemas, options);
    const fieldGroup = schemas.map((s, i) => {
      const expressions: FormlyFieldConfig['expressions'] = {
        hide: (f, forceUpdate?: boolean) => {
          if (options.skipMultiSchemaValidation) {
            return true;
          }

          const control = f.parent.parent.fieldGroup[0].formControl;
          if (control.value === -1 || forceUpdate) {
            let value = f.parent.fieldGroup
              .map(
                (f, i) =>
                  [f, i, this.isFieldValid(f, i, schemas, options, isRecursive)] as [
                    FormlyFieldConfig,
                    number,
                    boolean,
                  ],
              )
              .sort(([f1, i1, f1Valid], [f2, i2, f2Valid]) => {
                if (f1Valid !== f2Valid) {
                  return f2Valid ? 1 : -1;
                }

                const schemaField1 = isRecursive ? this.getSchemaField(schemas[i1]) || f1 : f1;
                const schemaField2 = isRecursive ? this.getSchemaField(schemas[i2]) || f2 : f2;
                const matchedFields1 = totalMatchedFields(schemaField1);
                const matchedFields2 = totalMatchedFields(schemaField2);
                if (matchedFields1 === matchedFields2) {
                  if (schemaField1.props?.disabled === schemaField2.props?.disabled) {
                    return 0;
                  }

                  return matchedFields2 > matchedFields1 ? 1 : -1;
                }

                return matchedFields2 > matchedFields1 ? 1 : -1;
              })
              .map(([, i]) => i);

            if (mode === 'anyOf') {
              const definedValue = value.filter((i) => totalMatchedFields(f.parent.fieldGroup[i]));
              value = definedValue.length > 0 ? definedValue : [value[0] || 0];
            }

            value = value.length > 0 ? value : [0];
            control.setValue(mode === 'anyOf' ? value : value[0]);
          }

          const hide = Array.isArray(control.value) ? control.value.indexOf(i) === -1 : control.value !== i;
          if (isRecursive && !hide) {
            this.ensureMultiSchemaField(f, s, options);
          }

          return hide;
        },
      };

      return isRecursive
        ? this.createMultiSchemaField(s, options, expressions)
        : {
            ...this._toFieldConfig(s, { ...options, resetOnHide: true }),
            expressions,
          };
    });

    return {
      type: 'multischema',
      fieldGroup: [
        {
          type: 'enum',
          defaultValue: -1,
          props: {
            multiple: mode === 'anyOf',
            options: schemas.map((s, i) => ({ label: s.title, value: i, disabled: s.readOnly })),
            change: (f) => f.form.markAsDirty(),
          },
          hooks: {
            onInit: (f) => f.formControl.valueChanges.pipe(tap(() => f.options.detectChanges(f.parent))),
          },
        },
        {
          fieldGroup,
        },
      ],
    };
  }

  private createMultiSchemaField(
    schema: JSONSchema7,
    options: IOptions,
    expressions: FormlyFieldConfig['expressions'],
  ): FormlyFieldConfig {
    return {
      key: options.key,
      shareFormControl: options.shareFormControl,
      expressions,
      hooks: {
        onInit: (f) => {
          if (f.hide === false) {
            this.ensureMultiSchemaField(f, schema, options);
          }
        },
      },
    };
  }

  private ensureMultiSchemaField(
    field: FormlyFieldConfig & { _jsonSchemaFormlyField?: boolean },
    schema: JSONSchema7,
    options: IOptions,
  ) {
    if (field._jsonSchemaFormlyField) {
      return;
    }

    const key = field.key;
    const expressions = field.expressions;
    const hooks = field.hooks;
    const mutableField = field as unknown as Record<string, unknown>;
    delete mutableField['formControl'];
    delete mutableField['_keyPath'];

    Object.keys(field).forEach((prop) => {
      // Keep the visibility observer when activating a previously hidden deferred branch.
      if (prop !== 'hide') {
        delete mutableField[prop];
      }
    });

    Object.assign(field, this._toFieldConfig(schema, { ...options, key, resetOnHide: true }));
    field.expressions = expressions;
    field.hooks = hooks;

    Object.defineProperty(field, '_jsonSchemaFormlyField', {
      value: true,
      configurable: true,
    });

    field.options?.build(field);
  }

  private getSchemaField(schema: JSONSchema7): FormlyFieldConfig | undefined {
    return (schema as JSONSchema7 & { _field?: FormlyFieldConfig })._field?.fieldGroup?.[0];
  }

  private isRecursiveMultiSchema(schemas: JSONSchema7[], options: IOptions): boolean {
    const visited = new WeakSet<object>();
    const visit = (schema: JSONSchema7Definition): boolean => {
      if (!schema || typeof schema !== 'object') {
        return false;
      }

      if (visited.has(schema)) {
        return false;
      }

      visited.add(schema);
      if (schema.$ref) {
        const definition = this.getDefinition(schema.$ref, options);
        return !!definition && (definition.oneOf === schemas || definition.anyOf === schemas || visit(definition));
      }

      if (schema.oneOf === schemas || schema.anyOf === schemas) {
        return true;
      }

      const children: JSONSchema7Definition[] = [];
      if (schema.properties) {
        children.push(...Object.values(schema.properties));
      }

      if (schema.items) {
        children.push(...(Array.isArray(schema.items) ? schema.items : [schema.items]));
      }

      if (schema.additionalItems && typeof schema.additionalItems === 'object') {
        children.push(schema.additionalItems);
      }

      if (schema.allOf) {
        children.push(...(schema.allOf as JSONSchema7Definition[]));
      }

      if (schema.oneOf && schema.oneOf !== schemas) {
        children.push(...(schema.oneOf as JSONSchema7Definition[]));
      }

      if (schema.anyOf && schema.anyOf !== schemas) {
        children.push(...(schema.anyOf as JSONSchema7Definition[]));
      }

      if (schema.dependencies) {
        Object.values(schema.dependencies).forEach((dependency) => {
          if (dependency && !Array.isArray(dependency)) {
            children.push(dependency);
          }
        });
      }

      (['not', 'if', 'then', 'else'] as (keyof JSONSchema7)[]).forEach((key) => {
        const child = schema[key];
        if (child && typeof child === 'object') {
          children.push(child as JSONSchema7Definition);
        }
      });

      return children.some(visit);
    };

    return schemas.some(visit);
  }

  private getDefinition(ref: string, options: IOptions): FormlyJSONSchema7 | null {
    const [uri, pointer] = ref.split('#/');
    if (uri || !pointer) {
      return null;
    }

    let definition: JSONSchema7Definition = options.schema;
    for (const path of pointer.split('/')) {
      if (!definition || typeof definition !== 'object' || !definition.hasOwnProperty(path)) {
        return null;
      }

      definition = (definition as Record<string, JSONSchema7Definition>)[path];
    }

    return typeof definition === 'object' ? (definition as FormlyJSONSchema7) : null;
  }

  private resolveDefinition(schema: FormlyJSONSchema7, options: IOptions): FormlyJSONSchema7 {
    const [uri, pointer] = schema.$ref.split('#/');
    if (uri) {
      throw Error(`Remote schemas for ${schema.$ref} not supported yet.`);
    }

    const definition = !pointer
      ? null
      : pointer
          .split('/')
          .reduce(
            (def, path) =>
              def?.hasOwnProperty(path) ? (def as unknown as Record<string, FormlyJSONSchema7>)[path] : null,
            options.schema,
          );

    if (!definition) {
      throw Error(`Cannot find a definition for ${schema.$ref}.`);
    }

    if (definition.$ref) {
      return this.resolveDefinition(definition, options);
    }

    return {
      ...definition,
      ...['title', 'description', 'default', 'widget'].reduce(
        (annotation, p) => {
          if (schema.hasOwnProperty(p)) {
            annotation[p] = schema[p as keyof FormlyJSONSchema7];
          }

          return annotation;
        },
        {} as Record<string, unknown>,
      ),
    };
  }

  private resolveDependencies(schema: JSONSchema7) {
    const propDeps: { [id: string]: string[] } = {};
    const schemaDeps: { [id: string]: JSONSchema7 } = {};

    Object.keys(schema.dependencies || {}).forEach((prop) => {
      const dependency = schema.dependencies[prop] as JSONSchema7;
      if (Array.isArray(dependency)) {
        // Property dependencies
        dependency.forEach((dep) => {
          if (!propDeps[dep]) {
            propDeps[dep] = [prop];
          } else {
            propDeps[dep].push(prop);
          }
        });
      } else {
        // schema dependencies
        schemaDeps[prop] = dependency;
      }
    });

    return { propDeps, schemaDeps };
  }

  private extractIfCondition(ifSchema: JSONSchema7): { property: string; value: JSONSchema7['const'] } | null {
    // Extract the property and const value from the "if" schema
    // Supports: { "properties": { "propName": { "const": value } } }
    if (ifSchema.properties) {
      const propName = Object.keys(ifSchema.properties)[0];
      if (propName) {
        const propSchema = ifSchema.properties[propName] as JSONSchema7;
        if (propSchema && propSchema.hasOwnProperty('const')) {
          return { property: propName, value: propSchema.const };
        }
      }
    }
    return null;
  }

  private resolveIfThenElse(schema: JSONSchema7, options: IOptions): JSONSchema7[] {
    // Process if/then/else and return array of conditional schemas to add to fieldGroup
    const conditionalSchemas: FormlyJSONSchema7[] = [];

    if (schema.if && typeof schema.if === 'object') {
      const condition = this.extractIfCondition(schema.if as JSONSchema7);
      if (condition) {
        // Process "then" branch
        if (schema.then && typeof schema.then === 'object') {
          const resolvedSchema = this.resolveConditionalSchema(schema.then as JSONSchema7, options);
          conditionalSchemas.push({
            ...resolvedSchema,
            _ifCondition: condition,
          });
        }

        // Process "else" branch
        if (schema.else && typeof schema.else === 'object') {
          const resolvedSchema = this.resolveConditionalSchema(schema.else as JSONSchema7, options);
          conditionalSchemas.push({
            ...resolvedSchema,
            _ifCondition: { property: condition.property, value: condition.value, negate: true },
          });
        }
      }
    }

    return conditionalSchemas;
  }

  private resolveConditionalSchema(conditionalSchema: JSONSchema7, options: IOptions): JSONSchema7 {
    // Resolve $ref and allOf if present in conditional schema
    // Note: We don't use resolveSchema here to avoid recursive processing of nested if/then/else
    let resolved = conditionalSchema;
    if (conditionalSchema.$ref) {
      resolved = this.resolveDefinition(conditionalSchema, options);
    }
    if (resolved.allOf) {
      resolved = this.resolveAllOf(resolved, options);
    }
    return resolved;
  }

  private guessSchemaType(schema: JSONSchema7) {
    const type = schema?.type;
    if (!type && schema?.properties) {
      return ['object'];
    }

    if (Array.isArray(type)) {
      if (type.length === 1) {
        return type;
      }

      if (type.length === 2 && type.indexOf('null') !== -1) {
        return type.sort((t1) => (t1 == 'null' ? 1 : -1));
      }

      return type;
    }

    return type ? [type] : [];
  }

  private addValidator(field: FormlyFieldConfig, name: string, validator: FormlyFieldConfig['validators']) {
    field.validators = field.validators || {};
    field.validators[name] = validator;
  }

  private isEnum(schema: JSONSchema7): boolean {
    return (
      !!schema.enum ||
      (schema.anyOf && (schema.anyOf as JSONSchema7[]).every(isConst)) ||
      (schema.oneOf && (schema.oneOf as JSONSchema7[]).every(isConst)) ||
      (schema.uniqueItems && schema.items && !Array.isArray(schema.items) && this.isEnum(<JSONSchema7>schema.items))
    );
  }

  private toEnumOptions(
    schema: JSONSchema7,
  ): { value: JSONSchema7['const']; label: JSONSchema7['const']; disabled?: boolean }[] {
    if (schema.enum) {
      return schema.enum.map((value) => ({ value, label: value }));
    }

    const toEnum = (s: JSONSchema7) => {
      const value = s.hasOwnProperty('const') ? s.const : s.enum[0];
      const option: { value: JSONSchema7['const']; label: JSONSchema7['const']; disabled?: boolean } = {
        value,
        label: s.title || value,
      };
      if (s.readOnly) {
        option.disabled = true;
      }

      return option;
    };

    if (schema.anyOf) {
      return (schema.anyOf as JSONSchema7[]).map(toEnum);
    }

    if (schema.oneOf) {
      return (schema.oneOf as JSONSchema7[]).map(toEnum);
    }

    return this.toEnumOptions(<JSONSchema7>schema.items);
  }

  private isFieldValid(
    root: FormlyFieldConfig & { _schemasFields?: { [key: number]: FormlyFieldConfig } },
    i: number,
    schemas: JSONSchema7[],
    options: IOptions,
    skipMultiSchemaValidation = false,
  ): boolean {
    const schema = schemas[i] as JSONSchema7 & { _field?: FormlyFieldConfig };
    if (!schema._field) {
      Object.defineProperty(schema, '_field', { enumerable: false, writable: true, configurable: true });
    }

    const key = hasKey(root) ? root.key : options.key;
    let field = schema._field;
    if (field?.fieldGroup[0].key !== key) {
      field = undefined;
    }
    let model = root.model ? root.model : root.fieldArray ? [] : {};
    if (root.model && hasKey(root)) {
      model = { [Array.isArray(root.key) ? root.key.join('.') : root.key]: getFieldValue(root) };
    }

    model = clone(model);
    if (!field) {
      field = schema._field = root.options.build({
        form: Array.isArray(model) ? new UntypedFormArray([]) : new UntypedFormGroup({}),
        fieldGroup: [
          this._toFieldConfig(schema, {
            ...options,
            key,
            resetOnHide: true,
            ignoreDefault: true,
            skipMultiSchemaValidation,
            map: null,
          }),
        ],
        model,
        options: {},
      });
    } else {
      (field as { model?: FormlyFieldConfig['model'] }).model = model;
      root.options.build(field);
    }

    return field.form.valid;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Widget configuration can contain recursively nested values and custom extension keys.
  private mergeFields(f1: any, f2: any) {
    for (const prop in f2) {
      const f1Prop = prop === 'templateOptions' ? 'props' : prop;
      if (isObject(f1[f1Prop]) && isObject(f2[prop])) {
        f1[f1Prop] = this.mergeFields(f1[f1Prop], f2[prop]);
      } else if (f2[prop] != null) {
        f1[f1Prop] = f2[prop];
      }
    }

    return f1;
  }
}
