import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Rol } from '../../../core/roles';
import { SessionService } from '../../../core/session.service';
import { AdministrationHomePageComponent } from './administration-home-page.component';

function crear() {
  sessionStorage.clear();
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
  TestBed.inject(SessionService).iniciar({ token: 't', usuario: { id: '1', nombre: 'Juan Pérez', rol: Rol.Administrador } });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(AdministrationHomePageComponent);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const tarjeta = (etiqueta: string) =>
    [...el.querySelectorAll('app-counter-card')].find((t) => t.textContent?.includes(etiqueta))!;
  return { f, el, http, tarjeta };
}

describe('AdministrationHomePageComponent', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('saluda por el primer nombre', () => {
    const { el, http } = crear();
    expect(el.querySelector('h1')!.textContent).toMatch(/^(Buenos días|Buenas tardes|Buenas noches), Juan$/);
    http.expectOne('/api/administracion/assessments');
    http.expectOne('/api/administracion/candidatos');
  });

  it('muestra el estado de carga en ambas tarjetas', () => {
    const { tarjeta, http } = crear();
    expect(tarjeta('Assessments creados').textContent).toContain('Cargando');
    expect(tarjeta('Candidatos registrados').textContent).toContain('Cargando');
    http.expectOne('/api/administracion/assessments');
    http.expectOne('/api/administracion/candidatos');
  });

  it('los contadores salen de los listados', () => {
    const { f, tarjeta, http } = crear();
    http.expectOne('/api/administracion/assessments').flush({ assessments: [{}, {}] });
    http.expectOne('/api/administracion/candidatos').flush({ candidatos: [{}, {}, {}] });
    f.detectChanges();
    expect(tarjeta('Assessments creados').textContent).toContain('2');
    expect(tarjeta('Candidatos registrados').textContent).toContain('3');
  });

  it('muestra cero cuando los listados están vacíos', () => {
    const { f, tarjeta, http } = crear();
    http.expectOne('/api/administracion/assessments').flush({ assessments: [] });
    http.expectOne('/api/administracion/candidatos').flush({ candidatos: [] });
    f.detectChanges();
    expect(tarjeta('Assessments creados').textContent).toContain('0');
  });

  it('un fallo en un listado solo afecta a su tarjeta', () => {
    const { f, tarjeta, http } = crear();
    http.expectOne('/api/administracion/assessments').flush({ codigo: 'ERROR_INTERNO', mensaje: 'x' }, { status: 500, statusText: 'x' });
    http.expectOne('/api/administracion/candidatos').flush({ candidatos: [{}] });
    f.detectChanges();
    expect(tarjeta('Assessments creados').textContent).toContain('No disponible');
    expect(tarjeta('Candidatos registrados').textContent).toContain('1');
  });

  it('ofrece las acciones rápidas y no inventa actividad reciente', () => {
    const { el, http } = crear();
    const enlaces = [...el.querySelectorAll('.acciones a')].map((a) => [a.textContent?.trim(), a.getAttribute('href')]);
    expect(enlaces).toEqual([
      ['Crear assessment', '/administracion/assessments/nuevo'],
      ['Registrar candidato', '/administracion/candidatos/nuevo'],
    ]);
    expect(el.textContent).not.toContain('Actividad reciente');
    http.expectOne('/api/administracion/assessments');
    http.expectOne('/api/administracion/candidatos');
  });
});
