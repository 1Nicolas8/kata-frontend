import { ChangeDetectionStrategy, Component, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Aviso } from '../../../compartido/aviso/aviso';
import { traducirError } from '../../../nucleo/traductor-errores';
import { AssessmentsServicio } from '../assessments.servicio';
import { CandidatosServicio } from '../candidatos.servicio';
import { FormularioCasoPrueba } from '../formulario-caso-prueba/formulario-caso-prueba';
import { FormularioPregunta } from '../formulario-pregunta/formulario-pregunta';
import { ListaPreguntas } from '../lista-preguntas/lista-preguntas';
import { Candidato, DetalleAssessment, SolicitudCasoPrueba, SolicitudPregunta } from '../modelos';
import { SelectorCandidatos } from '../selector-candidatos/selector-candidatos';

interface EstadoEnvio {
  enviando: boolean;
  errores: Record<string, string>;
  aviso: string | null;
  exito: string | null;
  faltantes: string[];
}

const ESTADO_INICIAL: EstadoEnvio = { enviando: false, errores: {}, aviso: null, exito: null, faltantes: [] };

@Component({
  selector: 'app-pagina-detalle-assessment',
  imports: [RouterLink, Aviso, FormularioCasoPrueba, FormularioPregunta, ListaPreguntas, SelectorCandidatos],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pagina-detalle-assessment.html',
  styleUrl: './pagina-detalle-assessment.css',
})
export class PaginaDetalleAssessment {
  private readonly assessments = inject(AssessmentsServicio);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  protected readonly detalle = signal<DetalleAssessment | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly candidatos = signal<Candidato[]>([]);
  protected readonly errorCandidatos = signal<string | null>(null);

  protected readonly pregunta = signal<EstadoEnvio>(ESTADO_INICIAL);
  protected readonly caso = signal<EstadoEnvio>(ESTADO_INICIAL);
  protected readonly asignacion = signal<EstadoEnvio>(ESTADO_INICIAL);
  protected readonly idPreguntaActiva = signal<string | null>(null);
  protected readonly tituloPreguntaActiva = computed(() => {
    const pregunta = this.detalle()?.preguntas.find((p) => p.id === this.idPreguntaActiva());
    return pregunta ? `Pregunta ${pregunta.orden}` : '';
  });

  private readonly formularioPregunta = viewChild(FormularioPregunta);
  private readonly formularioCaso = viewChild(FormularioCasoPrueba);
  private readonly selector = viewChild(SelectorCandidatos);

  constructor() {
    this.cargar();
    inject(CandidatosServicio)
      .listar()
      .subscribe({
        next: (lista) => this.candidatos.set(lista),
        error: () => this.errorCandidatos.set('No fue posible cargar los candidatos.'),
      });
  }

  protected abrirFormularioCaso(idPregunta: string): void {
    this.caso.set(ESTADO_INICIAL);
    this.idPreguntaActiva.set(idPregunta);
  }

  protected cerrarFormularioCaso(): void {
    this.idPreguntaActiva.set(null);
  }

  protected agregarPregunta(solicitud: SolicitudPregunta): void {
    this.enviar(this.pregunta, this.assessments.agregarPregunta(this.id, solicitud), 'Pregunta agregada.', () =>
      this.formularioPregunta()?.reiniciar(),
    );
  }

  protected agregarCaso(solicitud: SolicitudCasoPrueba): void {
    const idPregunta = this.idPreguntaActiva();
    if (idPregunta === null) return;
    this.enviar(this.caso, this.assessments.agregarCasoPrueba(idPregunta, solicitud), 'Caso de prueba agregado.', () =>
      this.formularioCaso()?.reiniciar(),
    );
  }

  protected asignar(ids: string[]): void {
    this.enviar(
      this.asignacion,
      this.assessments.asignar(this.id, ids),
      'Assessment asignado. Queda en estado Pendiente para los candidatos seleccionados.',
      () => this.selector()?.reiniciar(),
    );
  }

  private enviar(
    estado: ReturnType<typeof signal<EstadoEnvio>>,
    peticion: ReturnType<AssessmentsServicio['agregarPregunta']>,
    exito: string,
    alExito: () => void,
  ): void {
    estado.set({ ...ESTADO_INICIAL, enviando: true });
    peticion.subscribe({
      next: () => {
        estado.set({ ...ESTADO_INICIAL, exito });
        alExito();
        this.cargar();
      },
      error: (e: unknown) => {
        const traducido = traducirError(e);
        const sinCampos = Object.keys(traducido.campos).length === 0;
        estado.set({
          ...ESTADO_INICIAL,
          errores: traducido.campos,
          aviso: sinCampos ? traducido.mensaje : null,
          faltantes: traducido.faltantes,
        });
      },
    });
  }

  private cargar(): void {
    this.assessments.obtener(this.id).subscribe({
      next: (detalle) => {
        this.detalle.set(detalle);
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.error.set(traducirError(e).mensaje);
        this.cargando.set(false);
      },
    });
  }
}
