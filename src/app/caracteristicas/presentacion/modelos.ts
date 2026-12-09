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
}
