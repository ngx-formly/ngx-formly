# Upgrade from 11.0 to 12.0

If you are upgrading from Formly v10 or earlier, first follow the
[v11 upgrade guide](https://github.com/ngx-formly/ngx-formly/blob/main/UPGRADE-11.0.md).

## Signal Forms (experimental)

Formly v12 adds an experimental, opt-in `signalForms` option; see
[signalForms](docs/properties-options.md#signalforms-experimental). It is off by default and does not change existing
forms. When enabled, fields with `asyncValidators` throw a Formly error, and `field.formControl` of keyed leaf fields is
no longer a `FormControl`: replace `instanceof FormControl` checks in custom code. See the
[supported control operations](docs/properties-options.md#supported-control-operations).
