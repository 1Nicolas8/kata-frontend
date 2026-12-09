import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Aviso } from '../../../compartido/aviso/aviso';
import { traducirError } from '../../../nucleo/traductor-errores';
import { AssessmentsServicio } from '../assessments.servicio';
import { CandidatosServicio } from '../candidatos.servicio';
import { ListaPreguntas } from '../lista-preguntas/lista-preguntas';
import { Candidato, DetalleAssessment } from '../modelos';
import { SelectorCandidatos } from '../selector-candidatos/selector-candidatos';

interface EstadoAsignacion {
  enviando: boolean;
  aviso: string | null;
  exito: string | null;
  faltantes: string[];
}

const ESTADO_INICIAL: EstadoAsignacion = { enviando: false, aviso: null, exito: null, faltantes: [] };

@Component({
  selector: 'app-pagina-detalle-assessment',
  imports: [RouterLink, Aviso, ListaPreguntas, SelectorCandidatos],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pagina-detalle-assessment.html',
  styleUrl: './pagina-detalle-assessment.css',
})
export class PaginaDetalleAssessment {
  private readonly assessments = inject(AssessmentsServicio);
  private readonly injector = inject(Injector);
  private readonly ruta = inject(ActivatedRoute).snapshot;
  private readonly id = this.ruta.paramMap.get('id') ?? '';
  private pendienteDeFoco = this.ruta.fragment === 'asignacion';

  protected readonly detalle = signal<DetalleAssessment | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly candidatos = signal<Candidato[]>([]);
  protected readonly errorCandidatos = signal<string | null>(null);
  protected readonly asignacion = signal<EstadoAsignacion>(ESTADO_INICIAL);

  private readonly selector = viewChild(SelectorCandidatos);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panelAsignacion');

  constructor() {
    this.cargar();
    inject(CandidatosServicio)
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
        const traducido = traducirError(e);
        this.asignacion.set({ ...ESTADO_INICIAL, aviso: traducido.mensaje, faltantes: traducido.faltantes });
      },
    });
  }

  private cargar(): void {
    this.assessments.obtener(this.id).subscribe({
      next: (detalle) => {
        this.detalle.set(detalle);
        this.cargando.set(false);
        this.enfocarPanelSiCorresponde();
      },
      error: (e: unknown) => {
        this.error.set(traducirError(e).mensaje);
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
