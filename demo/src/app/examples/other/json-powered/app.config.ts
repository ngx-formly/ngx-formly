import { ApplicationConfig } from '@angular/core';
import { provideFormlyCore, withFormlyFieldExpression } from '@ngx-formly/core';
import { withFormlyBootstrap } from '@ngx-formly/bootstrap';

import { UserService } from './user.service';
import { provideHttpClient, withXhr } from '@angular/common/http';

function formatColor(value: unknown): string {
  return value === 'green' ? 'Green' : value === 'blue' ? 'Blue' : 'this color';
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withXhr()),
    provideFormlyCore([
      ...withFormlyBootstrap(),
      withFormlyFieldExpression({ functions: { formatColor } }),
      {
        validationMessages: [{ name: 'required', message: 'This field is required' }],
      },
    ]),

    UserService,
  ],
};
