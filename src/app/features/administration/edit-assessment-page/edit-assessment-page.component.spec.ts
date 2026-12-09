import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { EditAssessmentPageComponent } from './edit-assessment-page.component';

const URL = '/api/administracion/assessments/a1';
const detalle = (cambios: Record<string, unknown> = {}) => ({
  id: 'a1', nombre: 'Algoritmos', descripcion: 'Lógica básica', tiempoLimiteMin: 60, cantidadPreguntas: 3, activo: true,
  tieneEnvios: false, preguntas: [], asignados: [], faltantes: [], ...cambios,
});

function crear(cuerpo: object = detalle()) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ idAssessment: 'a1' }) } } },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const f = TestBed.createComponent(EditAssessmentPageComponent);
  const el = f.nativeElement as HTMLElement;
  document.body.appendChild(el);
  f.detectChanges();
  http.expectOne(URL).flush(cuerpo);
  f.detectChanges();
  const campo = (id: string) => el.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)!;
  const escribir = (id: string, valor: string) => {
    campo(id).value = valor;
    campo(id).dispatchEvent(new Event('input'));
  };
  const guardar = () => {
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    f.detectChanges();
  };
  return { f, el, http, navegar, campo, escribir, guardar };
}

describe('EditAssessmentPageComponent', () => {
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    document.body.replaceChildren();
  });

  it('carga el assessment y llena el formulario con sus datos; el título recibe el foco', async () => {
    const { f, el, campo } = crear();
    await f.whenStable();
    expect(el.querySelector('h1')!.textContent).toContain('Editar assessment');
    expect(campo('nombre').value).toBe('Algoritmos');
    expect(campo('descripcion').value).toBe('Lógica básica');
    expect(campo('tiempoLimiteMin').value).toBe('60');
    expect(campo('cantidadPreguntas').value).toBe('3');
    expect(document.activeElement).toBe(el.querySelector('h1'));
    expect(el.querySelector('a.cancelar')!.getAttribute('href')).toBe('/administracion/assessments/a1');
  });

  it('HU-R2-001 · Edición de assessment: guarda con PUT y vuelve al detalle con mensaje de éxito', () => {
    const { http, navegar, escribir, guardar } = crear();
    escribir('nombre', '  Estructuras ');
    escribir('tiempoLimiteMin', '90');
    escribir('cantidadPreguntas', '4');
    guardar();
    const p = http.expectOne(URL);
    expect(p.request.method).toBe('PUT');
    expect(p.request.body).toEqual({ nombre: 'Estructuras', descripcion: 'Lógica básica', tiempoLimiteMin: 90, cantidadPreguntas: 4 });
    p.flush({});
    expect(navegar).toHaveBeenCalledWith(['/administracion/assessments', 'a1'], { state: { exito: 'Assessment actualizado.' } });
  });

  it('HU-R2-001 · Validación de datos: campo obligatorio omitido o valores menores o iguales a cero impiden guardar', () => {
    const { f, el, http, escribir, guardar } = crear();
    escribir('nombre', '');
    escribir('tiempoLimiteMin', '0');
    escribir('cantidadPreguntas', '0');
    guardar();
    http.expectNone(URL);
    f.detectChanges();
    expect(el.textContent).toContain('Ingresa el nombre.');
    expect(el.textContent).toContain('Ingresa un número entero entre 1 y 600.');
    expect(el.textContent).toContain('Ingresa un número entero entre 1 y 50.');
  });

  it('la descripción vacía y la cantidad vacía también se informan', () => {
    const { f, el, escribir, guardar } = crear();
    escribir('descripcion', '');
    escribir('cantidadPreguntas', '');
    guardar();
    f.detectChanges();
    expect(el.textContent).toContain('Ingresa la descripción.');
    expect(el.textContent).toContain('Ingresa la cantidad de preguntas.');
  });

  it('los atajos de tiempo (30, 45, 60 y 90 min) rellenan el tiempo límite', () => {
    const { f, el, campo } = crear();
    const atajos = [...el.querySelectorAll<HTMLButtonElement>('.atajos button')];
    expect(atajos.map((b) => b.textContent?.trim())).toEqual(['30 min', '45 min', '60 min', '90 min']);
    atajos[3].click();
    f.detectChanges();
    expect(campo('tiempoLimiteMin').value).toBe('90');
    expect(atajos[3].getAttribute('aria-pressed')).toBe('true');
  });

  it('HU-R2-001 · Cantidad de preguntas inferior a las registradas: muestra el error del servidor junto al campo y no sale de la pantalla', () => {
    const { f, el, http, navegar, escribir, guardar } = crear(detalle({ preguntas: [{}, {}, {}] }));
    escribir('cantidadPreguntas', '2');
    guardar();
    http
      .expectOne(URL)
      .flush({ codigo: 'CANTIDAD_PREGUNTAS_INFERIOR_A_REGISTRADAS', mensaje: 'x' }, { status: 400, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelector('#cantidadPreguntas-error')!.textContent).toContain('no puede ser menor que las preguntas ya registradas');
    expect(el.querySelector('#cantidadPreguntas')!.getAttribute('aria-invalid')).toBe('true');
    expect(navegar).not.toHaveBeenCalled();
  });

  it('HU-R2-001 · Assessment con envíos: tiempo límite y cantidad aparecen deshabilitados con el texto que lo explica, y se envían sin cambios', () => {
    const { f, el, http, campo, guardar, escribir } = crear(detalle({ tieneEnvios: true }));
    expect(campo('tiempoLimiteMin').disabled).toBe(true);
    expect(campo('cantidadPreguntas').disabled).toBe(true);
    expect(campo('nombre').disabled).toBe(false);
    expect(el.textContent).toContain('Con envíos registrados solo puedes editar el nombre y la descripción');
    expect([...el.querySelectorAll<HTMLButtonElement>('.atajos button')].every((b) => b.disabled)).toBe(true);
    escribir('nombre', 'Nuevo nombre');
    guardar();
    const p = http.expectOne(URL);
    expect(p.request.body).toEqual({ nombre: 'Nuevo nombre', descripcion: 'Lógica básica', tiempoLimiteMin: 60, cantidadPreguntas: 3 });
    p.flush({});
    f.detectChanges();
  });

  it('sin envíos no muestra el texto de restricción', () => {
    expect(crear().el.textContent).not.toContain('Con envíos registrados');
  });

  it('un error de guardado distinto de validación se muestra como aviso', () => {
    const { f, el, http, guardar } = crear();
    guardar();
    http.expectOne(URL).flush({ codigo: 'ASSESSMENT_CON_ENVIOS', mensaje: 'x' }, { status: 409, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('envíos registrados');
  });

  it('impide el doble envío mientras guarda', () => {
    const { http, guardar } = crear();
    guardar();
    guardar();
    http.expectOne(URL).flush({});
  });

  it('un assessment inexistente se informa con un aviso traducido y sin formulario', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ idAssessment: 'a1' }) } } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(EditAssessmentPageComponent);
    f.detectChanges();
    http.expectOne(URL).flush({ codigo: 'ASSESSMENT_NO_ENCONTRADO', mensaje: 'x' }, { status: 404, statusText: 'x' });
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.textContent).toContain('El assessment indicado no existe.');
    expect(el.querySelector('form')).toBeNull();
  });
});
