import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LENGUAJES, Pregunta } from '../modelos';

@Component({
  selector: 'app-lista-preguntas',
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
        <button
          type="button"
          class="agregar-caso"
          [attr.aria-label]="'Agregar caso de prueba a la pregunta ' + pregunta.orden"
          (click)="agregarCaso.emit(pregunta.id)"
        >
          Agregar caso de prueba
        </button>
      </article>
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-4); }
    article { display: grid; gap: var(--espacio-3); padding: var(--espacio-5); background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); }
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--espacio-3); }
    h3 { font-size: 1.1rem; }
    p { margin: 0; }
    .vacio, .meta { color: var(--color-texto-suave); }
    .falta { color: var(--color-error); font-size: 0.9rem; }
    .insignia { padding: 2px var(--espacio-3); border-radius: 999px; background: var(--color-marino-50); color: var(--color-marino-800); font-size: 0.85rem; white-space: nowrap; }
    .insignia.completa { background: var(--color-exito-fondo); color: var(--color-exito); }
    .insignia.incompleta { background: var(--color-error-fondo); color: var(--color-error); }
    .insignia.oculto { background: var(--color-marino-800); color: #fff; }
    .casos { display: grid; gap: var(--espacio-2); margin: 0; padding: 0; list-style: none; }
    .caso { display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--espacio-3); padding: var(--espacio-3); border: 1px solid var(--color-borde-suave); border-radius: var(--radio-md); }
    dl { display: grid; grid-template-columns: auto 1fr; gap: var(--espacio-1) var(--espacio-3); margin: 0; }
    dt { color: var(--color-texto-suave); }
    dd { margin: 0; font-family: ui-monospace, Menlo, Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
    .agregar-caso {
      justify-self: start; min-height: 44px; padding: 0 var(--espacio-5); border: 1.5px solid var(--color-marino-800);
      border-radius: var(--radio-md); background: var(--color-superficie); color: var(--color-marino-800); font-weight: 600; cursor: pointer;
    }
    .agregar-caso:hover { background: var(--color-marino-50); }
  `,
})
export class ListaPreguntas {
  readonly preguntas = input.required<Pregunta[]>();
  readonly agregarCaso = output<string>();

  protected lenguajes(pregunta: Pregunta): string {
    return LENGUAJES.filter((l) => pregunta.lenguajes.includes(l.id))
      .map((l) => l.nombre)
      .join(', ');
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
