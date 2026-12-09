import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { NewCandidatoPageComponent } from './new-candidato-page.component';

const URL = '/api/administracion/candidatos';

function crear() {
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  const http = TestBed.inject(HttpTestingController);
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  const f = TestBed.createComponent(NewCandidatoPageComponent);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const escribir = (id: string, valor: string) => {
    const campo = el.querySelector<HTMLInputElement>(`#${id}`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
  };
  const llenar = (nombre: string, correo: string, clave: string) => {
    escribir('nombre', nombre);
    escribir('correo', correo);
    escribir('clave', clave);
  };
  const enviar = async () => {
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await f.whenStable();
    f.detectChanges();
  };
  const errorDe = (id: string) => el.querySelector(`#${id}-error`)!.textContent?.trim();
  return { f, el, http, navegar, llenar, enviar, errorDe };
}

describe('NewCandidatoPageComponent', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('HU-R1-003 · Creación de candidato: crea la cuenta y vuelve al listado', async () => {
    const { http, navegar, llenar, enviar } = crear();
    llenar('Ana Gómez', 'ana@ejemplo.com', 'clave1234');
    await enviar();
    const p = http.expectOne(URL);
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual({ nombre: 'Ana Gómez', correo: 'ana@ejemplo.com', clave: 'clave1234' });
    p.flush({ id: '9', nombre: 'Ana Gómez', correo: 'ana@ejemplo.com', rol: 2 }, { status: 201, statusText: 'Created' });
    expect(navegar).toHaveBeenCalledWith('/administracion/candidatos');
  });

  it('HU-R1-003 · Campos obligatorios: informa cada campo e impide la creación', async () => {
    const { http, enviar, errorDe } = crear();
    await enviar();
    http.expectNone(URL);
    expect(errorDe('nombre')).toBe('Ingresa el nombre.');
    expect(errorDe('correo')).toBe('Ingresa el correo electrónico.');
    expect(errorDe('clave')).toBe('Ingresa una contraseña inicial.');
  });

  it('HU-R1-003 · Campos obligatorios: solo señala los que faltan', async () => {
    const { http, llenar, enviar, errorDe } = crear();
    llenar('Ana', 'ana@ejemplo.com', '');
    await enviar();
    http.expectNone(URL);
    expect(errorDe('nombre')).toBe('');
    expect(errorDe('clave')).toBe('Ingresa una contraseña inicial.');
  });

  it('HU-R1-003 · Correo duplicado: informa junto al campo correo', async () => {
    const { f, http, navegar, llenar, enviar, errorDe } = crear();
    llenar('Ana', 'ana@ejemplo.com', 'clave1234');
    await enviar();
    http.expectOne(URL).flush({ codigo: 'CORREO_YA_REGISTRADO', mensaje: 'El correo ya está registrado.' }, { status: 409, statusText: 'x' });
    f.detectChanges();
    expect(errorDe('correo')).toBe('El correo ya está registrado.');
    expect(navegar).not.toHaveBeenCalled();
  });

  it('HU-R1-003 · Formato de datos inválido: correo mal formado', async () => {
    const { http, llenar, enviar, errorDe } = crear();
    llenar('Ana', 'ana-sin-arroba', 'clave1234');
    await enviar();
    http.expectNone(URL);
    expect(errorDe('correo')).toBe('El correo no tiene un formato válido.');
  });

  it('HU-R1-003 · Formato de datos inválido: contraseña de menos de 8 caracteres', async () => {
    const { http, llenar, enviar, errorDe } = crear();
    llenar('Ana', 'ana@ejemplo.com', '1234567');
    await enviar();
    http.expectNone(URL);
    expect(errorDe('clave')).toBe('La contraseña debe tener al menos 8 caracteres.');
  });

  it('muestra junto a la contraseña el error de política devuelto por el servidor', async () => {
    const { f, http, llenar, enviar, errorDe } = crear();
    llenar('Ana', 'ana@ejemplo.com', 'clave1234');
    await enviar();
    http.expectOne(URL).flush({ codigo: 'CLAVE_INVALIDA', mensaje: 'La contraseña debe tener al menos 8 caracteres.' }, { status: 400, statusText: 'x' });
    f.detectChanges();
    expect(errorDe('clave')).toBe('La contraseña debe tener al menos 8 caracteres.');
  });

  it('un error general del servidor se muestra como aviso y permite reintentar', async () => {
    const { f, el, http, llenar, enviar } = crear();
    llenar('Ana', 'ana@ejemplo.com', 'clave1234');
    await enviar();
    http.expectOne(URL).flush('<html>traza</html>', { status: 500, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('Ocurrió un error inesperado.');
    expect(el.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(false);
  });

  it('ofrece cancelar y volver al listado', () => {
    const { el } = crear();
    expect(el.querySelector('a.cancelar')!.getAttribute('href')).toBe('/administracion/candidatos');
  });
});
