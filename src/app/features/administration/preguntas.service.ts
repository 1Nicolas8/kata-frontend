import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

const URL_PREGUNTAS = '/api/administracion/preguntas';

@Injectable({ providedIn: 'root' })
export class PreguntasService {
  private readonly http = inject(HttpClient);

  eliminar(idPregunta: string): Observable<unknown> {
    return this.http.delete(`${URL_PREGUNTAS}/${idPregunta}`);
  }
}
