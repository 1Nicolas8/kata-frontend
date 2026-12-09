import { esEnteroEnRango } from '../../../shared/utils/validations';
import { SolicitudAssessment, SolicitudCaso, SolicitudLenguaje, SolicitudPregunta, nombreLenguaje } from '../models';

const LONGITUD_MAXIMA_NOMBRE = 150;
const LONGITUD_MAXIMA_TITULO = 150;
const LONGITUD_MAXIMA_PLANTILLA = 20000;
const TIEMPO_MAXIMO_MIN = 600;
const PUNTAJE_MAXIMO = 32767;
export const MAXIMO_PREGUNTAS = 50;
export const ATAJOS_TIEMPO: readonly number[] = [30, 45, 60, 90];

export interface BorradorCaso {
  clave: string;
  entrada: string;
  salidaEsperada: string;
  esOculto: boolean;
}

export interface BorradorPregunta {
  clave: string;
  titulo: string;
  descripcion: string;
  puntaje: string;
  lenguajes: number[];
  plantillas: Record<number, string>;
  casos: BorradorCaso[];
}

export interface DatosBasicos {
  nombre: string;
  descripcion: string;
  tiempoLimiteMin: string;
}

export interface BorradorAssessment extends DatosBasicos {
  preguntas: BorradorPregunta[];
}

/** Algo que falta o es inválido en una pregunta: `etiqueta` para el indicador, `mensaje` para los avisos, `campo` para llevar el foco. */
export interface Faltante {
  etiqueta: string;
  mensaje: string;
  campo: string;
}

export interface Problema {
  texto: string;
  paso: 1 | 2;
  campo: string;
  clavePregunta: string | null;
}

let contador = 0;
function nuevaClave(): string {
  contador += 1;
  return `${Date.now().toString(36)}-${contador.toString(36)}`;
}

export const BORRADOR_VACIO: BorradorAssessment = { nombre: '', descripcion: '', tiempoLimiteMin: '', preguntas: [] };

export function crearCasoVacio(): BorradorCaso {
  return { clave: nuevaClave(), entrada: '', salidaEsperada: '', esOculto: false };
}

export function crearPreguntaVacia(): BorradorPregunta {
  return { clave: nuevaClave(), titulo: '', descripcion: '', puntaje: '', lenguajes: [], plantillas: {}, casos: [] };
}

export function esBorradorVacio(borrador: BorradorAssessment): boolean {
  return (
    borrador.nombre.trim() === '' &&
    borrador.descripcion.trim() === '' &&
    borrador.tiempoLimiteMin.trim() === '' &&
    borrador.preguntas.length === 0
  );
}

export function validarDatosBasicos(datos: DatosBasicos): Record<string, string> {
  const errores: Record<string, string> = {};
  const nombre = datos.nombre.trim();
  if (nombre === '') errores['nombre'] = 'Ingresa el nombre.';
  else if (nombre.length > LONGITUD_MAXIMA_NOMBRE) errores['nombre'] = 'El nombre no puede superar los 150 caracteres.';
  if (datos.descripcion.trim() === '') errores['descripcion'] = 'Ingresa la descripción.';
  if (datos.tiempoLimiteMin.trim() === '') errores['tiempoLimiteMin'] = 'Ingresa el tiempo límite en minutos.';
  else if (!esEnteroEnRango(datos.tiempoLimiteMin, 1, TIEMPO_MAXIMO_MIN)) {
    errores['tiempoLimiteMin'] = 'Ingresa un número entero entre 1 y 600.';
  }
  return errores;
}

/** Cantidad de preguntas del assessment al editarlo (en la creación se deduce de las preguntas). */
export function validarCantidadPreguntas(valor: string): string | null {
  if (valor.trim() === '') return 'Ingresa la cantidad de preguntas.';
  return esEnteroEnRango(valor, 1, MAXIMO_PREGUNTAS) ? null : 'Ingresa un número entero entre 1 y 50.';
}

const tieneSalida = (caso: BorradorCaso): boolean => caso.salidaEsperada.trim() !== '';

/** RN-002 y límites del contrato: todo lo que impide que la pregunta quede completa. */
export function faltantesDePregunta(pregunta: BorradorPregunta): Faltante[] {
  const faltantes: Faltante[] = [];
  const agregar = (etiqueta: string, mensaje: string, campo: string) => faltantes.push({ etiqueta, mensaje, campo });

  const titulo = pregunta.titulo.trim();
  if (titulo === '') agregar('título', 'Falta el título.', 'pregunta-titulo');
  else if (titulo.length > LONGITUD_MAXIMA_TITULO) {
    agregar('título de máximo 150 caracteres', 'El título no puede superar los 150 caracteres.', 'pregunta-titulo');
  }
  if (pregunta.descripcion.trim() === '') agregar('enunciado', 'Falta el enunciado.', 'pregunta-descripcion');
  if (pregunta.puntaje.trim() === '') agregar('puntaje', 'Falta el puntaje.', 'pregunta-puntaje');
  else if (!esEnteroEnRango(pregunta.puntaje, 1, PUNTAJE_MAXIMO)) {
    agregar('puntaje entero entre 1 y 32767', 'El puntaje debe ser un entero entre 1 y 32767.', 'pregunta-puntaje');
  }
  if (pregunta.lenguajes.length === 0) agregar('al menos un lenguaje', 'Falta al menos un lenguaje.', 'pregunta-lenguajes');
  for (const id of pregunta.lenguajes) {
    if ((pregunta.plantillas[id] ?? '').length > LONGITUD_MAXIMA_PLANTILLA) {
      const nombre = nombreLenguaje(id);
      agregar(
        `plantilla de ${nombre} de máximo 20000 caracteres`,
        `La plantilla de ${nombre} no puede superar los 20000 caracteres.`,
        `plantilla-${id}`,
      );
    }
  }
  const validos = pregunta.casos.filter(tieneSalida);
  if (!validos.some((c) => !c.esOculto)) agregar('al menos un caso visible', 'Falta al menos un caso visible.', 'tabla-casos');
  if (!validos.some((c) => c.esOculto)) agregar('al menos un caso oculto', 'Falta al menos un caso oculto.', 'tabla-casos');
  if (validos.length < pregunta.casos.length) {
    agregar('salida esperada en todos los casos', 'Hay casos sin salida esperada.', 'tabla-casos');
  }
  return faltantes;
}

export function problemasDelBorrador(borrador: BorradorAssessment): Problema[] {
  const problemas: Problema[] = [];
  for (const [campo, texto] of Object.entries(validarDatosBasicos(borrador))) {
    problemas.push({ texto, paso: 1, campo, clavePregunta: null });
  }
  if (borrador.preguntas.length === 0) {
    problemas.push({ texto: 'Agrega al menos una pregunta.', paso: 2, campo: 'agregar-pregunta', clavePregunta: null });
  }
  borrador.preguntas.forEach((pregunta, indice) => {
    for (const faltante of faltantesDePregunta(pregunta)) {
      const mensaje = faltante.mensaje.charAt(0).toLowerCase() + faltante.mensaje.slice(1);
      problemas.push({
        texto: `Pregunta ${indice + 1}: ${mensaje}`,
        paso: 2,
        campo: faltante.campo,
        clavePregunta: pregunta.clave,
      });
    }
  });
  return problemas;
}

export function puntajeTotal(borrador: BorradorAssessment): number {
  return borrador.preguntas.reduce(
    (suma, p) => (esEnteroEnRango(p.puntaje, 1, PUNTAJE_MAXIMO) ? suma + Number(p.puntaje.trim()) : suma),
    0,
  );
}

export function aSolicitud(borrador: BorradorAssessment): SolicitudAssessment {
  return {
    nombre: borrador.nombre.trim(),
    descripcion: borrador.descripcion.trim(),
    tiempoLimiteMin: Number(borrador.tiempoLimiteMin.trim()),
    preguntas: borrador.preguntas.map(aSolicitudPregunta),
  };
}

export function aSolicitudPregunta(pregunta: BorradorPregunta): SolicitudPregunta {
  const lenguajes: SolicitudLenguaje[] = pregunta.lenguajes.map((id) => {
    const plantilla = pregunta.plantillas[id] ?? '';
    return plantilla.trim() === '' ? { id } : { id, plantillaCodigo: plantilla };
  });
  const casos: SolicitudCaso[] = pregunta.casos.map((c) =>
    c.entrada === ''
      ? { salidaEsperada: c.salidaEsperada, esOculto: c.esOculto }
      : { entrada: c.entrada, salidaEsperada: c.salidaEsperada, esOculto: c.esOculto },
  );
  return {
    titulo: pregunta.titulo.trim(),
    descripcion: pregunta.descripcion.trim(),
    puntaje: Number(pregunta.puntaje.trim()),
    lenguajes,
    casos,
  };
}

export function agregarPregunta(lista: BorradorPregunta[]): BorradorPregunta[] {
  return lista.length >= MAXIMO_PREGUNTAS ? lista : [...lista, crearPreguntaVacia()];
}

export function duplicarPregunta(lista: BorradorPregunta[], clave: string): BorradorPregunta[] {
  const indice = lista.findIndex((p) => p.clave === clave);
  if (indice < 0 || lista.length >= MAXIMO_PREGUNTAS) return lista;
  const origen = lista[indice];
  const copia: BorradorPregunta = {
    ...origen,
    clave: nuevaClave(),
    lenguajes: [...origen.lenguajes],
    plantillas: { ...origen.plantillas },
    casos: origen.casos.map((c) => ({ ...c, clave: nuevaClave() })),
  };
  return [...lista.slice(0, indice + 1), copia, ...lista.slice(indice + 1)];
}

export function eliminarPregunta(lista: BorradorPregunta[], clave: string): BorradorPregunta[] {
  return lista.filter((p) => p.clave !== clave);
}

export function moverPregunta(lista: BorradorPregunta[], clave: string, desplazamiento: -1 | 1): BorradorPregunta[] {
  const indice = lista.findIndex((p) => p.clave === clave);
  const destino = indice + desplazamiento;
  if (indice < 0 || destino < 0 || destino >= lista.length) return lista;
  const copia = [...lista];
  [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
  return copia;
}
