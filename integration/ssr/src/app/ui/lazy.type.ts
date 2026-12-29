import { Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldType, FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';

@Component({
  selector: 'formly-app-lazy-type',
  imports: [ReactiveFormsModule, FormlyAttributes],
  template: '<input [formControl]="formControl" [formlyAttributes]="field" />',
})
export default class LazyType extends FieldType<FieldTypeConfig> {
  override defaultOptions = { defaultValue: 'lazy default' };
}
