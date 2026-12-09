import { TestBed } from '@angular/core/testing';
import { CasoEjecutado } from '../models';
import { ExecutedCasosComponent } from './executed-casos.component';

function crear(casos: CasoEjecutado[]) {
  const f = TestBed.createComponent(ExecutedCasosComponent);
  f.componentRef.setInput('casos', casos);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

describe('ExecutedCasosComponent', () => {
  it('HU-R1-011 · Ejecución exitosa muestra entrada, salida esperada, salida obtenida y si fue exitoso', () => {
    const el = crear([
      { entrada: '2 3', salidaEsperada: '5', salidaObtenida: '5', exitoso: true },
      { entrada: '1 1', salidaEsperada: '2', salidaObtenida: '3', exitoso: false },
    ]);
    const casos = el.querySelectorAll('li');
    expect(casos).toHaveLength(2);
    expect(casos[0].textContent).toContain('2 3');
    expect(casos[0].textContent).toContain('Salida esperada');
    expect(casos[0].textContent).toContain('Salida obtenida');
    expect(casos[0].querySelector('.veredicto')!.textContent!.trim()).toBe('Aprobado');
    expect(casos[1].querySelector('.veredicto')!.textContent!.trim()).toBe('Fallido');
  });

  it('HU-R1-011 · Error en tiempo de ejecución muestra el error generado por el caso', () => {
    const el = crear([{ entrada: '1', salidaEsperada: '1', salidaObtenida: '', exitoso: false, error: 'ZeroDivisionError' }]);
    expect(el.querySelector('.error-caso')!.textContent).toContain('ZeroDivisionError');
  });

  it('no muestra bloque de error cuando el caso no lo trae', () => {
    const el = crear([{ entrada: '1', salidaEsperada: '1', salidaObtenida: '1', exitoso: true }]);
    expect(el.querySelector('.error-caso')).toBeNull();
  });
});
