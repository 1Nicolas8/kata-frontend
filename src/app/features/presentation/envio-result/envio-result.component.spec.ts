import { TestBed } from '@angular/core/testing';
import { ResultadoEnvio as Resultado } from '../models';
import { EnvioResultComponent } from './envio-result.component';

const base: Resultado = {
  idEnvio: 'e1', estado: 'Calificado', porcentajeCasosExitosos: 80, puntaje: 8, preguntaCorrecta: false,
  casosEjecutados: 5, casosExitosos: 4, casosFallidos: 1,
  casosVisibles: [{ entrada: '2 3', salidaEsperada: '5', salidaObtenida: '5', exitoso: true }],
  casosOcultos: { total: 3, exitosos: 2 }, puntajeAcumulado: 8,
};

function crear(resultado: Resultado) {
  const f = TestBed.createComponent(EnvioResultComponent);
  f.componentRef.setInput('resultado', resultado);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}
const texto = (el: HTMLElement) => el.textContent!.replace(/\s+/g, ' ');

describe('EnvioResultComponent', () => {
  it('HU-R1-012 · Envío y calificación muestra estado, porcentaje, puntaje y conteo de casos', () => {
    const t = texto(crear(base));
    expect(t).toContain('Calificado');
    expect(t).toContain('80 %');
    expect(t).toContain('Puntaje obtenido: 8');
    expect(t).toContain('Casos ejecutados: 5');
    expect(t).toContain('Casos exitosos: 4');
    expect(t).toContain('Casos fallidos: 1');
  });

  it('HU-R1-012 · Resultado de casos ocultos informa cuántos fueron exitosos sin mostrar su contenido', () => {
    const el = crear(base);
    expect(texto(el)).toContain('Casos ocultos exitosos: 2 de 3');
    expect(el.querySelectorAll('app-executed-casos li')).toHaveLength(1);
  });

  it('no menciona casos ocultos cuando la pregunta no los tiene', () => {
    expect(texto(crear({ ...base, casosOcultos: { total: 0, exitosos: 0 } }))).not.toContain('ocultos');
  });

  it('HU-R1-012 · Envío con error de compilación muestra 0 % y el error de compilación', () => {
    const el = crear({
      ...base, estado: 'Error de compilación', mensajeError: 'línea 4: símbolo no encontrado', porcentajeCasosExitosos: 0,
      puntaje: 0, casosExitosos: 0, casosFallidos: 5, casosVisibles: [], casosOcultos: { total: 3, exitosos: 0 },
    });
    expect(texto(el)).toContain('0 %');
    expect(el.querySelector('.problema h3')!.textContent).toContain('Error de compilación');
    expect(el.querySelector('.problema pre')!.textContent).toContain('línea 4: símbolo no encontrado');
  });

  it.each(['Tiempo excedido', 'Memoria excedida'] as const)('HU-R1-013 · muestra el estado %s del servidor', (estado) => {
    const el = crear({ ...base, estado });
    expect(el.querySelector('.problema h3')!.textContent).toContain(estado);
  });

  it('el estado Calificado no se presenta como problema', () => {
    expect(crear(base).querySelector('.problema')).toBeNull();
  });
});
