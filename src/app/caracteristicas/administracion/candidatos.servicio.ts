import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Candidato, CandidatoCreado, SolicitudNuevoCandidato } from './modelos';

const URL = '/api/administracion/candidatos';

@Injectable({ providedIn: 'root' })
export class CandidatosServicio {
  private readonly http = inject(HttpClient);

  listar(): Observable<Candidato[]> {
    return this.http.get<{ candidatos: Candidato[] }>(URL).pipe(map((r) => r.candidatos));
  }

  crear(solicitud: SolicitudNuevoCandidato): Observable<CandidatoCreado> {
    return this.http.post<CandidatoCreado>(URL, solicitud);
  }
}
