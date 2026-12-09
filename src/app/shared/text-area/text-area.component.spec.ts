import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { TextAreaComponent } from './text-area.component';

function crear(error: string | null = null) {
  const control = new FormControl('', { nonNullable: true });
  const f = TestBed.createComponent(TextAreaComponent);
  f.componentRef.setInput('etiqueta', 'Descripción');
  f.componentRef.setInput('identificador', 'descripcion');
  f.componentRef.setInput('control', control);
  f.componentRef.setInput('error', error);
  f.detectChanges();
  return { f, control, el: f.nativeElement as HTMLElement };
}

describe('TextAreaComponent', () => {
  it('asocia la etiqueta con el área de texto y la enlaza al control', () => {
    const { el, control } = crear();
    const area = el.querySelector('textarea')!;
    expect(el.querySelector('label')!.htmlFor).toBe('descripcion');
    expect(area.id).toBe('descripcion');
    area.value = 'texto largo';
    area.dispatchEvent(new Event('input'));
    expect(control.value).toBe('texto largo');
  });

  it('muestra el error en una región aria-live y marca el campo como inválido', () => {
    const { el } = crear('Ingresa la descripción.');
    const region = el.querySelector('#descripcion-error')!;
    expect(region.textContent).toContain('Ingresa la descripción.');
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(el.querySelector('textarea')!.getAttribute('aria-invalid')).toBe('true');
    expect(el.querySelector('textarea')!.getAttribute('aria-describedby')).toBe('descripcion-error');
  });

  it('HU-R2-001 · Assessment con envíos: un control deshabilitado se ve atenuado y con cursor no permitido', () => {
    const { f, control, el } = crear();
    control.disable();
    f.detectChanges();
    const area = el.querySelector('textarea')!;
    expect(area.disabled).toBe(true);
    expect(getComputedStyle(area).cursor).toBe('not-allowed');
  });
});
