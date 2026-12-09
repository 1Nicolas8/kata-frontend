export interface ApiError {
  codigo: string;
  mensaje: string;
  campos?: string[];
  faltantes?: string[];
  preguntasSinResponder?: number;
}
