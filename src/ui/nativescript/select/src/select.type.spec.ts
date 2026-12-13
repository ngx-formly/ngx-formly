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

  const setup = () => {
    const result = createFieldComponent(
      { key: 'choice', type: 'select', props: { options } },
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
});
