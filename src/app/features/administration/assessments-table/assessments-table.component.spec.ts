import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ResumenAssessment } from '../models';
import { AssessmentsTableComponent } from './assessments-table.component';

const base = { descripcion: 'd', cantidadPreguntas: 3, preguntasRegistradas: 3, activo: true, tieneEnvios: false };
const algoritmos: ResumenAssessment = { ...base, id: 'a1', nombre: 'Algoritmos', tiempoLimiteMin: 60 };
const estructuras: ResumenAssessment = { ...base, id: 'a2', nombre: 'Estructuras', tiempoLimiteMin: 90, preguntasRegistradas: 1, activo: false };

function crear() {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const f = TestBed.createComponent(AssessmentsTableComponent);
  f.componentRef.setInput('assessments', [algoritmos, estructuras]);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

describe('AssessmentsTableComponent', () => {
  it('HU-R1-004 · Listado de assessments: nombre, tiempo límite, preguntas registradas sobre definidas y estado', () => {
    const { el } = crear();
    const encabezados = [...el.querySelectorAll('th')].map((t) => t.textContent?.trim());
    expect(encabezados).toEqual(['Nombre', 'Tiempo límite', 'Preguntas', 'Estado', 'Avance', 'Acciones']);
    const filas = el.querySelectorAll('tbody tr');
    expect(filas.length).toBe(2);
    expect(filas[0].textContent).toContain('Algoritmos');
    expect(filas[0].textContent).toContain('60 min');
    expect(filas[0].querySelectorAll('td')[2].textContent?.trim()).toBe('3 de 3');
    expect(filas[0].querySelector('.estado')!.textContent?.trim()).toBe('Activo');
    expect(filas[1].querySelectorAll('td')[2].textContent?.trim()).toBe('1 de 3');
    expect(filas[1].querySelector('.estado')!.textContent?.trim()).toBe('Inactivo');
  });

  it('indica si el assessment tiene todas sus preguntas registradas o cuántas faltan', () => {
    const filas = crear().el.querySelectorAll('tbody tr');
    expect(filas[0].querySelectorAll('td')[4].textContent?.trim()).toBe('Completo');
    expect(filas[1].querySelectorAll('td')[4].textContent?.trim()).toBe('Faltan 2 preguntas');
  });

  it('el nombre enlaza al detalle del assessment', () => {
    const enlace = crear().el.querySelector('tbody a')!;
    expect(enlace.getAttribute('href')).toBe('/administracion/assessments/a1');
  });

  it('cada celda lleva su etiqueta (data-label) para mostrarse como tarjeta en móvil', () => {
    const etiquetas = [...crear().el.querySelectorAll('tbody tr')[0].querySelectorAll('td')].map((td) => td.getAttribute('data-label'));
    expect(etiquetas).toEqual(['Nombre', 'Tiempo límite', 'Preguntas', 'Estado', 'Avance', 'Acciones']);
  });

  it('HU-R2-002 · cada fila ofrece acciones con icono y etiqueta accesible: ver, asignar, editar, desactivar o reactivar y eliminar', () => {
    const filas = crear().el.querySelectorAll('tbody tr');
    const etiquetas = (fila: Element) => [...fila.querySelectorAll('button')].map((b) => b.getAttribute('aria-label'));
    expect(etiquetas(filas[0])).toEqual([
      'Ver detalle de Algoritmos',
      'Asignar Algoritmos',
      'Editar Algoritmos',
      'Desactivar Algoritmos',
      'Eliminar Algoritmos',
    ]);
    expect(etiquetas(filas[1])[3]).toBe('Reactivar Estructuras');
    expect([...filas[0].querySelectorAll('button')].every((b) => b.getAttribute('title') === b.getAttribute('aria-label'))).toBe(true);
  });

  it('HU-R2-002 · Assessment desactivado: asignar queda deshabilitado y su title explica el motivo', () => {
    const filas = crear().el.querySelectorAll('tbody tr');
    const asignarActivo = filas[0].querySelectorAll('button')[1];
    const asignarInactivo = filas[1].querySelectorAll('button')[1];
    expect(asignarActivo.disabled).toBe(false);
    expect(asignarInactivo.disabled).toBe(true);
    expect(asignarInactivo.getAttribute('title')).toBe('No se puede asignar: el assessment está inactivo');
  });

  it('cada acción emite el assessment de su fila', () => {
    const { f, el } = crear();
    const c = f.componentInstance;
    const emitidos: [string, string][] = [];
    c.ver.subscribe((a) => emitidos.push(['ver', a.id]));
    c.asignar.subscribe((a) => emitidos.push(['asignar', a.id]));
    c.editar.subscribe((a) => emitidos.push(['editar', a.id]));
    c.cambiarEstado.subscribe((a) => emitidos.push(['estado', a.id]));
    c.eliminar.subscribe((a) => emitidos.push(['eliminar', a.id]));
    el.querySelectorAll('tbody tr')[0].querySelectorAll('button').forEach((b) => b.click());
    expect(emitidos).toEqual([['ver', 'a1'], ['asignar', 'a1'], ['editar', 'a1'], ['estado', 'a1'], ['eliminar', 'a1']]);
  });
});
