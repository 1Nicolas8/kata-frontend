import { TestBed } from '@angular/core/testing';
import { Pregunta } from '../modelos';
import { ListaPreguntas } from './lista-preguntas';

const caso = (id: string, esOculto: boolean) => ({ id, orden: 1, entrada: `in-${id}`, salidaEsperada: `out-${id}`, esOculto });
const pregunta = (id: string, orden: number, casos: Pregunta['casos']): Pregunta => ({
  id, orden, titulo: `Título ${orden}`, descripcion: `Descripción ${orden}`, puntaje: 10, lenguajes: [1, 3], casos,
});

function crear(preguntas: Pregunta[]) {
  const f = TestBed.createComponent(ListaPreguntas);
  f.componentRef.setInput('preguntas', preguntas);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

describe('ListaPreguntas', () => {
  it('muestra el estado vacío cuando no hay preguntas', () => {
    expect(crear([]).el.textContent).toContain('Aún no hay preguntas registradas.');
  });

  it('muestra título, descripción, puntaje y lenguajes de cada pregunta', () => {
    const { el } = crear([pregunta('p1', 1, [caso('c1', false), caso('c2', true)])]);
    const tarjeta = el.querySelector('article')!;
    expect(tarjeta.textContent).toContain('Pregunta 1');
    expect(tarjeta.textContent).toContain('Título 1');
    expect(tarjeta.textContent).toContain('Descripción 1');
    expect(tarjeta.textContent).toContain('10 puntos');
    expect(tarjeta.textContent).toContain('Java');
    expect(tarjeta.textContent).toContain('Python');
    expect(tarjeta.textContent).not.toContain('JavaScript');
  });

  it('HU-R1-006 · Caso de prueba oculto: el administrador ve sus datos marcados como ocultos', () => {
    const { el } = crear([pregunta('p1', 1, [caso('c1', false), caso('c2', true)])]);
    const filas = el.querySelectorAll('li.caso');
    expect(filas.length).toBe(2);
    expect(filas[0].textContent).toContain('in-c1');
    expect(filas[0].textContent).toContain('out-c1');
    expect(filas[0].textContent).toContain('Visible');
    expect(filas[1].textContent).toContain('in-c2');
    expect(filas[1].textContent).toContain('out-c2');
    expect(filas[1].textContent).toContain('Oculto');
  });

  it('HU-R1-006 · Casos mínimos por pregunta: una pregunta con un solo tipo de caso se identifica como incompleta', () => {
    const { el } = crear([
      pregunta('p1', 1, [caso('c1', false)]),
      pregunta('p2', 2, [caso('c2', true)]),
      pregunta('p3', 3, []),
      pregunta('p4', 4, [caso('c3', false), caso('c4', true)]),
    ]);
    const tarjetas = el.querySelectorAll('article');
    expect(tarjetas[0].textContent).toContain('Incompleta');
    expect(tarjetas[0].textContent).toContain('Falta un caso de prueba oculto.');
    expect(tarjetas[1].textContent).toContain('Falta un caso de prueba visible.');
    expect(tarjetas[2].textContent).toContain('Falta un caso de prueba visible y uno oculto.');
    expect(tarjetas[3].textContent).not.toContain('Incompleta');
    expect(tarjetas[3].textContent).toContain('Completa');
  });

  it('cada pregunta ofrece agregar un caso de prueba y emite su identificador', () => {
    const { f, el } = crear([pregunta('p1', 1, []), pregunta('p2', 2, [])]);
    const emitidos: string[] = [];
    f.componentInstance.agregarCaso.subscribe((id) => emitidos.push(id));
    const botones = el.querySelectorAll<HTMLButtonElement>('button.agregar-caso');
    expect(botones[1].getAttribute('aria-label')).toBe('Agregar caso de prueba a la pregunta 2');
    botones[1].click();
    expect(emitidos).toEqual(['p2']);
  });
});
