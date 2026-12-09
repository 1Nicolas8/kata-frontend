import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { translateError } from '../../../core/error-translator';
import { AssessmentsService } from '../assessments.service';
import { CandidatosService } from '../candidatos.service';
import { ResumenResultado } from '../models';
import { ResultadosService } from '../resultados.service';
import { ResultadosTableComponent } from '../resultados-table/resultados-table.component';

interface Opcion {
  id: string;
  nombre: string;
}

@Component({
  selector: 'app-resultados-list-page',
  imports: [AlertMessageComponent, ResultadosTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 tabindex="-1">Resultados</h1>
    <div class="filtros">
      <div class="campo">
        <label for="filtro-assessment">Assessment</label>
        <select id="filtro-assessment" (change)="filtrarAssessment($event)">
          <option value="">Todos</option>
          @for (assessment of assessments(); track assessment.id) {
            <option [value]="assessment.id">{{ assessment.nombre }}</option>
          }
        </select>
      </div>
      <div class="campo">
        <label for="filtro-candidato">Candidato</label>
        <select id="filtro-candidato" (change)="filtrarCandidato($event)">
          <option value="">Todos</option>
          @for (candidato of candidatos(); track candidato.id) {
            <option [value]="candidato.id">{{ candidato.nombre }}</option>
          }
        </select>
      </div>
    </div>
    @if (cargando()) {
      <p role="status" class="tenue">Cargando…</p>
    }
    <app-alert-message [mensaje]="error()" />
    @if (resultados(); as lista) {
      @if (lista.length > 0) {
        <app-resultados-table [resultados]="lista" (ver)="ver($event)" />
      } @else {
        <p class="vacio">{{ hayFiltros() ? 'No hay resultados con ese filtro' : 'Aún no hay resultados' }}</p>
      }
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-5); align-content: start; }
    .filtros { display: flex; flex-wrap: wrap; gap: var(--espacio-4); }
    .campo { display: grid; gap: var(--espacio-2); min-width: min(100%, 16rem); }
    label { color: var(--color-texto-suave); font-size: var(--texto-pequeno); }
    select {
      min-height: var(--alto-control); padding: 0 var(--espacio-4); border: 1.5px solid var(--color-borde);
      border-radius: var(--radio-md); background: var(--color-superficie); color: inherit; font: inherit;
    }
    select:focus-visible { outline: 0; box-shadow: var(--foco); }
    .tenue, .vacio { color: var(--color-texto-suave); }
    .vacio { padding: var(--espacio-6); text-align: center; background: var(--color-superficie); border-radius: var(--radio-lg); }
  `,
})
export class ResultadosListPageComponent {
  private readonly router = inject(Router);
  private readonly servicio = inject(ResultadosService);
  protected readonly resultados = signal<ResumenResultado[] | null>(null);
  protected readonly assessments = signal<Opcion[]>([]);
  protected readonly candidatos = signal<Opcion[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  private idAssessment = '';
  private idCandidato = '';

  constructor() {
    const raiz = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => raiz.querySelector<HTMLElement>('h1')?.focus(), { injector: inject(Injector) });
    // Los filtros son una ayuda: si sus listados fallan, el listado de resultados sigue disponible.
    inject(AssessmentsService).listar().subscribe({ next: (l) => this.assessments.set(l), error: () => undefined });
    inject(CandidatosService).listar().subscribe({ next: (l) => this.candidatos.set(l), error: () => undefined });
    this.consultar();
  }

  protected hayFiltros(): boolean {
    return this.idAssessment !== '' || this.idCandidato !== '';
  }

  protected filtrarAssessment(evento: Event): void {
    this.idAssessment = (evento.target as HTMLSelectElement).value;
    this.consultar();
  }

  protected filtrarCandidato(evento: Event): void {
    this.idCandidato = (evento.target as HTMLSelectElement).value;
    this.consultar();
  }

  protected ver(resultado: ResumenResultado): void {
    void this.router.navigate(['/administracion/resultados', resultado.idAsignacion]);
  }

  private consultar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.servicio.listar({ idAssessment: this.idAssessment, idCandidato: this.idCandidato }).subscribe({
      next: (lista) => {
        this.resultados.set(lista);
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.error.set(translateError(e).mensaje);
        this.cargando.set(false);
      },
    });
  }
}
