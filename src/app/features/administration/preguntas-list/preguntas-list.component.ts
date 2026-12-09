import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { IconButtonComponent } from '../../../shared/icon-button/icon-button.component';
import { LENGUAJES, LenguajePregunta, Pregunta, nombreLenguaje } from '../models';

@Component({
  selector: 'app-preguntas-list',
  imports: [IconButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (preguntas().length === 0) {
      <p class="vacio">Aún no hay preguntas registradas.</p>
    }
    @for (pregunta of preguntas(); track pregunta.id) {
      <article>
        <header>
          <h3>Pregunta {{ pregunta.orden }} · {{ pregunta.titulo }}</h3>
          @if (faltaDeCasos(pregunta); as falta) {
            <span class="insignia incompleta">Incompleta</span>
          } @else {
            <span class="insignia completa">Completa</span>
          }
          <div class="acciones">
            <app-icon-button icono="editar" [etiqueta]="'Editar la pregunta ' + pregunta.orden" (pulsar)="editar.emit(pregunta)" />
            <app-icon-button
              icono="papelera"
              [peligro]="true"
              [etiqueta]="conEnvios() ? 'No se puede eliminar: el assessment tiene envíos registrados' : 'Eliminar la pregunta ' + pregunta.orden"
              [deshabilitado]="conEnvios()"
              (pulsar)="eliminar.emit(pregunta)"
            />
          </div>
        </header>
        <p>{{ pregunta.descripcion }}</p>
        <p class="meta">{{ pregunta.puntaje }} puntos · {{ lenguajes(pregunta) }}</p>
        @if (faltaDeCasos(pregunta); as falta) {
          <p class="falta">{{ falta }}</p>
        }
        <ul class="casos">
          @for (caso of pregunta.casos; track caso.id) {
            <li class="caso">
              <span class="insignia" [class.oculto]="caso.esOculto">{{ caso.esOculto ? 'Oculto' : 'Visible' }}</span>
              <dl>
                <dt>Entrada</dt>
                <dd>{{ caso.entrada }}</dd>
                <dt>Salida esperada</dt>
                <dd>{{ caso.salidaEsperada }}</dd>
              </dl>
            </li>
          }
        </ul>
        <div class="plantillas">
          <h4>Plantilla de código</h4>
          <div class="lenguajes-plantilla">
            @for (lenguaje of pregunta.lenguajes; track lenguaje.id) {
              <button
                type="button"
                class="ver-plantilla"
                [attr.aria-expanded]="estaAbierta(pregunta, lenguaje)"
                (click)="alternar(pregunta, lenguaje)"
              >
                {{ nombre(lenguaje.id) }}
              </button>
            }
          </div>
          @if (abierta(pregunta); as lenguaje) {
            @if (lenguaje.plantillaCodigo !== null) {
              <pre class="plantilla">{{ lenguaje.plantillaCodigo }}</pre>
            } @else {
              <p class="sin-plantilla">Sin plantilla definida: el candidato verá la plantilla genérica de {{ nombre(lenguaje.id) }}.</p>
            }
          }
        </div>
      </article>
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-4); }
    article { display: grid; gap: var(--espacio-3); padding: var(--espacio-5); background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); }
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--espacio-3); }
    p { margin: 0; }
    .acciones { display: flex; gap: var(--espacio-2); margin-left: auto; }
    .vacio, .meta { color: var(--color-texto-suave); }
    .falta { color: var(--color-error); font-size: var(--texto-pequeno); }
    .insignia { padding: 2px var(--espacio-3); border-radius: 999px; background: var(--color-marino-50); color: var(--color-marino-800); font-size: var(--texto-minimo); white-space: nowrap; }
    .insignia.completa { background: var(--color-exito-fondo); color: var(--color-exito); }
    .insignia.incompleta { background: var(--color-error-fondo); color: var(--color-error); }
    .insignia.oculto { background: var(--color-marino-800); color: #fff; }
    .casos { display: grid; gap: var(--espacio-2); margin: 0; padding: 0; list-style: none; }
    .caso { display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--espacio-3); padding: var(--espacio-3); border: 1px solid var(--color-borde-suave); border-radius: var(--radio-md); }
    dl { display: grid; grid-template-columns: auto 1fr; gap: var(--espacio-1) var(--espacio-3); margin: 0; }
    dt { color: var(--color-texto-suave); }
    dd { margin: 0; font-family: ui-monospace, Menlo, Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
    h4 { margin-bottom: var(--espacio-2); }
    .lenguajes-plantilla { display: flex; flex-wrap: wrap; gap: var(--espacio-2); }
    .ver-plantilla {
      min-height: var(--alto-control); padding: 0 var(--espacio-4); border: 1.5px solid var(--color-marino-800); border-radius: var(--radio-md);
      background: var(--color-superficie); color: var(--color-marino-800); font-weight: 600; cursor: pointer;
    }
    .ver-plantilla:hover, .ver-plantilla[aria-expanded='true'] { background: var(--color-marino-50); }
    .plantilla { margin: var(--espacio-3) 0 0; padding: var(--espacio-3); overflow-x: auto; background: var(--color-marino-50); border-radius: var(--radio-md); font-family: ui-monospace, Menlo, Consolas, monospace; }
    .sin-plantilla { margin-top: var(--espacio-3); color: var(--color-texto-suave); }
  `,
})
export class PreguntasListComponent {
  readonly preguntas = input.required<Pregunta[]>();
  /** Con envíos registrados no se puede eliminar ninguna pregunta. */
  readonly conEnvios = input(false);
  readonly editar = output<Pregunta>();
  readonly eliminar = output<Pregunta>();
  /** Plantilla abierta por pregunta: id de la pregunta -> id del lenguaje. */
  private readonly abiertas = signal<Record<string, number>>({});

  protected nombre(idLenguaje: number): string {
    return nombreLenguaje(idLenguaje);
  }

  protected lenguajes(pregunta: Pregunta): string {
    return LENGUAJES.filter((l) => pregunta.lenguajes.some((x) => x.id === l.id))
      .map((l) => l.nombre)
      .join(', ');
  }

  protected estaAbierta(pregunta: Pregunta, lenguaje: LenguajePregunta): boolean {
    return this.abiertas()[pregunta.id] === lenguaje.id;
  }

  protected abierta(pregunta: Pregunta): LenguajePregunta | undefined {
    return pregunta.lenguajes.find((l) => l.id === this.abiertas()[pregunta.id]);
  }

  protected alternar(pregunta: Pregunta, lenguaje: LenguajePregunta): void {
    this.abiertas.update((previo) => {
      const { [pregunta.id]: actual, ...resto } = previo;
      return actual === lenguaje.id ? resto : { ...resto, [pregunta.id]: lenguaje.id };
    });
  }

  /** RN-002: cada pregunta necesita al menos un caso visible y uno oculto. */
  protected faltaDeCasos(pregunta: Pregunta): string | null {
    const sinVisible = !pregunta.casos.some((c) => !c.esOculto);
    const sinOculto = !pregunta.casos.some((c) => c.esOculto);
    if (sinVisible && sinOculto) return 'Falta un caso de prueba visible y uno oculto.';
    if (sinVisible) return 'Falta un caso de prueba visible.';
    if (sinOculto) return 'Falta un caso de prueba oculto.';
    return null;
  }
}
