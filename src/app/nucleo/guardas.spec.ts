import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { autenticacionGuard, rolGuard } from './guardas';
import { IdRol, Rol } from './roles';
import { SesionServicio } from './sesion.servicio';

const ruta = {} as ActivatedRouteSnapshot;
const estado = {} as RouterStateSnapshot;

function iniciar(rol: IdRol | null): void {
  if (rol !== null) {
    TestBed.inject(SesionServicio).iniciar({ token: 't', usuario: { id: '1', nombre: 'A', rol } });
  }
}
const texto = (r: unknown) => (r instanceof UrlTree ? r.toString() : r);

describe('guardas', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('HU-R1-002 · Acceso posterior al cierre: sin sesión lleva al inicio de sesión', () => {
    expect(texto(TestBed.runInInjectionContext(() => autenticacionGuard(ruta, estado)))).toBe('/inicio-sesion');
  });

  it('con sesión deja pasar', () => {
    iniciar(Rol.Candidato);
    expect(TestBed.runInInjectionContext(() => autenticacionGuard(ruta, estado))).toBe(true);
  });

  it('rolGuard sin sesión lleva al inicio de sesión', () => {
    expect(texto(TestBed.runInInjectionContext(() => rolGuard(Rol.Administrador)(ruta, estado)))).toBe('/inicio-sesion');
  });

  it('rolGuard deja pasar al rol permitido', () => {
    iniciar(Rol.Administrador);
    expect(TestBed.runInInjectionContext(() => rolGuard(Rol.Administrador)(ruta, estado))).toBe(true);
  });

  it('HU-R1-001 · Acceso no autorizado por rol lleva a acceso denegado', () => {
    iniciar(Rol.Candidato);
    expect(texto(TestBed.runInInjectionContext(() => rolGuard(Rol.Administrador)(ruta, estado)))).toBe('/acceso-denegado');
  });
});
