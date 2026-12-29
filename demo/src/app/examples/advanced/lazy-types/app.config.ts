import { ApplicationConfig } from '@angular/core';
import { withFormlyBootstrap } from '@ngx-formly/bootstrap';
import { provideFormlyCore } from '@ngx-formly/core';

export const appConfig: ApplicationConfig = {
  providers: [
    provideFormlyCore([
      ...withFormlyBootstrap(),
      {
        types: [
          {
            name: 'rating',
            loadComponent: () => import('./rating.type').then((m) => m.RatingTypeComponent),
            wrappers: ['form-field'],
          },
        ],
        wrappers: [
          { name: 'panel', loadComponent: () => import('./panel.wrapper').then((m) => m.PanelWrapperComponent) },
        ],
        validationMessages: [{ name: 'required', message: 'This field is required' }],
      },
    ]),
  ],
};
