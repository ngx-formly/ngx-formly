import { ApplicationConfig } from '@angular/core';
import { provideFormlyCore } from '@ngx-formly/core';
import { withFormlySpartan } from './formly/formly-spartan.config';

export const appConfig: ApplicationConfig = {
  providers: [
    provideFormlyCore([
      ...withFormlySpartan(),
      {
        validationMessages: [{ name: 'required', message: 'This field is required' }],
      },
    ]),
  ],
};
