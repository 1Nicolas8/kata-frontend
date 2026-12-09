import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Icono, NombreIcono } from '../../../compartido/icono/icono';
import { MenuUsuario } from '../../../compartido/menu-usuario/menu-usuario';
import { SesionServicio } from '../../../nucleo/sesion.servicio';
import { AutenticacionServicio } from '../../autenticacion/autenticacion.servicio';

const CLAVE_PREFERENCIA = 'kata.barraLateral';
const ANCHO_PANTALLA_ESTRECHA = 900;

interface Opcion {
  ruta: string;
  nombre: string;
  icono: NombreIcono;
  exacta: boolean;
}

function leerPreferencia(): 'comprimida' | 'expandida' | null {
  try {
    const valor = localStorage.getItem(CLAVE_PREFERENCIA);
    return valor === 'comprimida' || valor === 'expandida' ? valor : null;
  } catch {
    return null;
  }
}

function guardarPreferencia(comprimida: boolean): void {
  try {
    localStorage.setItem(CLAVE_PREFERENCIA, comprimida ? 'comprimida' : 'expandida');
  } catch {
    // almacenamiento no disponible: la preferencia solo dura mientras la página siga abierta
  }
}

function arrancaComprimida(): boolean {
  const guardada = leerPreferencia();
  if (guardada !== null) return guardada === 'comprimida';
  return window.innerWidth < ANCHO_PANTALLA_ESTRECHA;
}

@Component({
  selector: 'app-layout-administracion',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, Icono, MenuUsuario],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="lateral" [class.comprimida]="comprimida()">
      <div class="cabecera">
        <p class="logotipo" aria-label="Kata">{{ comprimida() ? 'K' : 'Kata' }}</p>
        <button
          type="button"
          class="alternar"
          [attr.aria-expanded]="!comprimida()"
          [attr.aria-label]="comprimida() ? 'Expandir barra lateral' : 'Comprimir barra lateral'"
          (click)="alternar()"
        >
          <app-icono nombre="chevron" />
        </button>
      </div>
      <nav aria-label="Principal">
        @for (opcion of opciones; track opcion.ruta) {
          <a
            [routerLink]="opcion.ruta"
            routerLinkActive="activo"
            [routerLinkActiveOptions]="{ exact: opcion.exacta }"
            [attr.aria-label]="opcion.nombre"
            [attr.title]="opcion.nombre"
          >
            <app-icono [nombre]="opcion.icono" /><span class="etiqueta">{{ opcion.nombre }}</span>
          </a>
        }
      </nav>
      <app-menu-usuario
        [nombre]="sesion.usuario()?.nombre ?? ''"
        rol="Administrador"
        [compacto]="comprimida()"
        (cerrarSesion)="autenticacion.cerrarSesion()"
      />
    </aside>
    <main class="contenido"><router-outlet /></main>
  `,
  styleUrl: './layout-administracion.css',
})
export class LayoutAdministracion {
  protected readonly sesion = inject(SesionServicio);
  protected readonly autenticacion = inject(AutenticacionServicio);
  protected readonly comprimida = signal(arrancaComprimida());
  protected readonly opciones: Opcion[] = [
    { ruta: '/administracion', nombre: 'Inicio', icono: 'inicio', exacta: true },
    { ruta: '/administracion/assessments', nombre: 'Assessments', icono: 'assessments', exacta: false },
    { ruta: '/administracion/candidatos', nombre: 'Candidatos', icono: 'candidatos', exacta: false },
  ];

  protected alternar(): void {
    this.comprimida.update((valor) => !valor);
    guardarPreferencia(this.comprimida());
  }
}
