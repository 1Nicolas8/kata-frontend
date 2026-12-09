import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { IdRol, Rol } from './core/roles';
import { SessionService } from './core/session.service';

async function navegar(url: string, rol: IdRol | null) {
  sessionStorage.clear();
  TestBed.configureTestingModule({
    providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
  });
  if (rol !== null) {
    TestBed.inject(SessionService).iniciar({ token: 't', usuario: { id: '1', nombre: 'Ana Gómez', rol } });
  }
  const arnes = await RouterTestingHarness.create();
  await arnes.navigateByUrl(url);
  return { arnes, el: arnes.routeNativeElement as HTMLElement, url: () => TestBed.inject(Router).url };
}

describe('rutas de la aplicación', () => {
  it.each(['/administracion', '/administracion/assessments', '/administracion/candidatos', '/presentacion'])(
    'HU-R1-002 · Acceso posterior al cierre: %s sin sesión lleva al inicio de sesión',
    async (ruta) => {
      const { url, el } = await navegar(ruta, null);
      expect(url()).toBe('/inicio-sesion');
      expect(el.textContent).toContain('Iniciar sesión');
    },
  );

  it('HU-R1-001 · Acceso no autorizado por rol: el candidato no entra a administración', async () => {
    const { url, el } = await navegar('/administracion/candidatos', Rol.Candidato);
    expect(url()).toBe('/acceso-denegado');
    expect(el.textContent).toContain('No cuentas con permisos');
  });

  it('el administrador no entra a presentación', async () => {
    const { url } = await navegar('/presentacion', Rol.Administrador);
    expect(url()).toBe('/acceso-denegado');
  });

  it('el administrador accede a las páginas de administración', async () => {
    const inicio = await navegar('/administracion/candidatos/nuevo', Rol.Administrador);
    expect(inicio.url()).toBe('/administracion/candidatos/nuevo');
    expect(inicio.el.textContent).toContain('Registrar candidato');
  });

  it.each([
    ['/administracion/assessments/nuevo', 'Crear assessment'],
    ['/administracion/assessments/a1', 'Volver a assessments'],
  ])('el administrador accede a %s y la ruta nuevo no se confunde con un identificador', async (ruta, texto) => {
    const { url, el } = await navegar(ruta, Rol.Administrador);
    expect(url()).toBe(ruta);
    expect(el.textContent).toContain(texto);
  });

  it.each([
    ['/administracion/assessments/a1/editar', 'Editar assessment', '/api/administracion/assessments/a1'],
    ['/administracion/assessments/a1/preguntas/nueva', 'Nueva pregunta', '/api/administracion/assessments/a1'],
    ['/administracion/assessments/a1/preguntas/p1/editar', 'Editar pregunta', '/api/administracion/assessments/a1'],
  ])('HU-R2 · el administrador accede a %s', async (ruta, texto, api) => {
    const { url, el } = await navegar(ruta, Rol.Administrador);
    expect(url()).toBe(ruta);
    TestBed.inject(HttpTestingController).expectOne(api);
    expect(el.textContent).toContain(texto);
  });

  it('HU-R2 · el candidato no entra a la edición de assessments', async () => {
    const { url } = await navegar('/administracion/assessments/a1/editar', Rol.Candidato);
    expect(url()).toBe('/acceso-denegado');
  });

  it('el candidato no entra al detalle de assessments de administración', async () => {
    const { url } = await navegar('/administracion/assessments/a1', Rol.Candidato);
    expect(url()).toBe('/acceso-denegado');
  });

  it('el candidato accede a presentación', async () => {
    const { url, el } = await navegar('/presentacion', Rol.Candidato);
    expect(url()).toBe('/presentacion');
    expect(el.textContent).toContain('Ana Gómez');
  });

  it('HU-R1-008 · el candidato ve su listado de evaluaciones en /presentacion', async () => {
    const { el } = await navegar('/presentacion', Rol.Candidato);
    expect(el.textContent).toContain('Mis evaluaciones');
  });

  it('HU-R1-009 · el candidato abre la resolución de una asignación y se consulta su detalle', async () => {
    const { url } = await navegar('/presentacion/as-1', Rol.Candidato);
    expect(url()).toBe('/presentacion/as-1');
    TestBed.inject(HttpTestingController).expectOne('/api/presentacion/asignaciones/as-1');
  });

  it('el administrador no entra a la resolución de una asignación', async () => {
    const { url } = await navegar('/presentacion/as-1', Rol.Administrador);
    expect(url()).toBe('/acceso-denegado');
  });

  it('una ruta desconocida lleva al inicio de sesión', async () => {
    const { url } = await navegar('/no-existe', null);
    expect(url()).toBe('/inicio-sesion');
  });
});
