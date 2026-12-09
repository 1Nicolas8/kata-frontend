import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { Aviso } from '../../../compartido/aviso/aviso';
import { Boton } from '../../../compartido/boton/boton';
import { Candidato } from '../modelos';

@Component({
  selector: 'app-selector-candidatos',
  imports: [Aviso, Boton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (candidatos().length === 0) {
      <p class="vacio">No hay candidatos registrados.</p>
    } @else {
      <form (submit)="enviar($event)" novalidate>
        <app-aviso [mensaje]="aviso()" />
        @if (faltantes().length > 0) {
          <ul class="faltantes">
            @for (motivo of faltantes(); track $index) {
              <li>{{ motivo }}</li>
            }
          </ul>
        }
        <fieldset aria-describedby="seleccion-error">
          <legend>Candidatos</legend>
          <ul class="candidatos">
            @for (candidato of candidatos(); track candidato.id) {
              <li>
                <input
                  type="checkbox"
                  [id]="'candidato-' + candidato.id"
                  [checked]="estaAsignado(candidato.id) || seleccion().includes(candidato.id)"
                  [disabled]="estaAsignado(candidato.id)"
                  (change)="alternar(candidato.id)"
                />
                <label [for]="'candidato-' + candidato.id">
                  <span class="nombre">{{ candidato.nombre }}</span>
                  <span class="correo">{{ candidato.correo }}</span>
                  @if (estaAsignado(candidato.id)) {
                    <span class="insignia">Ya asignado</span>
                  }
                </label>
              </li>
            }
          </ul>
          <p class="error-seleccion" id="seleccion-error" aria-live="polite">{{ errorSeleccion() }}</p>
        </fieldset>
        <app-boton tipo="submit" [cargando]="enviando()">Asignar assessment</app-boton>
      </form>
    }
  `,
  styles: `
    form { display: grid; gap: var(--espacio-3); }
    fieldset { margin: 0; padding: 0; border: 0; }
    legend { padding: 0; font-weight: 600; margin-bottom: var(--espacio-2); }
    .candidatos { display: grid; gap: var(--espacio-1); margin: 0; padding: 0; list-style: none; }
    .candidatos li { display: flex; align-items: center; gap: var(--espacio-3); min-height: 44px; }
    input { width: 1.1rem; height: 1.1rem; accent-color: var(--color-marino-800); }
    label { display: flex; flex-wrap: wrap; align-items: center; gap: var(--espacio-3); }
    .nombre { font-weight: 600; }
    .correo { color: var(--color-texto-suave); }
    .insignia { padding: 2px var(--espacio-3); border-radius: 999px; background: var(--color-exito-fondo); color: var(--color-exito); font-size: 0.85rem; }
    .faltantes { margin: 0; color: var(--color-error); }
    .error-seleccion { min-height: 1.25rem; margin: var(--espacio-1) 0 0; color: var(--color-error); font-size: 0.85rem; }
    .vacio { color: var(--color-texto-suave); }
  `,
})
export class SelectorCandidatos {
  readonly candidatos = input.required<Candidato[]>();
  readonly asignados = input<string[]>([]);
  readonly aviso = input<string | null>(null);
  readonly faltantes = input<string[]>([]);
  readonly enviando = input(false);
  readonly asignar = output<string[]>();

  protected readonly seleccion = signal<string[]>([]);
  protected readonly errorSeleccion = signal<string | null>(null);

  protected estaAsignado(id: string): boolean {
    return this.asignados().includes(id);
  }

  protected alternar(id: string): void {
    this.seleccion.update((actual) => (actual.includes(id) ? actual.filter((c) => c !== id) : [...actual, id]));
  }

  reiniciar(): void {
    this.seleccion.set([]);
    this.errorSeleccion.set(null);
  }

  protected enviar(evento: Event): void {
    evento.preventDefault();
    if (this.enviando()) return;
    if (this.seleccion().length === 0) {
      this.errorSeleccion.set('Selecciona al menos un candidato.');
      return;
    }
    this.errorSeleccion.set(null);
    this.asignar.emit([...this.seleccion()]);
  }
}
