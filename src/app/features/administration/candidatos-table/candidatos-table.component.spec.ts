import { TestBed } from '@angular/core/testing';
import { Candidato } from '../models';
import { CandidatosTableComponent } from './candidatos-table.component';

const ana: Candidato = { id: '1', nombre: 'Ana Gómez', correo: 'ana@ejemplo.com', activo: true, fechaCreacion: '2026-12-08T15:00:00Z', cantidadAssessmentsAsignados: 2 };
const luis: Candidato = { id: '2', nombre: 'Luis Soto', correo: 'luis@ejemplo.com', activo: false, fechaCreacion: '2026-12-07T15:00:00Z', cantidadAssessmentsAsignados: 0 };

function crear(candidatos: Candidato[] = [ana, luis]) {
  const f = TestBed.createComponent(CandidatosTableComponent);
  f.componentRef.setInput('candidatos', candidatos);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

describe('CandidatosTableComponent', () => {
  it('HU-R2-004 · Listado de candidatos: muestra nombre, correo, estado y cantidad de assessments asignados', () => {
    const { el } = crear();
    const encabezados = [...el.querySelectorAll('th')].map((t) => t.textContent?.trim());
    expect(encabezados).toEqual(['Nombre', 'Correo electrónico', 'Estado', 'Assessments asignados', 'Acciones']);
    const filas = el.querySelectorAll('tbody tr');
    expect(filas.length).toBe(2);
    expect(filas[0].textContent).toContain('Ana Gómez');
    expect(filas[0].textContent).toContain('ana@ejemplo.com');
    expect(filas[0].querySelector('.estado')!.textContent?.trim()).toBe('Activo');
    expect(filas[0].querySelectorAll('td')[3].textContent?.trim()).toBe('2');
    expect(filas[1].querySelector('.estado')!.textContent?.trim()).toBe('Inactivo');
    expect(filas[1].querySelectorAll('td')[3].textContent?.trim()).toBe('0');
  });

  it('cada celda lleva su etiqueta (data-label) para mostrarse como tarjeta en móvil', () => {
    const { el } = crear([ana]);
    const etiquetas = [...el.querySelectorAll('tbody td')].map((td) => td.getAttribute('data-label'));
    expect(etiquetas).toEqual(['Nombre', 'Correo electrónico', 'Estado', 'Assessments asignados', 'Acciones']);
  });

  it('HU-R2-005 · ofrece desactivar al candidato activo y reactivar al inactivo, con etiqueta accesible', () => {
    const { el } = crear();
    const botones = [...el.querySelectorAll<HTMLButtonElement>('tbody button')];
    expect(botones.map((b) => b.getAttribute('aria-label'))).toEqual(['Desactivar a Ana Gómez', 'Reactivar a Luis Soto']);
    expect(botones.map((b) => b.getAttribute('title'))).toEqual(['Desactivar a Ana Gómez', 'Reactivar a Luis Soto']);
  });

  it('HU-R2-005 · al pulsar la acción emite el candidato elegido', () => {
    const { f, el } = crear();
    const emitidos: Candidato[] = [];
    f.componentInstance.cambiarEstado.subscribe((c) => emitidos.push(c));
    el.querySelectorAll<HTMLButtonElement>('tbody button')[1].click();
    expect(emitidos).toEqual([luis]);
  });
});
