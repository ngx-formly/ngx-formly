import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import colors from '../../../../assets/json-powered/colors_json?raw' with { loader: 'text' };
import userForm from '../../../../assets/json-powered/user-form_json?raw' with { loader: 'text' };
import { AppComponent } from './app.component';
import { appConfig } from './app.config';

describe('JSON powered example', () => {
  it('renders remote fields and updates their expressions without Zone.js change detection', async () => {
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [...appConfig.providers, provideHttpClientTesting(), provideZonelessChangeDetection()],
    });
    const fixture = TestBed.createComponent(AppComponent);
    const reason = () => fixture.nativeElement.querySelector('textarea');
    const reasonLabel = () => reason().labels[0].textContent.trim();
    const http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();

    http.expectOne('assets/json-powered/user_json').flush({ firstName: 'Ada' });
    http.expectOne('assets/json-powered/user-form_json').flush(JSON.parse(userForm));
    await fixture.whenStable();
    http.expectOne('assets/json-powered/colors_json').flush(JSON.parse(colors));
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('input').value).toBe('Ada');
    expect(fixture.nativeElement.querySelector('p').textContent).toContain('First name: Ada');
    expect(reason()).toBeNull();
    const radios = fixture.nativeElement.querySelectorAll('input[type="radio"]');
    expect(Array.from(radios, (radio: HTMLInputElement) => radio.labels[0].textContent.trim())).toEqual([
      'No Preference',
      'Green (follow-up question)',
      'Blue (follow-up question)',
    ]);

    fixture.nativeElement.querySelector('input[value="blue"]').click();
    await fixture.whenStable();
    expect(reason().disabled).toBe(false);
    expect(reasonLabel()).toBe('Why did you choose Blue?');

    fixture.nativeElement.querySelector('input[value="green"]').click();
    await fixture.whenStable();
    expect(reasonLabel()).toBe('Why did you choose Green?');

    const firstName = fixture.componentInstance.form.get('firstName');
    firstName.setValue('   ');
    await fixture.whenStable();
    expect(reason().disabled).toBe(true);

    firstName.setValue('Grace');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('p').textContent).toContain('First name: Grace');
    expect(reason().disabled).toBe(false);
    http.verify();
  });
});
