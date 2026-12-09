import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Rol } from '../../nucleo/roles';
import { SesionServicio } from '../../nucleo/sesion.servicio';
import { AutenticacionServicio } from './autenticacion.servicio';

describe('AutenticacionServicio', () => {
  let servicio: AutenticacionServicio;
  let http: HttpTestingController;
  let sesion: SesionServicio;
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(AutenticacionServicio);
    http = TestBed.inject(HttpTestingController);
    sesion = TestBed.inject(SesionServicio);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  });

  afterEach(() => http.verify());

  it('HU-R1-001 · Inicio de sesión exitoso: envía las credenciales y guarda la sesión', () => {
    let rol: number | undefined;
    servicio.iniciarSesion('a@b.co', 'clave1234').subscribe((u) => (rol = u.rol));
    const peticion = http.expectOne('/api/autenticacion/inicio-sesion');
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({ correo: 'a@b.co', clave: 'clave1234' });
    peticion.flush({ token: 'tok', usuario: { id: '1', nombre: 'Ana', rol: Rol.Administrador } });
    expect(rol).toBe(Rol.Administrador);
    expect(sesion.token()).toBe('tok');
  });

  it('HU-R1-002 · Cierre de sesión: descarta la sesión y lleva al inicio de sesión', () => {
    sesion.iniciar({ token: 't', usuario: { id: '1', nombre: 'Ana', rol: Rol.Candidato } });
    servicio.cerrarSesion();
    expect(sesion.estaAutenticado()).toBe(false);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/inicio-sesion');
  });
});
