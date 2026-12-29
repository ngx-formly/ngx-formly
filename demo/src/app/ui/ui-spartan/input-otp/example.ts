import appComponentHtmlSource from './app.component.html?raw' with { loader: 'text' };
import appComponentTsSource from './app.component.ts?raw' with { loader: 'text' };
import { AppComponent as InputOtpAppComponent } from './app.component';

// Not in an `index.ts`: the MCP server exports those as standalone examples, and this one needs the project's helm.
export const InputOtpExampleConfig = {
  title: 'Input OTP type',
  component: InputOtpAppComponent,
  debug: true,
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
