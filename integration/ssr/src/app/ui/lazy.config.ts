import { Routes } from '@angular/router';
import { withFormlyBootstrap } from '@ngx-formly/bootstrap';
import { provideFormlyCore } from '@ngx-formly/core';
import { LazyComponent } from './lazy.component';

export const appRoutes: Routes = [
  {
    path: '',
    component: LazyComponent,
    providers: [
      provideFormlyCore([
        ...withFormlyBootstrap(),
        {
          types: [{ name: 'lazy', loadComponent: () => import('./lazy.type') }],
          wrappers: [{ name: 'lazy', loadComponent: () => import('./lazy.wrapper').then((m) => m.LazyWrapper) }],
        },
      ]),
    ],
  },
];
