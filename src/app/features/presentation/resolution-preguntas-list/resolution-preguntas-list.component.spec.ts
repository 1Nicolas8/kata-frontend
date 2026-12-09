import { TestBed } from '@angular/core/testing';
import { PreguntaPresentada } from '../models';
import { ResolutionPreguntasListComponent } from './resolution-preguntas-list.component';

const pregunta = (id: string, orden: number, extra: Partial<PreguntaPresentada> = {}): PreguntaPresentada => ({
  id, orden, titulo: `Pregunta ${orden}`, descripcion: 'd', puntaje: 10, estado: 'Sin responder', puntajeObtenido: 0,
  casosVisibles: [], lenguajes: [], ...extra,
});

function crear(seleccionada = 'p1') {
  const f = TestBed.createComponent(ResolutionPreguntasListComponent);
  f.componentRef.setInput('preguntas', [pregunta('p1', 1), pregunta('p2', 2, { estado: 'Respondida', puntajeObtenido: 7 })]);
  f.componentRef.setInput('seleccionadaId', seleccionada);
  const elegidas: string[] = [];
  f.componentInstance.seleccionar.subscribe((id) => elegidas.push(id));
  f.detectChanges();
  return { el: f.nativeElement as HTMLElement, elegidas };
}

describe('ResolutionPreguntasListComponent', () => {
  it('HU-R1-009 · Estado de las preguntas indica Sin responder o Respondida y el puntaje obtenido', () => {
    const { el } = crear();
    const filas = [...el.querySelectorAll('li')].map((li) => li.textContent!.replace(/\s+/g, ' ').trim());
    expect(filas[0]).toContain('Pregunta 1');
    expect(filas[0]).toContain('Sin responder');
    expect(filas[0]).toContain('0 / 10');
    expect(filas[1]).toContain('Respondida');
    expect(filas[1]).toContain('7 / 10');
  });

  it('marca la pregunta elegida y emite la selección', () => {
    const { el, elegidas } = crear('p2');
    const botones = el.querySelectorAll('button');
    expect(botones[0].getAttribute('aria-current')).toBeNull();
    expect(botones[1].getAttribute('aria-current')).toBe('true');
    botones[0].click();
    expect(elegidas).toEqual(['p1']);
  });
});
