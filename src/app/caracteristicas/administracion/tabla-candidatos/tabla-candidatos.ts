import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Candidato } from '../modelos';

const formatoFecha = new Intl.DateTimeFormat('es', { dateStyle: 'medium' });

@Component({
  selector: 'app-tabla-candidatos',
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
            <td>{{ candidato.nombre }}</td>
            <td>{{ candidato.correo }}</td>
            <td>
              <span class="estado" [class.inactivo]="!candidato.activo">{{ candidato.activo ? 'Activo' : 'Inactivo' }}</span>
            </td>
            <td>{{ fecha(candidato.fechaCreacion) }}</td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    table { width: 100%; border-collapse: collapse; background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); overflow: hidden; }
    th, td { padding: var(--espacio-3) var(--espacio-4); text-align: left; border-bottom: 1px solid var(--color-borde-suave); }
    th { color: var(--color-texto-suave); font-weight: 500; font-size: 0.9rem; }
    tbody tr:last-child td { border-bottom: 0; }
    .estado { padding: 2px var(--espacio-3); border-radius: 999px; background: var(--color-exito-fondo); color: var(--color-exito); font-size: 0.85rem; }
    .estado.inactivo { background: var(--color-borde-suave); color: var(--color-texto-suave); }
  `,
})
export class TablaCandidatos {
  readonly candidatos = input.required<Candidato[]>();
  protected fecha(iso: string): string {
    return formatoFecha.format(new Date(iso));
  }
}
