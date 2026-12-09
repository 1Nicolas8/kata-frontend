import {
  validarCantidadPreguntas,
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

describe('validarCantidadPreguntas', () => {
  it.each([
    ['', 'Ingresa la cantidad de preguntas.'],
    ['0', 'Ingresa un número entero entre 1 y 50.'],
    ['-2', 'Ingresa un número entero entre 1 y 50.'],
    ['51', 'Ingresa un número entero entre 1 y 50.'],
    ['2.5', 'Ingresa un número entero entre 1 y 50.'],
  ])('HU-R2-001 · Validación de datos: «%s» se rechaza', (valor, mensaje) => {
    expect(validarCantidadPreguntas(valor)).toBe(mensaje);
  });

  it('acepta un entero entre 1 y 50', () => {
    expect(validarCantidadPreguntas('1')).toBeNull();
    expect(validarCantidadPreguntas(' 50 ')).toBeNull();
  });
});
