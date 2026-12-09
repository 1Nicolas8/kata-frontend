import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { SolicitudCaso, SolicitudDatosPregunta } from './models';

const URL_PREGUNTAS = '/api/administracion/preguntas';
const URL_CASOS = '/api/administracion/casos-prueba';

@Injectable({ providedIn: 'root' })
export class PreguntasService {
  private readonly http = inject(HttpClient);

  editar(idPregunta: string, datos: SolicitudDatosPregunta): Observable<unknown> {
    return this.http.put(`${URL_PREGUNTAS}/${idPregunta}`, datos);
  }

  eliminar(idPregunta: string): Observable<unknown> {
    return this.http.delete(`${URL_PREGUNTAS}/${idPregunta}`);
  }

  crearCaso(idPregunta: string, caso: SolicitudCaso): Observable<unknown> {
    return this.http.post(`${URL_PREGUNTAS}/${idPregunta}/casos-prueba`, caso);
  }

  editarCaso(idCaso: string, caso: SolicitudCaso): Observable<unknown> {
    return this.http.put(`${URL_CASOS}/${idCaso}`, caso);
  }

  eliminarCaso(idCaso: string): Observable<unknown> {
    return this.http.delete(`${URL_CASOS}/${idCaso}`);
  }
}
