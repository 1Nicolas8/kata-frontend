import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { translateError } from '../../../core/error-translator';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { AccionAssessment, AssessmentActionDialogComponent } from '../assessment-action-dialog/assessment-action-dialog.component';
import { PreguntasService } from '../preguntas.service';
import { AssessmentsService } from '../assessments.service';
import { CandidatosService } from '../candidatos.service';
import { PreguntasListComponent } from '../preguntas-list/preguntas-list.component';
import { Candidato, DetalleAssessment, Pregunta } from '../models';
import { MAXIMO_PREGUNTAS } from '../assessment-wizard/draft';
import { CandidatosSelectorComponent } from '../candidatos-selector/candidatos-selector.component';

interface EstadoAsignacion {
  enviando: boolean;
  aviso: string | null;
  exito: string | null;
  faltantes: string[];
}

const ESTADO_INICIAL: EstadoAsignacion = { enviando: false, aviso: null, exito: null, faltantes: [] };

@Component({
  selector: 'app-assessment-detail-page',
  imports: [
    RouterLink,
    AlertMessageComponent,
    ConfirmDialogComponent,
    AssessmentActionDialogComponent,
    PreguntasListComponent,
    CandidatosSelectorComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './assessment-detail-page.component.html',
  styleUrl: './assessment-detail-page.component.css',
})
export class AssessmentDetailPageComponent {
  private readonly assessments = inject(AssessmentsService);
  private readonly preguntas = inject(PreguntasService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly ruta = inject(ActivatedRoute).snapshot;
  private readonly id = this.ruta.paramMap.get('id') ?? '';
  private pendienteDeFoco = this.ruta.fragment === 'asignacion';

  protected readonly maximoPreguntas = MAXIMO_PREGUNTAS;
  protected readonly detalle = signal<DetalleAssessment | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly candidatos = signal<Candidato[]>([]);
  protected readonly errorCandidatos = signal<string | null>(null);
  protected readonly asignacion = signal<EstadoAsignacion>(ESTADO_INICIAL);
  protected readonly accionPendiente = signal<AccionAssessment | null>(null);
  protected readonly preguntaPendiente = signal<Pregunta | null>(null);
  protected readonly eliminandoPregunta = signal(false);
  protected readonly errorGestion = signal<string | null>(null);
  protected readonly exito = signal<string | null>((history.state as { exito?: string } | null)?.exito ?? null);

  private readonly selector = viewChild(CandidatosSelectorComponent);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panelAsignacion');

  constructor() {
    this.cargar();
    inject(CandidatosService)
      .listar()
      .subscribe({
        next: (lista) => this.candidatos.set(lista),
        error: () => this.errorCandidatos.set('No fue posible cargar los candidatos.'),
      });
  }

  protected asignar(ids: string[]): void {
    this.asignacion.set({ ...ESTADO_INICIAL, enviando: true });
    this.assessments.asignar(this.id, ids).subscribe({
      next: () => {
        this.asignacion.set({
          ...ESTADO_INICIAL,
          exito: 'Assessment asignado. Queda en estado Pendiente para los candidatos seleccionados.',
        });
        this.selector()?.reiniciar();
        this.cargar();
      },
      error: (e: unknown) => {
        const traducido = translateError(e);
        this.asignacion.set({ ...ESTADO_INICIAL, aviso: traducido.mensaje, faltantes: traducido.faltantes });
      },
    });
  }

  protected pedir(accion: AccionAssessment): void {
    this.errorGestion.set(null);
    this.accionPendiente.set(accion);
  }

  protected alEliminar(): void {
    this.accionPendiente.set(null);
    void this.router.navigate(['/administracion/assessments']);
  }

  protected alCambiarEstado(): void {
    this.accionPendiente.set(null);
    this.cargar();
  }

  protected alFallar(mensaje: string): void {
    this.accionPendiente.set(null);
    this.errorGestion.set(mensaje);
  }

  protected editarPregunta(pregunta: Pregunta): void {
    void this.router.navigate(['/administracion/assessments', this.id, 'editar'], {
      queryParams: { paso: 'preguntas', pregunta: pregunta.id },
    });
  }

  protected confirmarEliminarPregunta(pregunta: Pregunta): void {
    this.eliminandoPregunta.set(true);
    this.preguntas.eliminar(pregunta.id).subscribe({
      next: () => {
        this.cerrarDialogoPregunta();
        this.cargar();
      },
      error: (e: unknown) => {
        this.errorGestion.set(translateError(e).mensaje);
        this.cerrarDialogoPregunta();
      },
    });
  }

  private cerrarDialogoPregunta(): void {
    this.eliminandoPregunta.set(false);
    this.preguntaPendiente.set(null);
  }

  private cargar(): void {
    this.assessments.obtener(this.id).subscribe({
      next: (detalle) => {
        this.detalle.set(detalle);
        this.cargando.set(false);
        this.enfocarPanelSiCorresponde();
      },
      error: (e: unknown) => {
        this.error.set(translateError(e).mensaje);
        this.cargando.set(false);
      },
    });
  }

  /** Quien llega desde «Asignar» (fragmento #asignacion) aterriza directamente en el panel de asignación. */
  private enfocarPanelSiCorresponde(): void {
    if (!this.pendienteDeFoco) return;
    this.pendienteDeFoco = false;
    afterNextRender(
      () => {
        const panel = this.panel()?.nativeElement;
        panel?.focus();
        panel?.scrollIntoView?.({ block: 'start' });
      },
      { injector: this.injector },
    );
  }
}
