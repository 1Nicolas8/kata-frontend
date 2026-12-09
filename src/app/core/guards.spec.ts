import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { authenticationGuard, rolGuard } from './guards';
import { IdRol, Rol } from './roles';
import { SessionService } from './session.service';

const ruta = {} as ActivatedRouteSnapshot;
const estado = {} as RouterStateSnapshot;

function iniciar(rol: IdRol | null): void {
  if (rol !== null) {
    TestBed.inject(SessionService).iniciar({ token: 't', usuario: { id: '1', nombre: 'A', rol } });
  }
}
const texto = (r: unknown) => (r instanceof UrlTree ? r.toString() : r);

describe('guardas', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('HU-R1-002 · Acceso posterior al cierre: sin sesión lleva al inicio de sesión', () => {
    expect(texto(TestBed.runInInjectionContext(() => authenticationGuard(ruta, estado)))).toBe('/inicio-sesion');
  });

  it('con sesión deja pasar', () => {
    iniciar(Rol.Candidato);
    expect(TestBed.runInInjectionContext(() => authenticationGuard(ruta, estado))).toBe(true);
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
