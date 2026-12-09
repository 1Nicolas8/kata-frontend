import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { IconButtonComponent } from '../../../shared/icon-button/icon-button.component';
import { formatDate } from '../../../shared/utils/date';
import { formatDuration } from '../../../shared/utils/duration';
import { isHttpsUrl } from '../../../shared/utils/url';
import { translateError } from '../../../core/error-translator';
import { DetalleResultado, PreguntaResultado } from '../models';
import { ResultadosService } from '../resultados.service';

@Component({
  selector: 'app-resultado-detail-page',
  imports: [RouterLink, AlertMessageComponent, IconButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav aria-label="Migas"><a routerLink="/administracion/resultados">Resultados</a> / Detalle</nav>
    <h1 tabindex="-1">Detalle del resultado</h1>
    @if (cargando()) {
      <p role="status" class="tenue">Cargando…</p>
    }
    <app-alert-message [mensaje]="error()" />
    @if (detalle(); as resultado) {
      <dl class="encabezado">
        <div><dt>Candidato</dt><dd>{{ resultado.candidato.nombre }} <span class="tenue">{{ resultado.candidato.correo }}</span></dd></div>
        <div><dt>Assessment</dt><dd>{{ resultado.assessment.nombre }}</dd></div>
        <div><dt>Estado</dt><dd><span class="estado" [class.en-curso]="resultado.estado === 'En curso'">{{ resultado.estado }}</span></dd></div>
        <div><dt>Puntaje total</dt><dd>{{ resultado.puntajeObtenido }} / {{ resultado.puntajeMaximo }}</dd></div>
        <div><dt>Tiempo consumido</dt><dd>{{ duracion(resultado.tiempoConsumidoSegundos) }}</dd></div>
      </dl>
      <section class="grabacion" aria-labelledby="titulo-grabacion">
        <h2 id="titulo-grabacion">Grabación de la sesión</h2>
        @if (resultado.grabacion.aceptadaEn === null) {
          <p>Sin aceptación registrada</p>
        } @else {
          <p>Aviso aceptado el {{ fecha(resultado.grabacion.aceptadaEn) }}</p>
        }
        @if (resultado.grabacion.url !== null && esHttps(resultado.grabacion.url)) {
          <a [href]="resultado.grabacion.url" target="_blank" rel="noopener noreferrer">Ver grabación</a>
        } @else {
          <p class="tenue">Grabación no disponible</p>
        }
      </section>
      <table>
        <thead>
          <tr>
            <th scope="col">Pregunta</th>
            <th scope="col">Lenguaje</th>
            <th scope="col">Casos exitosos</th>
            <th scope="col">Puntaje</th>
            <th scope="col">Envíos</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          @for (pregunta of resultado.preguntas; track pregunta.id) {
            <tr>
              <td data-label="Pregunta">{{ pregunta.orden }}. {{ pregunta.titulo }}</td>
              <td data-label="Lenguaje">{{ pregunta.lenguaje?.nombre ?? '—' }}</td>
              <td data-label="Casos exitosos">{{ pregunta.casosExitosos }} / {{ pregunta.casosTotales }}</td>
              <td data-label="Puntaje">{{ pregunta.puntajeObtenido }} / {{ pregunta.puntajeMaximo }}</td>
              <td data-label="Envíos">{{ pregunta.sinEnvios ? 'Sin envíos' : pregunta.cantidadEnvios }}</td>
              <td data-label="Acciones">
                <div class="acciones">
                  <app-icon-button
                    icono="historial"
                    [etiqueta]="'Ver historial de ' + pregunta.titulo"
                    [deshabilitado]="pregunta.sinEnvios"
                    (pulsar)="verHistorial(resultado, pregunta)"
                  />
                  <app-icon-button
                    icono="codigo"
                    [etiqueta]="'Ver código de ' + pregunta.titulo"
                    [deshabilitado]="pregunta.sinEnvios"
                    (pulsar)="verCodigo(resultado, pregunta)"
                  />
                </div>
              </td>
            </tr>
          }
        </tbody>
      </table>
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-5); align-content: start; }
    .grabacion { display: grid; gap: var(--espacio-2); padding: var(--espacio-5); background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); }
    .grabacion h2 { font-size: var(--texto-subseccion); }
    .grabacion a { color: var(--color-marino-800); font-weight: 600; }
    nav a { color: var(--color-marino-800); font-weight: 600; }
    nav, .tenue { color: var(--color-texto-suave); font-size: var(--texto-pequeno); }
    .encabezado { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: var(--espacio-4); margin: 0; padding: var(--espacio-5); background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); }
    dt { color: var(--color-texto-suave); font-size: var(--texto-pequeno); }
    dd { margin: 0; font-weight: 600; }
    .estado { padding: 2px var(--espacio-3); border-radius: 999px; background: var(--color-exito-fondo); color: var(--color-exito); font-size: var(--texto-minimo); }
    .estado.en-curso { background: var(--color-borde-suave); color: var(--color-texto-suave); }
    table { width: 100%; border-collapse: collapse; background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); overflow: hidden; }
    th, td { padding: var(--espacio-3) var(--espacio-4); text-align: left; border-bottom: 1px solid var(--color-borde-suave); }
    th { color: var(--color-texto-suave); font-weight: 500; font-size: var(--texto-pequeno); }
    tbody tr:last-child td { border-bottom: 0; }
    .acciones { display: flex; flex-wrap: wrap; gap: var(--espacio-2); }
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
export class ResultadoDetailPageComponent {
  private readonly router = inject(Router);
  private readonly servicio = inject(ResultadosService);
  private readonly idAsignacion = inject(ActivatedRoute).snapshot.paramMap.get('idAsignacion')!;
  protected readonly detalle = signal<DetalleResultado | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly duracion = formatDuration;
  protected readonly fecha = formatDate;
  protected readonly esHttps = isHttpsUrl;

  constructor() {
    const raiz = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => raiz.querySelector<HTMLElement>('h1')?.focus(), { injector: inject(Injector) });
    this.servicio.obtener(this.idAsignacion).subscribe({
      next: (detalle) => {
        this.detalle.set(detalle);
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.error.set(translateError(e).mensaje);
        this.cargando.set(false);
      },
    });
  }

  protected verHistorial(resultado: DetalleResultado, pregunta: PreguntaResultado): void {
    void this.router.navigate(['/administracion/resultados', resultado.idAsignacion, 'preguntas', pregunta.id, 'envios']);
  }

  /** El detalle no trae el identificador del envío calificado: se obtiene del historial de la pregunta. */
  protected verCodigo(resultado: DetalleResultado, pregunta: PreguntaResultado): void {
    this.error.set(null);
    this.servicio.listarEnvios(resultado.idAsignacion, pregunta.id).subscribe({
      next: (envios) => {
        const calificado = envios.find((e) => e.esCalificado);
        if (calificado === undefined) {
          this.error.set('No se encontró el envío calificado de la pregunta.');
          return;
        }
        void this.router.navigate(['/administracion/envios', calificado.id]);
      },
      error: (e: unknown) => this.error.set(translateError(e).mensaje),
    });
  }
}
