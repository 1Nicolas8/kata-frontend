import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../shared/icon/icon.component';
import { CounterCardComponent } from '../../../shared/counter-card/counter-card.component';
import { primerNombre, saludoSegunHora } from '../../../shared/utils/text';
import { SessionService } from '../../../core/session.service';
import { AssessmentsService } from '../assessments.service';
import { CandidatosService } from '../candidatos.service';

type Estado = 'cargando' | 'listo' | 'error';

@Component({
  selector: 'app-administration-home-page',
  imports: [RouterLink, IconComponent, CounterCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './administration-home-page.component.html',
  styleUrl: './administration-home-page.component.css',
})
export class AdministrationHomePageComponent {
  protected readonly saludo = `${saludoSegunHora(new Date().getHours())}, ${primerNombre(
    inject(SessionService).usuario()?.nombre ?? '',
  )}`;

  protected readonly estadoAssessments = signal<Estado>('cargando');
  protected readonly totalAssessments = signal<number | null>(null);
  protected readonly estadoCandidatos = signal<Estado>('cargando');
  protected readonly totalCandidatos = signal<number | null>(null);

  constructor() {
    inject(AssessmentsService)
      .listar()
      .subscribe({
        next: (lista) => {
          this.totalAssessments.set(lista.length);
          this.estadoAssessments.set('listo');
        },
        error: () => this.estadoAssessments.set('error'),
      });
    inject(CandidatosService)
      .listar()
      .subscribe({
        next: (lista) => {
          this.totalCandidatos.set(lista.length);
          this.estadoCandidatos.set('listo');
        },
        error: () => this.estadoCandidatos.set('error'),
      });
  }
}
