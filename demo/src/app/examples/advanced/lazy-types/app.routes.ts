import appComponentHtmlSource from './app.component.html?raw' with { loader: 'text' };
import appComponentTsSource from './app.component.ts?raw' with { loader: 'text' };
import appConfigTsSource from './app.config.ts?raw' with { loader: 'text' };
import panelWrapperTsSource from './panel.wrapper.ts?raw' with { loader: 'text' };
import ratingTypeTsSource from './rating.type.ts?raw' with { loader: 'text' };
import { Routes } from '@angular/router';
import { AppComponent } from './app.component';
import { ExamplesRouterViewerComponent } from 'demo/src/app/shared';
import { appConfig } from './app.config';

export const appRoutes: Routes = [
  {
    path: '',
    component: ExamplesRouterViewerComponent,
    providers: appConfig.providers,
    data: {
      examples: [
        {
          title: 'Lazy Loaded Types',
          description: `
              The <code>rating</code> type and the <code>panel</code> wrapper use <code>loadComponent</code>.
              They are downloaded the first time a form needs them, and the form is displayed once they are ready.
            `,
          component: AppComponent,
          files: [
            {
              file: 'app.component.html',
              filecontent: appComponentHtmlSource,
            },
            {
              file: 'app.component.ts',
              filecontent: appComponentTsSource,
            },
            {
              file: 'app.config.ts',
              filecontent: appConfigTsSource,
            },
            {
              file: 'rating.type.ts',
              filecontent: ratingTypeTsSource,
            },
            {
              file: 'panel.wrapper.ts',
              filecontent: panelWrapperTsSource,
            },
          ],
        },
      ],
    },
  },
];
