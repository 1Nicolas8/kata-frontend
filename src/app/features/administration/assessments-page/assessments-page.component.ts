import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { IconComponent } from '../../../shared/icon/icon.component';
import { translateError } from '../../../core/error-translator';
import { AssessmentsService } from '../assessments.service';
import { ResumenAssessment } from '../models';
import { AssessmentsTableComponent } from '../assessments-table/assessments-table.component';

@Component({
  selector: 'app-assessments-page',
  imports: [RouterLink, AlertMessageComponent, IconComponent, AssessmentsTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h1>Assessments</h1>
      <a class="crear" routerLink="/administracion/assessments/nuevo"><app-icon nombre="mas" />Crear assessment</a>
    </header>
    @if (cargando()) {
      <p role="status" class="tenue">Cargando…</p>
    }
    <app-alert-message [mensaje]="error()" />
    @if (assessments(); as lista) {
      @if (lista.length > 0) {
        <app-assessments-table [assessments]="lista" />
      } @else {
        <p class="vacio">
          Aún no hay assessments creados.
          <a routerLink="/administracion/assessments/nuevo">Crear el primer assessment</a>
        </p>
      }
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-5); align-content: start; }
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--espacio-4); }
    .crear {
      display: inline-flex; align-items: center; gap: var(--espacio-3); min-height: var(--alto-control); padding: 0 var(--espacio-5);
      border: 1.5px solid var(--color-marino-800); border-radius: var(--radio-md); background: var(--color-marino-800);
      color: #fff; font-weight: 600; text-decoration: none;
    }
    .tenue, .vacio { color: var(--color-texto-suave); }
    .vacio { display: grid; gap: var(--espacio-3); padding: var(--espacio-6); text-align: center; background: var(--color-superficie); border-radius: var(--radio-lg); }
    .vacio a { color: var(--color-marino-800); font-weight: 600; }
  `,
})
export class AssessmentsPageComponent {
  protected readonly assessments = signal<ResumenAssessment[] | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() {
    inject(AssessmentsService)
      .listar()
      .subscribe({
        next: (lista) => {
          this.assessments.set(lista);
          this.cargando.set(false);
        },
        error: (e: unknown) => {
          this.error.set(translateError(e).mensaje);
          this.cargando.set(false);
        },
      });
  }
}
