import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { IdRol } from './roles';
import { SesionServicio } from './sesion.servicio';

export const autenticacionGuard: CanActivateFn = () => {
  if (inject(SesionServicio).estaAutenticado()) return true;
  return inject(Router).createUrlTree(['/inicio-sesion']);
};

export function rolGuard(rolPermitido: IdRol): CanActivateFn {
  return () => {
    const sesion = inject(SesionServicio);
    const router = inject(Router);
    if (!sesion.estaAutenticado()) return router.createUrlTree(['/inicio-sesion']);
    if (sesion.rol() === rolPermitido) return true;
    return router.createUrlTree(['/acceso-denegado']);
  };
}
