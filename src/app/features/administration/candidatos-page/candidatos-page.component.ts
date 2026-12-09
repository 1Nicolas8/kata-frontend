import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EMPTY, Subject, catchError, debounceTime, distinctUntilChanged, map, startWith, switchMap, tap } from 'rxjs';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { IconComponent } from '../../../shared/icon/icon.component';
import { translateError } from '../../../core/error-translator';
import { CandidatosService } from '../candidatos.service';
import { Candidato } from '../models';
import { CandidatosTableComponent } from '../candidatos-table/candidatos-table.component';

const RETARDO_BUSQUEDA_MS = 300;

@Component({
  selector: 'app-candidatos-page',
  imports: [RouterLink, AlertMessageComponent, ConfirmDialogComponent, IconComponent, CandidatosTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h1>Candidatos</h1>
      <a class="registrar" routerLink="/administracion/candidatos/nuevo"><app-icon nombre="usuarioMas" />Registrar candidato</a>
    </header>
    <div class="busqueda">
      <label for="busqueda">Buscar candidatos</label>
      <input
        id="busqueda"
        type="search"
        autocomplete="off"
        placeholder="Nombre o correo electrónico"
        [value]="busqueda()"
        (input)="buscar($event)"
      />
    </div>
    @if (cargando()) {
      <p role="status" class="tenue">Cargando…</p>
    }
    <app-alert-message [mensaje]="error()" />
    @if (candidatos(); as lista) {
      @if (lista.length > 0) {
        <app-candidatos-table [candidatos]="lista" (cambiarEstado)="pedirCambioDeEstado($event)" />
      } @else if (busqueda().trim() !== '') {
        <p class="vacio">No se encontraron candidatos</p>
      } @else {
        <p class="vacio">Aún no hay candidatos registrados.</p>
      }
    }
    @if (pendiente(); as candidato) {
      <app-confirm-dialog
        [titulo]="(candidato.activo ? 'Desactivar a ' : 'Reactivar a ') + candidato.nombre"
        [mensaje]="
          candidato.activo
            ? 'No podrá iniciar sesión. Se conservan sus asignaciones y resultados.'
            : 'Podrá volver a iniciar sesión. Se conservan sus asignaciones y resultados.'
        "
        [textoConfirmar]="candidato.activo ? 'Desactivar' : 'Reactivar'"
        [procesando]="procesando()"
        (confirmar)="confirmarCambio(candidato)"
        (cancelar)="pendiente.set(null)"
      />
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-5); align-content: start; }
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--espacio-4); }
    .registrar {
      display: inline-flex; align-items: center; gap: var(--espacio-3); min-height: var(--alto-control); padding: 0 var(--espacio-5);
      border: 1.5px solid var(--color-marino-800); border-radius: var(--radio-md); background: var(--color-marino-800);
      color: #fff; font-weight: 600; text-decoration: none;
    }
    .busqueda { display: grid; gap: var(--espacio-2); max-width: 420px; }
    .busqueda label { font-weight: 600; }
    .busqueda input {
      min-height: var(--alto-control); padding: 0 var(--espacio-4); font: inherit; background: var(--color-superficie);
      border: 1.5px solid var(--color-borde); border-radius: var(--radio-md); color: var(--color-texto);
    }
    .busqueda input:focus { outline: 0; border-color: var(--color-marino-700); box-shadow: var(--foco); }
    .tenue, .vacio { color: var(--color-texto-suave); }
    .vacio { padding: var(--espacio-6); text-align: center; background: var(--color-superficie); border-radius: var(--radio-lg); }
  `,
})
export class CandidatosPageComponent {
  private readonly servicio = inject(CandidatosService);
  private readonly terminos = new Subject<string>();

  protected readonly candidatos = signal<Candidato[] | null>(null);
  protected readonly busqueda = signal('');
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly pendiente = signal<Candidato | null>(null);
  protected readonly procesando = signal(false);

  constructor() {
    this.terminos
      .pipe(
        debounceTime(RETARDO_BUSQUEDA_MS),
        map((termino) => termino.trim()),
        startWith(''),
        distinctUntilChanged(),
        tap(() => {
          this.cargando.set(true);
          this.error.set(null);
        }),
        switchMap((termino) =>
          this.servicio.listar(termino).pipe(
            catchError((e: unknown) => {
              this.error.set(translateError(e).mensaje);
              this.cargando.set(false);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((lista) => {
        this.candidatos.set(lista);
        this.cargando.set(false);
      });
  }

  protected buscar(evento: Event): void {
    const texto = (evento.target as HTMLInputElement).value;
    this.busqueda.set(texto);
    this.terminos.next(texto);
  }

  protected pedirCambioDeEstado(candidato: Candidato): void {
    this.pendiente.set(candidato);
  }

  protected confirmarCambio(candidato: Candidato): void {
    this.procesando.set(true);
    this.servicio.cambiarEstado(candidato.id, !candidato.activo).subscribe({
      next: (actualizado) => {
        this.candidatos.update((lista) =>
          (lista ?? []).map((c) => (c.id === actualizado.id ? { ...c, activo: actualizado.activo } : c)),
        );
        this.cerrarDialogo();
      },
      error: (e: unknown) => {
        this.error.set(translateError(e).mensaje);
        this.cerrarDialogo();
      },
    });
  }

  private cerrarDialogo(): void {
    this.procesando.set(false);
    this.pendiente.set(null);
  }
}
