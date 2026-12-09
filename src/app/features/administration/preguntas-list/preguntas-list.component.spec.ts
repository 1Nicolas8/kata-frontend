import { TestBed } from '@angular/core/testing';
import { Pregunta } from '../models';
import { PreguntasListComponent } from './preguntas-list.component';

const caso = (id: string, esOculto: boolean) => ({ id, orden: 1, entrada: `in-${id}`, salidaEsperada: `out-${id}`, esOculto });
const pregunta = (id: string, orden: number, casos: Pregunta['casos']): Pregunta => ({
  id, orden, titulo: `Título ${orden}`, descripcion: `Descripción ${orden}`, puntaje: 10, lenguajes: [{ id: 1, nombre: 'Java', plantillaCodigo: null }, { id: 3, nombre: 'Python', plantillaCodigo: 'print(1)\n' }], casos,
});

function crear(preguntas: Pregunta[]) {
  const f = TestBed.createComponent(PreguntasListComponent);
  f.componentRef.setInput('preguntas', preguntas);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

describe('PreguntasListComponent', () => {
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

  it('los nombres de lenguaje son los que trae el detalle del assessment', () => {
    const p = pregunta('p1', 1, [caso('c1', false)]);
    const { el } = crear([{ ...p, lenguajes: [{ id: 2, nombre: 'Node.js 22', plantillaCodigo: null }] }]);
    const tarjeta = el.querySelector('article')!;
    expect(tarjeta.querySelector('.meta')!.textContent).toContain('Node.js 22');
    expect(tarjeta.querySelector('.ver-plantilla')!.textContent).toContain('Node.js 22');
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

  it('HU-R1-005 · Plantilla de código por lenguaje: el botón de cada lenguaje muestra la plantilla definida', () => {
    const { f, el } = crear([pregunta('p1', 1, [])]);
    expect(el.querySelector('pre.plantilla')).toBeNull();
    const botones = el.querySelectorAll<HTMLButtonElement>('button.ver-plantilla');
    expect(botones.length).toBe(2);
    expect(botones[1].textContent).toContain('Python');
    expect(botones[1].getAttribute('aria-expanded')).toBe('false');
    botones[1].click();
    f.detectChanges();
    expect(botones[1].getAttribute('aria-expanded')).toBe('true');
    expect(el.querySelector('pre.plantilla')!.textContent).toBe('print(1)\n');
    botones[1].click();
    f.detectChanges();
    expect(el.querySelector('pre.plantilla')).toBeNull();
  });

  it('HU-R1-005 · Plantilla de código por lenguaje: sin plantilla definida avisa que el candidato verá la genérica', () => {
    const { f, el } = crear([pregunta('p1', 1, [])]);
    el.querySelectorAll<HTMLButtonElement>('button.ver-plantilla')[0].click();
    f.detectChanges();
    expect(el.querySelector('pre.plantilla')).toBeNull();
    expect(el.querySelector('.sin-plantilla')!.textContent).toContain('Sin plantilla definida');
  });

  it('es de solo lectura: no ofrece agregar casos de prueba', () => {
    const { el } = crear([pregunta('p1', 1, [])]);
    expect(el.querySelector('button.agregar-caso')).toBeNull();
  });

  describe('acciones por pregunta', () => {
    const p1 = pregunta('p1', 1, [caso('c1', false), caso('c2', true)]);

    it('HU-R2-003 · cada pregunta ofrece Editar y Eliminar con icono y etiqueta accesible', () => {
      const { el } = crear([p1]);
      const botones = [...el.querySelectorAll<HTMLButtonElement>('article header button')];
      expect(botones.map((b) => b.getAttribute('aria-label'))).toEqual(['Editar la pregunta 1', 'Eliminar la pregunta 1']);
      expect(botones.every((b) => b.getAttribute('title') === b.getAttribute('aria-label'))).toBe(true);
    });

    it('emite la pregunta al pulsar cada acción', () => {
      const { f, el } = crear([p1]);
      const emitidos: string[] = [];
      f.componentInstance.editar.subscribe((p) => emitidos.push(`editar ${p.id}`));
      f.componentInstance.eliminar.subscribe((p) => emitidos.push(`eliminar ${p.id}`));
      el.querySelectorAll<HTMLButtonElement>('article header button').forEach((b) => b.click());
      expect(emitidos).toEqual(['editar p1', 'eliminar p1']);
    });

    it('HU-R2-003 · Pregunta en assessment con envíos: eliminar queda deshabilitado y lo explica', () => {
      const { f, el } = crear([p1]);
      f.componentRef.setInput('conEnvios', true);
      f.detectChanges();
      const [editar, eliminar] = [...el.querySelectorAll<HTMLButtonElement>('article header button')];
      expect(editar.disabled).toBe(false);
      expect(eliminar.disabled).toBe(true);
      expect(eliminar.getAttribute('title')).toBe('No se puede eliminar: el assessment tiene envíos registrados');
    });
  });
});
