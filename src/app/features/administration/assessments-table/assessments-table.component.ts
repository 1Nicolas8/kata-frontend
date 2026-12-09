import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconButtonComponent } from '../../../shared/icon-button/icon-button.component';
import { ResumenAssessment } from '../models';

@Component({
  selector: 'app-assessments-table',
  imports: [RouterLink, IconButtonComponent],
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
            <td data-label="Nombre"><a [routerLink]="['/administracion/assessments', assessment.id]">{{ assessment.nombre }}</a></td>
            <td data-label="Tiempo límite">{{ assessment.tiempoLimiteMin }} min</td>
            <td data-label="Preguntas">{{ assessment.preguntasRegistradas }} de {{ assessment.cantidadPreguntas }}</td>
            <td data-label="Estado">
              <span class="estado" [class.inactivo]="!assessment.activo">{{ assessment.activo ? 'Activo' : 'Inactivo' }}</span>
            </td>
            <td data-label="Avance">{{ avance(assessment) }}</td>
            <td data-label="Acciones">
              <div class="acciones">
                <app-icon-button icono="ojo" [etiqueta]="'Ver detalle de ' + assessment.nombre" (pulsar)="ver.emit(assessment)" />
                <app-icon-button
                  icono="usuarioMas"
                  [etiqueta]="assessment.activo ? 'Asignar ' + assessment.nombre : 'No se puede asignar: el assessment está inactivo'"
                  [deshabilitado]="!assessment.activo"
                  (pulsar)="asignar.emit(assessment)"
                />
                <app-icon-button icono="editar" [etiqueta]="'Editar ' + assessment.nombre" (pulsar)="editar.emit(assessment)" />
                <app-icon-button
                  [icono]="assessment.activo ? 'desactivar' : 'reactivar'"
                  [etiqueta]="(assessment.activo ? 'Desactivar ' : 'Reactivar ') + assessment.nombre"
                  (pulsar)="cambiarEstado.emit(assessment)"
                />
                <app-icon-button
                  icono="papelera"
                  [peligro]="true"
                  [etiqueta]="'Eliminar ' + assessment.nombre"
                  (pulsar)="eliminar.emit(assessment)"
                />
              </div>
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
    a { color: var(--color-marino-800); font-weight: 600; }
    .acciones { display: flex; flex-wrap: wrap; gap: var(--espacio-2); }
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
export class AssessmentsTableComponent {
  readonly assessments = input.required<ResumenAssessment[]>();
  readonly ver = output<ResumenAssessment>();
  readonly asignar = output<ResumenAssessment>();
  readonly editar = output<ResumenAssessment>();
  readonly cambiarEstado = output<ResumenAssessment>();
  readonly eliminar = output<ResumenAssessment>();

  protected avance(assessment: ResumenAssessment): string {
    const faltan = assessment.cantidadPreguntas - assessment.preguntasRegistradas;
    if (faltan <= 0) return 'Completo';
    return faltan === 1 ? 'Falta 1 pregunta' : `Faltan ${faltan} preguntas`;
  }
}
