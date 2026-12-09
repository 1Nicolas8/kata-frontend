import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Aviso } from '../../../compartido/aviso/aviso';
import { traducirError } from '../../../nucleo/traductor-errores';
import { ListaAsignaciones } from '../lista-asignaciones/lista-asignaciones';
import { Asignacion } from '../modelos';
import { PresentacionServicio } from '../presentacion.servicio';

const MENSAJE_SIN_ASIGNACIONES = 'No tienes evaluaciones asignadas.';

@Component({
  selector: 'app-pagina-asignaciones',
  imports: [Aviso, ListaAsignaciones],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Mis evaluaciones</h1>
    @if (cargando()) {
      <p role="status" class="tenue">Cargando…</p>
    }
    <app-aviso [mensaje]="error()" />
    @if (asignaciones(); as lista) {
      @if (lista.length > 0) {
        <app-lista-asignaciones
          [asignaciones]="lista"
          [iniciando]="iniciando()"
          (iniciar)="iniciar($event)"
          (continuar)="abrir($event)"
          (verResultados)="verResultados($event)"
        />
      } @else {
        <p class="vacio">{{ mensajeVacio() }}</p>
      }
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-5); align-content: start; }
    h1 { font-size: 1.75rem; }
    .tenue { color: var(--color-texto-suave); }
    .vacio { padding: var(--espacio-6); text-align: center; color: var(--color-texto-suave); background: var(--color-superficie); border-radius: var(--radio-lg); }
  `,
})
export class PaginaAsignaciones {
  private readonly servicio = inject(PresentacionServicio);
  private readonly router = inject(Router);
  protected readonly asignaciones = signal<Asignacion[] | null>(null);
  protected readonly mensajeVacio = signal(MENSAJE_SIN_ASIGNACIONES);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly iniciando = signal<string | null>(null);

  constructor() {
    this.error.set(this.servicio.tomarAviso());
    this.cargar();
  }

  protected iniciar(id: string): void {
    this.error.set(null);
    this.iniciando.set(id);
    this.servicio.iniciar(id).subscribe({
      next: () => {
        this.iniciando.set(null);
        void this.router.navigate(['/presentacion', id]);
      },
      error: (e: unknown) => {
        this.iniciando.set(null);
        this.error.set(traducirError(e).mensaje);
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
        this.error.set(traducirError(e).mensaje);
        this.cargando.set(false);
      },
    });
  }
}
