import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { rutaInicialPorRol } from '../../../core/roles';
import { SessionService } from '../../../core/session.service';

@Component({
  selector: 'app-access-denied-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="contenido">
      <h1>Acceso denegado</h1>
      <p role="alert">No cuentas con permisos para realizar esta acción.</p>
      <a [routerLink]="destino()">Volver</a>
    </main>
  `,
  styles: `
    .contenido {
      display: grid; gap: var(--espacio-4); justify-items: center; align-content: center; min-height: 100vh;
      padding: var(--espacio-7); text-align: center;
    }
    a { color: var(--color-marino-800); font-weight: 600; }
  `,
})
export class AccessDeniedPageComponent {
  private readonly sesion = inject(SessionService);
  protected readonly destino = computed(() => {
    const rol = this.sesion.rol();
    return rol === null ? '/inicio-sesion' : rutaInicialPorRol(rol);
  });
}
