import appComponentHtmlSource from './app.component.html?raw' with { loader: 'text' };
import appComponentTsSource from './app.component.ts?raw' with { loader: 'text' };
import userServiceTsSource from './user.service.ts?raw' with { loader: 'text' };
import userJsonSource from '../../../../assets/json-powered/user_json?raw' with { loader: 'text' };
import userFormJsonSource from '../../../../assets/json-powered/user-form_json?raw' with { loader: 'text' };
import colorsJsonSource from '../../../../assets/json-powered/colors_json?raw' with { loader: 'text' };
import appConfigTsSource from './app.config.ts?raw' with { loader: 'text' };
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
          title: 'JSON powered',
          description: `
              <p>Switch between Green and Blue to see the follow-up question change. Clear the first name
              or enter only spaces to disable the answer.</p>
              <p>A template literal in <code>user-form.json</code> inserts the selected color into the label.
              <code>withFormlyFieldExpression()</code> enables the CSP-safe parser. The component uses
              <code>mapFields</code> to load the color options separately.</p>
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
              file: 'user.service.ts',
              filecontent: userServiceTsSource,
            },
            {
              file: 'assets/json-powered/user.json',
              filecontent: userJsonSource,
            },
            {
              file: 'assets/json-powered/user-form.json',
              filecontent: userFormJsonSource,
            },
            {
              file: 'assets/json-powered/colors.json',
              filecontent: colorsJsonSource,
            },
            {
              file: 'app.config.ts',
              filecontent: appConfigTsSource,
            },
          ],
        },
      ],
    },
  },
];
