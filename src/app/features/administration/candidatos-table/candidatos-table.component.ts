import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Candidato } from '../models';

const formatoFecha = new Intl.DateTimeFormat('es', { dateStyle: 'medium' });

@Component({
  selector: 'app-candidatos-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <table>
      <thead>
        <tr>
          <th scope="col">Nombre</th>
          <th scope="col">Correo electrónico</th>
          <th scope="col">Estado</th>
          <th scope="col">Fecha de creación</th>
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
            <td data-label="Fecha de creación">{{ fecha(candidato.fechaCreacion) }}</td>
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
  protected fecha(iso: string): string {
    return formatoFecha.format(new Date(iso));
  }
}
