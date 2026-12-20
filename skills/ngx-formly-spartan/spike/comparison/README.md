# Raw spartan and Formly side by side

> Evidence for the spike in ngx-formly/ngx-formly#4284. Remove the `spike` folder before the skill ships.

The left side is written by hand, following spartan's own reactive form examples. The right side is the same form from the components an agent created for stock helm. In the "final skill" screenshots, those are the unedited files in [angular-cli-default](../generated/angular-cli-default). The results are in [SPIKE.md](../../SPIKE.md#look-and-feel).

## Before the look rules

![Before: fields touch each other and option labels are bold](before.jpg)

## With the final skill

![After: both forms line up, with errors showing](after.jpg)

![Both forms filled in](after-filled.jpg)

![Both forms in dark mode](after-dark.jpg)

## Other form controls

Nine controls that the skill doesn't name, from the unedited files in [angular-cli-other-controls](../generated/angular-cli-other-controls). The switch and toggle group have no error message on the left because the hand-written form leaves it out. The autocomplete on the left is empty because stock spartan doesn't show its initial value.

![Nine other controls with errors showing](other-controls-errors.jpg)

![Nine other controls filled in](other-controls-filled.jpg)

## Source

[src](src) has the files that differ from a new Angular CLI app with spartan. `formly` and `formly2` in `app.config.ts` are the components from before and after the look rules. The page takes `?state=empty`, `errors` or `filled`, plus `&after` and `&dark`. The page with the other controls is in [src/other-controls](src/other-controls).
