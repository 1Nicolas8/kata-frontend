import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AssessmentsPageComponent } from './assessments-page.component';

const URL = '/api/administracion/assessments';

function crear() {
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  const http = TestBed.inject(HttpTestingController);
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const f = TestBed.createComponent(AssessmentsPageComponent);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement, http, navegar };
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
        { id: 'a1', nombre: 'Algoritmos', descripcion: 'd', tiempoLimiteMin: 60, cantidadPreguntas: 3, preguntasRegistradas: 2, activo: true, tieneEnvios: false },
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

  describe('gestión', () => {
    const a1 = { id: 'a1', nombre: 'Algoritmos', descripcion: 'd', tiempoLimiteMin: 60, cantidadPreguntas: 3, preguntasRegistradas: 3, activo: true, tieneEnvios: false };
    const a2 = { id: 'a2', nombre: 'Estructuras', descripcion: 'd', tiempoLimiteMin: 90, cantidadPreguntas: 3, preguntasRegistradas: 3, activo: false, tieneEnvios: true };

    function conLista() {
      const r = crear();
      r.http.expectOne(URL).flush({ assessments: [a1, a2] });
      r.f.detectChanges();
      const accion = (fila: number, etiqueta: string) =>
        r.el.querySelectorAll('tbody tr')[fila].querySelector<HTMLButtonElement>(`button[aria-label^="${etiqueta}"]`)!;
      const boton = (texto: string) => [...r.el.querySelectorAll<HTMLButtonElement>('app-confirm-dialog button')].find((b) => b.textContent?.trim() === texto)!;
      return { ...r, accion, boton };
    }

    it('ver, asignar y editar navegan a sus pantallas', () => {
      const { accion, navegar } = conLista();
      accion(0, 'Ver detalle').click();
      expect(navegar).toHaveBeenLastCalledWith(['/administracion/assessments', 'a1']);
      accion(0, 'Asignar').click();
      expect(navegar).toHaveBeenLastCalledWith(['/administracion/assessments', 'a1'], { fragment: 'asignacion' });
      accion(0, 'Editar').click();
      expect(navegar).toHaveBeenLastCalledWith(['/administracion/assessments', 'a1', 'editar']);
    });

    it('HU-R2-002 · Eliminación de assessment: confirma y quita la fila sin recargar el listado', () => {
      const { f, el, http, accion, boton } = conLista();
      accion(0, 'Eliminar').click();
      f.detectChanges();
      expect(el.querySelector('app-confirm-dialog')!.textContent).toContain('Eliminar assessment');
      boton('Eliminar').click();
      http.expectOne(`${URL}/a1`).flush(null, { status: 204, statusText: 'No Content' });
      f.detectChanges();
      http.expectNone(URL);
      expect(el.querySelector('app-confirm-dialog')).toBeNull();
      expect(el.querySelectorAll('tbody tr').length).toBe(1);
      expect(el.textContent).toContain('Assessment eliminado.');
    });

    it('HU-R2-002 · Desactivación de assessment con envíos: informa que no puede eliminarse y ofrece desactivarlo; la fila queda Inactivo', () => {
      const { f, el, http, accion, boton } = conLista();
      accion(0, 'Eliminar').click();
      f.detectChanges();
      boton('Eliminar').click();
      http.expectOne(`${URL}/a1`).flush({ codigo: 'ASSESSMENT_CON_ENVIOS', mensaje: 'x' }, { status: 409, statusText: 'x' });
      f.detectChanges();
      expect(el.querySelector('app-confirm-dialog')!.textContent).toContain('envíos registrados');
      boton('Desactivar').click();
      http.expectOne(`${URL}/a1/estado`).flush({});
      f.detectChanges();
      expect(el.querySelectorAll('tbody tr').length).toBe(2);
      expect(el.querySelectorAll('tbody tr')[0].querySelector('.estado')!.textContent?.trim()).toBe('Inactivo');
      expect(el.textContent).toContain('Assessment desactivado.');
    });

    it('con tieneEnvios el diálogo de eliminar ya ofrece desactivar directamente', () => {
      const { f, el, accion, boton, http } = conLista();
      accion(1, 'Eliminar').click();
      f.detectChanges();
      expect(el.querySelector('app-confirm-dialog')!.textContent).toContain('envíos registrados');
      boton('Desactivar').click();
      http.expectNone(`${URL}/a2`);
      http.expectOne(`${URL}/a2/estado`).flush({});
    });

    it('reactivar un assessment inactivo lo deja Activo', () => {
      const { f, el, http, accion, boton } = conLista();
      accion(1, 'Reactivar').click();
      f.detectChanges();
      boton('Reactivar').click();
      http.expectOne(`${URL}/a2/estado`).flush({});
      f.detectChanges();
      expect(el.querySelectorAll('tbody tr')[1].querySelector('.estado')!.textContent?.trim()).toBe('Activo');
      expect(el.textContent).toContain('Assessment reactivado.');
    });

    it('cancelar el diálogo lo cierra sin cambios', () => {
      const { f, el, accion, boton } = conLista();
      accion(0, 'Desactivar').click();
      f.detectChanges();
      boton('Cancelar').click();
      f.detectChanges();
      expect(el.querySelector('app-confirm-dialog')).toBeNull();
    });

    it('un error al gestionar se muestra como aviso y cierra el diálogo', () => {
      const { f, el, http, accion, boton } = conLista();
      accion(0, 'Desactivar').click();
      f.detectChanges();
      boton('Desactivar').click();
      http.expectOne(`${URL}/a1/estado`).flush({ codigo: 'ASSESSMENT_NO_ENCONTRADO', mensaje: 'x' }, { status: 404, statusText: 'x' });
      f.detectChanges();
      expect(el.querySelector('app-confirm-dialog')).toBeNull();
      expect(el.textContent).toContain('El assessment indicado no existe.');
    });
  });
});
