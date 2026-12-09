import { TestBed } from '@angular/core/testing';
import { SolicitudPregunta } from '../modelos';
import { FormularioPregunta } from './formulario-pregunta';

function crear(entradas: Record<string, unknown> = {}) {
  const f = TestBed.createComponent(FormularioPregunta);
  for (const [k, v] of Object.entries(entradas)) f.componentRef.setInput(k, v);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const emitidos: SolicitudPregunta[] = [];
  f.componentInstance.guardar.subscribe((s) => emitidos.push(s));
  const escribir = (id: string, valor: string) => {
    const campo = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
  };
  const marcar = (nombre: string) => el.querySelector<HTMLInputElement>(`input[type="checkbox"][value="${nombre}"]`)!.click();
  const enviar = () => {
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    f.detectChanges();
  };
  const errorDe = (id: string) => el.querySelector(`#${id}-error`)!.textContent?.trim();
  return { f, el, emitidos, escribir, marcar, enviar, errorDe };
}

describe('FormularioPregunta', () => {
  it('ofrece casillas para Java, JavaScript y Python con los ids del catálogo', () => {
    const { el } = crear();
    const casillas = [...el.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
    expect(casillas.map((c) => c.value)).toEqual(['1', '2', '3']);
    expect(el.querySelector('legend')!.textContent).toContain('Lenguajes permitidos');
    expect(el.querySelector('label[for="lenguaje-1"]')!.textContent).toContain('Java');
    expect(el.querySelector('label[for="lenguaje-2"]')!.textContent).toContain('JavaScript');
    expect(el.querySelector('label[for="lenguaje-3"]')!.textContent).toContain('Python');
  });

  it('HU-R1-005 · Creación de pregunta: emite título, descripción, puntaje y lenguajes seleccionados', () => {
    const { emitidos, escribir, marcar, enviar } = crear();
    escribir('titulo', ' Suma de dos números ');
    escribir('descripcion', 'Lee dos enteros y escribe su suma.');
    escribir('puntaje', '10');
    marcar('3');
    marcar('1');
    enviar();
    expect(emitidos).toEqual([
      { titulo: 'Suma de dos números', descripcion: 'Lee dos enteros y escribe su suma.', puntaje: 10, lenguajes: [1, 3] },
    ]);
  });

  it('HU-R1-005 · Campos obligatorios: informa cada campo omitido y la falta de lenguaje, e impide la creación', () => {
    const { emitidos, enviar, errorDe } = crear();
    enviar();
    expect(emitidos).toEqual([]);
    expect(errorDe('titulo')).toBe('Ingresa el título.');
    expect(errorDe('descripcion')).toBe('Ingresa la descripción.');
    expect(errorDe('puntaje')).toBe('Ingresa el puntaje.');
    expect(errorDe('lenguajes')).toBe('Selecciona al menos un lenguaje.');
  });

  it('HU-R1-005 · Campos obligatorios: sin ningún lenguaje seleccionado no se crea la pregunta', () => {
    const { emitidos, escribir, enviar, errorDe } = crear();
    escribir('titulo', 't');
    escribir('descripcion', 'd');
    escribir('puntaje', '5');
    enviar();
    expect(emitidos).toEqual([]);
    expect(errorDe('titulo')).toBe('');
    expect(errorDe('lenguajes')).toBe('Selecciona al menos un lenguaje.');
  });

  it.each(['0', '-4', '32768', '2.5', 'abc'])('HU-R1-005 · Puntaje inválido: "%s" impide la creación', (puntaje) => {
    const { emitidos, escribir, marcar, enviar, errorDe } = crear();
    escribir('titulo', 't');
    escribir('descripcion', 'd');
    escribir('puntaje', puntaje);
    marcar('1');
    enviar();
    expect(emitidos).toEqual([]);
    expect(errorDe('puntaje')).toBe('Ingresa un número entero entre 1 y 32767.');
  });

  it('un título de más de 150 caracteres se informa junto al campo', () => {
    const { emitidos, escribir, marcar, enviar, errorDe } = crear();
    escribir('titulo', 'x'.repeat(151));
    escribir('descripcion', 'd');
    escribir('puntaje', '5');
    marcar('1');
    enviar();
    expect(emitidos).toEqual([]);
    expect(errorDe('titulo')).toBe('El título no puede superar los 150 caracteres.');
  });

  it('muestra los errores recibidos del servidor junto a cada campo y el aviso general', () => {
    const { el, errorDe } = crear({
      errores: { puntaje: 'Ingresa un número entero entre 1 y 32767.', lenguajes: 'Alguno de los lenguajes seleccionados no está soportado.' },
      aviso: 'El assessment ya alcanzó la cantidad de preguntas definida.',
    });
    expect(errorDe('puntaje')).toBe('Ingresa un número entero entre 1 y 32767.');
    expect(errorDe('lenguajes')).toBe('Alguno de los lenguajes seleccionados no está soportado.');
    expect(el.querySelector('app-aviso')!.textContent).toContain('El assessment ya alcanzó la cantidad de preguntas definida.');
  });

  it('no emite mientras envía', () => {
    const { emitidos, escribir, marcar, enviar } = crear({ enviando: true });
    escribir('titulo', 't');
    escribir('descripcion', 'd');
    escribir('puntaje', '5');
    marcar('1');
    enviar();
    expect(emitidos).toEqual([]);
  });

  it('reiniciar vacía el formulario', () => {
    const { f, el, escribir, marcar } = crear();
    escribir('titulo', 't');
    marcar('2');
    f.detectChanges();
    f.componentInstance.reiniciar();
    f.detectChanges();
    expect(el.querySelector<HTMLInputElement>('#titulo')!.value).toBe('');
    expect(el.querySelector<HTMLInputElement>('#lenguaje-2')!.checked).toBe(false);
  });
});
