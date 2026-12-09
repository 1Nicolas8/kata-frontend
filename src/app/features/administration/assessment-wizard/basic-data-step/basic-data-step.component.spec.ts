import { TestBed } from '@angular/core/testing';
import { DatosBasicos } from '../draft';
import { BasicDataStepComponent } from './basic-data-step.component';

const vacios: DatosBasicos = { nombre: '', descripcion: '', tiempoLimiteMin: '' };

function crear(datos: DatosBasicos = vacios, mostrarErrores = false) {
  const f = TestBed.createComponent(BasicDataStepComponent);
  f.componentRef.setInput('datos', datos);
  f.componentRef.setInput('mostrarErrores', mostrarErrores);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const cambios: DatosBasicos[] = [];
  f.componentInstance.cambio.subscribe((d) => cambios.push(d));
  const escribir = (id: string, valor: string) => {
    const campo = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    f.detectChanges();
  };
  const errorDe = (id: string) => el.querySelector(`#${id}-error`)!.textContent!.trim();
  const atajos = () => [...el.querySelectorAll<HTMLButtonElement>('button.atajo')];
  return { f, el, cambios, escribir, errorDe, atajos };
}

describe('BasicDataStepComponent', () => {
  it('muestra los campos con su etiqueta asociada', () => {
    const { el } = crear();
    expect(el.querySelector('label[for="nombre"]')!.textContent).toContain('Nombre');
    expect(el.querySelector('label[for="descripcion"]')!.textContent).toContain('Descripción');
    expect(el.querySelector('label[for="tiempoLimiteMin"]')!.textContent).toContain('Tiempo límite (minutos)');
    expect(el.querySelector('h2')!.textContent).toContain('Datos básicos');
  });

  it('HU-R1-004 · Creación de assessment: cada cambio emite los datos actualizados', () => {
    const { cambios, escribir } = crear();
    escribir('nombre', 'Algoritmos');
    escribir('descripcion', 'Lógica básica');
    escribir('tiempoLimiteMin', '60');
    expect(cambios.at(-1)).toEqual({ nombre: 'Algoritmos', descripcion: 'Lógica básica', tiempoLimiteMin: '60' });
    expect(cambios).toHaveLength(3);
  });

  it('muestra los valores del borrador recibido', () => {
    const { el } = crear({ nombre: 'N', descripcion: 'D', tiempoLimiteMin: '45' });
    expect(el.querySelector<HTMLInputElement>('#nombre')!.value).toBe('N');
    expect(el.querySelector<HTMLTextAreaElement>('#descripcion')!.value).toBe('D');
    expect(el.querySelector<HTMLInputElement>('#tiempoLimiteMin')!.value).toBe('45');
  });

  it('si el borrador cambia desde fuera (descartar), los campos se actualizan sin emitir', () => {
    const { f, el, cambios } = crear({ nombre: 'N', descripcion: 'D', tiempoLimiteMin: '45' });
    f.componentRef.setInput('datos', vacios);
    f.detectChanges();
    expect(el.querySelector<HTMLInputElement>('#nombre')!.value).toBe('');
    expect(cambios).toEqual([]);
  });

  it('HU-R1-004 · Campos obligatorios: sin intento de avanzar no se muestran errores de campos vacíos', () => {
    const { errorDe } = crear();
    expect(errorDe('nombre')).toBe('');
    expect(errorDe('descripcion')).toBe('');
    expect(errorDe('tiempoLimiteMin')).toBe('');
  });

  it('HU-R1-004 · Campos obligatorios: al intentar avanzar informa cada campo omitido', () => {
    const { errorDe } = crear(vacios, true);
    expect(errorDe('nombre')).toBe('Ingresa el nombre.');
    expect(errorDe('descripcion')).toBe('Ingresa la descripción.');
    expect(errorDe('tiempoLimiteMin')).toBe('Ingresa el tiempo límite en minutos.');
  });

  it('HU-R1-004 · Valores numéricos inválidos: el tiempo se valida en línea, de 1 a 600', () => {
    const { escribir, errorDe, el } = crear();
    escribir('tiempoLimiteMin', '0');
    expect(errorDe('tiempoLimiteMin')).toBe('Ingresa un número entero entre 1 y 600.');
    expect(el.querySelector('#tiempoLimiteMin')!.getAttribute('aria-invalid')).toBe('true');
    escribir('tiempoLimiteMin', '601');
    expect(errorDe('tiempoLimiteMin')).toBe('Ingresa un número entero entre 1 y 600.');
    escribir('tiempoLimiteMin', '600');
    expect(errorDe('tiempoLimiteMin')).toBe('');
  });

  it('un nombre de más de 150 caracteres se informa en línea', () => {
    const { escribir, errorDe } = crear();
    escribir('nombre', 'a'.repeat(151));
    expect(errorDe('nombre')).toBe('El nombre no puede superar los 150 caracteres.');
  });

  it('ofrece atajos de 30, 45, 60 y 90 minutos que rellenan el campo numérico', () => {
    const { el, cambios, atajos, f } = crear();
    expect(atajos().map((b) => b.textContent!.trim())).toEqual(['30 min', '45 min', '60 min', '90 min']);
    atajos()[1].click();
    f.detectChanges();
    expect(el.querySelector<HTMLInputElement>('#tiempoLimiteMin')!.value).toBe('45');
    expect(cambios.at(-1)!.tiempoLimiteMin).toBe('45');
  });

  it('el atajo que coincide con el tiempo escrito aparece presionado', () => {
    const { atajos, escribir } = crear({ nombre: '', descripcion: '', tiempoLimiteMin: '60' });
    expect(atajos().map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true', 'false']);
    escribir('tiempoLimiteMin', '90');
    expect(atajos().map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'false', 'true']);
  });

  it('el formulario ocupa todo el ancho y la fila del tiempo límite separa el input de los atajos', () => {
    const f = TestBed.createComponent(BasicDataStepComponent);
    f.componentRef.setInput('datos', { nombre: '', descripcion: '', tiempoLimiteMin: '' });
    f.detectChanges();
    const css = [...document.querySelectorAll('style')].map((e) => e.textContent ?? '').join('\n');
    expect(css).not.toContain('720px');
    expect(css).toMatch(/\.tiempo[^{]*\{[^}]*flex-wrap:\s*wrap/);
    expect(css).toMatch(/\.tiempo[^{]*\{[^}]*gap:/);
    expect(css).toMatch(/app-text-field[^{]*\{[^}]*200px/);
  });

  describe('con envíos registrados', () => {
    const datos: DatosBasicos = { nombre: 'Algoritmos', descripcion: 'Lógica', tiempoLimiteMin: '60' };

    it('HU-R2-001 · Assessment con envíos: el tiempo límite y sus atajos quedan deshabilitados y se ven así; nombre y descripción siguen editables', () => {
      const f = TestBed.createComponent(BasicDataStepComponent);
      f.componentRef.setInput('datos', datos);
      f.componentRef.setInput('tiempoDeshabilitado', true);
      f.detectChanges();
      const el: HTMLElement = f.nativeElement;
      expect(el.querySelector<HTMLInputElement>('#tiempoLimiteMin')!.disabled).toBe(true);
      expect(el.querySelector<HTMLInputElement>('#nombre')!.disabled).toBe(false);
      expect(el.querySelector<HTMLTextAreaElement>('#descripcion')!.disabled).toBe(false);
      const atajos = [...el.querySelectorAll<HTMLButtonElement>('button.atajo')];
      expect(atajos.every((b) => b.disabled)).toBe(true);
      expect(getComputedStyle(atajos[0]).cursor).toBe('not-allowed');
    });

    it('HU-R2-001 · Assessment con envíos: editar el nombre emite los datos con el tiempo original', () => {
      const f = TestBed.createComponent(BasicDataStepComponent);
      f.componentRef.setInput('datos', datos);
      f.componentRef.setInput('tiempoDeshabilitado', true);
      f.detectChanges();
      const cambios: DatosBasicos[] = [];
      f.componentInstance.cambio.subscribe((d) => cambios.push(d));
      const campo = (f.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#nombre')!;
      campo.value = 'Otro nombre';
      campo.dispatchEvent(new Event('input'));
      expect(cambios.at(-1)).toEqual({ nombre: 'Otro nombre', descripcion: 'Lógica', tiempoLimiteMin: '60' });
    });

    it('al quitar la restricción el tiempo vuelve a poder editarse', () => {
      const f = TestBed.createComponent(BasicDataStepComponent);
      f.componentRef.setInput('datos', datos);
      f.componentRef.setInput('tiempoDeshabilitado', true);
      f.detectChanges();
      f.componentRef.setInput('tiempoDeshabilitado', false);
      f.detectChanges();
      const el: HTMLElement = f.nativeElement;
      expect(el.querySelector<HTMLInputElement>('#tiempoLimiteMin')!.disabled).toBe(false);
      expect([...el.querySelectorAll<HTMLButtonElement>('button.atajo')].every((b) => !b.disabled)).toBe(true);
    });
  });
});
