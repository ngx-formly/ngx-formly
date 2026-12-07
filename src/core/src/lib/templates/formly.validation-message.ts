import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, OnChanges } from '@angular/core';
import { Observable, ReplaySubject, Subscription, combineLatest, defer, isObservable, merge, of } from 'rxjs';
import { distinctUntilChanged, filter, finalize, map, startWith, switchMap, tap } from 'rxjs/operators';
import { FormlyFieldConfig, FormlyFieldConfigCache } from '../models';
import { FormlyConfig } from '../services/formly.config';
import { defineHiddenProp, observe } from '../utils';
import { getValidationMessage } from './validation-message';

/**
 * The `<formly-validation-message>` component renders the error message of a given `field`.
 * @deprecated Use the `validationMessages` pipe to render validation messages.
 */
@Component({
  selector: 'formly-validation-message',
  template: '{{ errorMessage$ | async }}',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [AsyncPipe],
  host: { '[style.white-space]': "field.validation?.showAllErrors ? 'pre-line' : null" },
})
export class FormlyValidationMessage implements OnChanges {
  /** The field config. */
  @Input() field: FormlyFieldConfig;
  errorMessage$: Observable<string>;

  constructor(private config: FormlyConfig) {}

  ngOnChanges() {
    const controlChanges = new Observable<FormlyFieldConfig['formControl']>((subscriber) => {
      const observer = observe<FormlyFieldConfig['formControl']>(this.field, ['formControl'], ({ currentValue }) =>
        subscriber.next(currentValue),
      );
      return () => observer.unsubscribe();
    });
    const changes = merge(
      controlChanges.pipe(switchMap((control) => (control ? control.statusChanges.pipe(startWith(null)) : of(null)))),
      new Observable<void>((subscriber) => {
        const options = (this.field as FormlyFieldConfigCache).options;
        if (!options) {
          return undefined;
        }
        if (!options._afterBuild) {
          defineHiddenProp(options, '_afterBuild', new Set());
        }
        const afterBuild = () => subscriber.next();
        options._afterBuild.add(afterBuild);
        return () => options._afterBuild.delete(afterBuild);
      }),
      !this.field.options
        ? of(null)
        : this.field.options.fieldChanges.pipe(
            // A message callback can read any property of its field.
            filter(({ field, type }) => field === this.field && type === 'expressionChanges'),
          ),
    );

    this.errorMessage$ = defer(() => {
      const streams = new Map<Observable<string>, { latest: ReplaySubject<string>; subscription: Subscription }>();
      const activeSources = new Map<
        Observable<string>,
        { control: FormlyFieldConfig['formControl']; value: unknown; pending: boolean }
      >();
      const isCurrent = (source: Observable<string>) => {
        const context = activeSources.get(source);
        const control = this.field.formControl;
        return context && context.control === control && Object.is(context.value, control?.value);
      };
      const observeMessage = (source: Observable<string>) => {
        // A contextual message may capture the control value or field props at subscription time.
        const control = this.field.formControl;
        const context = { control, value: control?.value, pending: true };
        activeSources.set(source, context);
        return source.pipe(
          tap(() => (context.pending = false)),
          finalize(() => {
            if (activeSources.get(source) === context) {
              activeSources.delete(source);
            }
          }),
        );
      };
      return changes.pipe(
        map((change) => {
          if (typeof change === 'object' && change?.type === 'expressionChanges') {
            for (const [source, context] of activeSources) {
              if (context.pending) activeSources.delete(source);
            }
          }
          return this.errorMessage;
        }),
        distinctUntilChanged(
          (previous, current) => previous === current && (!isObservable(current) || isCurrent(current)),
        ),
        switchMap((message) => {
          for (const [source, { subscription }] of streams) {
            if (!isCurrent(source) || !(message instanceof CombinedMessages) || !message.messages.includes(source)) {
              subscription.unsubscribe();
              streams.delete(source);
            }
          }
          if (!(message instanceof CombinedMessages)) {
            return isObservable(message) ? observeMessage(message) : of(message);
          }

          // Keep each active translation subscribed when another message changes.
          return message.combine((source) => {
            if (!streams.has(source)) {
              const latest = new ReplaySubject<string>(1);
              latest.next('');
              const subscription = new Subscription();
              streams.set(source, { latest, subscription });
              subscription.add(observeMessage(source).subscribe(latest));
            }
            return streams.get(source).latest;
          });
        }),
        finalize(() => streams.forEach(({ subscription }) => subscription.unsubscribe())),
      );
    });
  }

  get errorMessage() {
    const errors = Object.keys(this.field.formControl?.errors || {});
    if (!this.field.validation?.showAllErrors) {
      return errors.length ? getValidationMessage(this.field, errors[0], this.config) : undefined;
    }

    const messages = errors.map((error) => getValidationMessage(this.field, error, this.config)).filter(Boolean);
    return messages.some(isObservable) ? new CombinedMessages(messages) : messages.join('\n');
  }
}

class CombinedMessages extends Observable<string> {
  constructor(readonly messages: (string | Observable<string>)[]) {
    super((subscriber) => this.combine((source) => source.pipe(startWith(''))).subscribe(subscriber));
  }

  combine(observe: (source: Observable<string>) => Observable<string>) {
    return combineLatest(this.messages.map((message) => (isObservable(message) ? observe(message) : of(message)))).pipe(
      map((values) => values.filter(Boolean).join('\n')),
    );
  }
}

/** @deprecated Use the `validationMessages` pipe to render validation messages. */
@Component({
  selector: 'formly-validation-message',
  template: '{{ errorMessage$ | async }}',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class LegacyFormlyValidationMessage extends FormlyValidationMessage {}
