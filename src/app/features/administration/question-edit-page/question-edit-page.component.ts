import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, concat, switchMap, toArray } from 'rxjs';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { ButtonComponent } from '../../../shared/button/button.component';
import { translateError } from '../../../core/error-translator';
import { AssessmentsService } from '../assessments.service';
import { PreguntasService } from '../preguntas.service';
import {
  BorradorCaso,
  BorradorPregunta,
  Faltante,
  aSolicitudPregunta,
  crearPreguntaVacia,
  faltantesDePregunta,
} from '../assessment-wizard/draft';
import { PreguntaEditorComponent } from '../assessment-wizard/pregunta-editor/pregunta-editor.component';
import { CasoPrueba, DetalleAssessment, Pregunta, SolicitudCaso } from '../models';

const MENSAJE_CON_ENVIOS = translateError(
  new HttpErrorResponse({ status: 409, error: { codigo: 'ASSESSMENT_CON_ENVIOS', mensaje: '' } }),
).mensaje;

function aBorrador(pregunta: Pregunta): BorradorPregunta {
  const plantillas: Record<number, string> = {};
  for (const lenguaje of pregunta.lenguajes) plantillas[lenguaje.id] = lenguaje.plantillaCodigo ?? '';
  return {
    clave: pregunta.id,
    titulo: pregunta.titulo,
    descripcion: pregunta.descripcion,
    puntaje: String(pregunta.puntaje),
    lenguajes: pregunta.lenguajes.map((l) => l.id),
    plantillas,
    casos: pregunta.casos.map((c) => ({ clave: c.id, entrada: c.entrada, salidaEsperada: c.salidaEsperada, esOculto: c.esOculto })),
  };
}

function aSolicitudCaso(caso: BorradorCaso): SolicitudCaso {
  return caso.entrada === ''
    ? { salidaEsperada: caso.salidaEsperada, esOculto: caso.esOculto }
    : { entrada: caso.entrada, salidaEsperada: caso.salidaEsperada, esOculto: caso.esOculto };
}

const cambio = (original: CasoPrueba, actual: BorradorCaso): boolean =>
  original.entrada !== actual.entrada || original.salidaEsperada !== actual.salidaEsperada || original.esOculto !== actual.esOculto;

/** Alta y edición de una pregunta de un assessment existente, con el mismo editor del asistente de creación. */
@Component({
  selector: 'app-question-edit-page',
  imports: [RouterLink, AlertMessageComponent, ButtonComponent, PreguntaEditorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="volver" [routerLink]="['/administracion/assessments', idAssessment]">Volver al assessment</a>
    <h1 tabindex="-1">{{ titulo() }}</h1>
    @if (cargando()) {
      <p role="status" class="tenue">Cargando…</p>
    }
    <app-alert-message [mensaje]="error()" />
    @if (borrador(); as pregunta) {
      @if (tieneEnvios()) {
        <p class="solo-lectura" role="status">{{ mensajeConEnvios }}</p>
      }
      <form class="tarjeta" novalidate (submit)="$event.preventDefault(); guardar()">
        <fieldset [disabled]="tieneEnvios()">
          <app-pregunta-editor
            [pregunta]="pregunta"
            [numero]="numero()"
            [intentoAvanzar]="intentoGuardar()"
            (cambio)="borrador.set($event)"
          />
        </fieldset>
        @if (intentoGuardar() && problemas().length > 0) {
          <ul class="problemas" aria-live="polite">
            @for (problema of problemas(); track problema.campo + problema.mensaje) {
              <li>{{ problema.mensaje }}</li>
            }
          </ul>
        }
        <div class="botones">
          @if (!tieneEnvios()) {
            <app-button tipo="submit" [cargando]="guardando()">Guardar pregunta</app-button>
          }
          <a class="cancelar" [routerLink]="['/administracion/assessments', idAssessment]">Cancelar</a>
        </div>
      </form>
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-5); align-content: start; }
    h1:focus { outline: 0; }
    fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
    .volver, .cancelar { color: var(--color-marino-800); font-weight: 600; justify-self: start; }
    .tenue { color: var(--color-texto-suave); }
    .tarjeta { display: grid; gap: var(--espacio-4); padding: var(--espacio-5); background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); }
    .solo-lectura { margin: 0; padding: var(--espacio-3) var(--espacio-4); border-radius: var(--radio-md); background: var(--color-marino-50); color: var(--color-marino-800); font-weight: 600; }
    .problemas { margin: 0; padding-left: var(--espacio-5); color: var(--color-error); }
    .botones { display: flex; flex-wrap: wrap; align-items: center; gap: var(--espacio-4); }
  `,
})
export class QuestionEditPageComponent {
  private readonly assessments = inject(AssessmentsService);
  private readonly preguntas = inject(PreguntasService);
  private readonly router = inject(Router);
  private readonly editor = viewChild(PreguntaEditorComponent);

  protected readonly idAssessment = inject(ActivatedRoute).snapshot.paramMap.get('idAssessment') ?? '';
  private readonly idPregunta = signal<string | null>(inject(ActivatedRoute).snapshot.paramMap.get('idPregunta'));
  protected readonly mensajeConEnvios = MENSAJE_CON_ENVIOS;

  protected readonly borrador = signal<BorradorPregunta | null>(null);
  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly tieneEnvios = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly intentoGuardar = signal(false);
  private readonly orden = signal(1);
  private originales: CasoPrueba[] = [];

  protected readonly numero = computed(() => this.orden());
  protected readonly titulo = computed(() => (this.idPregunta() === null ? 'Nueva pregunta' : `Editar pregunta ${this.orden()}`));
  protected readonly problemas = computed<Faltante[]>(() => {
    const actual = this.borrador();
    return actual === null ? [] : faltantesDePregunta(actual);
  });

  constructor() {
    this.cargar();
  }

  protected guardar(): void {
    const actual = this.borrador();
    if (actual === null || this.guardando() || this.tieneEnvios()) return;
    this.intentoGuardar.set(true);
    const problemas = this.problemas();
    if (problemas.length > 0) {
      this.editor()?.enfocar(problemas[0].campo);
      return;
    }
    this.guardando.set(true);
    this.error.set(null);
    const nueva = this.idPregunta() === null;
    this.operaciones(actual).subscribe({
      next: () => {
        void this.router.navigate(['/administracion/assessments', this.idAssessment], {
          state: { exito: nueva ? 'Pregunta agregada.' : 'Pregunta actualizada.' },
        });
      },
      error: (e: unknown) => {
        const traducido = translateError(e);
        this.error.set(Object.values(traducido.campos)[0] ?? traducido.mensaje);
        this.guardando.set(false);
        this.cargar();
      },
    });
  }

  /** Pregunta y diferencia de casos, en orden y deteniéndose en el primer fallo. */
  private operaciones(actual: BorradorPregunta): Observable<unknown[]> {
    const { casos: _casos, ...datos } = aSolicitudPregunta(actual);
    const idExistente = this.idPregunta();
    if (idExistente === null) {
      return this.assessments.crearPregunta(this.idAssessment, datos).pipe(
        switchMap((creada) => {
          this.idPregunta.set(creada.id);
          return concat(...actual.casos.map((c) => this.preguntas.crearCaso(creada.id, aSolicitudCaso(c)))).pipe(toArray());
        }),
      );
    }
    const vigentes = new Set(actual.casos.map((c) => c.clave));
    const porId = new Map(this.originales.map((c) => [c.id, c]));
    const eliminados = this.originales.filter((c) => !vigentes.has(c.id));
    const editados = actual.casos.filter((c) => porId.has(c.clave) && cambio(porId.get(c.clave)!, c));
    const nuevos = actual.casos.filter((c) => !porId.has(c.clave));
    return concat(
      this.preguntas.editar(idExistente, datos),
      ...eliminados.map((c) => this.preguntas.eliminarCaso(c.id)),
      ...editados.map((c) => this.preguntas.editarCaso(c.clave, aSolicitudCaso(c))),
      ...nuevos.map((c) => this.preguntas.crearCaso(idExistente, aSolicitudCaso(c))),
    ).pipe(toArray());
  }

  private cargar(): void {
    this.assessments.obtener(this.idAssessment).subscribe({
      next: (detalle) => this.mostrar(detalle),
      error: (e: unknown) => {
        this.error.set(translateError(e).mensaje);
        this.cargando.set(false);
      },
    });
  }

  private mostrar(detalle: DetalleAssessment): void {
    this.tieneEnvios.set(detalle.tieneEnvios);
    this.cargando.set(false);
    const id = this.idPregunta();
    if (id === null) {
      this.orden.set(detalle.preguntas.length + 1);
      this.originales = [];
      this.borrador.update((actual) => actual ?? crearPreguntaVacia());
      return;
    }
    const existente = detalle.preguntas.find((p) => p.id === id);
    if (existente === undefined) {
      this.error.set(translateError(new HttpErrorResponse({ status: 404, error: { codigo: 'PREGUNTA_NO_ENCONTRADA', mensaje: '' } })).mensaje);
      this.borrador.set(null);
      return;
    }
    this.orden.set(existente.orden);
    this.originales = existente.casos;
    this.borrador.set(aBorrador(existente));
  }
}
