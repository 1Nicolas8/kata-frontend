import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { authorizationInterceptor, errorInterceptor } from './interceptors';
import { Rol } from './roles';
import { SessionService } from './session.service';

describe('interceptores', () => {
  let http: HttpClient;
  let controlador: HttpTestingController;
  let sesion: SessionService;
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authorizationInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controlador = TestBed.inject(HttpTestingController);
    sesion = TestBed.inject(SessionService);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => controlador.verify());

  it('agrega Authorization a las llamadas a /api cuando hay token', () => {
    sesion.iniciar({ token: 'abc', usuario: { id: '1', nombre: 'A', rol: Rol.Administrador } });
    http.get('/api/algo').subscribe();
    expect(controlador.expectOne('/api/algo').request.headers.get('Authorization')).toBe('Bearer abc');
  });

  it('no agrega Authorization sin token', () => {
    http.get('/api/algo').subscribe();
    expect(controlador.expectOne('/api/algo').request.headers.has('Authorization')).toBe(false);
  });

  it('no envía el token a direcciones fuera de /api', () => {
    sesion.iniciar({ token: 'abc', usuario: { id: '1', nombre: 'A', rol: Rol.Administrador } });
    http.get('https://otro.dominio/x').subscribe();
    expect(controlador.expectOne('https://otro.dominio/x').request.headers.has('Authorization')).toBe(false);
  });

  it.each(['SESION_EXPIRADA', 'TOKEN_INVALIDO'])(
    'HU-R1-001 · Sesión expirada (%s) cierra la sesión local y lleva al inicio de sesión con el mensaje',
    (codigo) => {
      sesion.iniciar({ token: 'abc', usuario: { id: '1', nombre: 'A', rol: Rol.Administrador } });
      let fallo = false;
      http.get('/api/algo').subscribe({ error: () => (fallo = true) });
      controlador
        .expectOne('/api/algo')
        .flush({ codigo, mensaje: 'La sesión expiró. Inicia sesión nuevamente.' }, { status: 401, statusText: 'x' });
      expect(fallo).toBe(true);
      expect(sesion.estaAutenticado()).toBe(false);
      expect(sesion.consumirAviso()).toBe('La sesión expiró. Inicia sesión nuevamente.');
      expect(router.navigate).toHaveBeenCalledWith(['/inicio-sesion']);
    },
  );

  it('HU-R1-001 · Credenciales inválidas no cierra la sesión ni redirige', () => {
    http.post('/api/autenticacion/inicio-sesion', {}).subscribe({ error: () => undefined });
    controlador
      .expectOne('/api/autenticacion/inicio-sesion')
      .flush({ codigo: 'CREDENCIALES_INVALIDAS', mensaje: 'm' }, { status: 401, statusText: 'x' });
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('un 403 no cierra la sesión', () => {
    sesion.iniciar({ token: 'abc', usuario: { id: '1', nombre: 'A', rol: Rol.Candidato } });
    http.get('/api/algo').subscribe({ error: () => undefined });
    controlador.expectOne('/api/algo').flush({ codigo: 'ACCESO_DENEGADO', mensaje: 'm' }, { status: 403, statusText: 'x' });
    expect(sesion.estaAutenticado()).toBe(true);
  });

  it('HU-R2-005 · Cuenta desactivada con la sesión abierta: cierra la sesión y lleva al inicio de sesión con el aviso', () => {
    sesion.iniciar({ token: 'abc', usuario: { id: '1', nombre: 'A', rol: Rol.Candidato } });
    let fallo = false;
    http.get('/api/presentacion/asignaciones').subscribe({ error: () => (fallo = true) });
    controlador
      .expectOne('/api/presentacion/asignaciones')
      .flush({ codigo: 'CUENTA_INACTIVA', mensaje: 'crudo' }, { status: 403, statusText: 'x' });
    expect(fallo).toBe(true);
    expect(sesion.estaAutenticado()).toBe(false);
    expect(sesion.consumirAviso()).toBe('La cuenta está inactiva. Contacta al administrador.');
    expect(router.navigate).toHaveBeenCalledWith(['/inicio-sesion']);
  });

  it('HU-R2-005 · El 403 CUENTA_INACTIVA del inicio de sesión (sin sesión abierta) no redirige ni guarda aviso', () => {
    http.post('/api/autenticacion/inicio-sesion', {}).subscribe({ error: () => undefined });
    controlador
      .expectOne('/api/autenticacion/inicio-sesion')
      .flush({ codigo: 'CUENTA_INACTIVA', mensaje: 'm' }, { status: 403, statusText: 'x' });
    expect(router.navigate).not.toHaveBeenCalled();
    expect(sesion.consumirAviso()).toBeNull();
  });
});
