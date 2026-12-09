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
