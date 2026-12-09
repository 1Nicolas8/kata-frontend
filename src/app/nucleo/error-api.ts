export interface ErrorApi {
  codigo: string;
  mensaje: string;
  campos?: string[];
  faltantes?: string[];
  preguntasSinResponder?: number;
}
