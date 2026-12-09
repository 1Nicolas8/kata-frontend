import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { PresentationService } from '../presentation.service';
import { AsignacionesPageComponent } from './asignaciones-page.component';

const URL = '/api/presentacion/asignaciones';
const asignacion = (extra = {}) => ({
  id: 'a1', nombre: 'Algoritmos', descripcion: 'Lógica', tiempoLimiteMin: 60, cantidadPreguntas: 2, estado: 'Pendiente', ...extra,
});

function crear(avisoPrevio?: string) {
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  if (avisoPrevio) TestBed.inject(PresentationService).publicarAviso(avisoPrevio);
  const http = TestBed.inject(HttpTestingController);
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const f = TestBed.createComponent(AsignacionesPageComponent);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement, http, navegar };
}

describe('AsignacionesPageComponent', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('muestra la carga y luego las asignaciones del candidato', () => {
    const { f, el, http } = crear();
    expect(el.textContent).toContain('Cargando');
    http.expectOne(URL).flush({ asignaciones: [asignacion(), asignacion({ id: 'a2', nombre: 'Estructuras', estado: 'En curso' })] });
    f.detectChanges();
    expect(el.textContent).not.toContain('Cargando');
    expect(el.querySelectorAll('article')).toHaveLength(2);
  });

  it('HU-R1-008 · Solo assessments propios: muestra únicamente lo que el servidor devuelve para el candidato', () => {
    const { f, el, http } = crear();
    const p = http.expectOne(URL);
    expect(p.request.params.keys()).toEqual([]);
    p.flush({ asignaciones: [asignacion()] });
    f.detectChanges();
    expect(el.querySelectorAll('article')).toHaveLength(1);
  });

  it('HU-R1-008 · Sin assessments asignados muestra el mensaje del servidor', () => {
    const { f, el, http } = crear();
    http.expectOne(URL).flush({ asignaciones: [], mensaje: 'No tienes evaluaciones asignadas.' });
    f.detectChanges();
    expect(el.querySelector('.vacio')!.textContent).toContain('No tienes evaluaciones asignadas.');
  });

  it('HU-R1-008 · Sin assessments asignados usa un mensaje propio si el servidor no lo envía', () => {
    const { f, el, http } = crear();
    http.expectOne(URL).flush({ asignaciones: [] });
    f.detectChanges();
    expect(el.querySelector('.vacio')!.textContent).toContain('No tienes evaluaciones asignadas.');
  });

  it('muestra un aviso traducido si el listado falla', () => {
    const { f, el, http } = crear();
    http.expectOne(URL).flush({ codigo: 'ERROR_INTERNO', mensaje: 'Error interno.' }, { status: 500, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelector('[aria-live]')!.textContent).toContain('Ocurrió un error inesperado.');
    expect(el.querySelector('.vacio')).toBeNull();
  });

  it('muestra el aviso pendiente (por ejemplo, tiempo agotado) al volver al listado', () => {
    const { f, el, http } = crear('El tiempo del assessment terminó.');
    http.expectOne(URL).flush({ asignaciones: [] });
    f.detectChanges();
    expect(el.textContent).toContain('El tiempo del assessment terminó.');
  });

  it('HU-R1-009 · Inicio del assessment: llama al endpoint de inicio y lleva a la pantalla de resolución', () => {
    const { f, el, http, navegar } = crear();
    http.expectOne(URL).flush({ asignaciones: [asignacion()] });
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('article button')!.click();
    f.detectChanges();
    expect(el.querySelector<HTMLButtonElement>('article button')!.disabled).toBe(true);
    const p = http.expectOne(`${URL}/a1/iniciar`);
    expect(p.request.method).toBe('POST');
    p.flush({});
    expect(navegar).toHaveBeenCalledWith(['/presentacion', 'a1']);
  });

  it('HU-R1-009 · Reanudación del assessment: Continuar lleva a la resolución sin iniciar de nuevo', () => {
    const { f, el, http, navegar } = crear();
    http.expectOne(URL).flush({ asignaciones: [asignacion({ estado: 'En curso' })] });
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('article button')!.click();
    expect(navegar).toHaveBeenCalledWith(['/presentacion', 'a1']);
  });

  it('HU-R1-009 · Assessment finalizado: si el inicio falla muestra el error traducido y recarga el listado', () => {
    const { f, el, http, navegar } = crear();
    http.expectOne(URL).flush({ asignaciones: [asignacion()] });
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('article button')!.click();
    http
      .expectOne(`${URL}/a1/iniciar`)
      .flush({ codigo: 'ASSESSMENT_FINALIZADO', mensaje: 'texto' }, { status: 409, statusText: 'x' });
    f.detectChanges();
    expect(navegar).not.toHaveBeenCalled();
    expect(el.textContent).toContain('El assessment ya finalizó y no puede resolverse. Consulta tus resultados.');
    http.expectOne(URL).flush({ asignaciones: [asignacion({ estado: 'Finalizada' })] });
    f.detectChanges();
    expect(el.querySelector('.estado')!.textContent!.trim()).toBe('Finalizada');
    expect([...el.querySelectorAll('article button')].map((b) => b.textContent!.trim())).toEqual(['Ver resultados']);
  });

  it('HU-R1-015 · Resumen de resultados: una asignación Finalizada lleva a sus resultados', () => {
    const { f, el, http, navegar } = crear();
    http.expectOne(URL).flush({ asignaciones: [asignacion({ estado: 'Finalizada' })] });
    f.detectChanges();
    el.querySelector('button')!.click();
    expect(navegar).toHaveBeenCalledWith(['/presentacion', 'a1', 'resultados']);
  });
});
