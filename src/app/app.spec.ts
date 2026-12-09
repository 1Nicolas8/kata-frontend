import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  it('contiene la salida del enrutador', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const f = TestBed.createComponent(App);
    f.detectChanges();
    expect(f.nativeElement.querySelector('router-outlet')).not.toBeNull();
  });
});
