import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID, Provider } from '@angular/core';
import { FormlyFieldConfig, ɵFORMLY_WEB_MCP } from '@ngx-formly/core';
import { modelContext } from './model-context';

function participates(field: FormlyFieldConfig, inherited: boolean): boolean {
  const enabled = field.webMcp ?? inherited;
  return field.fieldGroup
    ? field.fieldGroup.some((child) => child && participates(child, enabled))
    : enabled && !!field.formControl;
}

/**
 * Enables lazy WebMCP support for participating fields in this injector.
 * @experimental
 */
export function provideFormlyWebMcp(): Provider {
  return {
    provide: ɵFORMLY_WEB_MCP,
    useFactory: () =>
      isPlatformBrowser(inject(PLATFORM_ID))
        ? {
            canLoad: (field: FormlyFieldConfig, defaultEnabled: boolean) =>
              !!modelContext() && participates(field, defaultEnabled),
            load: () => import('./web-mcp'),
          }
        : null,
  };
}
