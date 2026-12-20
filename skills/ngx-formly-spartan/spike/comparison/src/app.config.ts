import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideFormlyCore } from '@ngx-formly/core';
import { routes } from './app.routes';
import { withFormlySpartan as before } from './formly/formly-spartan.config';
import { withFormlySpartan as after } from './formly2/formly-spartan.config';

const withFormlySpartan = location.search.includes('after') ? after : before;

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideFormlyCore([
      ...withFormlySpartan(),
      { validationMessages: [{ name: 'required', message: 'This field is required' }] },
    ]),
  ],
};
