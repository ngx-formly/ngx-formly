import type { FormlyWebMcpInputSchema } from './fields';

interface FormlyWebMcpTool {
  name: string;
  description: string;
  inputSchema: FormlyWebMcpInputSchema;
  annotations: { untrustedContentHint: boolean; consequentialHint?: boolean };
  execute: (args: unknown, context?: { signal?: AbortSignal }) => Promise<unknown>;
}

interface FormlyWebMcpModelContext {
  registerTool(tool: FormlyWebMcpTool, options: { signal: AbortSignal }): unknown;
}

export function modelContext(): FormlyWebMcpModelContext | undefined {
  const hosts = globalThis as unknown as {
    document?: { modelContext?: FormlyWebMcpModelContext };
    navigator?: { modelContext?: FormlyWebMcpModelContext };
  };
  return [hosts.document?.modelContext, hosts.navigator?.modelContext].find(
    (context) => typeof context?.registerTool === 'function',
  );
}
