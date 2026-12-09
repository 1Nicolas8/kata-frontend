import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ResumenAssessment } from './modelos';

@Injectable({ providedIn: 'root' })
export class AssessmentsServicio {
  private readonly http = inject(HttpClient);

  listar(): Observable<ResumenAssessment[]> {
    return this.http
      .get<{ assessments: ResumenAssessment[] }>('/api/administracion/assessments')
      .pipe(map((r) => r.assessments));
  }
}
