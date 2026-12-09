import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconButtonComponent } from '../../../shared/icon-button/icon-button.component';
import { formatDate } from '../../../shared/utils/date';
import { formatDuration } from '../../../shared/utils/duration';
import { ResumenResultado } from '../models';

@Component({
  selector: 'app-resultados-table',
  imports: [IconButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <table>
      <thead>
        <tr>
          <th scope="col">Candidato</th>
          <th scope="col">Assessment</th>
          <th scope="col">Estado</th>
          <th scope="col">Puntaje</th>
          <th scope="col">Tiempo</th>
          <th scope="col">Finalización</th>
          <th scope="col">Acciones</th>
        </tr>
      </thead>
      <tbody>
        @for (resultado of resultados(); track resultado.idAsignacion) {
          <tr>
            <td data-label="Candidato">
              <span class="candidato"><strong>{{ resultado.candidato.nombre }}</strong><span class="tenue">{{ resultado.candidato.correo }}</span></span>
            </td>
            <td data-label="Assessment">{{ resultado.assessment.nombre }}</td>
            <td data-label="Estado">
              <span class="estado" [class.en-curso]="resultado.estado === 'En curso'">{{ resultado.estado }}</span>
              @if (resultado.grabacion.url !== null) {
                <span class="grabada">Grabada</span>
              }
            </td>
            <td data-label="Puntaje">{{ resultado.puntajeObtenido }} / {{ resultado.puntajeMaximo }}</td>
            <td data-label="Tiempo">{{ duracion(resultado.tiempoConsumidoSegundos) }}</td>
            <td data-label="Finalización">{{ fecha(resultado.fechaFin) }}</td>
            <td data-label="Acciones">
              <app-icon-button
                icono="ojo"
                [etiqueta]="'Ver detalle del resultado de ' + resultado.candidato.nombre"
                (pulsar)="ver.emit(resultado)"
              />
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    table { width: 100%; border-collapse: collapse; background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); overflow: hidden; }
    th, td { padding: var(--espacio-3) var(--espacio-4); text-align: left; border-bottom: 1px solid var(--color-borde-suave); }
    th { color: var(--color-texto-suave); font-weight: 500; font-size: var(--texto-pequeno); }
    tbody tr:last-child td { border-bottom: 0; }
    .candidato { display: grid; }
    .tenue { color: var(--color-texto-suave); font-size: var(--texto-pequeno); }
    .estado { padding: 2px var(--espacio-3); border-radius: 999px; background: var(--color-exito-fondo); color: var(--color-exito); font-size: var(--texto-minimo); }
    .estado.en-curso { background: var(--color-borde-suave); color: var(--color-texto-suave); }
    .grabada { margin-left: var(--espacio-2); color: var(--color-texto-suave); font-size: var(--texto-minimo); }
    /* Móvil (< 640px): cada fila es una tarjeta con la etiqueta de cada dato. */
    @media (max-width: 639px) {
      table, tbody, tr, td { display: block; }
      table { background: transparent; box-shadow: none; border-radius: 0; overflow: visible; }
      thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
      tbody { display: grid; gap: var(--espacio-3); }
      tr { padding: var(--espacio-2) var(--espacio-4); background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); }
      td, tbody tr:last-child td { display: flex; align-items: center; justify-content: space-between; gap: var(--espacio-3); padding: var(--espacio-2) 0; border-bottom: 1px solid var(--color-borde-suave); text-align: right; }
      td:last-child, tbody tr:last-child td:last-child { border-bottom: 0; }
      td::before { content: attr(data-label); flex: none; color: var(--color-texto-suave); font-size: var(--texto-pequeno); text-align: left; }
    }
  `,
})
export class ResultadosTableComponent {
  readonly resultados = input.required<ResumenResultado[]>();
  readonly ver = output<ResumenResultado>();
  protected readonly duracion = formatDuration;
  protected readonly fecha = formatDate;
}
