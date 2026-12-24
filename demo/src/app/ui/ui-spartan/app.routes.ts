import { Routes } from '@angular/router';
import { ExamplesRouterViewerComponent } from '../../shared';
import { debugFields } from '../common';
import { AppComponent } from './app.component';
import { appConfig } from './app.config';
import { examples } from './examples';

const fieldGroupClassName = 'grid grid-cols-2 gap-4';

export const appRoutes: Routes = [
  {
    path: '',
    component: AppComponent,
    providers: appConfig.providers,
    children: [
      {
        path: '',
        component: ExamplesRouterViewerComponent,
        data: {
          debugFields: debugFields.map((field) => ({ ...field, fieldGroupClassName })),
          type: 'spartan',
          examples,
        },
      },
    ],
  },
];
