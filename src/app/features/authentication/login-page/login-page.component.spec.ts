import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { IdRol, Rol } from '../../../core/roles';
import { SessionService } from '../../../core/session.service';
import { LoginPageComponent } from './login-page.component';

const URL = '/api/autenticacion/inicio-sesion';

function preparar(aviso?: string) {
  sessionStorage.clear();
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
  if (aviso) TestBed.inject(SessionService).avisar(aviso);
  const router = TestBed.inject(Router);
  const navegar = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(LoginPageComponent);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const campo = (id: string) => el.querySelector<HTMLInputElement>(`#${id}`)!;
  const escribir = (id: string, valor: string) => {
    campo(id).value = valor;
    campo(id).dispatchEvent(new Event('input'));
  };
  const enviar = async () => {
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await f.whenStable();
    f.detectChanges();
  };
  return { f, el, http, navegar, escribir, enviar, campo };
}

describe('LoginPageComponent', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('muestra la marca tipográfica, el formulario y el soporte', () => {
    const { el, campo } = preparar();
    expect(el.querySelector('h1')!.textContent).toContain('Iniciar sesión');
    expect(el.textContent).toContain('Kata');
    expect(el.textContent).toContain('Plataforma de Evaluación Técnica');
    expect(campo('correo').placeholder).toBe('nombre@ejemplo.com');
    expect(el.textContent).toContain('Contacta al equipo de soporte');
    expect(el.querySelector('img')).toBeNull();
  });

  it('HU-R1-001 · Campos obligatorios: informa las validaciones e impide el envío', async () => {
    const { el, http, enviar } = preparar();
    await enviar();
    http.expectNone(URL);
    expect(el.textContent).toContain('Ingresa tu correo electrónico.');
    expect(el.textContent).toContain('Ingresa tu contraseña.');
  });

  it('HU-R1-001 · Campos obligatorios: la contraseña vacía se informa sola', async () => {
    const { el, http, escribir, enviar } = preparar();
    escribir('correo', 'a@b.co');
    await enviar();
    http.expectNone(URL);
    expect(el.textContent).not.toContain('Ingresa tu correo electrónico.');
    expect(el.textContent).toContain('Ingresa tu contraseña.');
  });

  it.each<[string, IdRol, string]>([
    ['administrador', Rol.Administrador, '/administracion'],
    ['candidato', Rol.Candidato, '/presentacion'],
  ])('HU-R1-001 · Inicio de sesión exitoso (%s) lleva a la pantalla inicial de su rol', async (_n, rol, destino) => {
    const { http, navegar, escribir, enviar } = preparar();
    escribir('correo', 'a@b.co');
    escribir('clave', 'clave1234');
    await enviar();
    const p = http.expectOne(URL);
    expect(p.request.body).toEqual({ correo: 'a@b.co', clave: 'clave1234' });
    p.flush({ token: 't', usuario: { id: '1', nombre: 'Ana', rol } });
    expect(navegar).toHaveBeenCalledWith(destino);
    expect(TestBed.inject(SessionService).rol()).toBe(rol);
  });

  it('HU-R1-001 · Credenciales inválidas: informa sin indicar cuál dato falló', async () => {
    const { el, http, navegar, escribir, enviar, f } = preparar();
    escribir('correo', 'a@b.co');
    escribir('clave', 'mala');
    await enviar();
    http
      .expectOne(URL)
      .flush({ codigo: 'CREDENCIALES_INVALIDAS', mensaje: 'Las credenciales son inválidas.' }, { status: 401, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('Las credenciales son inválidas.');
    expect(navegar).not.toHaveBeenCalled();
  });

  it('HU-R1-001 · Sesión expirada: muestra el aviso pendiente', () => {
    const { el } = preparar('La sesión expiró. Inicia sesión nuevamente.');
    expect(el.querySelector('app-alert-message')!.textContent).toContain('La sesión expiró. Inicia sesión nuevamente.');
  });

  it('sin conexión muestra un aviso y deja reintentar', async () => {
    const { el, http, escribir, enviar, f } = preparar();
    escribir('correo', 'a@b.co');
    escribir('clave', 'x');
    await enviar();
    http.expectOne(URL).error(new ProgressEvent('error'), { status: 0 });
    f.detectChanges();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('No fue posible conectar con el servidor.');
    expect(el.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(false);
  });

  it('impide el doble envío mientras espera la respuesta', async () => {
    const { el, http, escribir, enviar } = preparar();
    escribir('correo', 'a@b.co');
    escribir('clave', 'x');
    await enviar();
    expect(el.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(true);
    http.expectOne(URL);
  });

  it('HU-R2-005 · Inicio de sesión con cuenta inactiva: informa que la cuenta está inactiva e impide el acceso', async () => {
    const { el, http, navegar, escribir, enviar, f } = preparar();
    escribir('correo', 'a@b.co');
    escribir('clave', 'clave1234');
    await enviar();
    http.expectOne(URL).flush({ codigo: 'CUENTA_INACTIVA', mensaje: 'crudo' }, { status: 403, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('La cuenta está inactiva. Contacta al administrador.');
    expect(navegar).not.toHaveBeenCalled();
  });
});
