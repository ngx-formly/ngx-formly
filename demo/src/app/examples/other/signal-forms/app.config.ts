import { ApplicationConfig } from '@angular/core';
import { provideFormlyCore } from '@ngx-formly/core';
import { provideFormlySignals } from '@ngx-formly/core/signals';
import { withFormlyBootstrap } from '@ngx-formly/bootstrap';

export const appConfig: ApplicationConfig = {
  providers: [
    provideFormlySignals(),
    provideFormlyCore([
      ...withFormlyBootstrap(),
      { validationMessages: [{ name: 'required', message: 'This field is required' }] },
    ]),
  ],
};
