import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { IconComponent } from '../../../shared/icon/icon.component';
import { translateError } from '../../../core/error-translator';
import { AssessmentsService } from '../assessments.service';
import { ResumenAssessment } from '../models';
import { AccionAssessment, AssessmentActionDialogComponent } from '../assessment-action-dialog/assessment-action-dialog.component';
import { AssessmentsTableComponent } from '../assessments-table/assessments-table.component';

interface Pedido {
  accion: AccionAssessment;
  assessment: ResumenAssessment;
}

@Component({
  selector: 'app-assessments-page',
  imports: [RouterLink, AlertMessageComponent, IconComponent, AssessmentsTableComponent, AssessmentActionDialogComponent],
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
    <app-alert-message [mensaje]="exito()" tipo="info" />
    @if (assessments(); as lista) {
      @if (lista.length > 0) {
        <app-assessments-table
          [assessments]="lista"
          (ver)="irA($event)"
          (asignar)="irA($event, 'asignacion')"
          (editar)="irA($event, undefined, 'editar')"
          (cambiarEstado)="pedir($event.activo ? 'desactivar' : 'reactivar', $event)"
          (eliminar)="pedir('eliminar', $event)"
        />
      } @else {
        <p class="vacio">
          Aún no hay assessments creados.
          <a routerLink="/administracion/assessments/nuevo">Crear el primer assessment</a>
        </p>
      }
    }
    @if (pendiente(); as pedido) {
      <app-assessment-action-dialog
        [accion]="pedido.accion"
        [assessment]="pedido.assessment"
        (eliminado)="alEliminar(pedido.assessment)"
        (estadoCambiado)="alCambiarEstado(pedido.assessment, $event)"
        (cancelado)="pendiente.set(null)"
        (fallo)="alFallar($event)"
      />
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
  private readonly router = inject(Router);
  protected readonly assessments = signal<ResumenAssessment[] | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly exito = signal<string | null>(null);
  protected readonly pendiente = signal<Pedido | null>(null);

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

  protected irA(assessment: ResumenAssessment, fragment?: string, sufijo?: string): void {
    const ruta = ['/administracion/assessments', assessment.id, ...(sufijo === undefined ? [] : [sufijo])];
    if (fragment === undefined) void this.router.navigate(ruta);
    else void this.router.navigate(ruta, { fragment });
  }

  protected pedir(accion: AccionAssessment, assessment: ResumenAssessment): void {
    this.error.set(null);
    this.exito.set(null);
    this.pendiente.set({ accion, assessment });
  }

  protected alEliminar(assessment: ResumenAssessment): void {
    this.assessments.update((lista) => (lista ?? []).filter((a) => a.id !== assessment.id));
    this.exito.set('Assessment eliminado.');
    this.pendiente.set(null);
  }

  protected alCambiarEstado(assessment: ResumenAssessment, activo: boolean): void {
    this.assessments.update((lista) => (lista ?? []).map((a) => (a.id === assessment.id ? { ...a, activo } : a)));
    this.exito.set(activo ? 'Assessment reactivado.' : 'Assessment desactivado.');
    this.pendiente.set(null);
  }

  protected alFallar(mensaje: string): void {
    this.error.set(mensaje);
    this.pendiente.set(null);
  }
}
