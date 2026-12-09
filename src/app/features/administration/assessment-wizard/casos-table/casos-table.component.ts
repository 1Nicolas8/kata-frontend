import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, inject, input, output } from '@angular/core';
import { IconButtonComponent } from '../../../../shared/icon-button/icon-button.component';
import { IconComponent } from '../../../../shared/icon/icon.component';
import { BorradorCaso, crearCasoVacio } from '../draft';

/** Tabla editable de casos de prueba de una pregunta: presentacional, emite la lista completa en cada cambio. */
@Component({
  selector: 'app-casos-table',
  imports: [IconButtonComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div id="tabla-casos" tabindex="-1" class="contenedor">
      @if (casos().length === 0) {
        <div class="vacio">
          <p>Aún no hay casos de prueba. Agrega al menos un caso visible y uno oculto para que la pregunta quede completa.</p>
          @if (!soloLectura()) {
            <div class="vacio-acciones">
              <button type="button" class="agregar-visible" (click)="agregar(false)"><app-icon nombre="mas" />Caso visible</button>
              <button type="button" class="agregar-oculto" (click)="agregar(true)"><app-icon nombre="mas" />Caso oculto</button>
            </div>
          }
        </div>
      } @else {
      <table>
        <thead>
          <tr>
            <th scope="col">Caso</th>
            <th scope="col">Entrada</th>
            <th scope="col">Salida esperada</th>
            <th scope="col">Oculto</th>
            @if (!soloLectura()) {
              <th scope="col">Acciones</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (caso of casos(); track caso.clave; let i = $index) {
            <tr>
              <th scope="row">{{ i + 1 }}</th>
              <td>
                <textarea
                  rows="2"
                  [id]="'caso-entrada-' + caso.clave"
                  [disabled]="soloLectura()"
                  [attr.aria-label]="'Entrada del caso ' + (i + 1)"
                  [value]="caso.entrada"
                  (input)="editar(caso.clave, 'entrada', $event)"
                ></textarea>
              </td>
              <td>
                <textarea
                  rows="2"
                  aria-required="true"
                  [id]="'caso-salida-' + caso.clave"
                  [disabled]="soloLectura()"
                  [attr.aria-label]="'Salida esperada del caso ' + (i + 1)"
                  [value]="caso.salidaEsperada"
                  (input)="editar(caso.clave, 'salidaEsperada', $event)"
                ></textarea>
              </td>
              <td class="oculto">
                <input
                  type="checkbox"
                  role="switch"
                  [id]="'caso-oculto-' + caso.clave"
                  [checked]="caso.esOculto"
                  [disabled]="soloLectura()"
                  (change)="alternarOculto(caso.clave)"
                />
                <label [for]="'caso-oculto-' + caso.clave">Oculto</label>
              </td>
              @if (!soloLectura()) {
                <td>
                  <app-icon-button icono="papelera" [peligro]="true" [etiqueta]="'Quitar caso ' + (i + 1)" (pulsar)="quitar(caso.clave)" />
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
      }
    </div>
    @if (casos().length > 0 && !soloLectura()) {
      <button type="button" class="agregar-caso" (click)="agregar(false)"><app-icon nombre="mas" />Agregar caso</button>
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-3); }
    .contenedor { overflow-x: auto; }
    .contenedor:focus { outline: 0; box-shadow: var(--foco); border-radius: var(--radio-md); }
    table { width: 100%; min-width: 640px; border-collapse: collapse; }
    th, td { padding: var(--espacio-2); text-align: left; vertical-align: top; border-bottom: 1px solid var(--color-borde-suave); }
    thead th { color: var(--color-texto-suave); font-weight: 500; font-size: var(--texto-pequeno); }
    tbody th { font-weight: 600; }
    textarea {
      display: block; width: 100%; min-width: 140px; padding: var(--espacio-2) var(--espacio-3); resize: vertical;
      border: 1.5px solid var(--color-borde); border-radius: var(--radio-md); background: var(--color-superficie);
      color: var(--color-texto); font-family: ui-monospace, Menlo, Consolas, monospace; font-size: var(--texto-pequeno);
    }
    textarea:disabled { background: var(--color-fondo); color: var(--color-texto-suave); cursor: not-allowed; resize: none; }
    textarea:focus { outline: 0; border-color: var(--color-marino-700); box-shadow: var(--foco); }
    .oculto { white-space: nowrap; }
    .oculto input[role='switch'] {
      appearance: none; position: relative; width: 2.25rem; height: 1.25rem; margin: 0 var(--espacio-2) 0 0; border-radius: 999px;
      background: var(--color-borde); vertical-align: middle; cursor: pointer; transition: background 0.15s;
    }
    .oculto input[role='switch']::after {
      content: ''; position: absolute; top: 2px; left: 2px; width: calc(1.25rem - 4px); height: calc(1.25rem - 4px); border-radius: 50%;
      background: #fff; transition: transform 0.15s;
    }
    .oculto input[role='switch']:checked { background: var(--color-marino-800); }
    .oculto input[role='switch']:checked::after { transform: translateX(1rem); }
    .oculto input[role='switch']:disabled { opacity: 0.6; cursor: not-allowed; }
    .oculto input[role='switch']:focus-visible { box-shadow: var(--foco); }
    .oculto label { display: inline; margin: 0; vertical-align: middle; }
    .vacio { display: grid; justify-items: start; gap: var(--espacio-3); padding: var(--espacio-4); border: 2px dashed var(--color-borde); border-radius: var(--radio-md); }
    .vacio p { margin: 0; color: var(--color-texto-suave); }
    .vacio-acciones { display: flex; flex-wrap: wrap; gap: var(--espacio-3); }
    .vacio-acciones button {
      display: inline-flex; align-items: center; gap: var(--espacio-2);
      min-height: var(--alto-control); padding: 0 var(--espacio-4); border: 1.5px solid var(--color-marino-800); border-radius: var(--radio-md);
      background: var(--color-superficie); color: var(--color-marino-800); font-weight: 600; cursor: pointer;
    }
    .vacio-acciones button:hover { background: var(--color-marino-50); }
    .agregar-caso {
      display: inline-flex; align-items: center; gap: var(--espacio-2);
      min-height: var(--alto-control); padding: 0 var(--espacio-4); border: 1.5px solid var(--color-marino-800); border-radius: var(--radio-md);
      background: var(--color-superficie); color: var(--color-marino-800); font-weight: 600; cursor: pointer;
    }
    .agregar-caso { justify-self: start; }
    .agregar-caso:hover { background: var(--color-marino-50); }
  `,
})
export class CasosTableComponent {
  readonly casos = input.required<BorradorCaso[]>();
  /** Con envíos registrados los casos no se pueden modificar: campos deshabilitados y sin agregar ni quitar. */
  readonly soloLectura = input(false);
  readonly cambio = output<BorradorCaso[]>();

  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  enfocar(): void {
    this.raiz.querySelector<HTMLElement>('#tabla-casos')?.focus();
  }

  protected agregar(oculto: boolean): void {
    const nuevo = { ...crearCasoVacio(), esOculto: oculto };
    this.cambio.emit([...this.casos(), nuevo]);
    afterNextRender(() => this.raiz.querySelector<HTMLElement>(`#caso-entrada-${nuevo.clave}`)?.focus(), {
      injector: this.injector,
    });
  }

  protected quitar(clave: string): void {
    this.cambio.emit(this.casos().filter((c) => c.clave !== clave));
  }

  protected editar(clave: string, campo: 'entrada' | 'salidaEsperada', evento: Event): void {
    const valor = (evento.target as HTMLTextAreaElement).value;
    this.cambio.emit(this.casos().map((c) => (c.clave === clave ? { ...c, [campo]: valor } : c)));
  }

  protected alternarOculto(clave: string): void {
    this.cambio.emit(this.casos().map((c) => (c.clave === clave ? { ...c, esOculto: !c.esOculto } : c)));
  }
}
