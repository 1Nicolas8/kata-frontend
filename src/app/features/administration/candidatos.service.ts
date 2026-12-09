import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Candidato, CandidatoCreado, CandidatoEstado, SolicitudNuevoCandidato } from './models';

const URL = '/api/administracion/candidatos';

@Injectable({ providedIn: 'root' })
export class CandidatosService {
  private readonly http = inject(HttpClient);

  listar(busqueda = ''): Observable<Candidato[]> {
    const termino = busqueda.trim();
    const params = termino === '' ? new HttpParams() : new HttpParams().set('busqueda', termino);
    return this.http.get<{ candidatos: Candidato[] }>(URL, { params }).pipe(map((r) => r.candidatos));
  }

  cambiarEstado(id: string, activo: boolean): Observable<CandidatoEstado> {
    return this.http.patch<CandidatoEstado>(`${URL}/${id}/estado`, { activo });
  }

  crear(solicitud: SolicitudNuevoCandidato): Observable<CandidatoCreado> {
    return this.http.post<CandidatoCreado>(URL, solicitud);
  }
}
