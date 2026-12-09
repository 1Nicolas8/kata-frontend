import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { IconButtonComponent } from '../../../shared/icon-button/icon-button.component';
import { formatDate } from '../../../shared/utils/date';
import { translateError } from '../../../core/error-translator';
import { ResumenEnvio } from '../models';
import { ResultadosService } from '../resultados.service';

@Component({
  selector: 'app-envios-history-page',
  imports: [RouterLink, AlertMessageComponent, IconButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav aria-label="Migas">
      <a routerLink="/administracion/resultados">Resultados</a> /
      <a [routerLink]="['/administracion/resultados', idAsignacion]">Detalle</a> / Historial
    </nav>
    <h1 tabindex="-1">Historial de envíos</h1>
    @if (cargando()) {
      <p role="status" class="tenue">Cargando…</p>
    }
    <app-alert-message [mensaje]="error()" />
    @if (envios(); as lista) {
      @if (lista.length > 0) {
        <table>
          <thead>
            <tr>
              <th scope="col">Fecha</th>
              <th scope="col">Lenguaje</th>
              <th scope="col">Estado</th>
              <th scope="col">Casos exitosos</th>
              <th scope="col">Puntaje</th>
              <th scope="col">Acciones</th>
            </tr>
          </thead>
          <tbody>
            @for (envio of lista; track envio.id) {
              <tr>
                <td data-label="Fecha">
                  {{ fecha(envio.fechaEnvio) }}
                  @if (envio.esCalificado) {
                    <span class="insignia-calificado">Calificado</span>
                  }
                </td>
                <td data-label="Lenguaje">{{ envio.lenguaje.nombre }}</td>
                <td data-label="Estado">{{ envio.estado }}</td>
                <td data-label="Casos exitosos">{{ envio.casosExitosos }} / {{ envio.casosTotales }}</td>
                <td data-label="Puntaje">{{ envio.puntajeObtenido }}</td>
                <td data-label="Acciones">
                  <app-icon-button
                    icono="codigo"
                    [etiqueta]="'Ver código del envío de ' + fecha(envio.fechaEnvio)"
                    (pulsar)="verCodigo(envio)"
                  />
                </td>
              </tr>
            }
          </tbody>
        </table>
      } @else {
        <p class="vacio">Esta pregunta no tiene envíos</p>
      }
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-5); align-content: start; }
    nav a { color: var(--color-marino-800); font-weight: 600; }
    nav, .tenue, .vacio { color: var(--color-texto-suave); }
    nav { font-size: var(--texto-pequeno); }
    .vacio { padding: var(--espacio-6); text-align: center; background: var(--color-superficie); border-radius: var(--radio-lg); }
    .insignia-calificado { margin-left: var(--espacio-2); padding: 2px var(--espacio-3); border-radius: 999px; background: var(--color-exito-fondo); color: var(--color-exito); font-size: var(--texto-minimo); }
    table { width: 100%; border-collapse: collapse; background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); overflow: hidden; }
    th, td { padding: var(--espacio-3) var(--espacio-4); text-align: left; border-bottom: 1px solid var(--color-borde-suave); }
    th { color: var(--color-texto-suave); font-weight: 500; font-size: var(--texto-pequeno); }
    tbody tr:last-child td { border-bottom: 0; }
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
export class EnviosHistoryPageComponent {
  private readonly router = inject(Router);
  private readonly parametros = inject(ActivatedRoute).snapshot.paramMap;
  protected readonly idAsignacion = this.parametros.get('idAsignacion')!;
  protected readonly envios = signal<ResumenEnvio[] | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly fecha = formatDate;

  constructor() {
    const raiz = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => raiz.querySelector<HTMLElement>('h1')?.focus(), { injector: inject(Injector) });
    inject(ResultadosService)
      .listarEnvios(this.idAsignacion, this.parametros.get('idPregunta')!)
      .subscribe({
        next: (lista) => {
          this.envios.set(lista);
          this.cargando.set(false);
        },
        error: (e: unknown) => {
          this.error.set(translateError(e).mensaje);
          this.cargando.set(false);
        },
      });
  }

  protected verCodigo(envio: ResumenEnvio): void {
    void this.router.navigate(['/administracion/envios', envio.id]);
  }
}
