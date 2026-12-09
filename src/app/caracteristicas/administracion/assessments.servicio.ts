import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import {
  AssessmentCreado,
  DetalleAssessment,
  ResumenAssessment,
  SolicitudAssessment,
  SolicitudCasoPrueba,
  SolicitudPregunta,
} from './modelos';

const URL = '/api/administracion/assessments';

@Injectable({ providedIn: 'root' })
export class AssessmentsServicio {
  private readonly http = inject(HttpClient);

  listar(): Observable<ResumenAssessment[]> {
    return this.http.get<{ assessments: ResumenAssessment[] }>(URL).pipe(map((r) => r.assessments));
  }

  crear(solicitud: SolicitudAssessment): Observable<AssessmentCreado> {
    return this.http.post<AssessmentCreado>(URL, solicitud);
  }

  obtener(id: string): Observable<DetalleAssessment> {
    return this.http.get<DetalleAssessment>(`${URL}/${id}`);
  }

  agregarPregunta(idAssessment: string, solicitud: SolicitudPregunta): Observable<unknown> {
    return this.http.post(`${URL}/${idAssessment}/preguntas`, solicitud);
  }

  agregarCasoPrueba(idPregunta: string, solicitud: SolicitudCasoPrueba): Observable<unknown> {
    return this.http.post(`/api/administracion/preguntas/${idPregunta}/casos-prueba`, solicitud);
  }

  asignar(idAssessment: string, idsCandidatos: string[]): Observable<unknown> {
    return this.http.post(`${URL}/${idAssessment}/asignaciones`, { idsCandidatos });
  }
}
