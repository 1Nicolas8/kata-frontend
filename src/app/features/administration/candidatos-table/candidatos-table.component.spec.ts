import { TestBed } from '@angular/core/testing';
import { CandidatosTableComponent } from './candidatos-table.component';

describe('CandidatosTableComponent', () => {
  it('muestra una fila por candidato con nombre, correo, estado y fecha de creación', () => {
    const f = TestBed.createComponent(CandidatosTableComponent);
    f.componentRef.setInput('candidatos', [
      { id: '1', nombre: 'Ana Gómez', correo: 'ana@ejemplo.com', activo: true, fechaCreacion: '2026-12-08T15:00:00Z' },
      { id: '2', nombre: 'Luis Soto', correo: 'luis@ejemplo.com', activo: false, fechaCreacion: '2026-12-07T15:00:00Z' },
    ]);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    const encabezados = [...el.querySelectorAll('th')].map((t) => t.textContent?.trim());
    expect(encabezados).toEqual(['Nombre', 'Correo electrónico', 'Estado', 'Fecha de creación']);
    const filas = el.querySelectorAll('tbody tr');
    expect(filas.length).toBe(2);
    expect(filas[0].textContent).toContain('Ana Gómez');
    expect(filas[0].textContent).toContain('ana@ejemplo.com');
    expect(filas[0].textContent).toContain('Activo');
    expect(filas[0].textContent).toContain('2026');
    expect(filas[1].textContent).toContain('Inactivo');
  });

  it('cada celda lleva su etiqueta (data-label) para mostrarse como tarjeta en móvil', () => {
    const f = TestBed.createComponent(CandidatosTableComponent);
    f.componentRef.setInput('candidatos', [{ id: '1', nombre: 'Ana', correo: 'a@e.com', activo: true, fechaCreacion: '2026-12-08T15:00:00Z' }]);
    f.detectChanges();
    const etiquetas = [...(f.nativeElement as HTMLElement).querySelectorAll('tbody td')].map((td) => td.getAttribute('data-label'));
    expect(etiquetas).toEqual(['Nombre', 'Correo electrónico', 'Estado', 'Fecha de creación']);
  });
});
