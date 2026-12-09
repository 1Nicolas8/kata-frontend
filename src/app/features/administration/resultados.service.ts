import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { DetalleEnvio, DetalleResultado, ResumenEnvio, ResumenResultado } from './models';

const URL = '/api/administracion';

export interface FiltrosResultados {
  idAssessment?: string;
  idCandidato?: string;
}

@Injectable({ providedIn: 'root' })
export class ResultadosService {
  private readonly http = inject(HttpClient);

  listar(filtros: FiltrosResultados): Observable<ResumenResultado[]> {
    let params = new HttpParams();
    if (filtros.idAssessment) params = params.set('idAssessment', filtros.idAssessment);
    if (filtros.idCandidato) params = params.set('idCandidato', filtros.idCandidato);
    return this.http.get<{ resultados: ResumenResultado[] }>(`${URL}/resultados`, { params }).pipe(map((r) => r.resultados));
  }

  obtener(idAsignacion: string): Observable<DetalleResultado> {
    return this.http.get<DetalleResultado>(`${URL}/resultados/${idAsignacion}`);
  }

  listarEnvios(idAsignacion: string, idPregunta: string): Observable<ResumenEnvio[]> {
    return this.http
      .get<{ envios: ResumenEnvio[] }>(`${URL}/resultados/${idAsignacion}/preguntas/${idPregunta}/envios`)
      .pipe(map((r) => r.envios));
  }

  obtenerEnvio(idEnvio: string): Observable<DetalleEnvio> {
    return this.http.get<DetalleEnvio>(`${URL}/envios/${idEnvio}`);
  }
}
