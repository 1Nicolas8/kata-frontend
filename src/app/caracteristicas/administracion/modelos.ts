export interface Candidato {
  id: string;
  nombre: string;
  correo: string;
  activo: boolean;
  fechaCreacion: string;
}

export interface SolicitudNuevoCandidato {
  nombre: string;
  correo: string;
  clave: string;
}

export interface CandidatoCreado {
  id: string;
  nombre: string;
  correo: string;
  rol: number;
}

export interface ResumenAssessment {
  id: string;
  nombre: string;
  descripcion: string;
  tiempoLimiteMin: number;
  cantidadPreguntas: number;
  preguntasRegistradas: number;
  activo: boolean;
}

export interface SolicitudAssessment {
  nombre: string;
  descripcion: string;
  tiempoLimiteMin: number;
  cantidadPreguntas: number;
}

export interface AssessmentCreado extends SolicitudAssessment {
  id: string;
  activo: boolean;
}

export interface CasoPrueba {
  id: string;
  orden: number;
  entrada: string;
  salidaEsperada: string;
  esOculto: boolean;
}

export interface Pregunta {
  id: string;
  orden: number;
  titulo: string;
  descripcion: string;
  puntaje: number;
  lenguajes: number[];
  casos: CasoPrueba[];
}

export interface DetalleAssessment extends AssessmentCreado {
  preguntas: Pregunta[];
  asignados: string[];
  faltantes: string[];
}

export interface SolicitudPregunta {
  titulo: string;
  descripcion: string;
  puntaje: number;
  lenguajes: number[];
}

export interface SolicitudCasoPrueba {
  entrada: string;
  salidaEsperada: string;
  esOculto: boolean;
}

/** Catálogo de lenguajes del backend (calificacion/dominio/catalogos.ts). */
export const LENGUAJES: readonly { id: number; nombre: string }[] = [
  { id: 1, nombre: 'Java' },
  { id: 2, nombre: 'JavaScript' },
  { id: 3, nombre: 'Python' },
];
