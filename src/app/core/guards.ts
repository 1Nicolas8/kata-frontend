import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { IdRol } from './roles';
import { SessionService } from './session.service';

export const authenticationGuard: CanActivateFn = () => {
  if (inject(SessionService).estaAutenticado()) return true;
  return inject(Router).createUrlTree(['/inicio-sesion']);
};

export function rolGuard(rolPermitido: IdRol): CanActivateFn {
  return () => {
    const sesion = inject(SessionService);
    const router = inject(Router);
    if (!sesion.estaAutenticado()) return router.createUrlTree(['/inicio-sesion']);
    if (sesion.rol() === rolPermitido) return true;
    return router.createUrlTree(['/acceso-denegado']);
  };
}
