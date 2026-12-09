import { TestBed } from '@angular/core/testing';
import { CounterCardComponent } from './counter-card.component';

function crear(entradas: Record<string, unknown>) {
  const f = TestBed.createComponent(CounterCardComponent);
  f.componentRef.setInput('etiqueta', 'Assessments creados');
  f.componentRef.setInput('icono', 'assessments');
  for (const [k, v] of Object.entries(entradas)) f.componentRef.setInput(k, v);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

describe('CounterCardComponent', () => {
  it('muestra el valor y la etiqueta', () => {
    const el = crear({ valor: 3, estado: 'listo' });
    expect(el.textContent).toContain('3');
    expect(el.textContent).toContain('Assessments creados');
  });
  it('muestra el estado de carga', () => {
    expect(crear({ estado: 'cargando' }).textContent).toContain('Cargando');
  });
  it('muestra el estado de error', () => {
    const el = crear({ estado: 'error' });
    expect(el.textContent).toContain('No disponible');
  });
});
