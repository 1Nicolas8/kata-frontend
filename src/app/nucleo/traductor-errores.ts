import { HttpErrorResponse } from '@angular/common/http';
import { ErrorApi } from './error-api';

export interface ErrorTraducido {
  codigo: string;
  mensaje: string;
  campos: Record<string, string>;
}

const MENSAJE_GENERICO = 'Ocurrió un error inesperado.';
const CAMPO_POR_CODIGO: Record<string, string> = {
  CORREO_YA_REGISTRADO: 'correo',
  CORREO_INVALIDO: 'correo',
  CLAVE_INVALIDA: 'clave',
};

function esErrorApi(valor: unknown): valor is ErrorApi {
  if (typeof valor !== 'object' || valor === null) return false;
  const { codigo, mensaje } = valor as Record<string, unknown>;
  return typeof codigo === 'string' && typeof mensaje === 'string';
}

export function traducirError(error: unknown): ErrorTraducido {
  if (!(error instanceof HttpErrorResponse)) {
    return { codigo: 'ERROR_INESPERADO', mensaje: MENSAJE_GENERICO, campos: {} };
  }
  if (error.status === 0) {
    return { codigo: 'SIN_CONEXION', mensaje: 'No fue posible conectar con el servidor.', campos: {} };
  }
  const cuerpo: unknown = error.error;
  if (!esErrorApi(cuerpo)) {
    return { codigo: 'ERROR_INESPERADO', mensaje: MENSAJE_GENERICO, campos: {} };
  }
  const campos: Record<string, string> = {};
  if (cuerpo.codigo === 'CAMPOS_OBLIGATORIOS') {
    for (const campo of cuerpo.campos ?? []) campos[campo] = 'Este campo es obligatorio.';
  } else if (cuerpo.codigo in CAMPO_POR_CODIGO) {
    campos[CAMPO_POR_CODIGO[cuerpo.codigo]] = cuerpo.mensaje;
  }
  return { codigo: cuerpo.codigo, mensaje: cuerpo.mensaje, campos };
}
