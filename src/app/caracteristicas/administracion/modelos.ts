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

export interface SolicitudCaso {
  entrada?: string;
  salidaEsperada: string;
  esOculto: boolean;
}

export interface SolicitudLenguaje {
  id: number;
  plantillaCodigo?: string;
}

export interface SolicitudPregunta {
  titulo: string;
  descripcion: string;
  puntaje: number;
  lenguajes: SolicitudLenguaje[];
  casos: SolicitudCaso[];
}

export interface SolicitudAssessment {
  nombre: string;
  descripcion: string;
  tiempoLimiteMin: number;
  preguntas: SolicitudPregunta[];
}

export interface AssessmentCreado {
  id: string;
  nombre: string;
  descripcion: string;
  tiempoLimiteMin: number;
  cantidadPreguntas: number;
  activo: boolean;
  preguntas: { id: string; orden: number }[];
}

export interface CasoPrueba {
  id: string;
  orden: number;
  entrada: string;
  salidaEsperada: string;
  esOculto: boolean;
}

export interface LenguajePregunta {
  id: number;
  plantillaCodigo: string | null;
}

export interface Pregunta {
  id: string;
  orden: number;
  titulo: string;
  descripcion: string;
  puntaje: number;
  lenguajes: LenguajePregunta[];
  casos: CasoPrueba[];
}

export interface DetalleAssessment {
  id: string;
  nombre: string;
  descripcion: string;
  tiempoLimiteMin: number;
  cantidadPreguntas: number;
  activo: boolean;
  preguntas: Pregunta[];
  asignados: string[];
  faltantes: string[];
}

/** Catálogo de lenguajes del backend (calificacion/dominio/catalogos.ts). */
export const LENGUAJES: readonly { id: number; nombre: string }[] = [
  { id: 1, nombre: 'Java' },
  { id: 2, nombre: 'JavaScript' },
  { id: 3, nombre: 'Python' },
];

export function nombreLenguaje(id: number): string {
  return LENGUAJES.find((l) => l.id === id)?.nombre ?? `Lenguaje ${id}`;
}
