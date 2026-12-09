import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { ButtonComponent } from '../../../shared/button/button.component';
import { Candidato } from '../models';

@Component({
  selector: 'app-candidatos-selector',
  imports: [AlertMessageComponent, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (candidatos().length === 0) {
      <p class="vacio">No hay candidatos registrados.</p>
    } @else {
      <form (submit)="enviar($event)" novalidate>
        <app-alert-message [mensaje]="aviso()" />
        @if (faltantes().length > 0) {
          <ul class="faltantes">
            @for (motivo of faltantes(); track $index) {
              <li>{{ motivo }}</li>
            }
          </ul>
        }
        <div class="busqueda">
          <label for="busqueda-candidatos">Buscar candidato</label>
          <input
            id="busqueda-candidatos"
            type="search"
            autocomplete="off"
            placeholder="Nombre o correo"
            [value]="busqueda()"
            (input)="buscar($event)"
          />
        </div>
        <div class="barra">
          <button type="button" class="seleccionar-todos" [disabled]="disponibles().length === 0" (click)="seleccionarTodos()">
            Seleccionar todos
          </button>
          <p class="contador" aria-live="polite">{{ textoContador() }}</p>
        </div>
        <fieldset aria-describedby="seleccion-error">
          <legend>Candidatos</legend>
          @if (visibles().length === 0) {
            <p class="vacio">Ningún candidato coincide con la búsqueda.</p>
          }
          <ul class="candidatos">
            @for (candidato of visibles(); track candidato.id) {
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
        <app-button tipo="submit" [cargando]="enviando()">Asignar assessment</app-button>
      </form>
    }
  `,
  styles: `
    form { display: grid; gap: var(--espacio-3); }
    .busqueda label { display: block; font-weight: 600; margin-bottom: var(--espacio-2); }
    .busqueda input {
      width: 100%; min-height: var(--alto-control); padding: 0 var(--espacio-4); border: 1.5px solid var(--color-borde);
      border-radius: var(--radio-md); background: var(--color-superficie); color: var(--color-texto); font: inherit;
    }
    .busqueda input:focus { outline: 0; border-color: var(--color-marino-700); box-shadow: var(--foco); }
    .barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--espacio-3); }
    .seleccionar-todos {
      min-height: var(--alto-control); padding: 0 var(--espacio-4); border: 1.5px solid var(--color-marino-800); border-radius: var(--radio-md);
      background: var(--color-superficie); color: var(--color-marino-800); font-weight: 600; cursor: pointer;
    }
    .seleccionar-todos:hover:not(:disabled) { background: var(--color-marino-50); }
    .seleccionar-todos:disabled { opacity: 0.6; cursor: not-allowed; }
    .contador { margin: 0; font-weight: 600; color: var(--color-marino-800); }
    fieldset { margin: 0; padding: 0; border: 0; }
    legend { padding: 0; font-weight: 600; margin-bottom: var(--espacio-2); }
    .candidatos { display: grid; gap: var(--espacio-1); margin: 0; padding: 0; list-style: none; }
    .candidatos li { display: flex; align-items: center; gap: var(--espacio-3); min-height: var(--alto-control); }
    input { width: 1.1rem; height: 1.1rem; accent-color: var(--color-marino-800); }
    label { display: flex; flex-wrap: wrap; align-items: center; gap: var(--espacio-3); }
    .nombre { font-weight: 600; }
    .correo { color: var(--color-texto-suave); }
    .insignia { padding: 2px var(--espacio-3); border-radius: 999px; background: var(--color-exito-fondo); color: var(--color-exito); font-size: var(--texto-minimo); }
    .faltantes { margin: 0; color: var(--color-error); }
    .error-seleccion { min-height: 1.25rem; margin: var(--espacio-1) 0 0; color: var(--color-error); font-size: var(--texto-minimo); }
    .vacio { color: var(--color-texto-suave); }
  `,
})
export class CandidatosSelectorComponent {
  readonly candidatos = input.required<Candidato[]>();
  readonly asignados = input<string[]>([]);
  readonly aviso = input<string | null>(null);
  readonly faltantes = input<string[]>([]);
  readonly enviando = input(false);
  readonly asignar = output<string[]>();

  protected readonly seleccion = signal<string[]>([]);
  protected readonly busqueda = signal('');
  protected readonly visibles = computed(() => {
    const termino = this.busqueda().trim().toLowerCase();
    return this.candidatos().filter(
      (c) => termino === '' || c.nombre.toLowerCase().includes(termino) || c.correo.toLowerCase().includes(termino),
    );
  });
  protected readonly disponibles = computed(() => this.visibles().filter((c) => !this.estaAsignado(c.id)));
  protected readonly textoContador = computed(() => {
    const cantidad = this.seleccion().length;
    return cantidad === 1 ? '1 seleccionado' : `${cantidad} seleccionados`;
  });
  protected readonly errorSeleccion = signal<string | null>(null);

  protected estaAsignado(id: string): boolean {
    return this.asignados().includes(id);
  }

  protected buscar(evento: Event): void {
    this.busqueda.set((evento.target as HTMLInputElement).value);
  }

  protected seleccionarTodos(): void {
    this.seleccion.update((actual) => [...actual, ...this.disponibles().map((c) => c.id).filter((id) => !actual.includes(id))]);
  }

  protected alternar(id: string): void {
    this.seleccion.update((actual) => (actual.includes(id) ? actual.filter((c) => c !== id) : [...actual, id]));
  }

  reiniciar(): void {
    this.seleccion.set([]);
    this.busqueda.set('');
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
