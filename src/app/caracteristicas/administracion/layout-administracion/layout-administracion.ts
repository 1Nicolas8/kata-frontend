import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Icono, NombreIcono } from '../../../compartido/icono/icono';
import { MenuUsuario } from '../../../compartido/menu-usuario/menu-usuario';
import { SesionServicio } from '../../../nucleo/sesion.servicio';
import { AutenticacionServicio } from '../../autenticacion/autenticacion.servicio';

const CLAVE_PREFERENCIA = 'kata.barraLateral';
/** Bajo este ancho (tablet y menores) la barra lateral arranca comprimida; ver breakpoints en variables.css. */
const ANCHO_PANTALLA_ESTRECHA = 1024;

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
  host: { '(document:keydown.escape)': 'cerrarMenu(true)' },
  template: `
    <header class="barra-superior">
      <p class="logotipo-movil" aria-label="Kata">K</p>
      <button
        type="button"
        class="hamburguesa"
        aria-controls="panel-lateral"
        [attr.aria-expanded]="menuAbierto()"
        [attr.aria-label]="menuAbierto() ? 'Cerrar menú' : 'Abrir menú'"
        (click)="alternarMenu()"
      >
        <app-icono [nombre]="menuAbierto() ? 'cerrar' : 'menu'" />
      </button>
      <app-menu-usuario
        class="usuario-movil"
        direccion="abajo"
        [compacto]="true"
        [nombre]="sesion.usuario()?.nombre ?? ''"
        (cerrarSesion)="autenticacion.cerrarSesion()"
      />
    </header>
    @if (menuAbierto()) {
      <div class="fondo" (click)="cerrarMenu(true)"></div>
    }
    <aside id="panel-lateral" class="lateral" [class.comprimida]="comprimida()" [class.abierto]="menuAbierto()">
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
            (click)="cerrarMenu(false)"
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

  protected readonly menuAbierto = signal(false);
  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  protected alternarMenu(): void {
    if (this.menuAbierto()) {
      this.cerrarMenu(true);
      return;
    }
    this.menuAbierto.set(true);
    afterNextRender(() => this.raiz.querySelector<HTMLElement>('nav a')?.focus(), { injector: this.injector });
  }

  /** Cierra el panel móvil; con `devolverFoco` el foco vuelve al botón de menú (Escape, fondo, botón). */
  protected cerrarMenu(devolverFoco: boolean): void {
    if (!this.menuAbierto()) return;
    this.menuAbierto.set(false);
    if (devolverFoco) {
      this.raiz.querySelector<HTMLElement>('button.hamburguesa')?.focus();
    }
  }

  protected alternar(): void {
    this.comprimida.update((valor) => !valor);
    guardarPreferencia(this.comprimida());
  }
}
