import { ActiveDescendantKeyManager } from '@angular/cdk/a11y';
import { afterEveryRender, ElementRef, inject } from '@angular/core';
import { FormlyFieldConfig } from '@ngx-formly/core';

interface ListItem {
  /** Whether the search still shows the item. Only the combobox keeps the others. */
  visible?: () => boolean;
}

/** What spartan's autocomplete and combobox have in common. */
interface SpartanList {
  readonly keyManager: Pick<ActiveDescendantKeyManager<any>, 'activeItem' | 'setActiveItem'>;
  readonly items: () => readonly object[];
}

/**
 * Closes the popup of a field that became disabled or read-only while it was open. Pass spartan's popover: a disabled
 * select or combobox ignores its own `close()`. Call it in the constructor of the field type.
 */
export function closeWhile(isLocked: () => boolean, popup: () => { close(): void } | undefined): void {
  afterEveryRender(() => {
    if (isLocked()) {
      popup()?.close();
    }
  });
}

/**
 * Keeps the list of a text box in line with the field: no highlight on an option that is no longer listed, and no keys
 * that change a read-only value. Call it in the constructor of the field type.
 */
export function guardList(list: () => SpartanList, field: () => FormlyFieldConfig): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  afterEveryRender(() => {
    const { keyManager, items } = list();
    const active: ListItem | null = keyManager.activeItem;
    // Otherwise Enter would still pick it.
    if (active && !(items().includes(active) && (active.visible?.() ?? true))) {
      keyManager.setActiveItem(-1);
    }
  });

  // Capture, so this runs before spartan opens the list or changes the value, which it also does when read-only.
  host.addEventListener(
    'keydown',
    (event) => {
      const input = event.target as Element;
      const { props } = field();
      if (
        !props?.readonly ||
        !input.matches('input') ||
        !['ArrowDown', 'ArrowUp', 'Enter', 'Escape'].includes(event.key)
      ) {
        return;
      }
      event.stopPropagation();
      if (event.key === 'Escape') {
        // Only spartan's input must miss it: a dialog around the form closes on it.
        const copy = new KeyboardEvent(event.type, event);
        input.parentElement?.dispatchEvent(copy);
        if (copy.defaultPrevented) {
          event.preventDefault();
        }
        return;
      }
      props.keydown?.(field(), event);
      // As in spartan, Enter doesn't submit the form.
      if (event.key === 'Enter') {
        event.preventDefault();
      }
    },
    true,
  );
}
