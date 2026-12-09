import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { TextAreaComponent } from '../../../../shared/text-area/text-area.component';
import { TextFieldComponent } from '../../../../shared/text-field/text-field.component';
import { ATAJOS_TIEMPO, DatosBasicos, validarDatosBasicos } from '../draft';

/** Paso 1 del asistente: nombre, descripción y tiempo límite, con validación en línea. */
@Component({
  selector: 'app-basic-data-step',
  imports: [ReactiveFormsModule, TextAreaComponent, TextFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 tabindex="-1">Datos básicos</h2>
    <form [formGroup]="formulario" novalidate (submit)="$event.preventDefault()">
      <app-text-field
        etiqueta="Nombre"
        identificador="nombre"
        autocompletar="off"
        [control]="formulario.controls.nombre"
        [error]="errorDe('nombre')"
      />
      <app-text-area
        etiqueta="Descripción"
        identificador="descripcion"
        [control]="formulario.controls.descripcion"
        [error]="errorDe('descripcion')"
      />
      <div class="tiempo">
        <app-text-field
          etiqueta="Tiempo límite (minutos)"
          identificador="tiempoLimiteMin"
          autocompletar="off"
          modoEntrada="numeric"
          [control]="formulario.controls.tiempoLimiteMin"
          [error]="errorDe('tiempoLimiteMin')"
        />
        <div class="atajos" role="group" aria-label="Atajos de tiempo límite">
          @for (minutos of atajos; track minutos) {
            <button
              type="button"
              class="atajo"
              [disabled]="tiempoDeshabilitado()"
              [attr.aria-pressed]="esAtajoActivo(minutos)"
              (click)="usarAtajo(minutos)"
            >
              {{ minutos }} min
            </button>
          }
        </div>
      </div>
    </form>
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-4); }
    form { display: grid; gap: var(--espacio-3); width: 100%; }
    .tiempo { display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--espacio-3) var(--espacio-4); }
    .tiempo app-text-field { flex: 0 1 200px; min-width: 0; }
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
    .atajo:disabled { background: var(--color-fondo); border-color: var(--color-borde); color: var(--color-texto-suave); cursor: not-allowed; }
    .atajo[aria-pressed='true'] { background: var(--color-marino-800); color: #fff; }
  `,
})
export class BasicDataStepComponent {
  readonly datos = input.required<DatosBasicos>();
  /** Se activa al intentar avanzar: hasta entonces solo se informan los valores ya escritos y erróneos. */
  readonly mostrarErrores = input(false);
  /** Con envíos registrados el tiempo límite no puede cambiar: el campo y sus atajos se deshabilitan. */
  readonly tiempoDeshabilitado = input(false);
  readonly cambio = output<DatosBasicos>();

  protected readonly atajos = ATAJOS_TIEMPO;
  protected readonly formulario = new FormGroup({
    nombre: new FormControl('', { nonNullable: true }),
    descripcion: new FormControl('', { nonNullable: true }),
    tiempoLimiteMin: new FormControl('', { nonNullable: true }),
  });
  private readonly valores = signal<DatosBasicos>({ nombre: '', descripcion: '', tiempoLimiteMin: '' });
  private readonly errores = computed(() => validarDatosBasicos(this.valores()));

  constructor() {
    effect(() => {
      const { nombre, descripcion, tiempoLimiteMin } = this.datos();
      const datos = { nombre, descripcion, tiempoLimiteMin };
      this.valores.set(datos);
      this.formulario.setValue(datos, { emitEvent: false });
    });
    effect(() => {
      const control = this.formulario.controls.tiempoLimiteMin;
      if (this.tiempoDeshabilitado()) control.disable({ emitEvent: false });
      else control.enable({ emitEvent: false });
    });
    this.formulario.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      const actuales = this.formulario.getRawValue();
      this.valores.set(actuales);
      this.cambio.emit(actuales);
    });
  }

  protected errorDe(campo: keyof DatosBasicos): string | null {
    const error = this.errores()[campo];
    if (error === undefined) return null;
    return this.mostrarErrores() || this.valores()[campo].trim() !== '' ? error : null;
  }

  protected esAtajoActivo(minutos: number): boolean {
    return this.valores().tiempoLimiteMin.trim() === String(minutos);
  }

  protected usarAtajo(minutos: number): void {
    this.formulario.controls.tiempoLimiteMin.setValue(String(minutos));
  }
}
