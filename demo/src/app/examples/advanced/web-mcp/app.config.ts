import { ApplicationConfig } from '@angular/core';
import { provideFormlyCore } from '@ngx-formly/core';
import { provideFormlyWebMcp } from '@ngx-formly/core/web-mcp';
import { withFormlyBootstrap } from '@ngx-formly/bootstrap';
import { RepeatTypeComponent } from './repeat-section.type';

export const appConfig: ApplicationConfig = {
  providers: [
    provideFormlyWebMcp(),
    provideFormlyCore([
      ...withFormlyBootstrap(),
      {
        extras: { webMcp: true },
        types: [{ name: 'repeat', component: RepeatTypeComponent }],
        validationMessages: [{ name: 'required', message: 'This field is required.' }],
      },
    ]),
  ],
};
