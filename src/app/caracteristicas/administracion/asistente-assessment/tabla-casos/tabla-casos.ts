import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, inject, input, output } from '@angular/core';
import { BotonIcono } from '../../../../compartido/boton-icono/boton-icono';
import { Icono } from '../../../../compartido/icono/icono';
import { BorradorCaso, crearCasoVacio } from '../borrador';

/** Tabla editable de casos de prueba de una pregunta: presentacional, emite la lista completa en cada cambio. */
@Component({
  selector: 'app-tabla-casos',
  imports: [BotonIcono, Icono],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div id="tabla-casos" tabindex="-1" class="contenedor">
      <table>
        <thead>
          <tr>
            <th scope="col">Caso</th>
            <th scope="col">Entrada</th>
            <th scope="col">Salida esperada</th>
            <th scope="col">Oculto</th>
            <th scope="col">Acciones</th>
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
                  (change)="alternarOculto(caso.clave)"
                />
                <label [for]="'caso-oculto-' + caso.clave">Oculto</label>
              </td>
              <td>
<app-boton-icono icono="papelera" [peligro]="true" [etiqueta]="'Quitar caso ' + (i + 1)" (pulsar)="quitar(caso.clave)" />
              </td>
            </tr>
          }
        </tbody>
      </table>
      @if (casos().length === 0) {
        <p class="vacio">Aún no hay casos de prueba.</p>
      }
    </div>
    <button type="button" class="agregar-caso" (click)="agregar()"><app-icono nombre="mas" />Agregar caso</button>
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
    textarea:focus { outline: 0; border-color: var(--color-marino-700); box-shadow: var(--foco); }
    .oculto { white-space: nowrap; }
    .oculto input { width: 1.1rem; height: 1.1rem; margin-right: var(--espacio-2); accent-color: var(--color-marino-800); vertical-align: middle; }
    .vacio { margin: var(--espacio-3) 0 0; color: var(--color-texto-suave); }
    .agregar-caso {
      display: inline-flex; align-items: center; gap: var(--espacio-2);
      min-height: var(--alto-control); padding: 0 var(--espacio-4); border: 1.5px solid var(--color-marino-800); border-radius: var(--radio-md);
      background: var(--color-superficie); color: var(--color-marino-800); font-weight: 600; cursor: pointer;
    }
    .agregar-caso { justify-self: start; }
    .agregar-caso:hover { background: var(--color-marino-50); }
  `,
})
export class TablaCasos {
  readonly casos = input.required<BorradorCaso[]>();
  readonly cambio = output<BorradorCaso[]>();

  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  enfocar(): void {
    this.raiz.querySelector<HTMLElement>('#tabla-casos')?.focus();
  }

  protected agregar(): void {
    const nuevo = crearCasoVacio();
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
