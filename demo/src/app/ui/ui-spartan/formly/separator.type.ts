import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FieldType } from '@ngx-formly/core';
import { HlmSeparator } from '@spartan-ng/helm/separator';

@Component({
  selector: 'formly-spartan-separator',
  imports: [HlmSeparator],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The separator is an inline element, which would leave room for a line of text around it.
  host: { class: 'flex' },
  template: `<hlm-separator />`,
})
export class FormlySpartanSeparator extends FieldType {}
