import { TestBed } from '@angular/core/testing';
import { ResultadoEjecucion as Resultado } from '../models';
import { ExecutionResultComponent } from './execution-result.component';

function crear(resultado: Resultado) {
  const f = TestBed.createComponent(ExecutionResultComponent);
  f.componentRef.setInput('resultado', resultado);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

describe('ExecutionResultComponent', () => {
  it('HU-R1-011 · Ejecución exitosa informa compilación exitosa y lista los casos visibles', () => {
    const el = crear({
      compilacionExitosa: true, estado: 'Calificado',
      casos: [{ entrada: '2 3', salidaEsperada: '5', salidaObtenida: '5', exitoso: true }],
    });
    expect(el.querySelector('.compilacion')!.textContent).toContain('Compilación exitosa');
    expect(el.querySelectorAll('li')).toHaveLength(1);
    expect(el.querySelector('.problema')).toBeNull();
  });

  it('HU-R1-011 · Error de compilación muestra "Error de compilación" con el mensaje del servidor', () => {
    const el = crear({ compilacionExitosa: false, estado: 'Error de compilación', mensajeError: 'Main.java:3: error: ; esperado', casos: [] });
    expect(el.querySelector('.problema h3')!.textContent).toContain('Error de compilación');
    expect(el.querySelector('.problema pre')!.textContent).toContain('Main.java:3: error: ; esperado');
    expect(el.querySelector('.compilacion')).toBeNull();
  });

  it('HU-R1-011 · Tiempo de ejecución excedido informa que se excedió el tiempo permitido', () => {
    const el = crear({ compilacionExitosa: true, estado: 'Tiempo excedido', casos: [] });
    expect(el.querySelector('.problema h3')!.textContent).toContain('Tiempo excedido');
    expect(el.querySelector('.problema')!.textContent).toContain('Se excedió el tiempo permitido de ejecución.');
  });

  it('HU-R1-013 · Consumo de recursos excedido muestra el estado y el texto del servidor', () => {
    const el = crear({ compilacionExitosa: true, estado: 'Memoria excedida', mensajeError: 'Límite de memoria superado', casos: [] });
    expect(el.querySelector('.problema h3')!.textContent).toContain('Memoria excedida');
    expect(el.querySelector('.problema')!.textContent).toContain('Límite de memoria superado');
  });

  it('muestra un texto propio cuando la memoria se excede y el servidor no envía mensaje', () => {
    const el = crear({ compilacionExitosa: true, estado: 'Memoria excedida', casos: [] });
    expect(el.querySelector('.problema')!.textContent).toContain('Se excedió el límite de recursos permitido.');
  });
});
