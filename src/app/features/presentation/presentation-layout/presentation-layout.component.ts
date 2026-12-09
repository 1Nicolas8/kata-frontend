import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { UserMenuComponent } from '../../../shared/user-menu/user-menu.component';
import { SessionService } from '../../../core/session.service';
import { AuthenticationService } from '../../authentication/authentication.service';

@Component({
  selector: 'app-presentation-layout',
  imports: [UserMenuComponent, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="barra">
      <p class="logotipo">Kata</p>
      <app-user-menu [nombre]="sesion.usuario()?.nombre ?? ''" direccion="abajo" (cerrarSesion)="autenticacion.cerrarSesion()" />
    </header>
    <main class="contenido"><router-outlet /></main>
  `,
  styles: `
    .barra {
      display: flex; align-items: center; justify-content: space-between; padding: var(--espacio-3) var(--espacio-5);
      background: var(--color-marino-800); color: #fff;
    }
    .logotipo { font-size: 1.5rem; font-weight: 800; }
    app-user-menu { min-width: 200px; }
    @media (max-width: 639px) {
      .barra { padding: var(--espacio-2) var(--espacio-4); }
      .logotipo { font-size: 1.25rem; }
      app-user-menu { min-width: 0; }
      .contenido { padding: var(--espacio-4); }
    }
    .contenido { max-width: 1280px; margin: 0 auto; padding: var(--espacio-5); }
  `,
})
export class PresentationLayoutComponent {
  protected readonly sesion = inject(SessionService);
  protected readonly autenticacion = inject(AuthenticationService);
}
