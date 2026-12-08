import { InjectionToken, NgZone } from '@angular/core';
import { FormlyFieldConfig } from './models';
import { FormlyConfig } from './services/formly.config';

interface WebMcpLoader {
  canLoad(field: FormlyFieldConfig, defaultEnabled: boolean): boolean;
  load(): Promise<{
    createWebMcp(
      root: () => FormlyFieldConfig,
      config: FormlyConfig,
      zone: NgZone,
    ): { refresh(): void; destroy(): void };
  }>;
}

export const FORMLY_WEB_MCP = new InjectionToken<WebMcpLoader>('FORMLY_WEB_MCP');
