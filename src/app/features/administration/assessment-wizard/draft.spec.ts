import {
  aSolicitudEdicion,
  borradorDesdeDetalle,
  sonIguales,
  BorradorAssessment,
  BorradorPregunta,
  MAXIMO_PREGUNTAS,
  agregarPregunta,
  aSolicitud,
  crearCasoVacio,
  crearPreguntaVacia,
  duplicarPregunta,
  eliminarPregunta,
  esBorradorVacio,
  faltantesDePregunta,
  moverPregunta,
  problemasDelBorrador,
  puntajeTotal,
  validarDatosBasicos,
} from './draft';
import { DetalleAssessment } from '../models';

const caso = (extra: Partial<ReturnType<typeof crearCasoVacio>> = {}) => ({ ...crearCasoVacio(), salidaEsperada: '5', ...extra });
const preguntaCompleta = (extra: Partial<BorradorPregunta> = {}): BorradorPregunta => ({
  ...crearPreguntaVacia(),
  titulo: 'Suma',
  descripcion: 'Suma dos números',
  puntaje: '10',
  lenguajes: [1, 3],
  casos: [caso({ entrada: '2 3' }), caso({ esOculto: true })],
  ...extra,
});
const borrador = (extra: Partial<BorradorAssessment> = {}): BorradorAssessment => ({
  nombre: 'Algoritmos',
  descripcion: 'Lógica básica',
  tiempoLimiteMin: '60',
  preguntas: [preguntaCompleta()],
  ...extra,
});

describe('borrador · datos básicos', () => {
  it('HU-R1-004 · Campos obligatorios: señala cada campo omitido', () => {
    expect(validarDatosBasicos({ nombre: ' ', descripcion: '', tiempoLimiteMin: '' })).toEqual({
      nombre: 'Ingresa el nombre.',
      descripcion: 'Ingresa la descripción.',
      tiempoLimiteMin: 'Ingresa el tiempo límite en minutos.',
    });
  });

  it('HU-R1-004 · Valores numéricos inválidos: rechaza cero, negativos, decimales y más de 600', () => {
    for (const valor of ['0', '-5', '1.5', '601', 'abc', '1e2']) {
      expect(validarDatosBasicos({ nombre: 'n', descripcion: 'd', tiempoLimiteMin: valor })).toEqual({
        tiempoLimiteMin: 'Ingresa un número entero entre 1 y 600.',
      });
    }
    for (const valor of ['1', '600', ' 45 ']) {
      expect(validarDatosBasicos({ nombre: 'n', descripcion: 'd', tiempoLimiteMin: valor })).toEqual({});
    }
  });

  it('un nombre de más de 150 caracteres es inválido; uno de exactamente 150 es válido', () => {
    expect(validarDatosBasicos({ nombre: 'a'.repeat(151), descripcion: 'd', tiempoLimiteMin: '60' })).toEqual({
      nombre: 'El nombre no puede superar los 150 caracteres.',
    });
    expect(validarDatosBasicos({ nombre: 'a'.repeat(150), descripcion: 'd', tiempoLimiteMin: '60' })).toEqual({});
  });
});

describe('borrador · completitud de una pregunta', () => {
  it('una pregunta completa no tiene faltantes', () => {
    expect(faltantesDePregunta(preguntaCompleta())).toEqual([]);
  });

  it('una pregunta nueva indica en lenguaje claro todo lo que falta', () => {
    const etiquetas = faltantesDePregunta(crearPreguntaVacia()).map((f) => f.etiqueta);
    expect(etiquetas).toEqual([
      'título',
      'enunciado',
      'puntaje',
      'al menos un lenguaje',
      'al menos un caso visible',
      'al menos un caso oculto',
    ]);
  });

  it('HU-R1-005 · Campos obligatorios: título, enunciado y lenguaje son obligatorios', () => {
    const f = faltantesDePregunta(preguntaCompleta({ titulo: '  ', descripcion: '', lenguajes: [] }));
    expect(f.map((x) => x.campo)).toEqual(['pregunta-titulo', 'pregunta-descripcion', 'pregunta-lenguajes']);
    expect(f[2].mensaje).toBe('Falta al menos un lenguaje.');
  });

  it('HU-R1-005 · Puntaje inválido: rechaza cero, negativos, decimales y más de 32767', () => {
    for (const puntaje of ['0', '-1', '2.5', '32768', 'x']) {
      expect(faltantesDePregunta(preguntaCompleta({ puntaje })).map((x) => x.campo)).toEqual(['pregunta-puntaje']);
    }
    expect(faltantesDePregunta(preguntaCompleta({ puntaje: '32767' }))).toEqual([]);
    expect(faltantesDePregunta(preguntaCompleta({ puntaje: '' }))[0].etiqueta).toBe('puntaje');
    expect(faltantesDePregunta(preguntaCompleta({ puntaje: '0' }))[0].etiqueta).toBe('puntaje entero entre 1 y 32767');
  });

  it('un título de más de 150 caracteres es inválido', () => {
    const f = faltantesDePregunta(preguntaCompleta({ titulo: 'a'.repeat(151) }));
    expect(f.map((x) => x.campo)).toEqual(['pregunta-titulo']);
    expect(f[0].etiqueta).toBe('título de máximo 150 caracteres');
  });

  it('HU-R1-006 · Casos mínimos por pregunta: exige al menos un caso visible y uno oculto', () => {
    const soloVisibles = faltantesDePregunta(preguntaCompleta({ casos: [caso()] }));
    expect(soloVisibles.map((x) => x.etiqueta)).toEqual(['al menos un caso oculto']);
    expect(soloVisibles[0].campo).toBe('tabla-casos');
    const soloOcultos = faltantesDePregunta(preguntaCompleta({ casos: [caso({ esOculto: true })] }));
    expect(soloOcultos.map((x) => x.etiqueta)).toEqual(['al menos un caso visible']);
    expect(faltantesDePregunta(preguntaCompleta({ casos: [] })).map((x) => x.etiqueta)).toEqual([
      'al menos un caso visible',
      'al menos un caso oculto',
    ]);
  });

  it('HU-R1-006 · Salida esperada obligatoria: un caso sin salida no cuenta y se informa', () => {
    const f = faltantesDePregunta(preguntaCompleta({ casos: [caso(), caso({ esOculto: true, salidaEsperada: '  ' })] }));
    expect(f.map((x) => x.etiqueta)).toEqual(['al menos un caso oculto', 'salida esperada en todos los casos']);
  });

  it('la entrada de un caso es opcional', () => {
    expect(faltantesDePregunta(preguntaCompleta({ casos: [caso({ entrada: '' }), caso({ entrada: '', esOculto: true })] }))).toEqual([]);
  });

  it('HU-R1-005 · Plantilla de código por lenguaje: una plantilla de más de 20000 caracteres es inválida', () => {
    const larga = preguntaCompleta({ plantillas: { 1: 'a'.repeat(20001), 3: 'a'.repeat(20000) } });
    const f = faltantesDePregunta(larga);
    expect(f.map((x) => x.etiqueta)).toEqual(['plantilla de Java de máximo 20000 caracteres']);
    expect(f[0].campo).toBe('plantilla-1');
  });

  it('la plantilla de un lenguaje desactivado no se valida', () => {
    expect(faltantesDePregunta(preguntaCompleta({ plantillas: { 2: 'a'.repeat(30000) } }))).toEqual([]);
  });
});

describe('borrador · problemas que bloquean el guardado', () => {
  it('un borrador completo no tiene problemas', () => {
    expect(problemasDelBorrador(borrador())).toEqual([]);
  });

  it('sin preguntas bloquea y lleva al paso de preguntas', () => {
    expect(problemasDelBorrador(borrador({ preguntas: [] }))).toEqual([
      { texto: 'Agrega al menos una pregunta.', paso: 2, campo: 'agregar-pregunta', clavePregunta: null },
    ]);
  });

  it('los datos básicos inválidos llevan al paso 1 y al campo', () => {
    const p = problemasDelBorrador(borrador({ nombre: '', tiempoLimiteMin: '0' }));
    expect(p).toEqual([
      { texto: 'Ingresa el nombre.', paso: 1, campo: 'nombre', clavePregunta: null },
      { texto: 'Ingresa un número entero entre 1 y 600.', paso: 1, campo: 'tiempoLimiteMin', clavePregunta: null },
    ]);
  });

  it('cada pregunta incompleta lleva a su pregunta y campo, numerada por posición', () => {
    const incompleta = preguntaCompleta({ casos: [] });
    const p = problemasDelBorrador(borrador({ preguntas: [preguntaCompleta(), incompleta] }));
    expect(p).toEqual([
      { texto: 'Pregunta 2: falta al menos un caso visible.', paso: 2, campo: 'tabla-casos', clavePregunta: incompleta.clave },
      { texto: 'Pregunta 2: falta al menos un caso oculto.', paso: 2, campo: 'tabla-casos', clavePregunta: incompleta.clave },
    ]);
  });
});

describe('borrador · resumen y solicitud', () => {
  it('el puntaje total suma solo puntajes válidos', () => {
    expect(
      puntajeTotal(borrador({ preguntas: [preguntaCompleta({ puntaje: '10' }), preguntaCompleta({ puntaje: '5' }), preguntaCompleta({ puntaje: 'x' })] })),
    ).toBe(15);
  });

  it('HU-R1-004 · Creación completa del assessment: arma la solicitud con preguntas, plantillas y casos', () => {
    const p = preguntaCompleta({
      titulo: ' Suma ',
      descripcion: ' Suma dos números ',
      lenguajes: [1, 3],
      plantillas: { 1: 'class Main {}', 2: 'ignorada' },
      casos: [caso({ entrada: '2 3', salidaEsperada: '5' }), caso({ entrada: '', salidaEsperada: '0', esOculto: true })],
    });
    expect(aSolicitud(borrador({ nombre: ' Algoritmos ', descripcion: ' Lógica básica ', tiempoLimiteMin: ' 60 ', preguntas: [p] }))).toEqual({
      nombre: 'Algoritmos',
      descripcion: 'Lógica básica',
      tiempoLimiteMin: 60,
      preguntas: [
        {
          titulo: 'Suma',
          descripcion: 'Suma dos números',
          puntaje: 10,
          lenguajes: [{ id: 1, plantillaCodigo: 'class Main {}' }, { id: 3 }],
          casos: [{ entrada: '2 3', salidaEsperada: '5', esOculto: false }, { salidaEsperada: '0', esOculto: true }],
        },
      ],
    });
  });

  it('una plantilla vacía o solo con espacios se envía como ausente', () => {
    const p = preguntaCompleta({ lenguajes: [1, 2], plantillas: { 1: '', 2: '  \n ' } });
    expect(aSolicitud(borrador({ preguntas: [p] })).preguntas[0].lenguajes).toEqual([{ id: 1 }, { id: 2 }]);
  });
});

describe('borrador · operaciones sobre la lista de preguntas', () => {
  const a = preguntaCompleta({ titulo: 'A' });
  const b = preguntaCompleta({ titulo: 'B' });
  const c = preguntaCompleta({ titulo: 'C' });
  const titulos = (l: BorradorPregunta[]) => l.map((p) => p.titulo);

  it('agregar añade una pregunta vacía al final con clave propia', () => {
    const lista = agregarPregunta([a]);
    expect(lista).toHaveLength(2);
    expect(lista[1].titulo).toBe('');
    expect(lista[1].clave).not.toBe(a.clave);
    expect(lista[1].casos).toEqual([]);
  });

  it('no agrega más de 50 preguntas', () => {
    const llena = Array.from({ length: MAXIMO_PREGUNTAS }, () => crearPreguntaVacia());
    expect(agregarPregunta(llena)).toBe(llena);
    expect(duplicarPregunta(llena, llena[0].clave)).toBe(llena);
  });

  it('duplicar inserta una copia independiente justo después, con claves nuevas', () => {
    const lista = duplicarPregunta([a, b], a.clave);
    expect(titulos(lista)).toEqual(['A', 'A', 'B']);
    expect(lista[1].clave).not.toBe(a.clave);
    expect(lista[1].casos[0].clave).not.toBe(a.casos[0].clave);
    expect(lista[1].casos[0].salidaEsperada).toBe(a.casos[0].salidaEsperada);
    expect(lista[1].plantillas).not.toBe(a.plantillas);
    expect(lista[1].lenguajes).not.toBe(a.lenguajes);
  });

  it('duplicar una clave inexistente no cambia nada', () => {
    const lista = [a];
    expect(duplicarPregunta(lista, 'zzz')).toBe(lista);
  });

  it('eliminar quita la pregunta indicada', () => {
    expect(titulos(eliminarPregunta([a, b, c], b.clave))).toEqual(['A', 'C']);
  });

  it('subir y bajar reordenan y no salen de los extremos', () => {
    expect(titulos(moverPregunta([a, b, c], c.clave, -1))).toEqual(['A', 'C', 'B']);
    expect(titulos(moverPregunta([a, b, c], a.clave, 1))).toEqual(['B', 'A', 'C']);
    const lista = [a, b, c];
    expect(moverPregunta(lista, a.clave, -1)).toBe(lista);
    expect(moverPregunta(lista, c.clave, 1)).toBe(lista);
    expect(moverPregunta(lista, 'zzz', 1)).toBe(lista);
  });
});

describe('borrador · vacío', () => {
  it('un borrador sin ningún dato se considera vacío', () => {
    expect(esBorradorVacio({ nombre: '', descripcion: '', tiempoLimiteMin: '', preguntas: [] })).toBe(true);
    expect(esBorradorVacio({ nombre: ' ', descripcion: '', tiempoLimiteMin: '', preguntas: [] })).toBe(true);
  });

  it('cualquier dato o pregunta lo hace no vacío', () => {
    expect(esBorradorVacio({ nombre: 'x', descripcion: '', tiempoLimiteMin: '', preguntas: [] })).toBe(false);
    expect(esBorradorVacio({ nombre: '', descripcion: '', tiempoLimiteMin: '60', preguntas: [] })).toBe(false);
    expect(esBorradorVacio({ nombre: '', descripcion: '', tiempoLimiteMin: '', preguntas: [crearPreguntaVacia()] })).toBe(false);
  });
});

const detalle = (extra: Partial<DetalleAssessment> = {}): DetalleAssessment => ({
  id: 'a1',
  nombre: 'Algoritmos',
  descripcion: 'Lógica básica',
  tiempoLimiteMin: 60,
  cantidadPreguntas: 2,
  activo: true,
  tieneEnvios: false,
  asignados: [],
  faltantes: [],
  preguntas: [
    {
      id: 'p1',
      orden: 1,
      titulo: 'Suma',
      descripcion: 'Suma dos números',
      puntaje: 10,
      lenguajes: [
        { id: 1, nombre: 'Java', plantillaCodigo: 'class Main {}' },
        { id: 3, nombre: 'Python', plantillaCodigo: null },
      ],
      casos: [
        { id: 'k1', orden: 1, entrada: '2 3', salidaEsperada: '5', esOculto: false },
        { id: 'k2', orden: 2, entrada: '', salidaEsperada: '0', esOculto: true },
      ],
    },
  ],
  ...extra,
});

describe('borrador · edición de un assessment existente', () => {
  it('HU-R2-001 · Edición de assessment: el detalle se convierte en el borrador del asistente conservando los ids de preguntas y casos', () => {
    const b = borradorDesdeDetalle(detalle());
    expect(b).toMatchObject({ nombre: 'Algoritmos', descripcion: 'Lógica básica', tiempoLimiteMin: '60' });
    expect(b.preguntas).toHaveLength(1);
    const [p] = b.preguntas;
    expect(p).toMatchObject({ id: 'p1', clave: 'p1', titulo: 'Suma', puntaje: '10', lenguajes: [1, 3], plantillas: { 1: 'class Main {}' } });
    expect(p.casos.map((c) => [c.id, c.clave, c.entrada, c.salidaEsperada, c.esOculto])).toEqual([
      ['k1', 'k1', '2 3', '5', false],
      ['k2', 'k2', '', '0', true],
    ]);
    expect(problemasDelBorrador(b)).toEqual([]);
  });

  it('el mismo detalle produce siempre el mismo borrador, de modo que sin cambios no hay nada que recuperar', () => {
    expect(sonIguales(borradorDesdeDetalle(detalle()), borradorDesdeDetalle(detalle()))).toBe(true);
    const cambiado = borradorDesdeDetalle(detalle());
    cambiado.preguntas[0].titulo = 'Otro';
    expect(sonIguales(borradorDesdeDetalle(detalle()), cambiado)).toBe(false);
  });

  it('HU-R2-001 · Edición de assessment: la solicitud lleva el id de cada pregunta y caso existente y omite el de los nuevos', () => {
    const b = borradorDesdeDetalle(detalle());
    b.preguntas = [...b.preguntas, { ...preguntaCompleta({ titulo: 'Resta' }) }];
    b.preguntas[0].casos = [...b.preguntas[0].casos, caso({ entrada: '9', esOculto: true })];
    const s = aSolicitudEdicion(b, true);
    expect(s.nombre).toBe('Algoritmos');
    expect(s.tiempoLimiteMin).toBe(60);
    expect(s.preguntas).toHaveLength(2);
    expect(s.preguntas![0].id).toBe('p1');
    expect(s.preguntas![0].casos.map((c) => c.id)).toEqual(['k1', 'k2', undefined]);
    expect(s.preguntas![0].casos[0]).toEqual({ id: 'k1', entrada: '2 3', salidaEsperada: '5', esOculto: false });
    expect(s.preguntas![0].casos[1]).toEqual({ id: 'k2', salidaEsperada: '0', esOculto: true });
    expect('id' in s.preguntas![1]).toBe(false);
    expect(s.preguntas![0].lenguajes).toEqual([{ id: 1, plantillaCodigo: 'class Main {}' }, { id: 3 }]);
  });

  it('HU-R2-001 · Assessment con envíos: la solicitud no incluye las preguntas', () => {
    const s = aSolicitudEdicion(borradorDesdeDetalle(detalle({ tieneEnvios: true })), false);
    expect(s).toEqual({ nombre: 'Algoritmos', descripcion: 'Lógica básica', tiempoLimiteMin: 60 });
    expect('preguntas' in s).toBe(false);
  });

  it('HU-R2-001 · Assessment con envíos: solo los datos generales pueden bloquear el guardado', () => {
    const b = borradorDesdeDetalle(detalle());
    b.preguntas = [];
    b.nombre = '';
    expect(problemasDelBorrador(b, false).map((p) => p.campo)).toEqual(['nombre']);
  });

  it('HU-R2-003 · Edición de preguntas: duplicar una pregunta existente crea una nueva, sin id propio ni en sus casos', () => {
    const lista = borradorDesdeDetalle(detalle()).preguntas;
    const copia = duplicarPregunta(lista, 'p1')[1];
    expect(copia.id).toBeUndefined();
    expect(copia.casos.every((c) => c.id === undefined)).toBe(true);
    expect(copia.casos[0].salidaEsperada).toBe('5');
  });
});
