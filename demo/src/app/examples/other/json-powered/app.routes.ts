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
              <p>The app registers <code>formatColor</code> with the CSP-safe parser using
              <code>withFormlyFieldExpression()</code>. A template literal in <code>user-form.json</code>
              calls it to display the color name.</p>
              <p>In <code>mapFields</code>, <code>compileExpression()</code> reads the follow-up question's
              <code>hide</code> rule once. Each radio label previews the result for that choice.
              Formly applies the same rule when you select a color.</p>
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
