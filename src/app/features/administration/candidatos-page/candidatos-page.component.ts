import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { IconComponent } from '../../../shared/icon/icon.component';
import { translateError } from '../../../core/error-translator';
import { CandidatosService } from '../candidatos.service';
import { Candidato } from '../models';
import { CandidatosTableComponent } from '../candidatos-table/candidatos-table.component';

@Component({
  selector: 'app-candidatos-page',
  imports: [RouterLink, AlertMessageComponent, IconComponent, CandidatosTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h1>Candidatos</h1>
      <a class="registrar" routerLink="/administracion/candidatos/nuevo"><app-icon nombre="usuarioMas" />Registrar candidato</a>
    </header>
    @if (cargando()) {
      <p role="status" class="tenue">Cargando…</p>
    }
    <app-alert-message [mensaje]="error()" />
    @if (candidatos(); as lista) {
      @if (lista.length > 0) {
        <app-candidatos-table [candidatos]="lista" />
      } @else {
        <p class="vacio">Aún no hay candidatos registrados.</p>
      }
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-5); align-content: start; }
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--espacio-4); }
    .registrar {
      display: inline-flex; align-items: center; gap: var(--espacio-3); min-height: var(--alto-control); padding: 0 var(--espacio-5);
      border: 1.5px solid var(--color-marino-800); border-radius: var(--radio-md); background: var(--color-marino-800);
      color: #fff; font-weight: 600; text-decoration: none;
    }
    .tenue, .vacio { color: var(--color-texto-suave); }
    .vacio { padding: var(--espacio-6); text-align: center; background: var(--color-superficie); border-radius: var(--radio-lg); }
  `,
})
export class CandidatosPageComponent {
  protected readonly candidatos = signal<Candidato[] | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() {
    inject(CandidatosService)
      .listar()
      .subscribe({
        next: (lista) => {
          this.candidatos.set(lista);
          this.cargando.set(false);
        },
        error: (e: unknown) => {
          this.error.set(translateError(e).mensaje);
          this.cargando.set(false);
        },
      });
  }
}
