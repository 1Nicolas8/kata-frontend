import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MenuUsuario } from '../../../compartido/menu-usuario/menu-usuario';
import { SesionServicio } from '../../../nucleo/sesion.servicio';
import { AutenticacionServicio } from '../../autenticacion/autenticacion.servicio';

@Component({
  selector: 'app-pagina-presentacion',
  imports: [MenuUsuario, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="barra">
      <p class="logotipo">Kata</p>
      <app-menu-usuario [nombre]="sesion.usuario()?.nombre ?? ''" direccion="abajo" (cerrarSesion)="autenticacion.cerrarSesion()" />
    </header>
    <main class="contenido"><router-outlet /></main>
  `,
  styles: `
    .barra {
      display: flex; align-items: center; justify-content: space-between; padding: var(--espacio-3) var(--espacio-5);
      background: var(--color-marino-800); color: #fff;
    }
    .logotipo { font-size: 1.5rem; font-weight: 800; }
    app-menu-usuario { min-width: 200px; }
    @media (max-width: 639px) {
      .barra { padding: var(--espacio-2) var(--espacio-4); }
      .logotipo { font-size: 1.25rem; }
      app-menu-usuario { min-width: 0; }
      .contenido { padding: var(--espacio-4); }
    }
    .contenido { max-width: 1280px; margin: 0 auto; padding: var(--espacio-5); }
  `,
})
export class PaginaPresentacion {
  protected readonly sesion = inject(SesionServicio);
  protected readonly autenticacion = inject(AutenticacionServicio);
}
