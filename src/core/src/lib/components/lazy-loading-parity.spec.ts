import { signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { BehaviorSubject, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { ConfigOption, FieldType, FormlyConfig, FormlyFieldConfig, FormlyFormBuilder } from '@ngx-formly/core';
import {
  InputType,
  RichType,
  TestWrapper,
  RepeatType,
  SectionType,
  GroupType,
  LocalType,
  FormHost,
  flush,
  lazy,
  host,
  setup,
  render,
  count,
  typeInto,
  instanceOf,
  resetAfterEach,
} from './lazy-loading.test-helpers';
import { TypeOption } from '../models';

resetAfterEach();

describe.each(['eager', 'lazy'])('loadComponent gives the same result with an %s type', (kind) => {
  /** The eager type is available at once, and shows that the expected result is right. */
  const create = (name: string, component: Type<FieldType> = InputType) => {
    const type = lazy(name, component);
    return kind === 'lazy'
      ? type
      : { ...type, option: { name, component } as TypeOption, resolve: () => flush(), reject: () => flush() };
  };
  const inputs = (fixture: ComponentFixture<FormHost>) =>
    [...fixture.nativeElement.querySelectorAll('input')].map((e: HTMLInputElement) => e.value);
  const check = async (field: FormlyFieldConfig) => {
    field.options.detectChanges(field);
    await flush();
  };
  /** The first rows use the `input` type, and the rows that are added later the `late` type. */
  const renderRows = async (fields: (list: FormlyFieldConfig) => FormlyFieldConfig[], model: object) => {
    let type = 'input';
    const list: FormlyFieldConfig = { key: 'list', type: 'repeat', fieldArray: () => ({ type }) };
    const late = create('late');
    setup({ types: [late.option, { name: 'group', component: GroupType }] });
    const fixture = await render(fields(list), model);
    type = 'late';
    return { late, list, fixture, rows: instanceOf<RepeatType>(list), form: fixture.componentInstance.form };
  };

  describe('resetModel()', () => {
    it.each(['during the load', 'after the load', 'after a failed load'])('restores the rows %s', async (when) => {
      const { late, list, rows, form } = await renderRows((l) => [l], { list: ['x', 'y'] });
      rows.add(0, 'new');
      await flush();
      if (when === 'after the load') {
        await late.resolve();
      } else if (when === 'after a failed load') {
        await late.reject();
      }
      list.options.resetModel();
      await flush();
      if (when === 'during the load') {
        await late.resolve();
      }

      expect(list.model).toEqual(['x', 'y']);
      // The failed type still belongs to the first row, which is not part of the value.
      const incomplete = kind === 'lazy' && when === 'after a failed load';
      expect(form.value).toEqual({ list: incomplete ? ['y'] : ['x', 'y'] });
      expect(form.valid).toBe(!incomplete);
    });

    it('restores rows with the same value', async () => {
      const { late, list, rows, fixture, form } = await renderRows((l) => [l], { list: ['x', 'x', 'y', 'x'] });
      rows.add(1, 'x');
      await flush();
      typeInto(fixture.nativeElement.querySelector('input'), 'typed');
      await flush();
      list.options.resetModel();
      await flush();
      await late.resolve();

      expect(list.model).toEqual(['x', 'x', 'y', 'x']);
      expect(form.value).toEqual({ list: ['x', 'x', 'y', 'x'] });
      expect(inputs(fixture)).toEqual(['x', 'x', 'y', 'x']);
    });

    it('restores the rows after a hidden row', async () => {
      const { list, fixture, form } = await renderRows((l) => [l], { list: ['x', 'y', 'z'] });
      list.fieldGroup[0].hide = true;
      await check(list);
      list.options.resetModel();
      await flush();

      expect(list.model).toEqual(['x', 'y', 'z']);
      expect(form.value).toEqual({ list: ['y', 'z'] });
      expect(inputs(fixture)).toEqual(['y', 'z']);
    });

    it('gives the rows the values of another model', async () => {
      const { late, list, rows, form } = await renderRows((l) => [l], { list: ['x', 'y'] });
      rows.add(0, 'new');
      await flush();
      list.options.resetModel({ list: ['a', 'b', 'c'] });
      await flush();
      await late.resolve();

      expect(list.model).toEqual(['a', 'b', 'c']);
      expect(form.value).toEqual({ list: ['a', 'b', 'c'] });
    });
  });

  describe('a type that is set during the build', () => {
    const setInOnPopulate = (type: string): ConfigOption['extensions'] => [
      {
        name: 'set-type',
        extension: { onPopulate: (field) => field.key === 'a' && !field.type && (field.type = type) },
        priority: -300,
      },
    ];

    it.each(['zoneless', 'signals'] as const)('can bring its own children (%s)', async (mode) => {
      const section = create('section', SectionType);
      setup({ mode, types: [section.option, { name: 'rich', component: RichType }] });
      TestBed.inject(FormlyConfig).addConfig({ extensions: setInOnPopulate('section') });
      const field: FormlyFieldConfig = { key: 'a' };
      const fixture = await render([field, { key: 'b', type: 'input' }], { b: 'b' });
      await section.resolve();
      await check(field.parent);
      field.options.build();
      await flush();

      expect(fixture.componentInstance.form.value).toEqual({ a: { inner: 'default' }, b: 'b' });
      expect(fixture.componentInstance.form.valid).toBe(true);
      expect(field.formControl).toBeInstanceOf(FormGroup);
      expect(count(fixture, 'u .rich')).toBe(1);
    });

    it('can come from an expression', async () => {
      const late = create('late');
      setup({ types: [late.option] });
      const fixture = await render([{ key: 'a', expressions: { type: () => 'late' } }], { a: 'value' });
      await late.resolve();

      expect(fixture.componentInstance.form.value).toEqual({ a: 'value' });
      expect(fixture.componentInstance.form.valid).toBe(true);
      expect(inputs(fixture)).toEqual(['value']);
    });

    it.each(['shown', 'hidden and shown again'])('can be a single input (%s)', async (how) => {
      const late = create('late');
      setup({ types: [late.option] });
      TestBed.inject(FormlyConfig).addConfig({ extensions: setInOnPopulate('late') });
      const field: FormlyFieldConfig = { key: 'a', resetOnHide: false };
      const fixture = await render([field], { a: 'value' });
      if (how !== 'shown') {
        field.hide = true;
        await check(field);
        field.hide = false;
        await check(field);
      }
      await late.resolve();

      expect(fixture.componentInstance.form.value).toEqual({ a: 'value' });
      expect(fixture.componentInstance.form.valid).toBe(true);
      expect(inputs(fixture)).toEqual(['value']);
    });

    it('keeps the control of the application', async () => {
      const late = create('late');
      setup({ types: [late.option] });
      TestBed.inject(FormlyConfig).addConfig({ extensions: setInOnPopulate('late') });
      const formControl = new FormControl('own');
      const fixture = await render([{ key: 'a', formControl }], { a: 'own' });
      await late.resolve();

      expect(fixture.componentInstance.form.get('a')).toBe(formControl);
      expect(inputs(fixture)).toEqual(['own']);
    });
  });

  describe('new fields during the load of a row', () => {
    it.each([true, false])('keep one control for each row (array is shown: %s)', async (show) => {
      const { late, list, rows, fixture, form } = await renderRows((l) => [l], { list: ['x', 'y'] });
      rows.add(0, 'new');
      await flush();
      fixture.componentInstance.fields.set([list, { key: 'extra', type: 'input' }]);
      await flush();
      if (show) {
        list.hide = false;
        await check(list);
      }
      await late.resolve();

      expect(list.model).toEqual(['new', 'x', 'y']);
      expect(form.value).toEqual({ list: ['new', 'x', 'y'], extra: undefined });
      expect(inputs(fixture)).toEqual(['new', 'x', 'y', '']);
    });

    const renderNewFields = async () => {
      const late = create('late');
      setup({ types: [late.option] });
      const top: FormlyFieldConfig = {
        key: 'top',
        type: 'input',
        parsers: [(value) => (value as string)?.toUpperCase()],
      };
      const fixture = await render([top, { key: 'other', type: 'input' }], { top: 'OLD', other: 'other' });
      const { form, fields, modelChange } = fixture.componentInstance;
      fields.set([...fields(), { key: 'z', type: 'late' }]);
      await flush();
      return { late, top, fixture, form, modelChange };
    };

    it.each(['patchValue', 'setValue'])('keep a value that is set with %s()', async (method) => {
      const { late, top, fixture, form, modelChange } = await renderNewFields();
      if (method === 'patchValue') {
        form.patchValue({ top: 'new' });
      } else {
        top.formControl.setValue('new');
      }
      await flush();
      await late.resolve();

      expect(top.parent.model).toEqual({ top: 'NEW', other: 'other' });
      expect(form.value).toEqual({ top: 'NEW', other: 'other', z: undefined });
      expect(inputs(fixture)).toEqual(['NEW', 'other', '']);
      expect(modelChange.mock.lastCall).toEqual([{ top: 'NEW', other: 'other' }]);
    });

    it.each<[string, (form: FormGroup) => void]>([
      ['a control is validated again', (form) => form.get('top').updateValueAndValidity()],
      ['the form is disabled', (form) => form.disable()],
    ])('keep a new model when %s', async (_, action) => {
      const { late, top, fixture, form } = await renderNewFields();
      fixture.componentInstance.model.set({ top: 'MODEL', z: 'z' });
      await flush();
      action(form);
      await late.resolve();

      expect(top.parent.model).toEqual({ top: 'MODEL', z: 'z' });
      expect(form.getRawValue()).toEqual({ top: 'MODEL', other: undefined, z: 'z' });
      expect(inputs(fixture)).toEqual(['MODEL', '', 'z']);
    });

    it('keep a value that is set after the model is replaced', async () => {
      const { late, top, fixture, form } = await renderNewFields();
      fixture.componentInstance.model.set({ top: 'MODEL', z: 'z' });
      await flush();
      form.get('top').setValue('new');
      await late.resolve();

      expect(top.parent.model).toEqual({ top: 'NEW', z: 'z' });
      expect(inputs(fixture)).toEqual(['NEW', '', 'z']);
    });

    it('keep a value that is set again after the model is replaced', async () => {
      const { late, top, fixture, form } = await renderNewFields();
      form.get('top').setValue('NEW');
      fixture.componentInstance.model.set({ top: 'MODEL', z: 'z' });
      await flush();
      expect(form.get('top').value).toBe('MODEL');
      form.get('top').setValue('NEW');
      await late.resolve();

      expect(top.parent.model).toEqual({ top: 'NEW', z: 'z' });
      expect(inputs(fixture)).toEqual(['NEW', '', 'z']);
    });

    it('do not report a value that a new model replaced', async () => {
      const { late, fixture, form, modelChange } = await renderNewFields();
      form.get('top').setValue('new');
      fixture.componentInstance.model.set({ top: 'MODEL', z: 'z' });
      await flush();
      modelChange.mockClear();
      await late.resolve();

      expect(modelChange).not.toHaveBeenCalled();
    });

    it('use the parsers of the new fields', async () => {
      const { late, fixture, form } = await renderNewFields();
      const top: FormlyFieldConfig = {
        key: 'top',
        type: 'input',
        parsers: [(value) => (value as string)?.toLowerCase()],
      };
      fixture.componentInstance.fields.set([top, { key: 'z', type: 'late' }]);
      await flush();
      form.get('top').setValue('New');
      await late.resolve();

      expect(top.parent.model.top).toBe('new');
      expect(inputs(fixture)).toEqual(['new', '']);
    });

    it('do not restore the value of a removed field', async () => {
      const { late, fixture, form } = await renderNewFields();
      const control = form.get('top');
      fixture.componentInstance.fields.set([{ key: 'z', type: 'late' }]);
      fixture.componentInstance.model.set({ z: 'z' });
      await flush();
      control.setValue('new');
      await late.resolve();

      expect(fixture.componentInstance.fields()[0].parent.model).toEqual({ z: 'z' });
    });

    it('use a new model instead of the previous values', async () => {
      const { late, top, fixture, form } = await renderNewFields();
      fixture.componentInstance.model.set({ top: 'MODEL', z: 'z' });
      await flush();
      await late.resolve();

      expect(top.parent.model).toEqual({ top: 'MODEL', z: 'z' });
      expect(form.value).toEqual({ top: 'MODEL', other: undefined, z: 'z' });
    });

    it('do not report a change when no value was set', async () => {
      const { late, modelChange } = await renderNewFields();
      await late.resolve();

      expect(modelChange).not.toHaveBeenCalled();
    });
  });

  describe('default values', () => {
    it.each([true, false])('are only applied to the new fields of a row (b is cleared: %s)', async (clear) => {
      const late = create('late');
      setup({ types: [late.option] });
      const list: FormlyFieldConfig = {
        key: 'list',
        type: 'repeat',
        fieldArray: () => ({
          fieldGroup: [
            { key: 'a', type: 'late', defaultValue: 'A' },
            { key: 'b', type: 'input', defaultValue: 'B', parsers: [(value) => value || undefined] },
          ],
        }),
      };
      const fixture = await render([list], { list: [] });
      instanceOf<RepeatType>(list).add();
      await flush();
      if (clear) {
        typeInto([...fixture.nativeElement.querySelectorAll('input')].at(-1), '');
        await flush();
      }
      await late.resolve();

      expect(list.model).toEqual([{ a: 'A', b: clear ? undefined : 'B' }]);
      expect(inputs(fixture)).toEqual(['A', clear ? '' : 'B']);
    });

    it.each([
      ['array first', undefined, 'D'],
      ['fixed field first', undefined, 'D'],
      ['array first', 'given', 'given'],
    ])('are used for a row with a fixed path (%s, value %s)', async (order, value, expected) => {
      const late = create('late');
      setup({ types: [late.option] });
      const list: FormlyFieldConfig = {
        key: 'list',
        type: 'repeat',
        fieldArray: () => ({ type: 'late', defaultValue: 'D' }),
      };
      const fields = [list, { key: 'list.0', type: 'input' }];
      const fixture = await render(order === 'array first' ? fields : fields.reverse(), { list: [] });
      instanceOf<RepeatType>(list).add(0, value);
      await flush();
      await late.resolve();

      expect(list.model).toEqual([expected]);
      expect(inputs(fixture)).toEqual([expected, expected]);
    });

    it.each([true, false])('are not added to a hidden group (hidden: %s)', async (hide) => {
      const late = create('late');
      setup({ types: [late.option, { name: 'group', component: GroupType }] });
      const list: FormlyFieldConfig = {
        key: 'list',
        type: 'repeat',
        fieldArray: () => ({
          fieldGroup: [
            { key: 'a', type: 'late', defaultValue: 'D' },
            { key: 'b', type: 'input' },
          ],
        }),
      };
      const group: FormlyFieldConfig = { key: 'g', type: 'group', fieldGroup: [list] };
      const fixture = await render([group], { g: { list: [] } });
      instanceOf<RepeatType>(list).add();
      await flush();
      if (hide) {
        group.hide = true;
        await check(group);
      }
      fixture.componentInstance.model.set({ g: { list: [{ b: 'm1' }] } });
      await flush();
      await late.resolve();

      expect(group.parent.model).toEqual({ g: { list: [hide ? { b: 'm1' } : { a: 'D', b: 'm1' }] } });
      expect(fixture.componentInstance.form.value).toEqual(hide ? {} : { g: { list: [{ a: 'D', b: 'm1' }] } });
    });
  });

  it.each([true, false])('keeps the rows disabled when a late row is removed (disabled: %s)', async (disabled) => {
    const fixed: FormlyFieldConfig = { key: 'g.list.0', type: 'input' };
    const { late, list, rows, fixture } = await renderRows(
      (l) => [{ key: 'g', type: 'group', fieldGroup: [l] }, fixed],
      { g: { list: ['x', 'y'] } },
    );
    rows.add(0, 'new');
    await flush();
    list.parent.props.disabled = disabled;
    await check(list.parent);
    rows.remove(0);
    await flush();
    await late.resolve();

    expect(list.fieldGroup.map((f) => f.formControl.disabled)).toEqual([disabled, disabled]);
    expect(fixed.formControl).toBe(list.fieldGroup[0].formControl);
    expect(inputs(fixture)).toEqual(['x', 'y', 'x']);
  });

  describe('a form that is built without a component', () => {
    const build = () => {
      const late = create('late');
      setup({ types: [late.option] });
      const model: Record<string, unknown> = {};
      const fields: FormlyFieldConfig[] = [
        { key: 'a', type: 'late' },
        { key: 'b', type: 'input', defaultValue: 'b' },
      ];
      const builder = TestBed.inject(FormlyFormBuilder);
      const form = new FormGroup({});
      builder.buildForm(form, fields, model, {});
      return { late, model, fields, form };
    };

    it('does not load the types', async () => {
      const { late, model, form } = build();
      delete model.b;
      await late.resolve();

      expect(late.loader).not.toHaveBeenCalled();
      expect(model).toEqual({});
      expect(Object.keys(form.controls)).toEqual(['a', 'b']);
      expect(form.valid).toBe(true);
    });

    it('loads them once the fields are displayed', async () => {
      const { late, model, fields, form } = build();
      const fixture = TestBed.createComponent(host);
      Object.assign(fixture.componentInstance, { form });
      fixture.componentInstance.fields.set(fields);
      fixture.componentInstance.model.set(model);
      fixture.autoDetectChanges();
      await flush();
      await late.resolve();

      expect(late.loader).toHaveBeenCalledTimes(kind === 'lazy' ? 1 : 0);
      expect(inputs(fixture)).toEqual(['', 'b']);
    });
  });

  it.each(['zoneless', 'zone'] as const)('displays a field that an OnPush type builds (%s)', async (mode) => {
    const late = create('late');
    setup({ mode, types: [late.option, { name: 'local', component: LocalType }] });
    const field: FormlyFieldConfig = { type: 'local' };
    const fixture = await render([field]);
    const local = { key: 'x', type: 'late', form: new FormGroup({}), model: { x: 'value' }, options: {} };
    instanceOf<LocalType>(field).local.set(field.options.build(local));
    await flush();
    await late.resolve();

    expect(inputs(fixture)).toEqual(['value']);
  });

  describe('form.disable()', () => {
    const renderForm = async (action: (form: FormGroup) => void) => {
      const late = create('late');
      setup({ types: [late.option] });
      const fields: FormlyFieldConfig[] = [
        { key: 'a', type: 'late' },
        { key: 'b', type: 'input' },
      ];
      const fixture = await render(fields, { a: 'a', b: 'b' });
      const { form } = fixture.componentInstance;
      action(form);
      await late.resolve();
      return { form, disabled: fields.map((f) => [f.formControl.disabled, f.props.disabled]) };
    };

    it('disables the form while it loads', async () => {
      const { form, disabled } = await renderForm((form) => form.disable());

      expect(form.status).toBe('DISABLED');
      expect(disabled).toEqual([
        [true, true],
        [true, true],
      ]);
    });

    it.each<[string, (form: FormGroup) => void]>([
      ['is not called', () => {}],
      ['is followed by enable()', (form) => (form.disable(), form.enable())],
    ])('leaves the form enabled when it %s', async (_, action) => {
      const { form, disabled } = await renderForm(action);

      expect(form.status).toBe('VALID');
      expect(disabled).toEqual([
        [false, false],
        [false, false],
      ]);
    });

    it('also disables the types that the first build reveals', async () => {
      const section = create('section', SectionType);
      const rich = create('rich', RichType);
      setup({ types: [section.option, rich.option] });
      const field: FormlyFieldConfig = { key: 'a', type: 'section' };
      const fixture = await render([field, { key: 'b', type: 'input' }]);
      fixture.componentInstance.form.disable();
      await section.resolve();
      await rich.resolve();

      expect(field.fieldGroup[0].formControl.disabled).toBe(true);
      expect(fixture.componentInstance.form.status).toBe('DISABLED');
    });

    it.each(['form', 'first row'])('disables what is asked while a row loads (%s)', async (target) => {
      const { late, list, rows, form } = await renderRows((l) => [l], { list: ['x'] });
      rows.add();
      await flush();
      (target === 'form' ? form : list.fieldGroup[0].formControl).disable();
      await flush();
      await late.resolve();

      expect(list.fieldGroup.map((f) => f.formControl.disabled)).toEqual([true, target === 'form']);
    });

    it.each([false, true])('does not disable a row that is added afterwards (enabled again: %s)', async (enable) => {
      const { late, list, rows, form } = await renderRows((l) => [l], { list: ['x'] });
      rows.add();
      await flush();
      form.disable();
      rows.add();
      await flush();
      if (enable) {
        form.enable();
      }
      await late.resolve();

      const disabled = enable ? [false, false, false] : [true, true, false];
      expect(list.fieldGroup.map((f) => f.formControl.disabled)).toEqual(disabled);
      expect(list.fieldGroup.map((f) => f.props.disabled)).toEqual(disabled);
    });

    it.each(['form', 'first field'])('disables what is asked while new fields load (%s)', async (target) => {
      const late = create('late');
      setup({ types: [late.option] });
      const top: FormlyFieldConfig = { key: 'top', type: 'input' };
      const z: FormlyFieldConfig = { key: 'z', type: 'late' };
      const fixture = await render([top], {});
      fixture.componentInstance.fields.set([top, z]);
      await flush();
      (target === 'form' ? fixture.componentInstance.form : top.formControl).disable();
      await late.resolve();

      expect([top, z].map((f) => f.formControl.disabled)).toEqual([true, target === 'form']);
    });
  });

  it.each([{}, { renderFormlyFieldElement: false }])(
    'runs the view hooks of a row once it is displayed %o',
    async (extras) => {
      const late = create('late');
      setup({ extras, types: [late.option] });
      const rendered: { fixture?: ComponentFixture<FormHost> } = {};
      const calls: string[] = [];
      const log = (name: string) => () => {
        calls.push(`${name}: ${extras.renderFormlyFieldElement === false ? '' : inputs(rendered.fixture)}`);
      };
      const list: FormlyFieldConfig = {
        key: 'list',
        type: 'repeat',
        fieldArray: () => ({
          type: 'late',
          hooks: {
            onInit: () => void calls.push('onInit'),
            afterContentInit: () => void calls.push('afterContentInit'),
            afterViewInit: log('afterViewInit'),
            onDestroy: () => void calls.push('onDestroy'),
          },
        }),
      };
      const fixture = (rendered.fixture = await render([list], { list: [] }));
      instanceOf<RepeatType>(list).add(0, 'value');
      await flush();
      await late.resolve();
      fixture.detectChanges();
      const view = extras.renderFormlyFieldElement === false ? 'afterViewInit: ' : 'afterViewInit: value';
      expect(calls).toEqual(['onInit', 'afterContentInit', view]);

      instanceOf<RepeatType>(list).remove(0);
      await flush();
      expect(calls.slice(3)).toEqual(['onDestroy']);
    },
  );

  describe('a field that failed to load', () => {
    const renderFailed = async (field: FormlyFieldConfig, group: FormlyFieldConfig = {}) => {
      const late = create('late', field.fieldGroup ? GroupType : InputType);
      setup({ types: [late.option, { name: 'group', component: GroupType }] });
      const root = {
        type: 'group',
        ...group,
        fieldGroup: [
          { type: 'late', ...field },
          { key: 'b', type: 'input' },
        ],
      };
      const fixture = await render([root], { a: 'old', b: 'b' });
      await late.reject();
      return { root: root as FormlyFieldConfig, fixture };
    };

    it.each<[string, FormlyFieldConfig, FormlyFieldConfig, object]>([
      ['its group is hidden', {}, { expressions: { hide: 'model.off' } }, {}],
      ['it is hidden itself', { expressions: { hide: 'model.off' } }, {}, { b: 'b' }],
      [
        'its group without a key is hidden',
        { fieldGroup: [{ key: 'a', type: 'input' }], key: undefined },
        { expressions: { hide: 'model.off' } },
        {},
      ],
      ['resetOnHide is off', { resetOnHide: false }, { expressions: { hide: 'model.off' } }, { a: 'old' }],
    ])('has the right model when %s', async (_, field, group, expected) => {
      const { root, fixture } = await renderFailed({ key: 'a', ...field }, group);
      root.model.off = true;
      await check(root.parent);

      expect(root.model).toEqual({ ...expected, off: true });
      expect(fixture.componentInstance.form.valid).toBe(true);
    });

    it('has the right model when the application hides its group', async () => {
      const { root, fixture } = await renderFailed({ key: 'a' });
      root.hide = true;
      await check(root);

      expect(root.model).toEqual({});
      expect(fixture.componentInstance.modelChange.mock.lastCall).toEqual([{}]);
    });

    describe.each(['first', 'last'])('with the same key as an input (%s)', (position) => {
      const renderShared = async (late: FormlyFieldConfig, input: FormlyFieldConfig = { key: 'x', type: 'input' }) => {
        const type = create('late', late.fieldGroup ? GroupType : InputType);
        setup({ types: [type.option, { name: 'group', component: GroupType }] });
        const fields = position === 'first' ? [late, input] : [input, late];
        const fixture = await render(fields, late.fieldGroup ? { g: { x: 'x', y: 'y' } } : { x: 'x' });
        await type.reject();
        const elements = fixture.nativeElement.querySelectorAll('input');
        typeInto(elements[position === 'first' ? elements.length - 1 : 0], 'edited');
        await flush();
        return { late, input, root: late.parent, fixture, form: fixture.componentInstance.form };
      };
      const hide = async (field: FormlyFieldConfig) => {
        field.hide = true;
        await check(field.parent);
      };

      it('keeps the value until both are hidden', async () => {
        const { late, input, root, fixture, form } = await renderShared({ key: 'x', type: 'late' });
        await hide(late);
        expect(root.model).toEqual({ x: 'edited' });
        expect(form.value).toEqual({ x: 'edited' });
        expect(form.valid).toBe(true);
        expect(fixture.componentInstance.modelChange.mock.lastCall).toEqual([{ x: 'edited' }]);

        await hide(input);
        expect(root.model).toEqual({});
      });

      it('keeps the value when the input is hidden first', async () => {
        const { late, input, root } = await renderShared({ key: 'x', type: 'late' });
        await hide(input);
        expect(root.model).toEqual({ x: 'edited' });

        await hide(late);
        expect(root.model).toEqual({});
      });

      // With an eager type the shared control gets its first value back.
      it.runIf(kind === 'lazy')('keeps the value of an input for a key of a hidden group', async () => {
        const fieldGroup = [
          { key: 'x', type: 'input' },
          { key: 'y', type: 'input' },
        ];
        const { late, root } = await renderShared(
          { key: 'g', type: 'late', fieldGroup },
          { key: 'g.x', type: 'input' },
        );
        await hide(late);

        expect(root.model).toEqual({ g: { x: 'edited' } });
      });
    });

    describe.each(['type', 'wrapper'])('because of its %s', (part) => {
      const renderHidden = async (hide: FormlyFieldConfig['expressions'][string], field: FormlyFieldConfig = {}) => {
        const type = create('late');
        const wrapper = lazy('box', TestWrapper);
        setup({
          types: [type.option],
          wrappers: [kind === 'lazy' ? wrapper.option : { name: 'box', component: TestWrapper }],
        });
        const late = part === 'type' ? { type: 'late' } : { type: 'input', wrappers: ['box'] };
        const fixture = await render([
          { key: 'a', type: 'input' },
          { key: 'x', ...late, props: { required: true }, expressions: { hide }, ...field },
        ]);
        await type.reject();
        await wrapper.reject();
        return { fixture, form: fixture.componentInstance.form };
      };

      it.each(['signal', 'subject'])('follows a %s that hides it', async (source) => {
        const value = signal(true);
        const subject = new BehaviorSubject(true);
        const set = async (hide: boolean) => {
          value.set(hide);
          subject.next(hide);
          await flush();
        };
        const { form, fixture } = await renderHidden(source === 'signal' ? value : subject);
        expect(form.valid).toBe(true);

        await set(false);
        expect(form.valid).toBe(false);
        await set(true);
        expect(form.valid).toBe(true);

        fixture.destroy();
        expect(subject.observed).toBe(false);
      });

      it.each<[string, FormlyFieldConfig['expressions'][string]]>([
        ['a string', 'model.a !== "show"'],
        ['a function', ({ model }) => model.a !== 'show'],
      ])('uses %s instead of the initial value of hide', async (_, hide) => {
        const { form, fixture } = await renderHidden(hide, { hide: true });
        expect(form.valid).toBe(true);

        typeInto(fixture.nativeElement.querySelector('input'), 'show');
        await flush();
        expect(form.valid).toBe(false);
        typeInto(fixture.nativeElement.querySelector('input'), 'hide');
        await flush();
        expect(form.valid).toBe(true);
      });

      it('stays hidden without a value of its Observable', async () => {
        const { form } = await renderHidden(new Subject<boolean>(), { hide: true });

        expect(form.valid).toBe(true);
      });

      it('stays hidden in a hidden group', async () => {
        const { form } = await renderHidden(undefined, {
          key: undefined,
          type: undefined,
          wrappers: [],
          hide: true,
          fieldGroup: [
            {
              key: 'x',
              ...(part === 'type' ? { type: 'late' } : { type: 'input', wrappers: ['box'] }),
              props: { required: true },
              expressions: { hide: () => false },
            },
          ],
          expressions: {},
        });

        expect(form.valid).toBe(true);
      });
    });

    it.each(['signal', 'subject'])('follows a %s when its type is loaded after the wrapper failed', async (source) => {
      const type = create('late');
      const wrapper = lazy('box', TestWrapper);
      setup({
        types: [type.option],
        wrappers: [kind === 'lazy' ? wrapper.option : { name: 'box', component: TestWrapper }],
      });
      const value = signal(true);
      const subject = new BehaviorSubject(true);
      const list: FormlyFieldConfig = {
        key: 'list',
        type: 'repeat',
        fieldArray: () => ({
          type: 'late',
          wrappers: ['box'],
          props: { required: true },
          expressions: { hide: source === 'signal' ? value : subject },
        }),
      };
      const fixture = await render([list]);
      instanceOf<RepeatType>(list).add();
      await flush();
      await wrapper.reject();
      await type.resolve();
      const { form } = fixture.componentInstance;
      expect(form.valid).toBe(true);

      value.set(false);
      subject.next(false);
      await flush();
      expect(form.valid).toBe(false);
      value.set(true);
      subject.next(true);
      await flush();
      expect(form.valid).toBe(true);
    });

    describe('in a form that is part of another form', () => {
      const renderNested = async (required = true) => {
        const late = create('late');
        setup({ types: [late.option] });
        const group = new FormGroup({});
        const outer = new FormGroup({ name: new FormControl('name'), nested: new FormGroup({ group }) });
        const fixture = TestBed.createComponent(host);
        const fields: FormlyFieldConfig[] = [
          { key: 'a', type: 'input', props: { disabled: true } },
          { key: 'x', type: 'late', props: { required } },
        ];
        fixture.componentInstance.form = group;
        fixture.componentInstance.fields.set(fields);
        fixture.autoDetectChanges();
        await flush();
        await late.reject();
        return { fixture, fields, group, outer };
      };

      it('keeps the other form invalid while its only other field is disabled', async () => {
        const { outer, group, fields } = await renderNested();
        expect(outer.valid).toBe(false);

        outer.get('name').setValue('other');
        expect(outer.valid).toBe(false);
        fields[0].props.disabled = false;
        await flush();
        fields[0].props.disabled = true;
        await flush();
        expect(outer.valid).toBe(false);

        group.disable();
        expect(outer.valid).toBe(true);
        group.enable();
        expect(outer.valid).toBe(false);
      });

      it.each<[string, (fixture: ComponentFixture<FormHost>, field: FormlyFieldConfig) => void]>([
        ['the field is hidden', (_, field) => ((field.hide = true), field.options.detectChanges(field.parent))],
        ['the fields are replaced', ({ componentInstance: { fields } }) => fields.set([{ key: 'b', type: 'input' }])],
      ])('makes the other form valid when %s', async (_, action) => {
        const { outer, fixture, fields } = await renderNested();
        action(fixture, fields[1]);
        await flush();

        expect(outer.valid).toBe(true);
        expect(outer.errors).toBeNull();
        expect(outer.get('nested').errors).toBeNull();
      });

      it('leaves the other form valid when the field is displayed again in a disabled form', async () => {
        const { outer, group, fields } = await renderNested();
        group.disable();
        for (const hide of [true, false]) {
          fields[1].hide = hide;
          await check(fields[1].parent);
          expect(outer.valid).toBe(true);
        }

        group.enable();
        expect(outer.valid).toBe(false);
      });

      it('follows the form to another form', async () => {
        const { outer, group, fixture } = await renderNested();
        (outer.get('nested') as FormGroup).removeControl('group');
        expect(outer.valid).toBe(true);

        const other: FormGroup = new FormGroup({ name: new FormControl('name') });
        other.addControl('group', group);
        typeInto(fixture.nativeElement.querySelector('input'), 'typed');
        await flush();
        expect(other.valid).toBe(false);
        expect(outer.valid).toBe(true);
      });

      it('leaves nothing behind when it is destroyed', async () => {
        const { outer, fixture } = await renderNested(false);
        fixture.destroy();

        expect(outer.valid).toBe(true);
        outer.get('name').setValue('other');
        expect(outer.valid).toBe(true);
        expect([outer, outer.get('nested')].map((form) => [form.errors, form.validator])).toEqual([
          [null, null],
          [null, null],
        ]);
      });
    });

    it('keeps its value while it is visible', async () => {
      const { root } = await renderFailed({ key: 'a' });
      await check(root);

      expect(root.model).toEqual({ a: 'old', b: 'b' });
    });
  });
});
