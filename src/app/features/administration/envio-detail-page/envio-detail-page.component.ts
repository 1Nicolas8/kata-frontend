import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { LenguajeEditor } from '../../../shared/code-editor/editor-loader';
import { CodeEditorComponent } from '../../../shared/code-editor/code-editor.component';
import { formatDate } from '../../../shared/utils/date';
import { translateError } from '../../../core/error-translator';
import { LENGUAJE_EDITOR_POR_ID } from '../../presentation/plantillas';
import { DetalleEnvio } from '../models';
import { ResultadosService } from '../resultados.service';

@Component({
  selector: 'app-envio-detail-page',
  imports: [RouterLink, AlertMessageComponent, CodeEditorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav aria-label="Migas">
      <a routerLink="/administracion/resultados">Resultados</a>
      @if (envio(); as e) {
        / <a [routerLink]="['/administracion/resultados', e.idAsignacion]">Detalle</a> /
        <a [routerLink]="['/administracion/resultados', e.idAsignacion, 'preguntas', e.idPregunta, 'envios']">Historial</a>
      }
    </nav>
    <h1 tabindex="-1">Código del envío</h1>
    @if (cargando()) {
      <p role="status" class="tenue">Cargando…</p>
    }
    <app-alert-message [mensaje]="error()" />
    @if (envio(); as e) {
      <dl class="encabezado">
        <div><dt>Lenguaje</dt><dd>{{ e.lenguaje.nombre }}</dd></div>
        <div><dt>Fecha</dt><dd>{{ fecha(e.fechaEnvio) }}</dd></div>
        <div><dt>Estado</dt><dd>{{ e.estado }}</dd></div>
        <div><dt>Casos exitosos</dt><dd>{{ e.casosExitosos }} / {{ e.casosTotales }}</dd></div>
        <div><dt>Puntaje</dt><dd>{{ e.puntajeObtenido }}</dd></div>
      </dl>
      <app-code-editor [codigo]="e.codigoFuente" [lenguaje]="lenguajeEditor(e.lenguaje.id)" [soloLectura]="true" />
      @if (e.salidaCompilacion) {
        <section class="compilacion" aria-labelledby="titulo-compilacion">
          <h2 id="titulo-compilacion">Salida de compilación</h2>
          <pre>{{ e.salidaCompilacion }}</pre>
        </section>
      }
      @if (e.casos.length > 0) {
        <h2>Resultado por caso de prueba</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">Entrada</th>
              <th scope="col">Salida esperada</th>
              <th scope="col">Salida obtenida</th>
              <th scope="col">Resultado</th>
              <th scope="col">Error</th>
              <th scope="col">Tiempo</th>
            </tr>
          </thead>
          <tbody>
            @for (caso of e.casos; track $index) {
              <tr>
                <td data-label="Entrada">
                  {{ caso.entrada ?? '—' }}
                  @if (caso.esOculto) {
                    <span class="insignia-oculto">Oculto</span>
                  }
                </td>
                <td data-label="Salida esperada">{{ caso.salidaEsperada }}</td>
                <td data-label="Salida obtenida">{{ caso.salidaObtenida ?? '—' }}</td>
                <td data-label="Resultado">{{ caso.exitoso ? 'Exitoso' : 'Fallido' }}</td>
                <td data-label="Error">{{ caso.error ?? '—' }}</td>
                <td data-label="Tiempo">{{ caso.tiempoMs === null ? '—' : caso.tiempoMs + ' ms' }}</td>
              </tr>
            }
          </tbody>
        </table>
      }
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-5); align-content: start; }
    nav a { color: var(--color-marino-800); font-weight: 600; }
    nav, .tenue { color: var(--color-texto-suave); font-size: var(--texto-pequeno); }
    .encabezado { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: var(--espacio-4); margin: 0; padding: var(--espacio-5); background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); }
    dt { color: var(--color-texto-suave); font-size: var(--texto-pequeno); }
    dd { margin: 0; font-weight: 600; }
    .compilacion pre { margin: 0; padding: var(--espacio-4); overflow-x: auto; background: var(--color-error-fondo); color: var(--color-error); border-radius: var(--radio-md); white-space: pre-wrap; }
    table { width: 100%; border-collapse: collapse; background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); overflow: hidden; }
    th, td { padding: var(--espacio-3) var(--espacio-4); text-align: left; border-bottom: 1px solid var(--color-borde-suave); }
    th { color: var(--color-texto-suave); font-weight: 500; font-size: var(--texto-pequeno); }
    tbody tr:last-child td { border-bottom: 0; }
    .insignia-oculto { margin-left: var(--espacio-2); padding: 2px var(--espacio-3); border-radius: 999px; background: var(--color-borde-suave); color: var(--color-texto-suave); font-size: var(--texto-minimo); }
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
export class EnvioDetailPageComponent {
  protected readonly envio = signal<DetalleEnvio | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly fecha = formatDate;

  /** Un lenguaje que el editor aún no conoce se resalta como Python. */
  protected lenguajeEditor(idLenguaje: number): LenguajeEditor {
    return LENGUAJE_EDITOR_POR_ID[idLenguaje] ?? 'python';
  }

  constructor() {
    const raiz = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => raiz.querySelector<HTMLElement>('h1')?.focus(), { injector: inject(Injector) });
    const idEnvio = inject(ActivatedRoute).snapshot.paramMap.get('idEnvio')!;
    inject(ResultadosService)
      .obtenerEnvio(idEnvio)
      .subscribe({
        next: (envio) => {
          this.envio.set(envio);
          this.cargando.set(false);
        },
        error: (e: unknown) => {
          this.error.set(translateError(e).mensaje);
          this.cargando.set(false);
        },
      });
  }
}
