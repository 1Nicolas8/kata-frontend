import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { SesionServicio } from './sesion.servicio';

const CODIGOS_SESION_INVALIDA = ['SESION_EXPIRADA', 'TOKEN_INVALIDO'];

export const autorizacionInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const token = inject(SesionServicio).token();
  if (token === null || !peticion.url.startsWith('/api')) return siguiente(peticion);
  return siguiente(peticion.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};

export const erroresInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const sesion = inject(SesionServicio);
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
      return throwError(() => error);
    }),
  );
};
