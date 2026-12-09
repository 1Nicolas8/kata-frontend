import { Injectable, computed, signal } from '@angular/core';
import { IdRol, esIdRol } from './roles';

export interface UsuarioSesion {
  id: string;
  nombre: string;
  rol: IdRol;
}

export interface DatosSesion {
  token: string;
  usuario: UsuarioSesion;
}

const CLAVE_ALMACENAMIENTO = 'kata.sesion';

function esDatosSesion(valor: unknown): valor is DatosSesion {
  if (typeof valor !== 'object' || valor === null) return false;
  const { token, usuario } = valor as Record<string, unknown>;
  if (typeof token !== 'string' || typeof usuario !== 'object' || usuario === null) return false;
  const { id, nombre, rol } = usuario as Record<string, unknown>;
  return typeof id === 'string' && typeof nombre === 'string' && esIdRol(rol);
}

function leerAlmacenada(): DatosSesion | null {
  try {
    const crudo = sessionStorage.getItem(CLAVE_ALMACENAMIENTO);
    if (crudo === null) return null;
    const datos: unknown = JSON.parse(crudo);
    if (esDatosSesion(datos)) return datos;
    sessionStorage.removeItem(CLAVE_ALMACENAMIENTO);
  } catch {
    try {
      sessionStorage.removeItem(CLAVE_ALMACENAMIENTO);
    } catch {
      // almacenamiento no disponible: la sesión vive solo en memoria
    }
  }
  return null;
}

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly datos = signal<DatosSesion | null>(leerAlmacenada());
  private aviso: string | null = null;

  readonly usuario = computed(() => this.datos()?.usuario ?? null);
  readonly token = computed(() => this.datos()?.token ?? null);
  readonly rol = computed(() => this.datos()?.usuario.rol ?? null);
  readonly estaAutenticado = computed(() => this.datos() !== null);

  iniciar(datos: DatosSesion): void {
    this.datos.set(datos);
    try {
      sessionStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(datos));
    } catch {
      // almacenamiento no disponible: la sesión vive solo en memoria
    }
  }

  cerrar(): void {
    this.datos.set(null);
    try {
      sessionStorage.removeItem(CLAVE_ALMACENAMIENTO);
    } catch {
      // almacenamiento no disponible
    }
  }

  avisar(mensaje: string): void {
    this.aviso = mensaje;
  }

  consumirAviso(): string | null {
    const mensaje = this.aviso;
    this.aviso = null;
    return mensaje;
  }
}
