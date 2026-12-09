import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { translateError } from '../../../core/error-translator';
import { AsignacionesListComponent } from '../asignaciones-list/asignaciones-list.component';
import { Asignacion } from '../models';
import { RecordingNoticeComponent } from '../recording-notice/recording-notice.component';
import { PresentationService } from '../presentation.service';

const MENSAJE_SIN_ASIGNACIONES = 'No tienes evaluaciones asignadas.';

@Component({
  selector: 'app-asignaciones-page',
  imports: [AlertMessageComponent, AsignacionesListComponent, RecordingNoticeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Mis evaluaciones</h1>
    @if (cargando()) {
      <p role="status" class="tenue">Cargando…</p>
    }
    <app-alert-message [mensaje]="error()" />
    @if (asignaciones(); as lista) {
      @if (lista.length > 0) {
        <app-asignaciones-list
          [asignaciones]="lista"
          [iniciando]="iniciando()"
          (iniciar)="pedirAviso($event)"
          (continuar)="abrir($event)"
          (verResultados)="verResultados($event)"
        />
      } @else {
        <p class="vacio">{{ mensajeVacio() }}</p>
      }
    }
    @if (avisoParaId(); as id) {
      <app-recording-notice [procesando]="iniciando() !== null" (aceptar)="iniciar(id)" (cancelar)="avisoParaId.set(null)" />
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-5); align-content: start; }
    .tenue { color: var(--color-texto-suave); }
    .vacio { padding: var(--espacio-6); text-align: center; color: var(--color-texto-suave); background: var(--color-superficie); border-radius: var(--radio-lg); }
  `,
})
export class AsignacionesPageComponent {
  private readonly servicio = inject(PresentationService);
  private readonly router = inject(Router);
  protected readonly asignaciones = signal<Asignacion[] | null>(null);
  protected readonly mensajeVacio = signal(MENSAJE_SIN_ASIGNACIONES);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly iniciando = signal<string | null>(null);
  /** Asignación cuyo aviso de grabación está abierto; no se inicia hasta que el candidato lo acepta. */
  protected readonly avisoParaId = signal<string | null>(null);

  constructor() {
    this.error.set(this.servicio.tomarAviso());
    this.cargar();
  }

  protected pedirAviso(id: string): void {
    this.error.set(null);
    this.avisoParaId.set(id);
  }

  protected iniciar(id: string): void {
    this.error.set(null);
    this.iniciando.set(id);
    this.servicio.iniciar(id).subscribe({
      next: () => {
        this.iniciando.set(null);
        this.avisoParaId.set(null);
        void this.router.navigate(['/presentacion', id]);
      },
      error: (e: unknown) => {
        this.iniciando.set(null);
        this.avisoParaId.set(null);
        this.error.set(translateError(e).mensaje);
        this.cargar();
      },
    });
  }

  protected abrir(id: string): void {
    void this.router.navigate(['/presentacion', id]);
  }

  protected verResultados(id: string): void {
    void this.router.navigate(['/presentacion', id, 'resultados']);
  }

  private cargar(): void {
    this.servicio.listar().subscribe({
      next: (respuesta) => {
        this.mensajeVacio.set(respuesta.mensaje ?? MENSAJE_SIN_ASIGNACIONES);
        this.asignaciones.set(respuesta.asignaciones);
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.error.set(translateError(e).mensaje);
        this.cargando.set(false);
      },
    });
  }
}
