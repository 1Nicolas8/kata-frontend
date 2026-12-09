import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { ResumenResultado } from '../models';
import { ResultadosListPageComponent } from './resultados-list-page.component';

const BASE = '/api/administracion';
const resultado: ResumenResultado = {
  idAsignacion: 'as1',
  candidato: { id: 'c1', nombre: 'Carlos Candidato', correo: 'carlos@ejemplo.com' },
  assessment: { id: 'a1', nombre: 'Evaluación de backend' },
  estado: 'Finalizada',
  puntajeObtenido: 23.33,
  puntajeMaximo: 30,
  tiempoConsumidoSegundos: 1230,
  fechaFin: '2030-01-01T10:20:30.000Z',
  grabacion: { aceptadaEn: '2030-01-01T10:00:00.000Z', url: null },
};

function crear() {
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  const http = TestBed.inject(HttpTestingController);
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const f = TestBed.createComponent(ResultadosListPageComponent);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement, http, navegar };
}

function consultaInicial(http: HttpTestingController, resultados: ResumenResultado[]) {
  http.expectOne((p) => p.url === `${BASE}/resultados`).flush({ resultados });
  http.expectOne(`${BASE}/assessments`).flush({ assessments: [{ id: 'a1', nombre: 'Evaluación de backend' }, { id: 'a2', nombre: 'Frontend' }] });
  http.expectOne((p) => p.url === `${BASE}/candidatos`).flush({ candidatos: [{ id: 'c1', nombre: 'Carlos Candidato', correo: 'carlos@ejemplo.com' }] });
}

function elegir(f: { detectChanges: () => void }, el: HTMLElement, selector: string, valor: string) {
  const select = el.querySelector<HTMLSelectElement>(selector)!;
  select.value = valor;
  select.dispatchEvent(new Event('change'));
  f.detectChanges();
}

describe('ResultadosListPageComponent', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('muestra el título, enfoca el encabezado sin anillo y un estado de carga', () => {
    const { f, el, http } = crear();
    const h1 = el.querySelector('h1')!;
    expect(h1.textContent).toBe('Resultados');
    expect(h1.getAttribute('tabindex')).toBe('-1');
    expect(el.textContent).toContain('Cargando');
    consultaInicial(http, []);
    f.detectChanges();
    expect(el.textContent).not.toContain('Cargando');
  });

  it('HU-R2-006 · Listado de resultados: muestra una fila por asignación', () => {
    const { f, el, http } = crear();
    consultaInicial(http, [resultado]);
    f.detectChanges();
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.textContent).toContain('Carlos Candidato');
    expect(el.textContent).toContain('23.33 / 30');
  });

  it('los filtros ofrecen «Todos» por defecto y las opciones de los listados existentes', () => {
    const { f, el, http } = crear();
    consultaInicial(http, [resultado]);
    f.detectChanges();
    const assessments = el.querySelector<HTMLSelectElement>('#filtro-assessment')!;
    const candidatos = el.querySelector<HTMLSelectElement>('#filtro-candidato')!;
    expect([...assessments.options].map((o) => o.textContent!.trim())).toEqual(['Todos', 'Evaluación de backend', 'Frontend']);
    expect([...candidatos.options].map((o) => o.textContent!.trim())).toEqual(['Todos', 'Carlos Candidato']);
    expect(assessments.value).toBe('');
    expect(el.querySelector('label[for="filtro-assessment"]')!.textContent).toBe('Assessment');
    expect(el.querySelector('label[for="filtro-candidato"]')!.textContent).toBe('Candidato');
  });

  it('HU-R2-006 · Filtro de resultados: filtrar por assessment consulta el API y muestra solo lo devuelto', () => {
    const { f, el, http } = crear();
    consultaInicial(http, [resultado, { ...resultado, idAsignacion: 'as2', assessment: { id: 'a2', nombre: 'Frontend' } }]);
    f.detectChanges();
    elegir(f, el, '#filtro-assessment', 'a2');
    const peticion = http.expectOne((p) => p.url === `${BASE}/resultados`);
    expect(peticion.request.params.get('idAssessment')).toBe('a2');
    expect(peticion.request.params.has('idCandidato')).toBe(false);
    peticion.flush({ resultados: [{ ...resultado, idAsignacion: 'as2', assessment: { id: 'a2', nombre: 'Frontend' } }] });
    f.detectChanges();
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.querySelector('tbody')!.textContent).toContain('Frontend');
  });

  it('HU-R2-006 · Filtro de resultados: filtrar por candidato y combinar con assessment', () => {
    const { f, el, http } = crear();
    consultaInicial(http, [resultado]);
    f.detectChanges();
    elegir(f, el, '#filtro-candidato', 'c1');
    http.expectOne((p) => p.params.get('idCandidato') === 'c1' && !p.params.has('idAssessment')).flush({ resultados: [resultado] });
    elegir(f, el, '#filtro-assessment', 'a1');
    const combinada = http.expectOne((p) => p.params.get('idCandidato') === 'c1' && p.params.get('idAssessment') === 'a1');
    combinada.flush({ resultados: [] });
    f.detectChanges();
    elegir(f, el, '#filtro-candidato', '');
    http.expectOne((p) => !p.params.has('idCandidato') && p.params.get('idAssessment') === 'a1').flush({ resultados: [resultado] });
    f.detectChanges();
    expect(el.querySelectorAll('tbody tr')).toHaveLength(1);
  });

  it('HU-R2-006 · Sin resultados: indica que aún no hay resultados', () => {
    const { f, el, http } = crear();
    consultaInicial(http, []);
    f.detectChanges();
    expect(el.querySelector('table')).toBeNull();
    expect(el.querySelector('.vacio')!.textContent).toContain('Aún no hay resultados');
  });

  it('con filtros y sin coincidencias indica que no hay resultados con ese filtro', () => {
    const { f, el, http } = crear();
    consultaInicial(http, [resultado]);
    f.detectChanges();
    elegir(f, el, '#filtro-assessment', 'a2');
    http.expectOne((p) => p.url === `${BASE}/resultados`).flush({ resultados: [] });
    f.detectChanges();
    expect(el.querySelector('.vacio')!.textContent).toContain('No hay resultados con ese filtro');
    expect(el.querySelector('#filtro-assessment')).not.toBeNull();
  });

  it('un error del servidor al listar se muestra como aviso traducido', () => {
    const { f, el, http } = crear();
    http.expectOne((p) => p.url === `${BASE}/resultados`).flush('<html>traza</html>', { status: 500, statusText: 'x' });
    http.expectOne(`${BASE}/assessments`).flush({ assessments: [] });
    http.expectOne((p) => p.url === `${BASE}/candidatos`).flush({ candidatos: [] });
    f.detectChanges();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('Ocurrió un error inesperado.');
    expect(el.textContent).not.toContain('Cargando');
  });

  it('si fallan los listados de los filtros, el listado sigue disponible', () => {
    const { f, el, http } = crear();
    http.expectOne((p) => p.url === `${BASE}/resultados`).flush({ resultados: [resultado] });
    http.expectOne(`${BASE}/assessments`).flush('x', { status: 500, statusText: 'x' });
    http.expectOne((p) => p.url === `${BASE}/candidatos`).flush('x', { status: 500, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.querySelectorAll<HTMLSelectElement>('#filtro-assessment option').length).toBe(1);
  });

  it('«Ver detalle» navega al detalle de la asignación', () => {
    const { f, el, http, navegar } = crear();
    consultaInicial(http, [resultado]);
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('tbody button')!.click();
    expect(navegar).toHaveBeenCalledWith(['/administracion/resultados', 'as1']);
  });
});
