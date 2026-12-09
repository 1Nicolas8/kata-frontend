export type EstadoAsignacion = 'Pendiente' | 'En curso' | 'Finalizada';
export type EstadoPregunta = 'Sin responder' | 'Respondida';
export type EstadoCalificacion = 'Calificado' | 'Error de compilación' | 'Tiempo excedido' | 'Memoria excedida';

export interface Asignacion {
  id: string;
  nombre: string;
  descripcion: string;
  tiempoLimiteMin: number;
  cantidadPreguntas: number;
  estado: EstadoAsignacion;
}

export interface ListadoAsignaciones {
  asignaciones: Asignacion[];
  mensaje?: string;
}

export interface CasoVisible {
  entrada: string;
  salidaEsperada: string;
}

export interface Lenguaje {
  id: number;
  nombre: string;
  /** Plantilla inicial definida por el administrador; null si no definió una. */
  plantillaCodigo: string | null;
}

export interface PreguntaPresentada {
  id: string;
  orden: number;
  titulo: string;
  descripcion: string;
  puntaje: number;
  estado: EstadoPregunta;
  puntajeObtenido: number;
  casosVisibles: CasoVisible[];
  lenguajes: Lenguaje[];
}

export interface DetalleAsignacion {
  id: string;
  nombre: string;
  descripcion: string;
  tiempoLimiteMin: number;
  estado: EstadoAsignacion;
  fechaInicio: string;
  tiempoRestanteSegundos: number;
  puntajeAcumulado: number;
  /** Verdadero si el candidato aceptó el aviso de grabación al iniciar; permite reanudar la grabación al recargar. */
  grabacionAceptada: boolean;
  preguntas: PreguntaPresentada[];
}

export interface SolicitudCodigo {
  idLenguaje: number;
  codigo: string;
}

export interface CasoEjecutado {
  entrada: string;
  salidaEsperada: string;
  salidaObtenida: string;
  exitoso: boolean;
  error?: string;
}

export interface ResultadoEjecucion {
  compilacionExitosa: boolean;
  estado: EstadoCalificacion;
  mensajeError?: string;
  casos: CasoEjecutado[];
  /** Presente en las respuestas actuales; si faltara, la pantalla consulta el detalle como respaldo. */
  tiempoRestanteSegundos?: number;
}

export interface ResultadoEnvio {
  idEnvio: string;
  estado: EstadoCalificacion;
  mensajeError?: string;
  porcentajeCasosExitosos: number;
  puntaje: number;
  preguntaCorrecta: boolean;
  casosEjecutados: number;
  casosExitosos: number;
  casosFallidos: number;
  casosVisibles: CasoEjecutado[];
  casosOcultos: { total: number; exitosos: number };
  puntajeAcumulado: number;
  tiempoRestanteSegundos?: number;
}

export interface ResultadoFinalizacion {
  estado: 'Finalizada';
  fechaFin: string;
  preguntasSinResponder: number;
  puntajeAcumulado: number;
}

export interface ResultadoPregunta {
  id: string;
  orden: number;
  titulo: string;
  estado: EstadoPregunta;
  correcta: boolean;
  casosExitosos: number;
  casosTotales: number;
  porcentajeCasosExitosos: number;
  puntaje: number;
  puntajeObtenido: number;
}

export interface ResultadosAssessment {
  id: string;
  nombre: string;
  estado: 'Finalizada';
  fechaInicio: string;
  fechaFin: string;
  tiempoConsumidoSegundos: number;
  puntajeObtenido: number;
  puntajeMaximo: number;
  preguntasCorrectas: number;
  preguntasIncorrectas: number;
  preguntas: ResultadoPregunta[];
}

export interface ConfiguracionGrabacion {
  habilitada: boolean;
  host?: string;
  token?: string;
}
