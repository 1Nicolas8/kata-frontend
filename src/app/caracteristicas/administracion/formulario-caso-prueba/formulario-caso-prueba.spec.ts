import { TestBed } from '@angular/core/testing';
import { SolicitudCasoPrueba } from '../modelos';
import { FormularioCasoPrueba } from './formulario-caso-prueba';

function crear(entradas: Record<string, unknown> = {}) {
  const f = TestBed.createComponent(FormularioCasoPrueba);
  f.componentRef.setInput('titulo', 'Pregunta 2');
  for (const [k, v] of Object.entries(entradas)) f.componentRef.setInput(k, v);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const emitidos: SolicitudCasoPrueba[] = [];
  let cancelado = 0;
  f.componentInstance.guardar.subscribe((s) => emitidos.push(s));
  f.componentInstance.cancelar.subscribe(() => cancelado++);
  const escribir = (id: string, valor: string) => {
    const campo = el.querySelector<HTMLTextAreaElement>(`#${id}`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
  };
  const enviar = () => {
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    f.detectChanges();
  };
  const errorDe = (id: string) => el.querySelector(`#${id}-error`)!.textContent?.trim();
  return { f, el, emitidos, escribir, enviar, errorDe, cancelado: () => cancelado };
}

describe('FormularioCasoPrueba', () => {
  it('indica a qué pregunta se agrega el caso', () => {
    expect(crear().el.querySelector('h3')!.textContent).toContain('Pregunta 2');
  });

  it('HU-R1-006 · Registro de caso de prueba: emite entrada y salida esperada, visible por defecto', () => {
    const { emitidos, escribir, enviar } = crear();
    escribir('entrada', '2 3');
    escribir('salidaEsperada', '5');
    enviar();
    expect(emitidos).toEqual([{ entrada: '2 3', salidaEsperada: '5', esOculto: false }]);
  });

  it('HU-R1-006 · Caso de prueba oculto: el interruptor marca el caso como oculto', () => {
    const { el, emitidos, escribir, enviar } = crear();
    escribir('salidaEsperada', '30');
    el.querySelector<HTMLInputElement>('#esOculto')!.click();
    enviar();
    expect(emitidos).toEqual([{ entrada: '', salidaEsperada: '30', esOculto: true }]);
  });

  it('la entrada es opcional', () => {
    const { emitidos, escribir, enviar } = crear();
    escribir('salidaEsperada', 'hola');
    enviar();
    expect(emitidos[0].entrada).toBe('');
  });

  it.each(['', '   '])('HU-R1-006 · Salida esperada obligatoria: "%s" impide el registro', (valor) => {
    const { emitidos, escribir, enviar, errorDe } = crear();
    escribir('entrada', '1');
    escribir('salidaEsperada', valor);
    enviar();
    expect(emitidos).toEqual([]);
    expect(errorDe('salidaEsperada')).toBe('Ingresa la salida esperada.');
  });

  it('muestra los errores recibidos del servidor', () => {
    const { el, errorDe } = crear({ errores: { salidaEsperada: 'Este campo es obligatorio.' }, aviso: 'La pregunta indicada no existe.' });
    expect(errorDe('salidaEsperada')).toBe('Este campo es obligatorio.');
    expect(el.querySelector('app-aviso')!.textContent).toContain('La pregunta indicada no existe.');
  });

  it('no emite mientras envía', () => {
    const { emitidos, escribir, enviar } = crear({ enviando: true });
    escribir('salidaEsperada', '1');
    enviar();
    expect(emitidos).toEqual([]);
  });

  it('cancelar emite el evento', () => {
    const { el, cancelado } = crear();
    el.querySelector<HTMLButtonElement>('button.cancelar')!.click();
    expect(cancelado()).toBe(1);
  });

  it('reiniciar vacía el formulario', () => {
    const { f, el, escribir } = crear();
    escribir('salidaEsperada', '1');
    el.querySelector<HTMLInputElement>('#esOculto')!.click();
    f.componentInstance.reiniciar();
    f.detectChanges();
    expect(el.querySelector<HTMLTextAreaElement>('#salidaEsperada')!.value).toBe('');
    expect(el.querySelector<HTMLInputElement>('#esOculto')!.checked).toBe(false);
  });
});
