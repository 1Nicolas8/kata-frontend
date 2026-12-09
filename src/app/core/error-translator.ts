import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from './api-error';

export interface TranslatedError {
  codigo: string;
  mensaje: string;
  campos: Record<string, string>;
  faltantes: string[];
  preguntasSinResponder?: number;
}

const MENSAJE_GENERICO = 'Ocurrió un error inesperado.';
const CAMPO_POR_CODIGO: Record<string, string> = {
  CORREO_YA_REGISTRADO: 'correo',
  CORREO_INVALIDO: 'correo',
  CLAVE_INVALIDA: 'clave',
};
const MENSAJE_CAMPO_POR_CODIGO: Record<string, [string, string]> = {
  NOMBRE_INVALIDO: ['nombre', 'El nombre no puede superar los 150 caracteres.'],
  TITULO_INVALIDO: ['titulo', 'El título no puede superar los 150 caracteres.'],
  LENGUAJE_NO_PERMITIDO: ['lenguajes', 'Alguno de los lenguajes seleccionados no está soportado.'],
  CANTIDAD_PREGUNTAS_INFERIOR_A_REGISTRADAS: [
    'cantidadPreguntas',
    'La cantidad de preguntas no puede ser menor que las preguntas ya registradas.',
  ],
};
const MENSAJE_NUMERICO_POR_CAMPO: Record<string, string> = {
  tiempoLimiteMin: 'Ingresa un número entero entre 1 y 600.',
  cantidadPreguntas: 'Ingresa un número entero entre 1 y 50.',
  puntaje: 'Ingresa un número entero entre 1 y 32767.',
};
const MENSAJE_NUMERICO_GENERAL = 'Ingresa un número entero mayor que cero.';
const MENSAJE_POR_CODIGO: Record<string, string> = {
  LIMITE_PREGUNTAS_ALCANZADO: 'El assessment ya alcanzó la cantidad de preguntas definida.',
  ASIGNACION_DUPLICADA: 'El assessment ya está asignado a alguno de los candidatos seleccionados.',
  ASSESSMENT_INCOMPLETO: 'El assessment está incompleto y no puede asignarse.',
  ASSESSMENT_NO_ENCONTRADO: 'El assessment indicado no existe.',
  PREGUNTA_NO_ENCONTRADA: 'La pregunta indicada no existe.',
  CANDIDATO_NO_ENCONTRADO: 'Alguno de los candidatos seleccionados no existe.',
  IDENTIFICADOR_INVALIDO: 'El identificador indicado no es válido.',
  TIEMPO_AGOTADO: 'El tiempo del assessment terminó.',
  LENGUAJE_NO_PERMITIDO_EN_PREGUNTA: 'El lenguaje seleccionado no está permitido para esta pregunta.',
  CODIGO_VACIO: 'Debes escribir una solución antes de ejecutar o enviar.',
  CODIGO_DEMASIADO_LARGO: 'El código supera el tamaño máximo permitido de 100000 caracteres.',
  CUERPO_DEMASIADO_GRANDE: 'El código enviado es demasiado grande.',
  ASSESSMENT_FINALIZADO: 'El assessment ya finalizó y no puede resolverse. Consulta tus resultados.',
  ASSESSMENT_NO_INICIADO: 'El assessment aún no ha sido iniciado.',
  ASIGNACION_NO_ENCONTRADA: 'La asignación indicada no existe.',
  PREGUNTA_NO_ENCONTRADA_EN_ASIGNACION: 'La pregunta indicada no pertenece al assessment.',
  PREGUNTA_SIN_CASOS: 'La pregunta no tiene casos de prueba disponibles.',
  ENVIO_NO_ENCONTRADO: 'El envío indicado no existe.',
  ASSESSMENT_NO_FINALIZADO: 'Los resultados solo están disponibles cuando el assessment ha finalizado.',
  CONFIRMACION_REQUERIDA: 'Tienes preguntas sin responder. Confirma para finalizar; obtendrán puntaje cero.',
  PREGUNTA_INCOMPLETA: 'Alguna pregunta está incompleta.',
  CANTIDAD_PREGUNTAS_INCONSISTENTE: 'La cantidad de preguntas no coincide con las preguntas enviadas.',
  PLANTILLA_DEMASIADO_LARGA: 'Una plantilla de código supera el máximo de 20000 caracteres.',
  PLANTILLA_INVALIDA: 'Una plantilla de código no es válida.',
  GRABACION_NO_ACEPTADA: 'Debes aceptar el aviso de grabación para iniciar la evaluación.',
  URL_GRABACION_INVALIDA: 'El enlace de la grabación no es válido.',
  ERROR_INTERNO: MENSAJE_GENERICO,
  ASSESSMENT_CON_ENVIOS:
    'El assessment tiene envíos registrados: no puede modificarse ni eliminarse. Puedes desactivarlo para conservar los resultados.',
  ASSESSMENT_INACTIVO: 'El assessment está inactivo y no puede asignarse.',
  CASO_PRUEBA_NO_ENCONTRADO: 'El caso de prueba indicado no existe.',
  CANTIDAD_PREGUNTAS_INFERIOR_A_REGISTRADAS: 'La cantidad de preguntas no puede ser menor que las preguntas ya registradas.',
  CUENTA_INACTIVA: 'La cuenta está inactiva. Contacta al administrador.',
  ACCESO_DENEGADO: 'No tienes permiso para realizar esta acción.',
};

function esErrorApi(valor: unknown): valor is ApiError {
  if (typeof valor !== 'object' || valor === null) return false;
  const { codigo, mensaje } = valor as Record<string, unknown>;
  return typeof codigo === 'string' && typeof mensaje === 'string';
}

export function translateError(error: unknown): TranslatedError {
  if (!(error instanceof HttpErrorResponse)) {
    return { codigo: 'ERROR_INESPERADO', mensaje: MENSAJE_GENERICO, campos: {}, faltantes: [] };
  }
  if (error.status === 0) {
    return { codigo: 'SIN_CONEXION', mensaje: 'No fue posible conectar con el servidor.', campos: {}, faltantes: [] };
  }
  const cuerpo: unknown = error.error;
  if (!esErrorApi(cuerpo)) {
    return { codigo: 'ERROR_INESPERADO', mensaje: MENSAJE_GENERICO, campos: {}, faltantes: [] };
  }
  const campos: Record<string, string> = {};
  if (cuerpo.codigo === 'CAMPOS_OBLIGATORIOS') {
    for (const campo of cuerpo.campos ?? []) campos[campo] = 'Este campo es obligatorio.';
  } else if (cuerpo.codigo === 'VALORES_NUMERICOS_INVALIDOS') {
    for (const campo of cuerpo.campos ?? []) campos[campo] = MENSAJE_NUMERICO_POR_CAMPO[campo] ?? MENSAJE_NUMERICO_GENERAL;
  } else if (cuerpo.codigo in CAMPO_POR_CODIGO) {
    campos[CAMPO_POR_CODIGO[cuerpo.codigo]] = cuerpo.mensaje;
  } else if (cuerpo.codigo in MENSAJE_CAMPO_POR_CODIGO) {
    const [campo, mensaje] = MENSAJE_CAMPO_POR_CODIGO[cuerpo.codigo];
    campos[campo] = mensaje;
  }
  const mensaje = MENSAJE_POR_CODIGO[cuerpo.codigo] ?? cuerpo.mensaje;
  const traducido: TranslatedError = { codigo: cuerpo.codigo, mensaje, campos, faltantes: cuerpo.faltantes ?? [] };
  if (typeof cuerpo.preguntasSinResponder === 'number') traducido.preguntasSinResponder = cuerpo.preguntasSinResponder;
  return traducido;
}
