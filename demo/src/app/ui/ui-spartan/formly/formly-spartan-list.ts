import { ActiveDescendantKeyManager } from '@angular/cdk/a11y';
import { afterEveryRender, ElementRef, inject } from '@angular/core';

interface ListItem {
  /** Whether the search still shows the item. Only the combobox keeps the others. */
  visible?: () => boolean;
}

/** What spartan's autocomplete and combobox have in common. */
interface SpartanList {
  readonly keyManager: Pick<ActiveDescendantKeyManager<any>, 'activeItem' | 'setActiveItem'>;
  readonly items: () => readonly object[];
  close(): void;
}

/**
 * Keeps the list of a text box in line with the field: closed while the field is read-only, and without a highlight on
 * an option that is no longer listed. Call it in the constructor of the field type.
 */
export function guardList(list: () => SpartanList, isReadonly: () => boolean): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  afterEveryRender(() => {
    const { keyManager, items } = list();
    const active: ListItem | null = keyManager.activeItem;
    // Otherwise Enter would still pick it.
    if (active && !(items().includes(active) && (active.visible?.() ?? true))) {
      keyManager.setActiveItem(-1);
    }
    // The field can become read-only while its list is open.
    if (isReadonly()) {
      list().close();
    }
  });

  // Capture, so this runs before spartan opens the list or changes the value, which it also does when read-only.
  host.addEventListener(
    'keydown',
    (event) => {
      if (!isReadonly() || !['ArrowDown', 'ArrowUp', 'Enter', 'Escape'].includes(event.key)) {
        return;
      }
      event.stopPropagation();
      // As in spartan, Enter doesn't submit the form.
      if (event.key === 'Enter') {
        event.preventDefault();
      }
    },
    true,
  );
}
