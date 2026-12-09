import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AssessmentsPageComponent } from './assessments-page.component';

const URL = '/api/administracion/assessments';

function crear() {
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(AssessmentsPageComponent);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement, http };
}

describe('AssessmentsPageComponent', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('muestra el título, el estado de carga y el botón para crear un assessment', () => {
    const { el, http } = crear();
    expect(el.querySelector('h1')!.textContent).toBe('Assessments');
    expect(el.textContent).toContain('Cargando');
    const crearEnlace = el.querySelector('header a')!;
    expect(crearEnlace.textContent).toContain('Crear assessment');
    expect(crearEnlace.getAttribute('href')).toBe('/administracion/assessments/nuevo');
    http.expectOne(URL);
  });

  it('HU-R1-004 · Listado de assessments: muestra cada assessment registrado', () => {
    const { f, el, http } = crear();
    http.expectOne(URL).flush({
      assessments: [
        { id: 'a1', nombre: 'Algoritmos', descripcion: 'd', tiempoLimiteMin: 60, cantidadPreguntas: 3, preguntasRegistradas: 2, activo: true },
      ],
    });
    f.detectChanges();
    expect(el.querySelector('table')).not.toBeNull();
    expect(el.textContent).toContain('Algoritmos');
    expect(el.textContent).not.toContain('Cargando');
  });

  it('muestra el estado vacío cuando no hay assessments', () => {
    const { f, el, http } = crear();
    http.expectOne(URL).flush({ assessments: [] });
    f.detectChanges();
    expect(el.querySelector('table')).toBeNull();
    expect(el.textContent).toContain('Aún no hay assessments creados.');
    const vacio = el.querySelector('.vacio a')!;
    expect(vacio.textContent).toContain('Crear el primer assessment');
    expect(vacio.getAttribute('href')).toBe('/administracion/assessments/nuevo');
  });

  it('un error del servidor se muestra como aviso traducido', () => {
    const { f, el, http } = crear();
    http.expectOne(URL).flush('<html>traza</html>', { status: 500, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('Ocurrió un error inesperado.');
    expect(el.textContent).not.toContain('Cargando');
  });
});
