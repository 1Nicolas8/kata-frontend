import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  DetalleAsignacion,
  ListadoAsignaciones,
  ResultadoEjecucion,
  ResultadoEnvio,
  SolicitudCodigo,
} from './modelos';

const URL = '/api/presentacion/asignaciones';

@Injectable({ providedIn: 'root' })
export class PresentacionServicio {
  private readonly http = inject(HttpClient);
  private avisoPendiente: string | null = null;

  listar(): Observable<ListadoAsignaciones> {
    return this.http.get<ListadoAsignaciones>(URL);
  }

  iniciar(idAsignacion: string): Observable<DetalleAsignacion> {
    return this.http.post<DetalleAsignacion>(`${URL}/${idAsignacion}/iniciar`, null);
  }

  obtenerDetalle(idAsignacion: string): Observable<DetalleAsignacion> {
    return this.http.get<DetalleAsignacion>(`${URL}/${idAsignacion}`);
  }

  ejecutar(idAsignacion: string, idPregunta: string, solicitud: SolicitudCodigo): Observable<ResultadoEjecucion> {
    return this.http.post<ResultadoEjecucion>(`${URL}/${idAsignacion}/preguntas/${idPregunta}/ejecutar`, solicitud);
  }

  enviar(idAsignacion: string, idPregunta: string, solicitud: SolicitudCodigo): Observable<ResultadoEnvio> {
    return this.http.post<ResultadoEnvio>(`${URL}/${idAsignacion}/preguntas/${idPregunta}/enviar`, solicitud);
  }

  /** Deja un mensaje para que el listado lo muestre al volver a él (por ejemplo, tiempo agotado). */
  publicarAviso(mensaje: string): void {
    this.avisoPendiente = mensaje;
  }

  tomarAviso(): string | null {
    const aviso = this.avisoPendiente;
    this.avisoPendiente = null;
    return aviso;
  }
}
