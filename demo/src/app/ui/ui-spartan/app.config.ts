import { ApplicationConfig } from '@angular/core';
import { provideFormlyCore } from '@ngx-formly/core';
import { withFormlySpartan } from './formly/formly-spartan.config';

export const appConfig: ApplicationConfig = {
  providers: [
    provideFormlyCore([
      ...withFormlySpartan(),
      {
        types: [
          { name: 'toggle', extends: 'switch' },
          { name: 'datepicker', extends: 'date-picker' },
        ],
        validationMessages: [{ name: 'required', message: 'This field is required' }],
      },
    ]),
  ],
};
