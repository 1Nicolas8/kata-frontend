import { TestBed } from '@angular/core/testing';
import { ResumenResultado } from '../models';
import { ResultadosTableComponent } from './resultados-table.component';

const finalizada: ResumenResultado = {
  idAsignacion: 'as1',
  candidato: { id: 'c1', nombre: 'Carlos Candidato', correo: 'carlos@ejemplo.com' },
  assessment: { id: 'a1', nombre: 'Evaluación de backend' },
  estado: 'Finalizada',
  puntajeObtenido: 23.33,
  puntajeMaximo: 30,
  tiempoConsumidoSegundos: 1230,
  fechaFin: '2030-01-01T10:20:30.000Z',
  grabacion: { aceptadaEn: '2030-01-01T10:00:00.000Z', url: null },
};
const enCurso: ResumenResultado = { ...finalizada, idAsignacion: 'as2', estado: 'En curso', fechaFin: null, tiempoConsumidoSegundos: 3725 };

function crear(resultados: ResumenResultado[]) {
  const f = TestBed.createComponent(ResultadosTableComponent);
  f.componentRef.setInput('resultados', resultados);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

describe('ResultadosTableComponent', () => {
  it('HU-R2-006 · Listado de resultados: muestra candidato, assessment, estado, puntaje, tiempo y fecha de finalización', () => {
    const { el } = crear([finalizada]);
    const celdas = [...el.querySelectorAll('tbody td')].map((td) => td.textContent!.replace(/\s+/g, ' ').trim());
    expect(celdas[0]).toBe('Carlos Candidatocarlos@ejemplo.com');
    expect(celdas[1]).toBe('Evaluación de backend');
    expect(celdas[2]).toBe('Finalizada');
    expect(celdas[3]).toBe('23.33 / 30');
    expect(celdas[4]).toBe('20 min 30 s');
    expect(celdas[5]).toMatch(/^\d{2}\/\d{2}\/\d{4},? \d{2}:\d{2}$/);
  });

  it('las columnas tienen encabezado con scope y cada celda su etiqueta para móvil', () => {
    const { el } = crear([finalizada]);
    const encabezados = [...el.querySelectorAll('thead th')];
    expect(encabezados.map((th) => th.getAttribute('scope'))).toEqual(Array(7).fill('col'));
    expect(encabezados.map((th) => th.textContent)).toEqual(['Candidato', 'Assessment', 'Estado', 'Puntaje', 'Tiempo', 'Finalización', 'Acciones']);
    expect(el.querySelector('tbody td')!.getAttribute('data-label')).toBe('Candidato');
  });

  it('una asignación en curso se distingue por su insignia y no tiene fecha de finalización', () => {
    const { el } = crear([enCurso]);
    const estado = el.querySelector('.estado')!;
    expect(estado.textContent).toBe('En curso');
    expect(estado.classList.contains('en-curso')).toBe(true);
    expect(el.querySelector('td[data-label="Finalización"]')!.textContent!.trim()).toBe('');
    expect(el.querySelector('td[data-label="Tiempo"]')!.textContent).toBe('1 h 2 min 5 s');
  });

  it('la acción «Ver detalle» emite el resultado y es accesible por nombre', () => {
    const { f, el } = crear([finalizada]);
    const emitidos: ResumenResultado[] = [];
    f.componentInstance.ver.subscribe((r) => emitidos.push(r));
    const boton = el.querySelector('button')!;
    expect(boton.getAttribute('aria-label')).toBe('Ver detalle del resultado de Carlos Candidato');
    expect(boton.getAttribute('title')).toBe('Ver detalle del resultado de Carlos Candidato');
    boton.click();
    expect(emitidos).toEqual([finalizada]);
  });

  it('Grabación de la sesión: una insignia discreta Grabada aparece solo cuando hay URL de la grabación', () => {
    const conUrl = { ...finalizada, idAsignacion: 'as3', grabacion: { aceptadaEn: '2030-01-01T10:00:00.000Z', url: 'https://ph.ejemplo.com/replay/s1' } };
    const { el } = crear([finalizada, conUrl]);
    const filas = [...el.querySelectorAll('tbody tr')];
    expect(filas[0].querySelector('.grabada')).toBeNull();
    expect(filas[1].querySelector('.grabada')!.textContent!.trim()).toBe('Grabada');
    expect(filas[1].querySelector('td[data-label="Estado"] .grabada')).not.toBeNull();
  });
});
