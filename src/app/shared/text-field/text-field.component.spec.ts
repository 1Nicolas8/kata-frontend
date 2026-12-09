import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { TextFieldComponent } from './text-field.component';

@Component({
  imports: [TextFieldComponent],
  template: `<app-text-field etiqueta="Contraseña" identificador="clave" [control]="control" [tipo]="tipo()" [error]="error()" icono="candado" placeholder="Ingresa tu contraseña" />`,
})
class Anfitrion {
  control = new FormControl('', { nonNullable: true });
  tipo = signal<'text' | 'email' | 'password'>('password');
  error = signal<string | null>(null);
}

function crear() {
  const f = TestBed.createComponent(Anfitrion);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  return { f, el, entrada: () => el.querySelector('input')! };
}

describe('TextFieldComponent', () => {
  it('asocia la etiqueta con el campo', () => {
    const { el, entrada } = crear();
    const etiqueta = el.querySelector('label')!;
    expect(etiqueta.htmlFor).toBe('clave');
    expect(entrada().id).toBe('clave');
    expect(etiqueta.textContent).toContain('Contraseña');
  });

  it('refleja el valor en el control del formulario', () => {
    const { f, entrada } = crear();
    entrada().value = 'secreta';
    entrada().dispatchEvent(new Event('input'));
    expect(f.componentInstance.control.value).toBe('secreta');
  });

  it('muestra el error junto al campo y lo marca como inválido', () => {
    const { f, el, entrada } = crear();
    expect(entrada().getAttribute('aria-invalid')).toBe('false');
    f.componentInstance.error.set('Este campo es obligatorio.');
    f.changeDetectorRef.detectChanges();
    const mensaje = el.querySelector('[aria-live]')!;
    expect(mensaje.textContent).toContain('Este campo es obligatorio.');
    expect(entrada().getAttribute('aria-invalid')).toBe('true');
    expect(entrada().getAttribute('aria-describedby')).toBe(mensaje.id);
  });

  it('el botón del ojo alterna entre mostrar y ocultar la contraseña', () => {
    const { f, el, entrada } = crear();
    const boton = el.querySelector<HTMLButtonElement>('button.alternar')!;
    expect(entrada().type).toBe('password');
    expect(boton.getAttribute('aria-label')).toBe('Mostrar contraseña');
    boton.click();
    f.changeDetectorRef.detectChanges();
    expect(entrada().type).toBe('text');
    expect(boton.getAttribute('aria-label')).toBe('Ocultar contraseña');
    expect(boton.getAttribute('aria-pressed')).toBe('true');
  });

  it('no ofrece el botón del ojo en campos que no son contraseña', () => {
    const { f, el } = crear();
    f.componentInstance.tipo.set('email');
    f.changeDetectorRef.detectChanges();
    expect(el.querySelector('button.alternar')).toBeNull();
  });

  it('permite indicar el modo de entrada del teclado', () => {
    const f = TestBed.createComponent(TextFieldComponent);
    f.componentRef.setInput('etiqueta', 'Tiempo');
    f.componentRef.setInput('identificador', 'tiempo');
    f.componentRef.setInput('control', new FormControl('', { nonNullable: true }));
    f.componentRef.setInput('modoEntrada', 'numeric');
    f.detectChanges();
    expect(f.nativeElement.querySelector('input').getAttribute('inputmode')).toBe('numeric');
  });

  it('HU-R2-001 · Assessment con envíos: un control deshabilitado se ve atenuado y con cursor no permitido', () => {
    const { f, el, entrada } = crear();
    f.componentInstance.control.disable();
    f.detectChanges();
    expect(entrada().disabled).toBe(true);
    const caja = el.querySelector<HTMLElement>('.caja')!;
    expect(getComputedStyle(caja).cursor).toBe('not-allowed');
    expect(getComputedStyle(entrada()).cursor).toBe('not-allowed');
  });
});
