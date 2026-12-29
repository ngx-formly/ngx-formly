import { TestBed } from '@angular/core/testing';
import { appConfig } from './app.config';
import { examples } from './examples';

describe('Spartan examples', () => {
  it.each(examples.map((example) => [example.title, example] as const))('renders the %s', (_title, example) => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const fixture = TestBed.createComponent<unknown>(example.component);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('[data-slot=field] label').length).toBeGreaterThan(0);
    expect(example.files.every(({ filecontent }) => !!filecontent)).toBe(true);
  });
});
