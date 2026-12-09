export interface Candidato {
  id: string;
  nombre: string;
  correo: string;
  activo: boolean;
  fechaCreacion: string;
  cantidadAssessmentsAsignados: number;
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
  tieneEnvios: boolean;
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

export interface CandidatoEstado {
  id: string;
  nombre: string;
  correo: string;
  activo: boolean;
}

export interface SolicitudCasoEditable extends SolicitudCaso {
  id?: string;
}

export interface SolicitudPreguntaEditable extends Omit<SolicitudPregunta, 'casos'> {
  id?: string;
  casos: SolicitudCasoEditable[];
}

/** Estado final del assessment; sin `preguntas` solo se actualizan los datos generales. */
export interface SolicitudEdicionAssessmentCompleto {
  nombre: string;
  descripcion: string;
  tiempoLimiteMin: number;
  preguntas?: SolicitudPreguntaEditable[];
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
  nombre: string;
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
  tieneEnvios: boolean;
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

export type EstadoAsignacionResultado = 'En curso' | 'Finalizada';

export interface LenguajeEnvio {
  id: number;
  nombre: string;
}

/** Aceptación del aviso de grabación y enlace de la grabación de la sesión; ambos nulos si no existen. */
export interface GrabacionResultado {
  aceptadaEn: string | null;
  url: string | null;
}

export interface ResumenResultado {
  idAsignacion: string;
  candidato: { id: string; nombre: string; correo: string };
  assessment: { id: string; nombre: string };
  estado: EstadoAsignacionResultado;
  puntajeObtenido: number;
  puntajeMaximo: number;
  tiempoConsumidoSegundos: number;
  fechaFin: string | null;
  grabacion: GrabacionResultado;
}

export interface PreguntaResultado {
  id: string;
  titulo: string;
  orden: number;
  puntajeMaximo: number;
  lenguaje: LenguajeEnvio | null;
  casosExitosos: number;
  casosTotales: number;
  puntajeObtenido: number;
  cantidadEnvios: number;
  sinEnvios: boolean;
}

export interface DetalleResultado extends ResumenResultado {
  preguntas: PreguntaResultado[];
}

export interface ResumenEnvio {
  id: string;
  fechaEnvio: string;
  lenguaje: LenguajeEnvio;
  estado: string;
  casosExitosos: number;
  casosTotales: number;
  puntajeObtenido: number;
  esCalificado: boolean;
}

export interface CasoEnvio {
  entrada: string | null;
  salidaEsperada: string;
  salidaObtenida: string | null;
  exitoso: boolean;
  error: string | null;
  tiempoMs: number | null;
  esOculto: boolean;
}

export interface DetalleEnvio {
  id: string;
  idAsignacion: string;
  idPregunta: string;
  codigoFuente: string;
  lenguaje: LenguajeEnvio;
  fechaEnvio: string;
  estado: string;
  salidaCompilacion: string | null;
  casosExitosos: number;
  casosTotales: number;
  puntajeObtenido: number;
  casos: CasoEnvio[];
}
