import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';
import { DatosSesion, SesionServicio, UsuarioSesion } from '../../nucleo/sesion.servicio';

@Injectable({ providedIn: 'root' })
export class AutenticacionServicio {
  private readonly http = inject(HttpClient);
  private readonly sesion = inject(SesionServicio);
  private readonly router = inject(Router);

  iniciarSesion(correo: string, clave: string): Observable<UsuarioSesion> {
    return this.http.post<DatosSesion>('/api/autenticacion/inicio-sesion', { correo, clave }).pipe(
      tap((datos) => this.sesion.iniciar(datos)),
      map((datos) => datos.usuario),
    );
  }

  cerrarSesion(): void {
    this.sesion.cerrar();
    void this.router.navigateByUrl('/inicio-sesion');
  }
}
