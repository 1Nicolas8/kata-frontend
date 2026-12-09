import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icono } from '../../../compartido/icono/icono';
import { TarjetaContador } from '../../../compartido/tarjeta-contador/tarjeta-contador';
import { primerNombre, saludoSegunHora } from '../../../compartido/utilidades/texto';
import { SesionServicio } from '../../../nucleo/sesion.servicio';
import { AssessmentsServicio } from '../assessments.servicio';
import { CandidatosServicio } from '../candidatos.servicio';

type Estado = 'cargando' | 'listo' | 'error';

@Component({
  selector: 'app-pagina-inicio-administracion',
  imports: [RouterLink, Icono, TarjetaContador],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pagina-inicio-administracion.html',
  styleUrl: './pagina-inicio-administracion.css',
})
export class PaginaInicioAdministracion {
  protected readonly saludo = `${saludoSegunHora(new Date().getHours())}, ${primerNombre(
    inject(SesionServicio).usuario()?.nombre ?? '',
  )}`;

  protected readonly estadoAssessments = signal<Estado>('cargando');
  protected readonly totalAssessments = signal<number | null>(null);
  protected readonly estadoCandidatos = signal<Estado>('cargando');
  protected readonly totalCandidatos = signal<number | null>(null);

  constructor() {
    inject(AssessmentsServicio)
      .listar()
      .subscribe({
        next: (lista) => {
          this.totalAssessments.set(lista.length);
          this.estadoAssessments.set('listo');
        },
        error: () => this.estadoAssessments.set('error'),
      });
    inject(CandidatosServicio)
      .listar()
      .subscribe({
        next: (lista) => {
          this.totalCandidatos.set(lista.length);
          this.estadoCandidatos.set('listo');
        },
        error: () => this.estadoCandidatos.set('error'),
      });
  }
}
