import { TestBed } from '@angular/core/testing';
import { AlertMessageComponent } from './alert-message.component';

describe('AlertMessageComponent', () => {
  it('mantiene una región aria-live y muestra el mensaje', () => {
    const f = TestBed.createComponent(AlertMessageComponent);
    f.detectChanges();
    const region: HTMLElement = f.nativeElement.querySelector('[aria-live]');
    expect(region.textContent?.trim()).toBe('');
    f.componentRef.setInput('mensaje', 'Las credenciales son inválidas.');
    f.detectChanges();
    expect(region.textContent).toContain('Las credenciales son inválidas.');
  });
});
