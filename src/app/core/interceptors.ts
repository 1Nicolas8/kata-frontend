import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { translateError } from './error-translator';
import { SessionService } from './session.service';

const CODIGOS_SESION_INVALIDA = ['SESION_EXPIRADA', 'TOKEN_INVALIDO'];

export const authorizationInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const token = inject(SessionService).token();
  if (token === null || !peticion.url.startsWith('/api')) return siguiente(peticion);
  return siguiente(peticion.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};

export const errorInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const sesion = inject(SessionService);
  const router = inject(Router);
  return siguiente(peticion).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        const codigo = (error.error as { codigo?: unknown } | null)?.codigo;
        if (typeof codigo === 'string' && CODIGOS_SESION_INVALIDA.includes(codigo)) {
          const mensaje = (error.error as { mensaje?: unknown }).mensaje;
          sesion.cerrar();
          if (typeof mensaje === 'string') sesion.avisar(mensaje);
          void router.navigate(['/inicio-sesion']);
        }
      }
      if (error instanceof HttpErrorResponse && error.status === 403 && sesion.estaAutenticado()) {
        const traducido = translateError(error);
        if (traducido.codigo === 'CUENTA_INACTIVA') {
          sesion.cerrar();
          sesion.avisar(traducido.mensaje);
          void router.navigate(['/inicio-sesion']);
        }
      }
      return throwError(() => error);
    }),
  );
};
