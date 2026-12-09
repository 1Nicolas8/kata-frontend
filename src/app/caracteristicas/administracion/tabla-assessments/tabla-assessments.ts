import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ResumenAssessment } from '../modelos';

@Component({
  selector: 'app-tabla-assessments',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <table>
      <thead>
        <tr>
          <th scope="col">Nombre</th>
          <th scope="col">Tiempo límite</th>
          <th scope="col">Preguntas</th>
          <th scope="col">Estado</th>
          <th scope="col">Avance</th>
          <th scope="col">Acciones</th>
        </tr>
      </thead>
      <tbody>
        @for (assessment of assessments(); track assessment.id) {
          <tr>
            <td><a [routerLink]="['/administracion/assessments', assessment.id]">{{ assessment.nombre }}</a></td>
            <td>{{ assessment.tiempoLimiteMin }} min</td>
            <td>{{ assessment.preguntasRegistradas }} de {{ assessment.cantidadPreguntas }}</td>
            <td>
              <span class="estado" [class.inactivo]="!assessment.activo">{{ assessment.activo ? 'Activo' : 'Inactivo' }}</span>
            </td>
            <td>{{ avance(assessment) }}</td>
            <td>
              <a
                class="asignar"
                fragment="asignacion"
                [routerLink]="['/administracion/assessments', assessment.id]"
                [attr.aria-label]="'Asignar el assessment ' + assessment.nombre"
                >Asignar</a
              >
            </td>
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
    a { color: var(--color-marino-800); font-weight: 600; }
    .asignar { display: inline-flex; align-items: center; min-height: 36px; padding: 0 var(--espacio-4); border: 1.5px solid var(--color-marino-800); border-radius: var(--radio-md); text-decoration: none; }
    .asignar:hover { background: var(--color-marino-50); }
    .estado { padding: 2px var(--espacio-3); border-radius: 999px; background: var(--color-exito-fondo); color: var(--color-exito); font-size: 0.85rem; }
    .estado.inactivo { background: var(--color-borde-suave); color: var(--color-texto-suave); }
  `,
})
export class TablaAssessments {
  readonly assessments = input.required<ResumenAssessment[]>();

  protected avance(assessment: ResumenAssessment): string {
    const faltan = assessment.cantidadPreguntas - assessment.preguntasRegistradas;
    if (faltan <= 0) return 'Completo';
    return faltan === 1 ? 'Falta 1 pregunta' : `Faltan ${faltan} preguntas`;
  }
}
