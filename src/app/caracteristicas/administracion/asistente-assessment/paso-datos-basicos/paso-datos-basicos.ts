import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { AreaTexto } from '../../../../compartido/area-texto/area-texto';
import { CampoTexto } from '../../../../compartido/campo-texto/campo-texto';
import { DatosBasicos, validarDatosBasicos } from '../borrador';

const ATAJOS_TIEMPO = [30, 45, 60, 90];

/** Paso 1 del asistente: nombre, descripción y tiempo límite, con validación en línea. */
@Component({
  selector: 'app-paso-datos-basicos',
  imports: [ReactiveFormsModule, AreaTexto, CampoTexto],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 tabindex="-1">Datos básicos</h2>
    <form [formGroup]="formulario" novalidate (submit)="$event.preventDefault()">
      <app-campo-texto
        etiqueta="Nombre"
        identificador="nombre"
        autocompletar="off"
        [control]="formulario.controls.nombre"
        [error]="errorDe('nombre')"
      />
      <app-area-texto
        etiqueta="Descripción"
        identificador="descripcion"
        [control]="formulario.controls.descripcion"
        [error]="errorDe('descripcion')"
      />
      <div class="tiempo">
        <app-campo-texto
          etiqueta="Tiempo límite (minutos)"
          identificador="tiempoLimiteMin"
          autocompletar="off"
          modoEntrada="numeric"
          [control]="formulario.controls.tiempoLimiteMin"
          [error]="errorDe('tiempoLimiteMin')"
        />
        <div class="atajos" role="group" aria-label="Atajos de tiempo límite">
          @for (minutos of atajos; track minutos) {
            <button type="button" class="atajo" [attr.aria-pressed]="esAtajoActivo(minutos)" (click)="usarAtajo(minutos)">
              {{ minutos }} min
            </button>
          }
        </div>
      </div>
    </form>
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-4); }
    h2 { font-size: 1.25rem; }
    h2:focus { outline: 0; }
    form { display: grid; gap: var(--espacio-3); width: min(100%, 560px); }
    .atajos { display: flex; flex-wrap: wrap; gap: var(--espacio-2); }
    .atajo {
      min-height: 44px; padding: 0 var(--espacio-4); border: 1.5px solid var(--color-marino-800); border-radius: var(--radio-md);
      background: var(--color-superficie); color: var(--color-marino-800); font-weight: 600; cursor: pointer;
    }
    .atajo:hover { background: var(--color-marino-50); }
    .atajo[aria-pressed='true'] { background: var(--color-marino-800); color: #fff; }
  `,
})
export class PasoDatosBasicos {
  readonly datos = input.required<DatosBasicos>();
  /** Se activa al intentar avanzar: hasta entonces solo se informan los valores ya escritos y erróneos. */
  readonly mostrarErrores = input(false);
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
