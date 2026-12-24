import { AsyncPipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import { UntypedFormGroup, ReactiveFormsModule } from '@angular/forms';
import { FormlyForm, FormlyFormOptions, FormlyFieldConfig, FormlyValueChangeEvent } from '@ngx-formly/core';
import { compileExpression } from '@ngx-formly/core/expressions';
import { UserService } from './user.service';

import { startWith, takeUntil } from 'rxjs/operators';
import { Observable, Subject } from 'rxjs';

@Component({
  selector: 'formly-app-example',
  templateUrl: './app.component.html',
  imports: [AsyncPipe, ReactiveFormsModule, FormlyForm],
})
export class AppComponent implements OnDestroy {
  private destroy$: Subject<void> = new Subject<void>();
  form = new UntypedFormGroup({});
  options: FormlyFormOptions = {};
  model: { firstName: string; lastName: string };
  fields: FormlyFieldConfig[];
  firstName$: Observable<string>;

  constructor(
    private userService: UserService,
    private changeDetectorRef: ChangeDetectorRef,
  ) {
    this.userService
      .getUserData()
      .pipe(takeUntil(this.destroy$))
      .subscribe(([model, fields]) => {
        this.model = model;
        this.fields = this.mapFields(fields);
        this.changeDetectorRef.markForCheck();
      });
  }

  onFieldChange({ field }: FormlyValueChangeEvent) {
    const firstName = field.formControl.get('firstName');
    this.firstName$ = firstName?.valueChanges.pipe(startWith(firstName.value));
  }

  submit() {
    if (this.form.valid) {
      alert(JSON.stringify(this.model));
    }
  }

  /**
   * Adjust the JSON fields loaded from the server.
   */
  mapFields(fields: FormlyFieldConfig[]) {
    const hide = fields.find((field) => field.key === 'reason')?.expressions?.hide;
    return fields.map((f) => {
      if (f.key === 'color') {
        f.type = 'radio';
        f.props.options = this.userService.getColors();
        if (typeof hide === 'string') {
          const hideReason = compileExpression(hide);
          f.props.labelProp = ({ label, value }: { label: string; value: string | null }) =>
            hideReason({ model: { color: value } }) ? label : `${label} (follow-up question)`;
        }
      }

      return f;
    });
  }

  public ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
