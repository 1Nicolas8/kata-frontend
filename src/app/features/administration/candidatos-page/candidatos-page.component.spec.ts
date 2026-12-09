import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CandidatosPageComponent } from './candidatos-page.component';

const URL = '/api/administracion/candidatos';

function crear() {
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(CandidatosPageComponent);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement, http };
}

describe('CandidatosPageComponent', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('muestra el estado de carga y ofrece registrar un candidato', () => {
    const { el, http } = crear();
    expect(el.querySelector('h1')!.textContent).toBe('Candidatos');
    expect(el.textContent).toContain('Cargando');
    expect(el.querySelector('a')!.getAttribute('href')).toBe('/administracion/candidatos/nuevo');
    http.expectOne(URL);
  });

  it('HU-R1-003 · Creación de candidato: el candidato aparece en el listado', () => {
    const { f, el, http } = crear();
    http.expectOne(URL).flush({
      candidatos: [{ id: '1', nombre: 'Ana Gómez', correo: 'ana@ejemplo.com', activo: true, fechaCreacion: '2026-12-08T15:00:00Z' }],
    });
    f.detectChanges();
    expect(el.querySelector('table')).not.toBeNull();
    expect(el.textContent).toContain('Ana Gómez');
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
});
