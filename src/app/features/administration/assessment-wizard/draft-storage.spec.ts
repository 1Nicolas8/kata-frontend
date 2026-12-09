import { TestBed } from '@angular/core/testing';
import { BorradorAssessment, BORRADOR_VACIO, crearCasoVacio, crearPreguntaVacia } from './draft';
import { DraftStorage } from './draft-storage';

const CLAVE = 'kata.borrador-assessment';

const conDatos = (): BorradorAssessment => ({
  nombre: 'Algoritmos',
  descripcion: 'd',
  tiempoLimiteMin: '60',
  preguntas: [{ ...crearPreguntaVacia(), titulo: 'Suma', lenguajes: [1], plantillas: { 1: 'class Main {}' }, casos: [crearCasoVacio()] }],
});

describe('DraftStorage', () => {
  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  const almacen = () => TestBed.inject(DraftStorage);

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

  describe('borrador de edición, aparte del de creación y con clave por assessment', () => {
    const CLAVE_A1 = 'kata.borrador-assessment.a1';

    it('HU-R2-001 · Edición de assessment: el borrador se guarda bajo la clave del assessment y no toca el de creación', () => {
      almacen().guardar(conDatos());
      const editado = { ...conDatos(), nombre: 'Editado' };
      almacen().guardar(editado, 'a1');
      expect(sessionStorage.getItem(CLAVE_A1)).not.toBeNull();
      expect(almacen().cargar('a1')!.nombre).toBe('Editado');
      expect(almacen().cargar()!.nombre).toBe('Algoritmos');
      expect(almacen().cargar('a2')).toBeNull();
    });

    it('conserva los ids de preguntas y casos existentes', () => {
      const b = conDatos();
      b.preguntas[0] = { ...b.preguntas[0], id: 'p1', casos: [{ ...b.preguntas[0].casos[0], id: 'k1' }] };
      almacen().guardar(b, 'a1');
      expect(almacen().cargar('a1')!.preguntas[0].id).toBe('p1');
      expect(almacen().cargar('a1')!.preguntas[0].casos[0].id).toBe('k1');
    });

    it('borrar con id elimina solo el borrador de edición de ese assessment', () => {
      almacen().guardar(conDatos());
      almacen().guardar(conDatos(), 'a1');
      almacen().borrar('a1');
      expect(almacen().cargar('a1')).toBeNull();
      expect(almacen().cargar()).not.toBeNull();
    });

    it('un borrador de edición vacío tampoco se conserva', () => {
      almacen().guardar(conDatos(), 'a1');
      almacen().guardar({ ...BORRADOR_VACIO }, 'a1');
      expect(sessionStorage.getItem(CLAVE_A1)).toBeNull();
    });
  });
});
