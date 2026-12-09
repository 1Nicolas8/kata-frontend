import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Boton } from '../../../compartido/boton/boton';
import { Asignacion } from '../modelos';

@Component({
  selector: 'app-lista-asignaciones',
  imports: [Boton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="tarjetas">
      @for (asignacion of asignaciones(); track asignacion.id) {
        <article class="tarjeta">
          <header>
            <h2>{{ asignacion.nombre }}</h2>
            <span class="estado" [attr.data-estado]="asignacion.estado">{{ asignacion.estado }}</span>
          </header>
          <p class="descripcion">{{ asignacion.descripcion }}</p>
          <p class="datos">
            <span>{{ asignacion.tiempoLimiteMin }} min</span>
            <span>{{ asignacion.cantidadPreguntas }} {{ asignacion.cantidadPreguntas === 1 ? 'pregunta' : 'preguntas' }}</span>
          </p>
          @if (asignacion.estado === 'Pendiente') {
            <app-boton [cargando]="iniciando() === asignacion.id" [deshabilitado]="iniciando() !== null" (click)="pedirInicio(asignacion.id)">
              Iniciar
            </app-boton>
          } @else if (asignacion.estado === 'En curso') {
            <app-boton [deshabilitado]="iniciando() !== null" (click)="continuar.emit(asignacion.id)">Continuar</app-boton>
          } @else {
            <app-boton variante="secundario" [deshabilitado]="iniciando() !== null" (click)="verResultados.emit(asignacion.id)">
              Ver resultados
            </app-boton>
          }
        </article>
      }
    </div>
  `,
  styles: `
    .tarjetas { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: var(--espacio-5); }
    .tarjeta {
      display: grid; gap: var(--espacio-3); align-content: start; padding: var(--espacio-5);
      background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta);
    }
    header { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--espacio-3); }
    h2 { font-size: 1.1rem; }
    .estado {
      flex: none; padding: 2px var(--espacio-3); border-radius: 999px; font-size: 0.8rem; font-weight: 600;
      background: var(--color-marino-50); color: var(--color-marino-800);
    }
    .estado[data-estado='En curso'] { background: var(--color-estado-curso-fondo); color: var(--color-estado-curso-texto); }
    .estado[data-estado='Finalizada'] { background: var(--color-exito-fondo); color: var(--color-exito); }
    .descripcion { color: var(--color-texto-suave); }
    .datos { display: flex; gap: var(--espacio-4); font-size: 0.9rem; color: var(--color-texto-suave); }
  `,
})
export class ListaAsignaciones {
  readonly asignaciones = input.required<Asignacion[]>();
  /** Identificador de la asignación cuyo inicio está en curso; bloquea las demás acciones. */
  readonly iniciando = input<string | null>(null);
  readonly iniciar = output<string>();
  readonly continuar = output<string>();
  readonly verResultados = output<string>();

  protected pedirInicio(id: string): void {
    if (this.iniciando() === null) this.iniciar.emit(id);
  }
}
