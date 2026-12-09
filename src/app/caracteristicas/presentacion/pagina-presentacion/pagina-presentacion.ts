import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MenuUsuario } from '../../../compartido/menu-usuario/menu-usuario';
import { SesionServicio } from '../../../nucleo/sesion.servicio';
import { AutenticacionServicio } from '../../autenticacion/autenticacion.servicio';

@Component({
  selector: 'app-pagina-presentacion',
  imports: [MenuUsuario],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="barra">
      <p class="logotipo">Kata</p>
      <app-menu-usuario [nombre]="sesion.usuario()?.nombre ?? ''" direccion="abajo" (cerrarSesion)="autenticacion.cerrarSesion()" />
    </header>
    <main class="contenido"></main>
  `,
  styles: `
    .barra {
      display: flex; align-items: center; justify-content: space-between; padding: var(--espacio-3) var(--espacio-5);
      background: var(--color-marino-800); color: #fff;
    }
    .logotipo { font-size: 1.5rem; font-weight: 800; }
    app-menu-usuario { min-width: 200px; }
  `,
})
export class PaginaPresentacion {
  protected readonly sesion = inject(SesionServicio);
  protected readonly autenticacion = inject(AutenticacionServicio);
}
