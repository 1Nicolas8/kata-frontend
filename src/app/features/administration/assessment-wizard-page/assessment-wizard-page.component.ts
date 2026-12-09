import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  OnInit,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { ButtonComponent } from '../../../shared/button/button.component';
import { translateError } from '../../../core/error-translator';
import { AssessmentsService } from '../assessments.service';
import {
  BORRADOR_VACIO,
  BorradorAssessment,
  BorradorPregunta,
  DatosBasicos,
  Problema,
  aSolicitud,
  aSolicitudEdicion,
  agregarPregunta,
  borradorDesdeDetalle,
  sonIguales,
  validarDatosBasicos,
} from '../assessment-wizard/draft';
import { DraftStorage } from '../assessment-wizard/draft-storage';
import { StepIndicatorComponent } from '../assessment-wizard/step-indicator/step-indicator.component';
import { BasicDataStepComponent } from '../assessment-wizard/basic-data-step/basic-data-step.component';
import { PreguntasStepComponent } from '../assessment-wizard/preguntas-step/preguntas-step.component';
import { ReviewStepComponent } from '../assessment-wizard/review-step/review-step.component';
import { AssessmentCreado } from '../models';

const NOMBRES_PASOS = ['Datos básicos', 'Preguntas', 'Revisión y guardado'];
const ORDEN_CAMPOS_BASICOS = ['nombre', 'descripcion', 'tiempoLimiteMin'];
const LISTADO = '/administracion/assessments';

type Paso = 1 | 2 | 3;
export type ModoAsistente = 'crear' | 'editar';

/**
 * Asistente de 3 pasos para crear o editar un assessment completo; nada se envía al servidor hasta guardar en el último.
 * En modo `editar` carga el detalle como borrador y, si ya tiene envíos, solo permite cambiar nombre y descripción.
 */
@Component({
  selector: 'app-assessment-wizard-page',
  imports: [RouterLink, AlertMessageComponent, ButtonComponent, StepIndicatorComponent, BasicDataStepComponent, PreguntasStepComponent, ReviewStepComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './assessment-wizard-page.component.html',
  styleUrl: './assessment-wizard-page.component.css',
})
export class AssessmentWizardPageComponent implements OnInit {
  readonly modo = input.required<ModoAsistente>();
  /** Obligatorio en modo `editar`. */
  readonly idAssessment = input<string>('');

  private readonly assessments = inject(AssessmentsService);
  private readonly almacen = inject(DraftStorage);
  private readonly router = inject(Router);
  private readonly consulta = inject(ActivatedRoute).snapshot.queryParamMap;
  private readonly injector = inject(Injector);
  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly pasoPreguntas = viewChild(PreguntasStepComponent);

  protected readonly nombresPasos = NOMBRES_PASOS;
  protected readonly esEdicion = computed(() => this.modo() === 'editar');
  protected readonly rutaCancelar = computed(() => (this.esEdicion() ? [LISTADO, this.idAssessment()] : [LISTADO]));
  protected readonly borrador = signal<BorradorAssessment>({ ...BORRADOR_VACIO });
  protected readonly avisoRecuperado = signal(false);
  protected readonly paso = signal<Paso>(1);
  protected readonly preguntaActiva = signal<string | null>(null);
  protected readonly mostrarErroresPaso1 = signal(false);
  protected readonly intentoAvanzarPaso2 = signal(false);
  protected readonly guardando = signal(false);
  protected readonly errorServidor = signal<string | null>(null);
  protected readonly faltantesServidor = signal<string[]>([]);
  protected readonly creado = signal<AssessmentCreado | null>(null);
  protected readonly cargando = signal(false);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly tieneEnvios = signal(false);
  /** En creación el asistente está listo desde el inicio; en edición, cuando llega el detalle. */
  protected readonly listo = signal(false);

  /** Estado del assessment tal como está guardado en el servidor (solo en edición). */
  private readonly base = signal<BorradorAssessment | null>(null);
  /** Tras guardar o cancelar la edición el borrador ya no se conserva. */
  private readonly cerrado = signal(false);

  constructor() {
    effect(() => {
      const actual = this.borrador();
      if (this.esEdicion()) {
        const base = this.base();
        if (base === null || this.cerrado()) return;
        if (sonIguales(actual, base)) this.almacen.borrar(this.idAssessment());
        else this.almacen.guardar(actual, this.idAssessment());
      } else if (this.creado() === null) {
        this.almacen.guardar(actual);
      }
    });
  }

  ngOnInit(): void {
    if (this.esEdicion()) {
      this.cargando.set(true);
      this.cargarDetalle();
      return;
    }
    const recuperado = this.almacen.cargar();
    this.borrador.set(recuperado ?? { ...BORRADOR_VACIO });
    this.avisoRecuperado.set(recuperado !== null);
    this.preguntaActiva.set(recuperado?.preguntas[0]?.clave ?? null);
    this.listo.set(true);
  }

  protected cambiarDatos(datos: DatosBasicos): void {
    this.borrador.update((b) => ({ ...b, ...datos }));
  }

  protected cambiarPreguntas(preguntas: BorradorPregunta[]): void {
    this.borrador.update((b) => ({ ...b, preguntas }));
  }

  protected descartarBorrador(): void {
    const base = this.base();
    this.borrador.set(base ?? { ...BORRADOR_VACIO });
    this.preguntaActiva.set(base?.preguntas[0]?.clave ?? null);
    this.mostrarErroresPaso1.set(false);
    this.intentoAvanzarPaso2.set(false);
    this.avisoRecuperado.set(false);
  }

  /** «Cancelar» en edición descarta lo no guardado; en creación el borrador se conserva para retomarlo. */
  protected cancelar(): void {
    if (!this.esEdicion()) return;
    this.cerrado.set(true);
    this.almacen.borrar(this.idAssessment());
  }

  protected siguiente(): void {
    if (this.paso() === 1) {
      const errores = validarDatosBasicos(this.borrador());
      const primero = ORDEN_CAMPOS_BASICOS.find((campo) => errores[campo] !== undefined);
      if (primero !== undefined) {
        this.mostrarErroresPaso1.set(true);
        this.enfocar(primero);
        return;
      }
      this.irAPaso(2);
    } else if (this.paso() === 2) {
      this.intentoAvanzarPaso2.set(true);
      this.irAPaso(3);
    }
  }

  protected anterior(): void {
    if (this.paso() > 1) this.irAPaso((this.paso() - 1) as Paso);
  }

  protected irAPaso(paso: number): void {
    this.paso.set(paso as Paso);
    if (paso === 2) this.asegurarSeleccion();
    this.enfocar(null);
  }

  /** Lleva a un problema del resumen: abre su paso, selecciona su pregunta y enfoca el campo. */
  protected irAProblema(problema: Problema): void {
    this.paso.set(problema.paso);
    if (problema.clavePregunta !== null) this.preguntaActiva.set(problema.clavePregunta);
    else this.asegurarSeleccion();
    this.enfocar(problema.campo);
  }

  protected guardar(): void {
    if (this.guardando()) return;
    this.guardando.set(true);
    this.errorServidor.set(null);
    this.faltantesServidor.set([]);
    if (this.esEdicion()) this.guardarEdicion();
    else this.guardarCreacion();
  }

  private guardarCreacion(): void {
    this.assessments.crear(aSolicitud(this.borrador())).subscribe({
      next: (creado) => {
        this.almacen.borrar();
        this.creado.set(creado);
        this.guardando.set(false);
        this.enfocar(null);
      },
      error: (e: unknown) => this.alFallarGuardado(e),
    });
  }

  private guardarEdicion(): void {
    const id = this.idAssessment();
    this.assessments.editarCompleto(id, aSolicitudEdicion(this.borrador(), !this.tieneEnvios())).subscribe({
      next: () => {
        this.cerrado.set(true);
        this.almacen.borrar(id);
        this.guardando.set(false);
        void this.router.navigate([LISTADO, id], { state: { exito: 'Assessment actualizado.' } });
      },
      error: (e: unknown) => this.alFallarGuardado(e),
    });
  }

  private alFallarGuardado(e: unknown): void {
    const traducido = translateError(e);
    this.guardando.set(false);
    this.errorServidor.set(traducido.mensaje);
    this.faltantesServidor.set(traducido.faltantes);
    const indice = this.preguntaIndicada(traducido.faltantes);
    if (indice !== null) {
      this.preguntaActiva.set(this.borrador().preguntas[indice].clave);
      this.paso.set(2);
      this.enfocar(null);
    }
  }

  private cargarDetalle(): void {
    this.assessments.obtener(this.idAssessment()).subscribe({
      next: (detalle) => {
        const base = borradorDesdeDetalle(detalle);
        const recuperado = this.recuperarBorrador(base, detalle.tieneEnvios);
        this.base.set(base);
        this.tieneEnvios.set(detalle.tieneEnvios);
        this.borrador.set(recuperado ?? base);
        this.avisoRecuperado.set(recuperado !== null);
        this.aplicarConsulta(recuperado !== null, detalle.tieneEnvios);
        this.cargando.set(false);
        this.listo.set(true);
        this.enfocar(null);
      },
      error: (e: unknown) => {
        this.errorCarga.set(translateError(e).mensaje);
        this.cargando.set(false);
      },
    });
  }

  /** Solo hay borrador que recuperar si difiere del assessment guardado; con envíos las preguntas y el tiempo no pueden haber cambiado. */
  private recuperarBorrador(base: BorradorAssessment, tieneEnvios: boolean): BorradorAssessment | null {
    const guardado = this.almacen.cargar(this.idAssessment());
    if (guardado === null) return null;
    const candidato = tieneEnvios ? { ...guardado, tiempoLimiteMin: base.tiempoLimiteMin, preguntas: base.preguntas } : guardado;
    return sonIguales(candidato, base) ? null : candidato;
  }

  /** `?paso=preguntas&pregunta=<id>` abre esa pregunta; `pregunta=nueva` abre una pregunta nueva (no sobre un borrador recuperado ni con envíos). */
  private aplicarConsulta(hayBorradorRecuperado: boolean, conEnvios: boolean): void {
    const idPregunta = this.consulta.get('pregunta');
    if (this.consulta.get('paso') === 'preguntas') this.paso.set(2);
    if (idPregunta === 'nueva' && !hayBorradorRecuperado && !conEnvios) {
      const lista = agregarPregunta(this.borrador().preguntas);
      this.cambiarPreguntas(lista);
      this.preguntaActiva.set(lista[lista.length - 1].clave);
    } else if (idPregunta !== null && this.borrador().preguntas.some((p) => p.clave === idPregunta)) {
      this.preguntaActiva.set(idPregunta);
    }
    if (this.paso() === 2) this.asegurarSeleccion();
  }

  /** El servidor indica la pregunta dentro del texto de lo que falta («La pregunta 2 no tiene...»). */
  private preguntaIndicada(faltantes: string[]): number | null {
    for (const texto of faltantes) {
      const numero = /pregunta\s+(\d+)/i.exec(texto);
      if (numero !== null) {
        const indice = Number(numero[1]) - 1;
        if (indice >= 0 && indice < this.borrador().preguntas.length) return indice;
      }
    }
    return null;
  }

  private asegurarSeleccion(): void {
    const preguntas = this.borrador().preguntas;
    if (!preguntas.some((p) => p.clave === this.preguntaActiva())) this.preguntaActiva.set(preguntas[0]?.clave ?? null);
  }

  /** Gestión del foco: sin campo, al encabezado del paso; con campo, a ese campo (del paso 1 o del editor de preguntas). */
  private enfocar(campo: string | null): void {
    afterNextRender(
      () => {
        if (campo === null) {
          this.raiz.querySelector<HTMLElement>('h2[tabindex="-1"]')?.focus();
        } else if (this.paso() === 2) {
          this.pasoPreguntas()?.enfocar(campo);
        } else {
          this.raiz.querySelector<HTMLElement>(`#${campo}`)?.focus();
        }
      },
      { injector: this.injector },
    );
  }
}
