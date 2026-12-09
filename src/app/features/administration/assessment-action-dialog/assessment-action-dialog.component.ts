import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { translateError } from '../../../core/error-translator';
import { AssessmentsService } from '../assessments.service';

export type AccionAssessment = 'eliminar' | 'desactivar' | 'reactivar';

export interface AssessmentGestionado {
  id: string;
  nombre: string;
  activo: boolean;
  tieneEnvios: boolean;
}

interface Textos {
  titulo: string;
  mensaje: string;
  confirmar: string;
}

/**
 * Diálogo de confirmación para eliminar, desactivar o reactivar un assessment. Si eliminar no es posible porque
 * tiene envíos (de entrada por `tieneEnvios` o por la respuesta 409 del servidor), ofrece desactivarlo en el mismo diálogo.
 */
@Component({
  selector: 'app-assessment-action-dialog',
  imports: [ConfirmDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-confirm-dialog
      [titulo]="textos().titulo"
      [mensaje]="textos().mensaje"
      [textoConfirmar]="textos().confirmar"
      [procesando]="procesando()"
      (confirmar)="confirmar()"
      (cancelar)="cancelado.emit()"
    />
  `,
})
export class AssessmentActionDialogComponent {
  private readonly servicio = inject(AssessmentsService);

  readonly accion = input.required<AccionAssessment>();
  readonly assessment = input.required<AssessmentGestionado>();
  readonly eliminado = output<void>();
  readonly estadoCambiado = output<boolean>();
  readonly cancelado = output<void>();
  readonly fallo = output<string>();

  protected readonly procesando = signal(false);
  /** Mensaje del servidor al intentar eliminar un assessment con envíos. */
  private readonly rechazoPorEnvios = signal<string | null>(null);

  private readonly ofreceDesactivar = computed(
    () => this.accion() === 'eliminar' && (this.assessment().tieneEnvios || this.rechazoPorEnvios() !== null),
  );

  protected readonly textos = computed<Textos>(() => {
    const { nombre } = this.assessment();
    if (this.ofreceDesactivar()) {
      return {
        titulo: 'No se puede eliminar el assessment',
        mensaje:
          this.rechazoPorEnvios() ??
          `«${nombre}» tiene envíos registrados y no puede eliminarse. Puedes desactivarlo para conservar los resultados.`,
        confirmar: 'Desactivar',
      };
    }
    switch (this.accion()) {
      case 'eliminar':
        return {
          titulo: 'Eliminar assessment',
          mensaje: `Se eliminará «${nombre}» junto con sus preguntas, casos de prueba y asignaciones. Esta acción no se puede deshacer.`,
          confirmar: 'Eliminar',
        };
      case 'desactivar':
        return {
          titulo: 'Desactivar assessment',
          mensaje: `«${nombre}» no se podrá asignar y los candidatos no lo verán mientras no lo hayan iniciado. Las asignaciones ya iniciadas siguen su curso y se conservan los resultados.`,
          confirmar: 'Desactivar',
        };
      case 'reactivar':
        return {
          titulo: 'Reactivar assessment',
          mensaje: `«${nombre}» volverá a poder asignarse y los candidatos lo verán de nuevo.`,
          confirmar: 'Reactivar',
        };
    }
  });

  protected confirmar(): void {
    const { id } = this.assessment();
    this.procesando.set(true);
    if (this.accion() === 'eliminar' && !this.ofreceDesactivar()) {
      this.servicio.eliminar(id).subscribe({
        next: () => this.eliminado.emit(),
        error: (e: unknown) => this.alFallar(e, true),
      });
      return;
    }
    const activar = this.accion() === 'reactivar';
    this.servicio.cambiarEstado(id, activar).subscribe({
      next: () => this.estadoCambiado.emit(activar),
      error: (e: unknown) => this.alFallar(e, false),
    });
  }

  private alFallar(error: unknown, alEliminar: boolean): void {
    const traducido = translateError(error);
    this.procesando.set(false);
    if (alEliminar && traducido.codigo === 'ASSESSMENT_CON_ENVIOS') this.rechazoPorEnvios.set(traducido.mensaje);
    else this.fallo.emit(traducido.mensaje);
  }
}
