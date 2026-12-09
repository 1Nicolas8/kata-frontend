import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { ButtonComponent } from '../../../shared/button/button.component';
import { formatearTiempo } from '../../../shared/timer/timer.component';
import { translateError } from '../../../core/error-translator';
import { ResultadosAssessment } from '../models';
import { PresentationService } from '../presentation.service';

@Component({
  selector: 'app-resultados-page',
  imports: [AlertMessageComponent, ButtonComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (resultados(); as datos) {
      <h1>Resultados: {{ datos.nombre }}</h1>
    } @else {
      <h1>Resultados</h1>
    }
    @if (cargando()) {
      <p role="status" class="tenue">Cargando…</p>
    }
    <app-alert-message [mensaje]="error()" />
    @if (puedeVolverALaEvaluacion()) {
      <p><a [routerLink]="['/presentacion', idAsignacion]">Volver a la evaluación</a></p>
    }
    @if (resultados(); as datos) {
      <dl class="resumen">
        <div><dt>Puntaje obtenido</dt><dd>{{ datos.puntajeObtenido }} / {{ datos.puntajeMaximo }}</dd></div>
        <div><dt>Preguntas correctas</dt><dd>{{ datos.preguntasCorrectas }}</dd></div>
        <div><dt>Preguntas incorrectas</dt><dd>{{ datos.preguntasIncorrectas }}</dd></div>
        <div><dt>Tiempo consumido</dt><dd>{{ tiempo(datos.tiempoConsumidoSegundos) }}</dd></div>
      </dl>
      <div class="tabla">
        <table>
          <caption>Detalle por pregunta</caption>
          <thead>
            <tr>
              <th scope="col">Pregunta</th>
              <th scope="col">Estado</th>
              <th scope="col">Correcta</th>
              <th scope="col">Casos exitosos</th>
              <th scope="col">Porcentaje</th>
              <th scope="col">Puntaje</th>
            </tr>
          </thead>
          <tbody>
            @for (pregunta of datos.preguntas; track pregunta.id) {
              <tr>
                <th scope="row">{{ pregunta.orden }}. {{ pregunta.titulo }}</th>
                <td>{{ pregunta.estado }}</td>
                <td>{{ pregunta.correcta ? 'Sí' : 'No' }}</td>
                <td>{{ pregunta.casosExitosos }} / {{ pregunta.casosTotales }}</td>
                <td>{{ pregunta.porcentajeCasosExitosos }} %</td>
                <td>{{ pregunta.puntajeObtenido }} / {{ pregunta.puntaje }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
    <div class="acciones">
      <app-button variante="secundario" (click)="volverAlListado()">Volver a mis evaluaciones</app-button>
    </div>
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-5); align-content: start; }
    .tenue { color: var(--color-texto-suave); }
    .resumen { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: var(--espacio-4); margin: 0; }
    .resumen div { padding: var(--espacio-4); background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); }
    dt { font-size: var(--texto-minimo); color: var(--color-texto-suave); }
    dd { margin: var(--espacio-1) 0 0; font-size: 1.5rem; font-weight: 700; color: var(--color-marino-800); font-variant-numeric: tabular-nums; }
    .tabla { overflow-x: auto; background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); }
    table { width: 100%; min-width: 560px; border-collapse: collapse; }
    caption { padding: var(--espacio-4); text-align: left; font-weight: 700; }
    th, td { padding: var(--espacio-3) var(--espacio-4); text-align: left; border-top: 1px solid var(--color-borde-suave); }
    thead th { font-size: var(--texto-minimo); color: var(--color-texto-suave); }
    tbody th { font-weight: 600; }
    a { color: var(--color-marino-700); font-weight: 600; }
  `,
})
export class ResultadosPageComponent {
  private readonly servicio = inject(PresentationService);
  private readonly router = inject(Router);
  protected readonly idAsignacion = inject(ActivatedRoute).snapshot.paramMap.get('idAsignacion') ?? '';

  protected readonly resultados = signal<ResultadosAssessment | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly puedeVolverALaEvaluacion = signal(false);
  protected readonly tiempo = formatearTiempo;

  constructor() {
    this.servicio.obtenerResultados(this.idAsignacion).subscribe({
      next: (datos) => {
        this.resultados.set(datos);
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        const traducido = translateError(e);
        this.error.set(traducido.mensaje);
        this.puedeVolverALaEvaluacion.set(traducido.codigo === 'ASSESSMENT_NO_FINALIZADO');
        this.cargando.set(false);
      },
    });
  }

  protected volverAlListado(): void {
    void this.router.navigate(['/presentacion']);
  }
}
