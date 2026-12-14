import { NO_ERRORS_SCHEMA } from '@angular/core';
import { createFieldComponent } from '@ngx-formly/core/testing';
import { FormlySelectModule } from '@ngx-formly/core/select';
import { action } from '@nativescript/core/ui/dialogs';
import { FormlyFieldSelect } from './select.type';

vi.mock('@nativescript/core/ui/dialogs');

describe('ui-nativescript: Select Type', () => {
  const options = [
    { label: 'One', value: 1 },
    { label: 'Two', value: 2 },
  ];

  const setup = (opts = options) => {
    const result = createFieldComponent(
      { key: 'choice', type: 'select', props: { options: opts } },
      {
        declarations: [FormlyFieldSelect],
        imports: [FormlySelectModule],
        config: { types: [{ name: 'select', component: FormlyFieldSelect }] },
        schemas: [NO_ERRORS_SCHEMA],
      },
    );

    return {
      field: result.field,
      select: result.query('formly-field-ns-select').componentInstance as FormlyFieldSelect,
    };
  };

  it('patches the form control with the chosen option', async () => {
    vi.mocked(action).mockResolvedValue('Two');
    const { field, select } = setup();

    select.tap(options);
    await new Promise((resolve) => setTimeout(resolve));

    expect(field.formControl.value).toBe(2);
  });

  it.each([undefined, '', 'Cancel'])('ignores a dismissed dialog that resolves with %p', async (result) => {
    // Capture the promises chained onto the dialog result, so a throw inside the handler is observable.
    const dialog = Promise.resolve(result);
    const chained: Promise<unknown>[] = [];
    const then = dialog.then.bind(dialog);
    dialog.then = ((...args: Parameters<typeof then>) => {
      const next = then(...args);
      chained.push(next);
      return next;
    }) as typeof dialog.then;
    vi.mocked(action).mockReturnValue(dialog as Promise<string>);
    const { field, select } = setup();

    select.tap(options);

    await expect(Promise.all(chained)).resolves.toBeDefined();
    expect(field.formControl.value).toBeUndefined();
  });

  it('keeps the value when a dismissal resolves with an empty string and an option has an empty label', async () => {
    const blankOptions = [
      { label: 'One', value: 1 },
      { label: '', value: 2 },
    ];
    // Android resolves '' on dismissal only when no cancel button text is passed.
    vi.mocked(action).mockImplementation(async (opts) => (opts.cancelButtonText ? opts.cancelButtonText : ''));
    const { field, select } = setup(blankOptions);
    field.formControl.setValue(1);

    select.tap(blankOptions);
    await new Promise((resolve) => setTimeout(resolve));

    expect(field.formControl.value).toBe(1);
  });

  it('sets the blank option when it is chosen explicitly', async () => {
    const blankOptions = [
      { label: 'One', value: 1 },
      { label: '', value: 2 },
    ];
    vi.mocked(action).mockResolvedValue('');
    const { field, select } = setup(blankOptions);
    field.formControl.setValue(1);

    select.tap(blankOptions);
    await new Promise((resolve) => setTimeout(resolve));

    expect(field.formControl.value).toBe(2);
  });
});
