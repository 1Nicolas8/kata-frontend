import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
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

type Paso = 1 | 2 | 3;

/** Asistente de 3 pasos para crear un assessment completo; nada se envía al servidor hasta guardar en el último. */
@Component({
  selector: 'app-new-assessment-page',
  imports: [RouterLink, AlertMessageComponent, ButtonComponent, StepIndicatorComponent, BasicDataStepComponent, PreguntasStepComponent, ReviewStepComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './new-assessment-page.component.html',
  styleUrl: './new-assessment-page.component.css',
})
export class NewAssessmentPageComponent {
  private readonly assessments = inject(AssessmentsService);
  private readonly almacen = inject(DraftStorage);
  private readonly injector = inject(Injector);
  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly pasoPreguntas = viewChild(PreguntasStepComponent);

  protected readonly nombresPasos = NOMBRES_PASOS;
  private readonly recuperado = this.almacen.cargar();
  protected readonly borrador = signal<BorradorAssessment>(this.recuperado ?? { ...BORRADOR_VACIO });
  protected readonly avisoRecuperado = signal(this.recuperado !== null);
  protected readonly paso = signal<Paso>(1);
  protected readonly preguntaActiva = signal<string | null>(this.recuperado?.preguntas[0]?.clave ?? null);
  protected readonly mostrarErroresPaso1 = signal(false);
  protected readonly intentoAvanzarPaso2 = signal(false);
  protected readonly guardando = signal(false);
  protected readonly errorServidor = signal<string | null>(null);
  protected readonly faltantesServidor = signal<string[]>([]);
  protected readonly creado = signal<AssessmentCreado | null>(null);

  constructor() {
    effect(() => {
      const actual = this.borrador();
      if (this.creado() === null) this.almacen.guardar(actual);
    });
  }

  protected cambiarDatos(datos: DatosBasicos): void {
    this.borrador.update((b) => ({ ...b, ...datos }));
  }

  protected cambiarPreguntas(preguntas: BorradorPregunta[]): void {
    this.borrador.update((b) => ({ ...b, preguntas }));
  }

  protected descartarBorrador(): void {
    this.borrador.set({ ...BORRADOR_VACIO });
    this.preguntaActiva.set(null);
    this.mostrarErroresPaso1.set(false);
    this.intentoAvanzarPaso2.set(false);
    this.avisoRecuperado.set(false);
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
    this.assessments.crear(aSolicitud(this.borrador())).subscribe({
      next: (creado) => {
        this.almacen.borrar();
        this.creado.set(creado);
        this.guardando.set(false);
        this.enfocar(null);
      },
      error: (e: unknown) => {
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
      },
    });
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
