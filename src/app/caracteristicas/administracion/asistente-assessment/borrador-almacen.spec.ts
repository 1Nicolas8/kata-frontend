import { TestBed } from '@angular/core/testing';
import { BorradorAssessment, BORRADOR_VACIO, crearCasoVacio, crearPreguntaVacia } from './borrador';
import { BorradorAlmacen } from './borrador-almacen';

const CLAVE = 'kata.borrador-assessment';

const conDatos = (): BorradorAssessment => ({
  nombre: 'Algoritmos',
  descripcion: 'd',
  tiempoLimiteMin: '60',
  preguntas: [{ ...crearPreguntaVacia(), titulo: 'Suma', lenguajes: [1], plantillas: { 1: 'class Main {}' }, casos: [crearCasoVacio()] }],
});

describe('BorradorAlmacen', () => {
  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  const almacen = () => TestBed.inject(BorradorAlmacen);

  it('conserva el borrador ante una recarga: lo guardado se recupera igual', () => {
    almacen().guardar(conDatos());
    expect(almacen().cargar()).toEqual(JSON.parse(sessionStorage.getItem(CLAVE)!));
    expect(almacen().cargar()!.preguntas[0].plantillas).toEqual({ 1: 'class Main {}' });
    expect(almacen().cargar()!.nombre).toBe('Algoritmos');
  });

  it('sin borrador guardado devuelve null', () => {
    expect(almacen().cargar()).toBeNull();
  });

  it('un contenido corrupto o con forma inesperada se ignora', () => {
    for (const crudo of ['{no es json', '"texto"', 'null', '{"nombre":1}', '{"nombre":"a","descripcion":"b","tiempoLimiteMin":"1","preguntas":[{"titulo":1}]}']) {
      sessionStorage.setItem(CLAVE, crudo);
      expect(almacen().cargar()).toBeNull();
    }
  });

  it('guardar un borrador vacío elimina el guardado anterior', () => {
    almacen().guardar(conDatos());
    almacen().guardar({ ...BORRADOR_VACIO });
    expect(sessionStorage.getItem(CLAVE)).toBeNull();
  });

  it('borrar elimina el borrador', () => {
    almacen().guardar(conDatos());
    almacen().borrar();
    expect(almacen().cargar()).toBeNull();
  });

  it('si el almacenamiento no está disponible no lanza errores', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('cuota');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    expect(() => almacen().guardar(conDatos())).not.toThrow();
    expect(() => almacen().guardar({ ...BORRADOR_VACIO })).not.toThrow();
    expect(almacen().cargar()).toBeNull();
    expect(() => almacen().borrar()).not.toThrow();
  });
});
