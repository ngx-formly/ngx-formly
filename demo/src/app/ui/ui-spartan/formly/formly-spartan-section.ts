import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  OnInit,
  Renderer2,
  SecurityContext,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DomSanitizer } from '@angular/platform-browser';
import {
  FieldGroupTypeConfig,
  FieldType,
  FormlyExtension,
  FormlyFieldConfig,
  FormlyFieldProps,
} from '@ngx-formly/core';
import { sectionTypes } from './formly-spartan-disabled';

export interface FormlySpartanSectionProps extends FormlyFieldProps {
  /** Read out after the label of a section with an error. */
  errorText?: string;
}

/** Shows `props.label` or `props.description`, as HTML only with `props.allowHtml`. */
@Directive({ selector: '[formlySpartanText]' })
export class FormlySpartanText {
  readonly text = input<string | undefined>(undefined, { alias: 'formlySpartanText' });
  readonly html = input(false, { transform: booleanAttribute });

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const renderer = inject(Renderer2);
    const sanitizer = inject(DomSanitizer);
    effect(() => {
      const text = this.text() ?? '';
      if (this.html()) {
        renderer.setProperty(element, 'innerHTML', sanitizer.sanitize(SecurityContext.HTML, text));
      } else {
        renderer.setProperty(element, 'textContent', text);
      }
    });
  }
}

/** The label of a section that can be closed. It shows when a field inside has an error. */
@Component({
  selector: 'formly-spartan-section-label',
  imports: [FormlySpartanText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex items-center gap-1.5', '[class.text-destructive]': 'invalid()' },
  template: `
    <span [formlySpartanText]="text()" [html]="html()"></span>
    @if (invalid()) {
      <span class="bg-destructive size-1.5 shrink-0 rounded-full" aria-hidden="true"></span>
      <span class="sr-only">{{ errorText() ?? 'has errors' }}</span>
    }
  `,
})
export class FormlySpartanSectionLabel {
  readonly text = input<string>();
  readonly html = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly errorText = input<string>();
}

/** Base class for types that show each entry of `fieldGroup` behind a trigger. */
@Directive()
export abstract class FormlySpartanSections<P extends FormlySpartanSectionProps>
  extends FieldType<FieldGroupTypeConfig<P>>
  implements FormlyExtension, OnInit
{
  protected readonly hasShownError = hasShownError;
  private readonly destroyRef = inject(DestroyRef);
  private readonly changes = signal(0);

  /** The entries. Reading them also makes the template follow Formly's changes to them, such as hiding one. */
  protected get sections(): FormlyFieldConfig[] {
    this.changes();
    return this.field.fieldGroup ?? [];
  }

  /** Formly calls this before it builds the entries, also for a type that extends this one. */
  prePopulate(field: FormlyFieldConfig): void {
    sectionTypes.add(field);
  }

  ngOnInit(): void {
    // A signal, because an observable can hide an entry while this component is being checked.
    this.options.fieldChanges
      ?.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => untracked(() => this.changes.update((count) => count + 1)));
  }
}

/** Gives access to Formly's own `showError` for a field that this component doesn't render itself. */
class FieldState extends FieldType {}

/** Whether Formly shows an error on the field or on any field inside it. */
export function hasShownError(field: FormlyFieldConfig): boolean {
  if (field.hide) {
    return false;
  }
  // A group without a key uses the control of its parent, so errors on that control aren't its own.
  const hasOwnError = field.formControl !== field.form && !!field.formControl?.errors;
  return (
    (hasOwnError && !!Object.assign(new FieldState(), { field }).showError) ||
    !!field.fieldGroup?.some((child) => hasShownError(child))
  );
}
