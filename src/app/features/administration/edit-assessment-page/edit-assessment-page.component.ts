import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { ButtonComponent } from '../../../shared/button/button.component';
import { TextAreaComponent } from '../../../shared/text-area/text-area.component';
import { TextFieldComponent } from '../../../shared/text-field/text-field.component';
import { translateError } from '../../../core/error-translator';
import { AssessmentsService } from '../assessments.service';
import { ATAJOS_TIEMPO, validarCantidadPreguntas, validarDatosBasicos } from '../assessment-wizard/draft';

/** Edición de un assessment existente: nombre, descripción, tiempo límite y cantidad de preguntas. */
@Component({
  selector: 'app-edit-assessment-page',
  imports: [ReactiveFormsModule, RouterLink, AlertMessageComponent, ButtonComponent, TextAreaComponent, TextFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="volver" [routerLink]="['/administracion/assessments', id]">Volver al assessment</a>
    <h1 #titulo tabindex="-1">Editar assessment</h1>
    @if (cargando()) {
      <p role="status" class="tenue">Cargando…</p>
    }
    <app-alert-message [mensaje]="error()" />
    @if (cargado()) {
      <form class="tarjeta" [formGroup]="formulario" novalidate (ngSubmit)="guardar()">
        @if (tieneEnvios()) {
          <p class="restriccion" role="status">Con envíos registrados solo puedes editar el nombre y la descripción.</p>
        }
        <app-text-field
          etiqueta="Nombre"
          identificador="nombre"
          autocompletar="off"
          [control]="formulario.controls.nombre"
          [error]="errores()['nombre'] ?? null"
        />
        <app-text-area
          etiqueta="Descripción"
          identificador="descripcion"
          [control]="formulario.controls.descripcion"
          [error]="errores()['descripcion'] ?? null"
        />
        <div class="tiempo">
          <app-text-field
            etiqueta="Tiempo límite (minutos)"
            identificador="tiempoLimiteMin"
            autocompletar="off"
            modoEntrada="numeric"
            [control]="formulario.controls.tiempoLimiteMin"
            [error]="errores()['tiempoLimiteMin'] ?? null"
          />
          <div class="atajos" role="group" aria-label="Atajos de tiempo límite">
            @for (minutos of atajos; track minutos) {
              <button
                type="button"
                class="atajo"
                [disabled]="tieneEnvios()"
                [attr.aria-pressed]="formulario.controls.tiempoLimiteMin.value.trim() === '' + minutos"
                (click)="formulario.controls.tiempoLimiteMin.setValue('' + minutos)"
              >
                {{ minutos }} min
              </button>
            }
          </div>
        </div>
        <div class="cantidad">
          <app-text-field
            etiqueta="Cantidad de preguntas"
            identificador="cantidadPreguntas"
            autocompletar="off"
            modoEntrada="numeric"
            [control]="formulario.controls.cantidadPreguntas"
            [error]="errores()['cantidadPreguntas'] ?? null"
          />
        </div>
        <div class="botones">
          <app-button tipo="submit" [cargando]="guardando()">Guardar cambios</app-button>
          <a class="cancelar" [routerLink]="['/administracion/assessments', id]">Cancelar</a>
        </div>
      </form>
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-5); align-content: start; }
    h1:focus { outline: 0; }
    .volver, .cancelar { color: var(--color-marino-800); font-weight: 600; justify-self: start; }
    .tenue { color: var(--color-texto-suave); }
    .tarjeta { display: grid; gap: var(--espacio-3); width: 100%; padding: var(--espacio-5); background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); }
    .restriccion { margin: 0; padding: var(--espacio-3) var(--espacio-4); border-radius: var(--radio-md); background: var(--color-marino-50); color: var(--color-marino-800); font-weight: 600; }
    .tiempo { display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--espacio-3) var(--espacio-4); }
    .tiempo app-text-field { flex: 0 1 200px; min-width: 0; }
    .cantidad app-text-field { max-width: 200px; }
    .atajos { display: flex; flex-wrap: wrap; gap: var(--espacio-2); margin-top: calc(var(--espacio-2) + 1.75rem); }
    @media (max-width: 639px) {
      .tiempo app-text-field { flex-basis: 100%; }
      .atajos { margin-top: 0; }
    }
    .atajo {
      min-height: var(--alto-control); padding: 0 var(--espacio-4); border: 1.5px solid var(--color-marino-800); border-radius: var(--radio-md);
      background: var(--color-superficie); color: var(--color-marino-800); font-weight: 600; cursor: pointer;
    }
    .atajo:hover:not(:disabled) { background: var(--color-marino-50); }
    .atajo[aria-pressed='true'] { background: var(--color-marino-800); color: #fff; }
    .atajo:disabled { opacity: 0.5; cursor: not-allowed; }
    .botones { display: flex; flex-wrap: wrap; align-items: center; gap: var(--espacio-4); margin-top: var(--espacio-3); }
  `,
})
export class EditAssessmentPageComponent {
  private readonly servicio = inject(AssessmentsService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  protected readonly id = inject(ActivatedRoute).snapshot.paramMap.get('idAssessment') ?? '';

  protected readonly atajos = ATAJOS_TIEMPO;
  protected readonly formulario = new FormGroup({
    nombre: new FormControl('', { nonNullable: true }),
    descripcion: new FormControl('', { nonNullable: true }),
    tiempoLimiteMin: new FormControl('', { nonNullable: true }),
    cantidadPreguntas: new FormControl('', { nonNullable: true }),
  });
  protected readonly cargando = signal(true);
  protected readonly cargado = signal(false);
  protected readonly tieneEnvios = signal(false);
  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly errores = signal<Record<string, string>>({});
  private readonly titulo = viewChild<ElementRef<HTMLElement>>('titulo');

  constructor() {
    this.servicio.obtener(this.id).subscribe({
      next: (detalle) => {
        this.formulario.setValue({
          nombre: detalle.nombre,
          descripcion: detalle.descripcion,
          tiempoLimiteMin: String(detalle.tiempoLimiteMin),
          cantidadPreguntas: String(detalle.cantidadPreguntas),
        });
        if (detalle.tieneEnvios) {
          this.formulario.controls.tiempoLimiteMin.disable();
          this.formulario.controls.cantidadPreguntas.disable();
        }
        this.tieneEnvios.set(detalle.tieneEnvios);
        this.cargado.set(true);
        this.cargando.set(false);
        afterNextRender(() => this.titulo()?.nativeElement.focus(), { injector: this.injector });
      },
      error: (e: unknown) => {
        this.error.set(translateError(e).mensaje);
        this.cargando.set(false);
      },
    });
  }

  protected guardar(): void {
    if (this.guardando()) return;
    const valores = this.formulario.getRawValue();
    const errores = validarDatosBasicos(valores);
    const errorCantidad = validarCantidadPreguntas(valores.cantidadPreguntas);
    if (errorCantidad !== null) errores['cantidadPreguntas'] = errorCantidad;
    this.errores.set(errores);
    this.error.set(null);
    if (Object.keys(errores).length > 0) return;

    this.guardando.set(true);
    this.servicio
      .editar(this.id, {
        nombre: valores.nombre.trim(),
        descripcion: valores.descripcion.trim(),
        tiempoLimiteMin: Number(valores.tiempoLimiteMin.trim()),
        cantidadPreguntas: Number(valores.cantidadPreguntas.trim()),
      })
      .subscribe({
        next: () => {
          void this.router.navigate(['/administracion/assessments', this.id], { state: { exito: 'Assessment actualizado.' } });
        },
        error: (e: unknown) => {
          const traducido = translateError(e);
          this.errores.set(traducido.campos);
          if (Object.keys(traducido.campos).length === 0) this.error.set(traducido.mensaje);
          this.guardando.set(false);
        },
      });
  }
}
