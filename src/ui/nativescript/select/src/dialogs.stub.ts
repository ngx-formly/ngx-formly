// Test-only stand-in: `@nativescript/core/ui/dialogs` has no index.js outside the NativeScript runtime.
export const action = async (_options: {
  title?: string;
  cancelButtonText?: string;
  actions: string[];
}): Promise<string | undefined> => undefined;
