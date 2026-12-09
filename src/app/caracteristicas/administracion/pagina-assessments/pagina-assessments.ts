import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Aviso } from '../../../compartido/aviso/aviso';
import { Icono } from '../../../compartido/icono/icono';
import { traducirError } from '../../../nucleo/traductor-errores';
import { AssessmentsServicio } from '../assessments.servicio';
import { ResumenAssessment } from '../modelos';
import { TablaAssessments } from '../tabla-assessments/tabla-assessments';

@Component({
  selector: 'app-pagina-assessments',
  imports: [RouterLink, Aviso, Icono, TablaAssessments],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h1>Assessments</h1>
      <a class="crear" routerLink="/administracion/assessments/nuevo"><app-icono nombre="mas" />Crear assessment</a>
    </header>
    @if (cargando()) {
      <p role="status" class="tenue">Cargando…</p>
    }
    <app-aviso [mensaje]="error()" />
    @if (assessments(); as lista) {
      @if (lista.length > 0) {
        <app-tabla-assessments [assessments]="lista" />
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
    h1 { font-size: 1.75rem; }
    .crear {
      display: inline-flex; align-items: center; gap: var(--espacio-3); min-height: 52px; padding: 0 var(--espacio-6); font-size: 1.05rem;
      border: 1.5px solid var(--color-marino-800); border-radius: var(--radio-md); background: var(--color-marino-800);
      color: #fff; font-weight: 600; text-decoration: none;
    }
    .tenue, .vacio { color: var(--color-texto-suave); }
    .vacio { display: grid; gap: var(--espacio-3); padding: var(--espacio-6); text-align: center; background: var(--color-superficie); border-radius: var(--radio-lg); }
    .vacio a { color: var(--color-marino-800); font-weight: 600; }
  `,
})
export class PaginaAssessments {
  protected readonly assessments = signal<ResumenAssessment[] | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() {
    inject(AssessmentsServicio)
      .listar()
      .subscribe({
        next: (lista) => {
          this.assessments.set(lista);
          this.cargando.set(false);
        },
        error: (e: unknown) => {
          this.error.set(traducirError(e).mensaje);
          this.cargando.set(false);
        },
      });
  }
}
