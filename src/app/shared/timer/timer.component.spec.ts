import { TestBed } from '@angular/core/testing';
import { TimerComponent } from './timer.component';

function crear(segundos: number) {
  const f = TestBed.createComponent(TimerComponent);
  f.componentRef.setInput('tiempoRestanteSegundos', segundos);
  const agotado = vi.fn();
  f.componentInstance.tiempoAgotado.subscribe(agotado);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const texto = () => el.querySelector('[role="timer"]')!.textContent!.trim();
  const avanzar = (ms: number) => {
    vi.advanceTimersByTime(ms);
    f.detectChanges();
  };
  return { f, el, agotado, texto, avanzar };
}

describe('TimerComponent', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('HU-R1-010 · Cuenta regresiva muestra el tiempo restante y lo reduce cada segundo', () => {
    const { texto, avanzar } = crear(125);
    expect(texto()).toBe('02:05');
    avanzar(1000);
    expect(texto()).toBe('02:04');
    avanzar(4000);
    expect(texto()).toBe('02:00');
  });

  it('muestra las horas cuando el tiempo supera los 60 minutos', () => {
    expect(crear(3725).texto()).toBe('1:02:05');
  });

  it('se resincroniza con el valor que entrega el servidor', () => {
    const { f, texto, avanzar } = crear(100);
    avanzar(5000);
    expect(texto()).toBe('01:35');
    f.componentRef.setInput('tiempoRestanteSegundos', 200);
    f.detectChanges();
    expect(texto()).toBe('03:20');
    avanzar(1000);
    expect(texto()).toBe('03:19');
  });

  it('HU-R1-010 · Tiempo agotado emite el evento una sola vez y no baja de cero', () => {
    const { agotado, texto, avanzar } = crear(2);
    avanzar(1000);
    expect(agotado).not.toHaveBeenCalled();
    avanzar(1000);
    expect(agotado).toHaveBeenCalledTimes(1);
    expect(texto()).toBe('00:00');
    avanzar(5000);
    expect(agotado).toHaveBeenCalledTimes(1);
    expect(texto()).toBe('00:00');
  });

  it('emite de nuevo si el servidor concede más tiempo y luego vuelve a agotarse', () => {
    const { f, agotado, avanzar } = crear(1);
    avanzar(1000);
    expect(agotado).toHaveBeenCalledTimes(1);
    f.componentRef.setInput('tiempoRestanteSegundos', 2);
    f.detectChanges();
    avanzar(2000);
    expect(agotado).toHaveBeenCalledTimes(2);
  });

  it('emite de inmediato si el servidor informa cero', () => {
    expect(crear(0).agotado).toHaveBeenCalledTimes(1);
  });

  it('deja de contar al destruirse', () => {
    const { f, agotado, avanzar } = crear(2);
    f.destroy();
    avanzar(5000);
    expect(agotado).not.toHaveBeenCalled();
  });
});
