import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AccionAssessment, AssessmentActionDialogComponent } from './assessment-action-dialog.component';

const URL = '/api/administracion/assessments/a1';

function crear(accion: AccionAssessment, extra: { activo?: boolean; tieneEnvios?: boolean } = {}) {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(AssessmentActionDialogComponent);
  f.componentRef.setInput('accion', accion);
  f.componentRef.setInput('assessment', { id: 'a1', nombre: 'Algoritmos', activo: true, tieneEnvios: false, ...extra });
  const eventos = { eliminado: 0, estado: [] as boolean[], cancelado: 0, fallos: [] as string[] };
  f.componentInstance.eliminado.subscribe(() => eventos.eliminado++);
  f.componentInstance.estadoCambiado.subscribe((a) => eventos.estado.push(a));
  f.componentInstance.cancelado.subscribe(() => eventos.cancelado++);
  f.componentInstance.fallo.subscribe((m) => eventos.fallos.push(m));
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  const boton = (texto: string) => [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === texto)!;
  return { f, el, http, eventos, boton };
}

describe('AssessmentActionDialogComponent', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('HU-R2-002 · Eliminación de assessment: confirma y elimina el assessment con sus preguntas, casos y asignaciones', () => {
    const { el, http, eventos, boton } = crear('eliminar');
    expect(el.textContent).toContain('Eliminar assessment');
    expect(el.textContent).toContain('Algoritmos');
    expect(el.textContent).toContain('sus preguntas, casos de prueba y asignaciones');
    boton('Eliminar').click();
    const p = http.expectOne(URL);
    expect(p.request.method).toBe('DELETE');
    p.flush(null, { status: 204, statusText: 'No Content' });
    expect(eventos.eliminado).toBe(1);
  });

  it('HU-R2-002 · Desactivación de assessment con envíos: si el servidor responde que tiene envíos, informa y ofrece Desactivar en el mismo diálogo', () => {
    const { f, el, http, eventos, boton } = crear('eliminar');
    boton('Eliminar').click();
    http
      .expectOne(URL)
      .flush({ codigo: 'ASSESSMENT_CON_ENVIOS', mensaje: 'crudo' }, { status: 409, statusText: 'x' });
    f.detectChanges();
    expect(eventos.eliminado).toBe(0);
    expect(el.textContent).toContain('tiene envíos registrados');
    expect(el.textContent).toContain('conservar los resultados');
    expect(el.textContent).not.toContain('crudo');
    expect([...el.querySelectorAll('button')].map((b) => b.textContent?.trim())).toEqual(['Cancelar', 'Desactivar']);
    boton('Desactivar').click();
    const p = http.expectOne(`${URL}/estado`);
    expect(p.request.method).toBe('PATCH');
    expect(p.request.body).toEqual({ activo: false });
    p.flush({});
    expect(eventos.estado).toEqual([false]);
  });

  it('HU-R2-002 · Con envíos ya conocidos (tieneEnvios) advierte de entrada y ofrece desactivar directamente, sin intentar eliminar', () => {
    const { el, http, eventos, boton } = crear('eliminar', { tieneEnvios: true });
    expect(el.textContent).toContain('tiene envíos registrados');
    expect(el.textContent).toContain('Desactivar');
    expect(boton('Eliminar')).toBeUndefined();
    boton('Desactivar').click();
    http.expectNone(URL);
    http.expectOne(`${URL}/estado`).flush({});
    expect(eventos.estado).toEqual([false]);
  });

  it('desactivar pide confirmación y explica que no se asigna ni lo ven los candidatos, y que se conservan los resultados', () => {
    const { el, http, eventos, boton } = crear('desactivar');
    expect(el.textContent).toContain('Desactivar assessment');
    expect(el.textContent).toContain('no se podrá asignar');
    expect(el.textContent).toContain('se conservan los resultados');
    boton('Desactivar').click();
    const p = http.expectOne(`${URL}/estado`);
    expect(p.request.body).toEqual({ activo: false });
    p.flush({});
    expect(eventos.estado).toEqual([false]);
  });

  it('reactivar pide confirmación y envía activo verdadero', () => {
    const { el, http, eventos, boton } = crear('reactivar', { activo: false });
    expect(el.textContent).toContain('Reactivar assessment');
    boton('Reactivar').click();
    const p = http.expectOne(`${URL}/estado`);
    expect(p.request.body).toEqual({ activo: true });
    p.flush({});
    expect(eventos.estado).toEqual([true]);
  });

  it('cancelar no envía nada y avisa al contenedor', () => {
    const { http, eventos, boton } = crear('eliminar');
    boton('Cancelar').click();
    http.expectNone(URL);
    expect(eventos.cancelado).toBe(1);
  });

  it('cualquier otro error se informa con el mensaje traducido', () => {
    const { http, eventos, boton } = crear('desactivar');
    boton('Desactivar').click();
    http.expectOne(`${URL}/estado`).flush({ codigo: 'ASSESSMENT_NO_ENCONTRADO', mensaje: 'x' }, { status: 404, statusText: 'x' });
    expect(eventos.fallos).toEqual(['El assessment indicado no existe.']);
  });

  it('un error al eliminar distinto de «con envíos» también se informa', () => {
    const { http, eventos, boton } = crear('eliminar');
    boton('Eliminar').click();
    http.expectOne(URL).flush('x', { status: 500, statusText: 'x' });
    expect(eventos.fallos).toEqual(['Ocurrió un error inesperado.']);
  });
});
