import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconButtonComponent } from '../../../shared/icon-button/icon-button.component';
import { Candidato } from '../models';

@Component({
  selector: 'app-candidatos-table',
  imports: [IconButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <table>
      <thead>
        <tr>
          <th scope="col">Nombre</th>
          <th scope="col">Correo electrónico</th>
          <th scope="col">Estado</th>
          <th scope="col">Assessments asignados</th>
          <th scope="col">Acciones</th>
        </tr>
      </thead>
      <tbody>
        @for (candidato of candidatos(); track candidato.id) {
          <tr>
            <td data-label="Nombre">{{ candidato.nombre }}</td>
            <td data-label="Correo electrónico">{{ candidato.correo }}</td>
            <td data-label="Estado">
              <span class="estado" [class.inactivo]="!candidato.activo">{{ candidato.activo ? 'Activo' : 'Inactivo' }}</span>
            </td>
            <td data-label="Assessments asignados">{{ candidato.cantidadAssessmentsAsignados }}</td>
            <td data-label="Acciones">
              <app-icon-button
                [icono]="candidato.activo ? 'desactivar' : 'reactivar'"
                [etiqueta]="(candidato.activo ? 'Desactivar a ' : 'Reactivar a ') + candidato.nombre"
                [peligro]="candidato.activo"
                (pulsar)="cambiarEstado.emit(candidato)"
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
    .estado { padding: 2px var(--espacio-3); border-radius: 999px; background: var(--color-exito-fondo); color: var(--color-exito); font-size: var(--texto-minimo); }
    .estado.inactivo { background: var(--color-borde-suave); color: var(--color-texto-suave); }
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
export class CandidatosTableComponent {
  readonly candidatos = input.required<Candidato[]>();
  readonly cambiarEstado = output<Candidato>();
}
