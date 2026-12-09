import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { AssessmentDetailPageComponent } from './assessment-detail-page.component';

const URL = '/api/administracion/assessments/a1';
const URL_CANDIDATOS = '/api/administracion/candidatos';

const caso = (id: string, esOculto: boolean) => ({ id, orden: 1, entrada: '1 2', salidaEsperada: '3', esOculto });
const pregunta = (id: string, orden: number, casos = [caso(`${id}-v`, false), caso(`${id}-o`, true)]) => ({
  id, orden, titulo: `Pregunta ${orden}`, descripcion: 'd', puntaje: 10, lenguajes: [{ id: 1, nombre: 'Java', plantillaCodigo: null }], casos,
});
const detalle = (cambios: Record<string, unknown> = {}) => ({
  id: 'a1', nombre: 'Algoritmos', descripcion: 'Lógica básica', tiempoLimiteMin: 60, cantidadPreguntas: 1, activo: true, tieneEnvios: false,
  preguntas: [pregunta('p1', 1)], asignados: ['c2'], faltantes: ['Faltan 1 preguntas por registrar.'], ...cambios,
});
const candidatos = {
  candidatos: [
    { id: 'c1', nombre: 'Ana Gómez', correo: 'ana@ejemplo.com', activo: true, fechaCreacion: '2026-12-08T10:00:00Z' },
    { id: 'c2', nombre: 'Luis Soto', correo: 'luis@ejemplo.com', activo: true, fechaCreacion: '2026-12-08T10:00:00Z' },
  ],
};

function crear(cuerpo: object = detalle(), fragmento: string | null = null) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'a1' }), fragment: fragmento } } },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const f = TestBed.createComponent(AssessmentDetailPageComponent);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  http.expectOne(URL).flush(cuerpo);
  http.expectOne(URL_CANDIDATOS).flush(candidatos);
  f.detectChanges();
  const clic = async (selector: string) => {
    el.querySelector<HTMLElement>(selector)!.click();
    await f.whenStable();
    f.detectChanges();
  };
  return { f, el, http, clic, navegar };
}

describe('AssessmentDetailPageComponent', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('muestra los datos básicos del assessment y sus preguntas', () => {
    const { el } = crear();
    expect(el.querySelector('h1')!.textContent).toContain('Algoritmos');
    expect(el.textContent).toContain('Lógica básica');
    expect(el.textContent).toContain('60 min');
    const preguntasDato = [...el.querySelectorAll('dl.datos div')].find((d) => d.querySelector('dt')!.textContent === 'Preguntas')!;
    expect(preguntasDato.querySelector('dd')!.textContent!.trim()).toBe('1');
    expect(el.querySelectorAll('app-preguntas-list article').length).toBe(1);
    expect(el.querySelector('a.volver')!.getAttribute('href')).toBe('/administracion/assessments');
  });

  it('HU-R1-007 · Assessment incompleto: muestra lo que falta mientras no se pueda asignar', () => {
    const { el } = crear();
    expect(el.querySelector('.incompleto')!.textContent).toContain('Faltan 1 preguntas por registrar.');
  });

  it('un assessment completo no muestra faltantes', () => {
    const { el } = crear(detalle({ faltantes: [] }));
    expect(el.querySelector('.incompleto')).toBeNull();
    expect(el.textContent).toContain('El assessment está completo y puede asignarse.');
  });

  it('un assessment inexistente se informa con un aviso traducido', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'a1' }) } } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(AssessmentDetailPageComponent);
    f.detectChanges();
    http.expectOne(URL).flush({ codigo: 'ASSESSMENT_NO_ENCONTRADO', mensaje: 'crudo' }, { status: 404, statusText: 'x' });
    http.expectOne(URL_CANDIDATOS).flush(candidatos);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('app-alert-message')!.textContent).toContain('El assessment indicado no existe.');
    expect(el.querySelector('h1')).toBeNull();
  });

  it('es una vista de lectura: no ofrece formularios para agregar preguntas ni casos', () => {
    const { el } = crear();
    expect(el.querySelector('app-formulario-pregunta, app-formulario-caso-prueba')).toBeNull();
    expect(el.querySelector('#titulo, #salidaEsperada')).toBeNull();
    expect(el.textContent).not.toContain('Agregar caso de prueba');
  });

  it('el panel de asignación es una sección con su propio encabezado', () => {
    const { el } = crear();
    const panel = el.querySelector<HTMLElement>('section#asignacion')!;
    expect(panel.querySelector('h2')!.textContent).toContain('Asignar a candidatos');
    expect(panel.querySelector('app-candidatos-selector')).not.toBeNull();
  });

  it('HU-R1-005 · Plantilla de código por lenguaje: el detalle permite ver la plantilla de cada lenguaje', () => {
    const { f, el } = crear(
      detalle({ preguntas: [{ ...pregunta('p1', 1), lenguajes: [{ id: 3, nombre: 'Python', plantillaCodigo: 'print(input())' }] }] }),
    );
    el.querySelector<HTMLButtonElement>('button.ver-plantilla')!.click();
    f.detectChanges();
    expect(el.querySelector('pre.plantilla')!.textContent).toBe('print(input())');
  });

  it('al llegar con el fragmento «asignacion» lleva el foco al panel de asignación', () => {
    const c = crear(detalle(), 'asignacion');
    const panel = c.el.querySelector<HTMLElement>('section#asignacion')!;
    expect(panel.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(panel);
  });

  it('sin fragmento no mueve el foco', () => {
    const c = crear();
    expect(document.activeElement).not.toBe(c.el.querySelector('section#asignacion'));
  });

  it('HU-R1-007 · Asignación exitosa: asigna al candidato, recarga el detalle y confirma el estado Pendiente', async () => {
    const c = crear(detalle({ faltantes: [] }));
    c.el.querySelector<HTMLInputElement>('#candidato-c1')!.click();
    await c.clic('app-candidatos-selector button[type="submit"]');
    const p = c.http.expectOne(`${URL}/asignaciones`);
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual({ idsCandidatos: ['c1'] });
    p.flush({ asignaciones: [] }, { status: 201, statusText: 'Created' });
    c.http.expectOne(URL).flush(detalle({ faltantes: [], asignados: ['c1', 'c2'] }));
    c.f.detectChanges();
    expect(c.el.textContent).toContain('Assessment asignado. Queda en estado Pendiente para los candidatos seleccionados.');
    expect(c.el.querySelector<HTMLInputElement>('#candidato-c1')!.disabled).toBe(true);
    expect(c.el.querySelector<HTMLInputElement>('#candidato-c1')!.checked).toBe(true);
  });

  it('HU-R1-007 · Asignación duplicada: informa que la asignación ya existe', async () => {
    const c = crear(detalle({ faltantes: [] }));
    c.el.querySelector<HTMLInputElement>('#candidato-c1')!.click();
    await c.clic('app-candidatos-selector button[type="submit"]');
    c.http.expectOne(`${URL}/asignaciones`).flush(
      { codigo: 'ASIGNACION_DUPLICADA', mensaje: 'crudo' },
      { status: 409, statusText: 'x' },
    );
    c.f.detectChanges();
    expect(c.el.querySelector('app-candidatos-selector app-alert-message')!.textContent).toContain(
      'El assessment ya está asignado a alguno de los candidatos seleccionados.',
    );
  });

  it('HU-R1-007 · Assessment incompleto: informa qué falta e impide la asignación', async () => {
    const c = crear();
    c.el.querySelector<HTMLInputElement>('#candidato-c1')!.click();
    await c.clic('app-candidatos-selector button[type="submit"]');
    c.http.expectOne(`${URL}/asignaciones`).flush(
      { codigo: 'ASSESSMENT_INCOMPLETO', mensaje: 'crudo', faltantes: ['La pregunta 1 no tiene casos de prueba ocultos.'] },
      { status: 409, statusText: 'x' },
    );
    c.f.detectChanges();
    const selector = c.el.querySelector('app-candidatos-selector')!;
    expect(selector.textContent).toContain('El assessment está incompleto y no puede asignarse.');
    expect(selector.querySelector('ul.faltantes li')!.textContent).toContain('La pregunta 1 no tiene casos de prueba ocultos.');
    expect(c.el.textContent).not.toContain('Assessment asignado.');
  });

  it('la lista de candidatos no disponible no impide ver el detalle', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'a1' }) } } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(AssessmentDetailPageComponent);
    f.detectChanges();
    http.expectOne(URL).flush(detalle());
    http.expectOne(URL_CANDIDATOS).flush('<html>traza</html>', { status: 500, statusText: 'x' });
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('h1')!.textContent).toContain('Algoritmos');
    expect(el.textContent).toContain('No fue posible cargar los candidatos.');
    expect(el.textContent).not.toContain('traza');
  });

  describe('gestión (Release 2)', () => {
    const botonDe = (el: HTMLElement, texto: string) =>
      [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === texto)!;

    const botonDialogo = (el: HTMLElement, texto: string) =>
      [...el.querySelectorAll<HTMLButtonElement>('app-confirm-dialog button')].find((b) => b.textContent?.trim() === texto)!;

    afterEach(() => history.replaceState(null, ''));

    it('HU-R2-001 · ofrece Editar (enlace a la edición), Desactivar y Eliminar', () => {
      const { el } = crear();
      expect(el.querySelector('.gestion a')!.getAttribute('href')).toBe('/administracion/assessments/a1/editar');
      expect(botonDe(el, 'Desactivar')).toBeDefined();
      expect(botonDe(el, 'Eliminar')).toBeDefined();
      expect(el.querySelector('.inactivo')).toBeNull();
    });

    it('HU-R2-002 · Assessment desactivado: avisa que no se puede asignar ni lo ven los candidatos, oculta el panel de asignación y ofrece Reactivar', () => {
      const { el } = crear(detalle({ activo: false }));
      expect(el.querySelector('.inactivo')!.textContent).toContain('no se puede asignar ni los candidatos lo ven');
      expect(el.querySelector('#asignacion')).toBeNull();
      expect(botonDe(el, 'Reactivar')).toBeDefined();
      expect(botonDe(el, 'Desactivar')).toBeUndefined();
    });

    it('desactivar confirma, cambia el estado y recarga el detalle', () => {
      const { f, el, http } = crear();
      botonDe(el, 'Desactivar').click();
      f.detectChanges();
      botonDialogo(el, 'Desactivar').click();
      expect(el.querySelector('app-assessment-action-dialog')).not.toBeNull();
      http.expectOne(`${URL}/estado`).flush({});
      http.expectOne(URL).flush(detalle({ activo: false }));
      f.detectChanges();
      expect(el.querySelector('app-assessment-action-dialog')).toBeNull();
      expect(el.querySelector('.inactivo')).not.toBeNull();
    });

    it('HU-R2-002 · eliminar confirma, elimina y vuelve al listado', () => {
      const { f, el, http, navegar } = crear();
      botonDe(el, 'Eliminar').click();
      f.detectChanges();
      botonDialogo(el, 'Eliminar').click();
      http.expectOne(URL).flush(null, { status: 204, statusText: 'No Content' });
      expect(navegar).toHaveBeenCalledWith(['/administracion/assessments']);
    });

    it('con tieneEnvios el diálogo de eliminar ya ofrece desactivar', () => {
      const { f, el } = crear(detalle({ tieneEnvios: true }));
      botonDe(el, 'Eliminar').click();
      f.detectChanges();
      expect(el.querySelector('app-confirm-dialog')!.textContent).toContain('envíos registrados');
    });

    it('un error al gestionar se muestra como aviso y cierra el diálogo', () => {
      const { f, el, http } = crear();
      botonDe(el, 'Desactivar').click();
      f.detectChanges();
      botonDialogo(el, 'Desactivar').click();
      http.expectOne(`${URL}/estado`).flush({ codigo: 'ASSESSMENT_NO_ENCONTRADO', mensaje: 'x' }, { status: 404, statusText: 'x' });
      f.detectChanges();
      expect(el.querySelector('app-assessment-action-dialog')).toBeNull();
      expect(el.textContent).toContain('El assessment indicado no existe.');
    });

    it('cancelar el diálogo lo cierra', () => {
      const { f, el } = crear();
      botonDe(el, 'Desactivar').click();
      f.detectChanges();
      botonDialogo(el, 'Cancelar').click();
      f.detectChanges();
      expect(el.querySelector('app-assessment-action-dialog')).toBeNull();
    });

    it('HU-R2-001 · muestra el mensaje de éxito que deja la edición', () => {
      history.replaceState({ exito: 'Assessment actualizado.' }, '');
      const { el } = crear();
      expect(el.textContent).toContain('Assessment actualizado.');
    });

    it('HU-R2-003 · Editar pregunta abre el asistente de edición en el paso de preguntas con esa pregunta seleccionada', () => {
      const { el, navegar } = crear();
      el.querySelector<HTMLButtonElement>('button[aria-label="Editar la pregunta 1"]')!.click();
      expect(navegar).toHaveBeenCalledWith(['/administracion/assessments', 'a1', 'editar'], {
        queryParams: { paso: 'preguntas', pregunta: 'p1' },
      });
    });

    it('HU-R2-003 · Eliminación de pregunta: confirma, elimina y recarga el detalle', () => {
      const { f, el, http } = crear();
      el.querySelector<HTMLButtonElement>('button[aria-label="Eliminar la pregunta 1"]')!.click();
      f.detectChanges();
      expect(el.querySelector('app-confirm-dialog')!.textContent).toContain('Eliminar la pregunta 1');
      botonDialogo(el, 'Eliminar').click();
      http.expectOne('/api/administracion/preguntas/p1').flush(null, { status: 204, statusText: 'No Content' });
      http.expectOne(URL).flush(detalle({ preguntas: [] }));
      f.detectChanges();
      expect(el.querySelector('app-confirm-dialog')).toBeNull();
      expect(el.querySelectorAll('app-preguntas-list article').length).toBe(0);
    });

    it('un error al eliminar la pregunta se muestra y cierra el diálogo', () => {
      const { f, el, http } = crear();
      el.querySelector<HTMLButtonElement>('button[aria-label="Eliminar la pregunta 1"]')!.click();
      f.detectChanges();
      botonDialogo(el, 'Eliminar').click();
      http
        .expectOne('/api/administracion/preguntas/p1')
        .flush({ codigo: 'ASSESSMENT_CON_ENVIOS', mensaje: 'x' }, { status: 409, statusText: 'x' });
      f.detectChanges();
      expect(el.querySelector('app-confirm-dialog')).toBeNull();
      expect(el.textContent).toContain('envíos registrados');
    });

    it('cancelar la eliminación de la pregunta no envía nada', () => {
      const { f, el } = crear();
      el.querySelector<HTMLButtonElement>('button[aria-label="Eliminar la pregunta 1"]')!.click();
      f.detectChanges();
      botonDialogo(el, 'Cancelar').click();
      f.detectChanges();
      expect(el.querySelector('app-confirm-dialog')).toBeNull();
    });

    it('HU-R2-003 · Agregar pregunta abre el asistente de edición en el paso de preguntas con una pregunta nueva, sin depender de una cantidad', () => {
      const { el } = crear();
      const enlace = el.querySelector<HTMLAnchorElement>('a.nueva-pregunta')!;
      expect(enlace.getAttribute('href')).toBe('/administracion/assessments/a1/editar?paso=preguntas&pregunta=nueva');
    });

    it('HU-R2-003 · Bloqueo con envíos: no ofrece agregar preguntas', () => {
      expect(crear(detalle({ tieneEnvios: true })).el.querySelector('a.nueva-pregunta')).toBeNull();
    });

    it('no ofrece agregar preguntas al llegar al máximo de 50', () => {
      const cincuenta = Array.from({ length: 50 }, (_, i) => pregunta(`p${i}`, i + 1));
      expect(crear(detalle({ preguntas: cincuenta })).el.querySelector('a.nueva-pregunta')).toBeNull();
    });
  });
});
