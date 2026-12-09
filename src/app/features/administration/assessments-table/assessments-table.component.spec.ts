import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AssessmentsTableComponent } from './assessments-table.component';

const base = { descripcion: 'd', cantidadPreguntas: 3, preguntasRegistradas: 3, activo: true };

function crear() {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const f = TestBed.createComponent(AssessmentsTableComponent);
  f.componentRef.setInput('assessments', [
    { ...base, id: 'a1', nombre: 'Algoritmos', tiempoLimiteMin: 60 },
    { ...base, id: 'a2', nombre: 'Estructuras', tiempoLimiteMin: 90, preguntasRegistradas: 1, activo: false },
  ]);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

describe('AssessmentsTableComponent', () => {
  it('HU-R1-004 · Listado de assessments: nombre, tiempo límite, preguntas registradas sobre definidas y estado', () => {
    const el = crear();
    const encabezados = [...el.querySelectorAll('th')].map((t) => t.textContent?.trim());
    expect(encabezados).toEqual(['Nombre', 'Tiempo límite', 'Preguntas', 'Estado', 'Avance', 'Acciones']);
    const filas = el.querySelectorAll('tbody tr');
    expect(filas.length).toBe(2);
    expect(filas[0].textContent).toContain('Algoritmos');
    expect(filas[0].textContent).toContain('60 min');
    expect(filas[0].querySelectorAll('td')[2].textContent?.trim()).toBe('3 de 3');
    expect(filas[0].textContent).toContain('Activo');
    expect(filas[1].querySelectorAll('td')[2].textContent?.trim()).toBe('1 de 3');
    expect(filas[1].textContent).toContain('Inactivo');
  });

  it('indica si el assessment tiene todas sus preguntas registradas o cuántas faltan', () => {
    const filas = crear().querySelectorAll('tbody tr');
    expect(filas[0].querySelectorAll('td')[4].textContent?.trim()).toBe('Completo');
    expect(filas[1].querySelectorAll('td')[4].textContent?.trim()).toBe('Faltan 2 preguntas');
  });

  it('el nombre enlaza al detalle del assessment', () => {
    const enlace = crear().querySelector('tbody a')!;
    expect(enlace.getAttribute('href')).toBe('/administracion/assessments/a1');
  });

  it('cada fila ofrece la acción rápida «Asignar», que lleva al panel de asignación del detalle', () => {
    const el = crear();
    const acciones = [...el.querySelectorAll<HTMLAnchorElement>('tbody a.asignar')];
    expect(acciones.map((a) => a.textContent!.trim())).toEqual(['Asignar', 'Asignar']);
    expect(acciones[0].getAttribute('href')).toBe('/administracion/assessments/a1#asignacion');
    expect(acciones[1].getAttribute('href')).toBe('/administracion/assessments/a2#asignacion');
    expect(acciones[0].getAttribute('aria-label')).toBe('Asignar el assessment Algoritmos');
  });

  it('cada celda lleva su etiqueta (data-label) para mostrarse como tarjeta en móvil', () => {
    const etiquetas = [...crear().querySelectorAll('tbody tr')[0].querySelectorAll('td')].map((td) => td.getAttribute('data-label'));
    expect(etiquetas).toEqual(['Nombre', 'Tiempo límite', 'Preguntas', 'Estado', 'Avance', 'Acciones']);
  });
});
