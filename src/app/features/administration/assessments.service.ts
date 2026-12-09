import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import {
  AssessmentCreado,
  DetalleAssessment,
  ResumenAssessment,
  SolicitudAssessment,
  SolicitudEdicionAssessmentCompleto,
} from './models';

const URL = '/api/administracion/assessments';

@Injectable({ providedIn: 'root' })
export class AssessmentsService {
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

  asignar(idAssessment: string, idsCandidatos: string[]): Observable<unknown> {
    return this.http.post(`${URL}/${idAssessment}/asignaciones`, { idsCandidatos });
  }

  editarCompleto(id: string, solicitud: SolicitudEdicionAssessmentCompleto): Observable<DetalleAssessment> {
    return this.http.put<DetalleAssessment>(`${URL}/${id}/completo`, solicitud);
  }

  eliminar(id: string): Observable<unknown> {
    return this.http.delete(`${URL}/${id}`);
  }

  cambiarEstado(id: string, activo: boolean): Observable<unknown> {
    return this.http.patch(`${URL}/${id}/estado`, { activo });
  }
}
