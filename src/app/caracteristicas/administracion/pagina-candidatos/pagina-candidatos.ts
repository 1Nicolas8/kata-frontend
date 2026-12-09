import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Aviso } from '../../../compartido/aviso/aviso';
import { Icono } from '../../../compartido/icono/icono';
import { traducirError } from '../../../nucleo/traductor-errores';
import { CandidatosServicio } from '../candidatos.servicio';
import { Candidato } from '../modelos';
import { TablaCandidatos } from '../tabla-candidatos/tabla-candidatos';

@Component({
  selector: 'app-pagina-candidatos',
  imports: [RouterLink, Aviso, Icono, TablaCandidatos],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h1>Candidatos</h1>
      <a class="registrar" routerLink="/administracion/candidatos/nuevo"><app-icono nombre="usuarioMas" />Registrar candidato</a>
    </header>
    @if (cargando()) {
      <p role="status" class="tenue">Cargando…</p>
    }
    <app-aviso [mensaje]="error()" />
    @if (candidatos(); as lista) {
      @if (lista.length > 0) {
        <app-tabla-candidatos [candidatos]="lista" />
      } @else {
        <p class="vacio">Aún no hay candidatos registrados.</p>
      }
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-5); align-content: start; }
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--espacio-4); }
    h1 { font-size: 1.75rem; }
    .registrar {
      display: inline-flex; align-items: center; gap: var(--espacio-3); min-height: 44px; padding: 0 var(--espacio-5);
      border: 1.5px solid var(--color-marino-800); border-radius: var(--radio-md); background: var(--color-marino-800);
      color: #fff; font-weight: 600; text-decoration: none;
    }
    .tenue, .vacio { color: var(--color-texto-suave); }
    .vacio { padding: var(--espacio-6); text-align: center; background: var(--color-superficie); border-radius: var(--radio-lg); }
  `,
})
export class PaginaCandidatos {
  protected readonly candidatos = signal<Candidato[] | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() {
    inject(CandidatosServicio)
      .listar()
      .subscribe({
        next: (lista) => {
          this.candidatos.set(lista);
          this.cargando.set(false);
        },
        error: (e: unknown) => {
          this.error.set(traducirError(e).mensaje);
          this.cargando.set(false);
        },
      });
  }
}
