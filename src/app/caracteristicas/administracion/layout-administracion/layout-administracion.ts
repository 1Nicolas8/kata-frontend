import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Icono } from '../../../compartido/icono/icono';
import { MenuUsuario } from '../../../compartido/menu-usuario/menu-usuario';
import { SesionServicio } from '../../../nucleo/sesion.servicio';
import { AutenticacionServicio } from '../../autenticacion/autenticacion.servicio';

@Component({
  selector: 'app-layout-administracion',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, Icono, MenuUsuario],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="lateral">
      <p class="logotipo">Kata</p>
      <nav aria-label="Principal">
        <a routerLink="/administracion" routerLinkActive="activo" [routerLinkActiveOptions]="{ exact: true }">
          <app-icono nombre="inicio" />Inicio
        </a>
        <a routerLink="/administracion/assessments" routerLinkActive="activo">
          <app-icono nombre="assessments" />Assessments
        </a>
        <a routerLink="/administracion/candidatos" routerLinkActive="activo">
          <app-icono nombre="candidatos" />Candidatos
        </a>
      </nav>
      <app-menu-usuario [nombre]="sesion.usuario()?.nombre ?? ''" (cerrarSesion)="autenticacion.cerrarSesion()" />
    </aside>
    <main class="contenido"><router-outlet /></main>
  `,
  styleUrl: './layout-administracion.css',
})
export class LayoutAdministracion {
  protected readonly sesion = inject(SesionServicio);
  protected readonly autenticacion = inject(AutenticacionServicio);
}
