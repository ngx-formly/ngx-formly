import { Component } from '@angular/core';
import { FieldWrapper } from '@ngx-formly/core';

@Component({
  selector: 'formly-app-lazy-wrapper',
  template: '<div class="lazy-wrapper">lazy wrapper <ng-container #fieldComponent /></div>',
})
export class LazyWrapper extends FieldWrapper {}
