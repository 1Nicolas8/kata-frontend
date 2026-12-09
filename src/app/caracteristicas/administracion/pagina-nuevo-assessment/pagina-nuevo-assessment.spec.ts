import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { PaginaNuevoAssessment } from './pagina-nuevo-assessment';

const URL = '/api/administracion/assessments';

function crear() {
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  const http = TestBed.inject(HttpTestingController);
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  const f = TestBed.createComponent(PaginaNuevoAssessment);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const escribir = (id: string, valor: string) => {
    const campo = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
  };
  const llenar = (nombre: string, descripcion: string, tiempo: string, cantidad: string) => {
    escribir('nombre', nombre);
    escribir('descripcion', descripcion);
    escribir('tiempoLimiteMin', tiempo);
    escribir('cantidadPreguntas', cantidad);
  };
  const enviar = async () => {
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await f.whenStable();
    f.detectChanges();
  };
  const errorDe = (id: string) => el.querySelector(`#${id}-error`)!.textContent?.trim();
  return { f, el, http, navegar, llenar, enviar, errorDe };
}

describe('PaginaNuevoAssessment', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('HU-R1-004 · Creación de assessment: crea el assessment y abre su detalle', async () => {
    const { http, navegar, llenar, enviar } = crear();
    llenar(' Algoritmos ', 'Lógica básica', '60', '3');
    await enviar();
    const p = http.expectOne(URL);
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual({ nombre: 'Algoritmos', descripcion: 'Lógica básica', tiempoLimiteMin: 60, cantidadPreguntas: 3 });
    p.flush({ id: 'a1', nombre: 'Algoritmos', descripcion: 'Lógica básica', tiempoLimiteMin: 60, cantidadPreguntas: 3, activo: true }, { status: 201, statusText: 'Created' });
    expect(navegar).toHaveBeenCalledWith('/administracion/assessments/a1');
  });

  it('HU-R1-004 · Campos obligatorios: informa cada campo omitido e impide la creación', async () => {
    const { http, enviar, errorDe } = crear();
    await enviar();
    http.expectNone(URL);
    expect(errorDe('nombre')).toBe('Ingresa el nombre.');
    expect(errorDe('descripcion')).toBe('Ingresa la descripción.');
    expect(errorDe('tiempoLimiteMin')).toBe('Ingresa el tiempo límite en minutos.');
    expect(errorDe('cantidadPreguntas')).toBe('Ingresa la cantidad de preguntas.');
  });

  it('HU-R1-004 · Campos obligatorios: solo señala los que faltan', async () => {
    const { http, llenar, enviar, errorDe } = crear();
    llenar('Algoritmos', '', '60', '3');
    await enviar();
    http.expectNone(URL);
    expect(errorDe('nombre')).toBe('');
    expect(errorDe('descripcion')).toBe('Ingresa la descripción.');
  });

  it.each([['0', '3'], ['-5', '3'], ['60', '0'], ['60', '-1']])(
    'HU-R1-004 · Valores numéricos inválidos: tiempo "%s" y cantidad "%s" impiden la creación',
    async (tiempo, cantidad) => {
      const { http, llenar, enviar, errorDe } = crear();
      llenar('Algoritmos', 'd', tiempo, cantidad);
      await enviar();
      http.expectNone(URL);
      const mensajes = [errorDe('tiempoLimiteMin'), errorDe('cantidadPreguntas')];
      expect(mensajes).toContain(tiempo === '60' ? '' : 'Ingresa un número entero entre 1 y 600.');
      expect(mensajes).toContain(cantidad === '3' ? '' : 'Ingresa un número entero entre 1 y 50.');
    },
  );

  it('HU-R1-004 · Valores numéricos inválidos: respeta los máximos del contrato y rechaza decimales', async () => {
    const { http, llenar, enviar, errorDe } = crear();
    llenar('Algoritmos', 'd', '601', '51');
    await enviar();
    expect(errorDe('tiempoLimiteMin')).toBe('Ingresa un número entero entre 1 y 600.');
    expect(errorDe('cantidadPreguntas')).toBe('Ingresa un número entero entre 1 y 50.');
    llenar('Algoritmos', 'd', '600', '1.5');
    await enviar();
    expect(errorDe('tiempoLimiteMin')).toBe('');
    expect(errorDe('cantidadPreguntas')).toBe('Ingresa un número entero entre 1 y 50.');
    http.expectNone(URL);
  });

  it('un nombre de más de 150 caracteres se informa junto al campo', async () => {
    const { http, llenar, enviar, errorDe } = crear();
    llenar('x'.repeat(151), 'd', '60', '3');
    await enviar();
    http.expectNone(URL);
    expect(errorDe('nombre')).toBe('El nombre no puede superar los 150 caracteres.');
  });

  it('muestra junto al campo el error numérico devuelto por el servidor', async () => {
    const { f, http, llenar, enviar, errorDe } = crear();
    llenar('Algoritmos', 'd', '60', '3');
    await enviar();
    http.expectOne(URL).flush(
      { codigo: 'VALORES_NUMERICOS_INVALIDOS', mensaje: 'crudo', campos: ['tiempoLimiteMin'] },
      { status: 400, statusText: 'x' },
    );
    f.detectChanges();
    expect(errorDe('tiempoLimiteMin')).toBe('Ingresa un número entero entre 1 y 600.');
  });

  it('muestra junto al nombre el error NOMBRE_INVALIDO del servidor', async () => {
    const { f, http, llenar, enviar, errorDe } = crear();
    llenar('Algoritmos', 'd', '60', '3');
    await enviar();
    http.expectOne(URL).flush({ codigo: 'NOMBRE_INVALIDO', mensaje: 'crudo' }, { status: 400, statusText: 'x' });
    f.detectChanges();
    expect(errorDe('nombre')).toBe('El nombre no puede superar los 150 caracteres.');
  });

  it('un error general del servidor se muestra como aviso y permite reintentar', async () => {
    const { f, el, http, navegar, llenar, enviar } = crear();
    llenar('Algoritmos', 'd', '60', '3');
    await enviar();
    http.expectOne(URL).flush('<html>traza</html>', { status: 500, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelector('app-aviso')!.textContent).toContain('Ocurrió un error inesperado.');
    expect(el.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(false);
    expect(navegar).not.toHaveBeenCalled();
  });

  it('ofrece cancelar y volver al listado', () => {
    const { el } = crear();
    expect(el.querySelector('a.cancelar')!.getAttribute('href')).toBe('/administracion/assessments');
  });
});
