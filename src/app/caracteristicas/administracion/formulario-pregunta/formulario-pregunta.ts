import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { AreaTexto } from '../../../compartido/area-texto/area-texto';
import { Aviso } from '../../../compartido/aviso/aviso';
import { Boton } from '../../../compartido/boton/boton';
import { CampoTexto } from '../../../compartido/campo-texto/campo-texto';
import { esEnteroEnRango } from '../../../compartido/utilidades/validaciones';
import { LENGUAJES, SolicitudPregunta } from '../modelos';

const LONGITUD_MAXIMA_TITULO = 150;
const PUNTAJE_MAXIMO = 32767;

@Component({
  selector: 'app-formulario-pregunta',
  imports: [ReactiveFormsModule, Aviso, AreaTexto, Boton, CampoTexto],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form [formGroup]="formulario" (ngSubmit)="enviar()" novalidate>
      <app-aviso [mensaje]="aviso()" />
      <app-campo-texto etiqueta="Título" identificador="titulo" autocompletar="off" [control]="formulario.controls.titulo" [error]="errorDe('titulo')" />
      <app-area-texto etiqueta="Descripción" identificador="descripcion" [control]="formulario.controls.descripcion" [error]="errorDe('descripcion')" />
      <app-campo-texto
        etiqueta="Puntaje"
        identificador="puntaje"
        autocompletar="off"
        modoEntrada="numeric"
        [control]="formulario.controls.puntaje"
        [error]="errorDe('puntaje')"
      />
      <fieldset aria-describedby="lenguajes-error">
        <legend>Lenguajes permitidos</legend>
        <div class="opciones">
          @for (lenguaje of lenguajes; track lenguaje.id) {
            <span class="opcion">
              <input
                type="checkbox"
                [id]="'lenguaje-' + lenguaje.id"
                [value]="lenguaje.id"
                [checked]="seleccion().includes(lenguaje.id)"
                (change)="alternar(lenguaje.id)"
              />
              <label [for]="'lenguaje-' + lenguaje.id">{{ lenguaje.nombre }}</label>
            </span>
          }
        </div>
        <p class="error" id="lenguajes-error" aria-live="polite">{{ errorDe('lenguajes') }}</p>
      </fieldset>
      <div class="acciones">
        <app-boton tipo="submit" [cargando]="enviando()">Agregar pregunta</app-boton>
      </div>
    </form>
  `,
  styles: `
    form { display: grid; gap: var(--espacio-3); }
    fieldset { margin: 0; padding: 0; border: 0; }
    legend { padding: 0; font-weight: 600; margin-bottom: var(--espacio-2); }
    .opciones { display: flex; flex-wrap: wrap; gap: var(--espacio-5); }
    .opcion { display: inline-flex; align-items: center; gap: var(--espacio-2); min-height: 44px; }
    .opcion input { width: 1.1rem; height: 1.1rem; accent-color: var(--color-marino-800); }
    .error { min-height: 1.25rem; margin: var(--espacio-1) 0 0; color: var(--color-error); font-size: 0.85rem; }
  `,
})
export class FormularioPregunta {
  readonly errores = input<Record<string, string>>({});
  readonly aviso = input<string | null>(null);
  readonly enviando = input(false);
  readonly guardar = output<SolicitudPregunta>();

  protected readonly lenguajes = LENGUAJES;
  protected readonly formulario = new FormGroup({
    titulo: new FormControl('', { nonNullable: true }),
    descripcion: new FormControl('', { nonNullable: true }),
    puntaje: new FormControl('', { nonNullable: true }),
  });
  protected readonly seleccion = signal<number[]>([]);
  private readonly erroresLocales = signal<Record<string, string>>({});

  protected errorDe(campo: string): string | null {
    return this.erroresLocales()[campo] ?? this.errores()[campo] ?? null;
  }

  protected alternar(id: number): void {
    this.seleccion.update((actual) => (actual.includes(id) ? actual.filter((l) => l !== id) : [...actual, id]));
  }

  reiniciar(): void {
    this.formulario.reset();
    this.seleccion.set([]);
    this.erroresLocales.set({});
  }

  protected enviar(): void {
    if (this.enviando()) return;
    const { titulo, descripcion, puntaje } = this.formulario.getRawValue();
    const tituloLimpio = titulo.trim();
    const descripcionLimpia = descripcion.trim();
    const errores = this.validar(tituloLimpio, descripcionLimpia, puntaje);
    this.erroresLocales.set(errores);
    if (Object.keys(errores).length > 0) return;
    this.guardar.emit({
      titulo: tituloLimpio,
      descripcion: descripcionLimpia,
      puntaje: Number(puntaje.trim()),
      lenguajes: [...this.seleccion()].sort((a, b) => a - b),
    });
  }

  private validar(titulo: string, descripcion: string, puntaje: string): Record<string, string> {
    const errores: Record<string, string> = {};
    if (titulo === '') errores['titulo'] = 'Ingresa el título.';
    else if (titulo.length > LONGITUD_MAXIMA_TITULO) errores['titulo'] = 'El título no puede superar los 150 caracteres.';
    if (descripcion === '') errores['descripcion'] = 'Ingresa la descripción.';
    if (puntaje.trim() === '') errores['puntaje'] = 'Ingresa el puntaje.';
    else if (!esEnteroEnRango(puntaje, 1, PUNTAJE_MAXIMO)) errores['puntaje'] = 'Ingresa un número entero entre 1 y 32767.';
    if (this.seleccion().length === 0) errores['lenguajes'] = 'Selecciona al menos un lenguaje.';
    return errores;
  }
}
