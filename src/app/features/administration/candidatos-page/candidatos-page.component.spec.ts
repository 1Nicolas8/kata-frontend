import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CandidatosPageComponent } from './candidatos-page.component';

const URL = '/api/administracion/candidatos';
const ana = { id: '1', nombre: 'Ana Gómez', correo: 'ana@ejemplo.com', activo: true, fechaCreacion: '2026-12-08T15:00:00Z', cantidadAssessmentsAsignados: 2 };
const luis = { id: '2', nombre: 'Luis Soto', correo: 'luis@ejemplo.com', activo: false, fechaCreacion: '2026-12-07T15:00:00Z', cantidadAssessmentsAsignados: 1 };

function crear() {
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(CandidatosPageComponent);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  const buscar = (texto: string) => {
    const campo = el.querySelector<HTMLInputElement>('#busqueda')!;
    campo.value = texto;
    campo.dispatchEvent(new Event('input'));
  };
  const porBusqueda = (termino: string) => http.expectOne((r) => r.url === URL && r.params.get('busqueda') === termino);
  const boton = (texto: string) => [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === texto)!;
  return { f, el, http, buscar, porBusqueda, boton };
}

describe('CandidatosPageComponent', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] }));
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    vi.useRealTimers();
  });

  it('muestra el estado de carga y ofrece registrar un candidato', () => {
    const { el, http } = crear();
    expect(el.querySelector('h1')!.textContent).toBe('Candidatos');
    expect(el.textContent).toContain('Cargando');
    expect(el.querySelector('a')!.getAttribute('href')).toBe('/administracion/candidatos/nuevo');
    http.expectOne(URL);
  });

  it('HU-R2-004 · Listado de candidatos: muestra cada candidato con su nombre, correo, estado y cantidad de assessments asignados', () => {
    const { f, el, http } = crear();
    http.expectOne(URL).flush({ candidatos: [ana, luis] });
    f.detectChanges();
    expect(el.querySelector('table')).not.toBeNull();
    expect(el.textContent).toContain('Ana Gómez');
    expect(el.textContent).toContain('ana@ejemplo.com');
    expect(el.querySelectorAll('tbody tr')[0].querySelectorAll('td')[3].textContent?.trim()).toBe('2');
    expect(el.textContent).not.toContain('Cargando');
  });

  it('muestra el estado vacío cuando no hay candidatos', () => {
    const { f, el, http } = crear();
    http.expectOne(URL).flush({ candidatos: [] });
    f.detectChanges();
    expect(el.querySelector('table')).toBeNull();
    expect(el.textContent).toContain('Aún no hay candidatos registrados.');
  });

  it('muestra un aviso si el listado falla, sin trazas', () => {
    const { f, el, http } = crear();
    http.expectOne(URL).flush('Error: at /app/x.js:1', { status: 500, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('Ocurrió un error inesperado.');
    expect(el.textContent).not.toContain('x.js');
  });

  it('HU-R2-004 · Búsqueda de candidatos: envía el término tras ~300 ms y muestra solo los que coinciden', () => {
    const { f, el, http, buscar, porBusqueda } = crear();
    http.expectOne(URL).flush({ candidatos: [ana, luis] });
    buscar('ana');
    vi.advanceTimersByTime(299);
    http.expectNone((r) => r.params.has('busqueda'));
    vi.advanceTimersByTime(1);
    porBusqueda('ana').flush({ candidatos: [ana] });
    f.detectChanges();
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.textContent).toContain('Ana Gómez');
    expect(el.textContent).not.toContain('Luis Soto');
  });

  it('la búsqueda tiene una etiqueta accesible y se hace por nombre o correo', () => {
    const { el, http } = crear();
    http.expectOne(URL);
    expect(el.querySelector('label[for="busqueda"]')!.textContent).toContain('Buscar candidatos');
    expect(el.querySelector<HTMLInputElement>('#busqueda')!.placeholder).toBe('Nombre o correo electrónico');
  });

  it('teclear seguido envía una sola petición y cancela la anterior que siga en curso', () => {
    const { el, http, buscar } = crear();
    http.expectOne(URL).flush({ candidatos: [ana] });
    buscar('a');
    vi.advanceTimersByTime(300);
    const primera = http.expectOne((r) => r.params.get('busqueda') === 'a');
    buscar('an');
    vi.advanceTimersByTime(100);
    buscar('ana');
    vi.advanceTimersByTime(300);
    expect(primera.cancelled).toBe(true);
    http.expectOne((r) => r.params.get('busqueda') === 'ana').flush({ candidatos: [ana] });
    expect(el.querySelector('#busqueda')).not.toBeNull();
  });

  it('un término que solo cambia en espacios no repite la petición, y vaciarlo vuelve al listado completo', () => {
    const { f, el, http, buscar, porBusqueda } = crear();
    http.expectOne(URL).flush({ candidatos: [ana, luis] });
    buscar('ana');
    vi.advanceTimersByTime(300);
    porBusqueda('ana').flush({ candidatos: [ana] });
    buscar('ana ');
    vi.advanceTimersByTime(300);
    http.expectNone((r) => r.url === URL);
    buscar('');
    vi.advanceTimersByTime(300);
    http.expectOne(URL).flush({ candidatos: [ana, luis] });
    f.detectChanges();
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
  });

  it('HU-R2-004 · Búsqueda sin resultados: indica que no se encontraron candidatos', () => {
    const { f, el, http, buscar, porBusqueda } = crear();
    http.expectOne(URL).flush({ candidatos: [ana] });
    buscar('zzz');
    vi.advanceTimersByTime(300);
    porBusqueda('zzz').flush({ candidatos: [] });
    f.detectChanges();
    expect(el.querySelector('table')).toBeNull();
    expect(el.textContent).toContain('No se encontraron candidatos');
    expect(el.textContent).not.toContain('Aún no hay candidatos registrados.');
    expect(el.querySelector('#busqueda')).not.toBeNull();
  });

  it('un error en la búsqueda se muestra como aviso traducido', () => {
    const { f, el, http, buscar, porBusqueda } = crear();
    http.expectOne(URL).flush({ candidatos: [ana] });
    buscar('ana');
    vi.advanceTimersByTime(300);
    porBusqueda('ana').flush('x', { status: 500, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('Ocurrió un error inesperado.');
  });

  it('HU-R2-005 · Desactivación de candidato: pide confirmación, explica que se conservan asignaciones y resultados y actualiza solo la fila', () => {
    const { f, el, http, boton } = crear();
    http.expectOne(URL).flush({ candidatos: [ana, luis] });
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('tbody button')!.click();
    f.detectChanges();
    const dialogo = el.querySelector('app-confirm-dialog')!;
    expect(dialogo.textContent).toContain('Desactivar a Ana Gómez');
    expect(dialogo.textContent).toContain('conservan sus asignaciones y resultados');
    boton('Desactivar').click();
    const p = http.expectOne(`${URL}/1/estado`);
    expect(p.request.method).toBe('PATCH');
    expect(p.request.body).toEqual({ activo: false });
    p.flush({ id: '1', nombre: 'Ana Gómez', correo: 'ana@ejemplo.com', activo: false });
    f.detectChanges();
    http.expectNone(URL);
    expect(el.querySelector('app-confirm-dialog')).toBeNull();
    const fila = el.querySelectorAll('tbody tr')[0];
    expect(fila.querySelector('.estado')!.textContent?.trim()).toBe('Inactivo');
    expect(fila.querySelectorAll('td')[3].textContent?.trim()).toBe('2');
  });

  it('HU-R2-005 · Reactivación de candidato: confirma y deja la fila como Activo', () => {
    const { f, el, http, boton } = crear();
    http.expectOne(URL).flush({ candidatos: [ana, luis] });
    f.detectChanges();
    el.querySelectorAll<HTMLButtonElement>('tbody button')[1].click();
    f.detectChanges();
    expect(el.querySelector('app-confirm-dialog')!.textContent).toContain('Reactivar a Luis Soto');
    boton('Reactivar').click();
    const p = http.expectOne(`${URL}/2/estado`);
    expect(p.request.body).toEqual({ activo: true });
    p.flush({ id: '2', nombre: 'Luis Soto', correo: 'luis@ejemplo.com', activo: true });
    f.detectChanges();
    expect(el.querySelectorAll('tbody tr')[1].querySelector('.estado')!.textContent?.trim()).toBe('Activo');
  });

  it('cancelar el diálogo no envía nada', () => {
    const { f, el, http, boton } = crear();
    http.expectOne(URL).flush({ candidatos: [ana] });
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('tbody button')!.click();
    f.detectChanges();
    boton('Cancelar').click();
    f.detectChanges();
    expect(el.querySelector('app-confirm-dialog')).toBeNull();
    http.expectNone(`${URL}/1/estado`);
  });

  it('si el cambio de estado falla muestra el error traducido, cierra el diálogo y deja la fila igual', () => {
    const { f, el, http, boton } = crear();
    http.expectOne(URL).flush({ candidatos: [ana] });
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('tbody button')!.click();
    f.detectChanges();
    boton('Desactivar').click();
    http.expectOne(`${URL}/1/estado`).flush({ codigo: 'CANDIDATO_NO_ENCONTRADO', mensaje: 'x' }, { status: 404, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelector('app-confirm-dialog')).toBeNull();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('no existe');
    expect(el.querySelector('tbody .estado')!.textContent?.trim()).toBe('Activo');
  });
});
