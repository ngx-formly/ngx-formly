import { FormlyFieldConfig } from '../models';
import { FormlyConfig } from '../services/formly.config';
import { isObject, recordObservedRead, withObservedReads } from '../utils';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

/** A deferred translation can capture field properties when the source subscribes. */
export class ValidationMessageContext {
  private readonly reads = new Map<() => unknown, unknown>();
  private readonly control = this.field.formControl;
  private readonly value = this.control?.value;

  constructor(private field: FormlyFieldConfig) {}

  isCurrent() {
    if (this.control !== this.field.formControl || !Object.is(this.value, this.control?.value)) return false;
    for (const [read, value] of this.reads) {
      if (!Object.is(read(), value)) return false;
    }
    return true;
  }

  observe(source: Observable<string>) {
    return new Observable<string>((subscriber) => {
      // A field used by a summary can have plain props before a field component observes them.
      const props = this.field.props;
      const restore: (() => void)[] = [];
      try {
        for (const key of Object.keys(props ?? {})) {
          const descriptor = Object.getOwnPropertyDescriptor(props, key);
          if (!descriptor.configurable || !descriptor.writable) continue;
          const read = () => this.field.props?.[key];
          const get = () => recordObservedRead(read, descriptor.value);
          Object.defineProperty(props, key, {
            configurable: true,
            enumerable: descriptor.enumerable,
            get,
            set: (value) => (descriptor.value = value),
          });
          restore.push(() => {
            if (Object.getOwnPropertyDescriptor(props, key)?.get === get) Object.defineProperty(props, key, descriptor);
          });
        }
        // Rendering the first notification can read other fields. Only capture the source's setup.
        return withObservedReads(this.reads, (stop) =>
          source.pipe(tap({ next: stop, error: stop, complete: stop })).subscribe(subscriber),
        );
      } finally {
        restore.forEach((reset) => reset());
      }
    });
  }
}

export function getValidationMessage(field: FormlyFieldConfig, error: string, config: FormlyConfig) {
  const value = field.formControl.errors[error];
  let message = config.getValidatorMessage(error);

  if (isObject(value)) {
    if (value.errorPath) {
      return undefined;
    }

    if (value.message) {
      message = value.message;
    }
  }

  if (field.validation?.messages?.[error]) {
    message = field.validation.messages[error];
  }

  if (field.validators?.[error]?.message) {
    message = field.validators[error].message;
  }

  if (field.asyncValidators?.[error]?.message) {
    message = field.asyncValidators[error].message;
  }

  return typeof message === 'function' ? message(value, field) : message;
}
