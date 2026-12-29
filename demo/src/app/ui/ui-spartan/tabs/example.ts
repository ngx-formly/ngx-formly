import appComponentHtmlSource from './app.component.html?raw' with { loader: 'text' };
import appComponentTsSource from './app.component.ts?raw' with { loader: 'text' };
import { AppComponent as TabsAppComponent } from './app.component';

// Not in an `index.ts`: the MCP server exports those as standalone examples, and this one needs the project's helm.
export const TabsExampleConfig = {
  title: 'Tabs type',
  component: TabsAppComponent,
  debug: false,
  files: [
    {
      file: 'app.component.html',
      filecontent: appComponentHtmlSource,
    },
    {
      file: 'app.component.ts',
      filecontent: appComponentTsSource,
    },
  ],
};
