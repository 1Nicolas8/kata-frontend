import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { AreaTexto } from '../../../compartido/area-texto/area-texto';
import { Aviso } from '../../../compartido/aviso/aviso';
import { Boton } from '../../../compartido/boton/boton';
import { SolicitudCasoPrueba } from '../modelos';

@Component({
  selector: 'app-formulario-caso-prueba',
  imports: [ReactiveFormsModule, Aviso, AreaTexto, Boton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form [formGroup]="formulario" (ngSubmit)="enviar()" novalidate>
      <h3>Nuevo caso de prueba · {{ titulo() }}</h3>
      <app-aviso [mensaje]="aviso()" />
      <app-area-texto etiqueta="Entrada (opcional)" identificador="entrada" [filas]="3" [control]="formulario.controls.entrada" [error]="errorDe('entrada')" />
      <app-area-texto
        etiqueta="Salida esperada"
        identificador="salidaEsperada"
        [filas]="3"
        [control]="formulario.controls.salidaEsperada"
        [error]="errorDe('salidaEsperada')"
      />
      <div class="oculto">
        <input type="checkbox" id="esOculto" [formControl]="formulario.controls.esOculto" aria-describedby="esOculto-ayuda" />
        <label for="esOculto">Caso oculto</label>
      </div>
      <p class="ayuda" id="esOculto-ayuda">El candidato no verá la entrada ni la salida esperada de un caso oculto.</p>
      <div class="acciones">
        <app-boton tipo="submit" [cargando]="enviando()">Agregar caso de prueba</app-boton>
        <button type="button" class="cancelar" (click)="cancelar.emit()">Cancelar</button>
      </div>
    </form>
  `,
  styles: `
    form { display: grid; gap: var(--espacio-3); padding: var(--espacio-5); background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); }
    h3 { font-size: 1.1rem; margin: 0; }
    .oculto { display: inline-flex; align-items: center; gap: var(--espacio-2); min-height: 44px; font-weight: 600; }
    .oculto input { width: 1.1rem; height: 1.1rem; accent-color: var(--color-marino-800); }
    .ayuda { margin: 0; color: var(--color-texto-suave); font-size: 0.9rem; }
    .acciones { display: flex; align-items: center; gap: var(--espacio-5); }
    .cancelar { border: 0; background: transparent; color: var(--color-marino-800); font-weight: 600; cursor: pointer; min-height: 44px; }
  `,
})
export class FormularioCasoPrueba {
  readonly titulo = input.required<string>();
  readonly errores = input<Record<string, string>>({});
  readonly aviso = input<string | null>(null);
  readonly enviando = input(false);
  readonly guardar = output<SolicitudCasoPrueba>();
  readonly cancelar = output<void>();

  protected readonly formulario = new FormGroup({
    entrada: new FormControl('', { nonNullable: true }),
    salidaEsperada: new FormControl('', { nonNullable: true }),
    esOculto: new FormControl(false, { nonNullable: true }),
  });
  private readonly erroresLocales = signal<Record<string, string>>({});

  protected errorDe(campo: string): string | null {
    return this.erroresLocales()[campo] ?? this.errores()[campo] ?? null;
  }

  reiniciar(): void {
    this.formulario.reset();
    this.erroresLocales.set({});
  }

  protected enviar(): void {
    if (this.enviando()) return;
    const { entrada, salidaEsperada, esOculto } = this.formulario.getRawValue();
    const errores: Record<string, string> = {};
    if (salidaEsperada.trim() === '') errores['salidaEsperada'] = 'Ingresa la salida esperada.';
    this.erroresLocales.set(errores);
    if (Object.keys(errores).length > 0) return;
    this.guardar.emit({ entrada, salidaEsperada, esOculto });
  }
}
