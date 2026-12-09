import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, effect, inject, input, output, signal } from '@angular/core';
import { ButtonComponent } from '../../../shared/button/button.component';

let contador = 0;

/** Texto del aviso de grabación: vive aquí, en un solo lugar, para poder revisarlo. */
export const AVISO_GRABACION = {
  titulo: 'Aviso de grabación',
  parrafos: [
    'Esta evaluación se graba. Se registra la pantalla de la aplicación durante la resolución: lo que escribes en el editor, tu navegación entre preguntas y eventos como cambiar de pestaña o pegar texto. La grabación va desde que la inicias hasta que finalizas o se agota el tiempo.',
    'No se graba nada fuera de la evaluación ni se captura tu contraseña. La finalidad es garantizar la integridad y la trazabilidad de la evaluación. Solo la ve el equipo evaluador.',
    'Tienes derecho a conocer, actualizar y solicitar la supresión de tus datos, conforme a la Ley 1581 de 2012 (habeas data). Para ejercerlo, puedes contactar a quien administra la evaluación.',
  ],
  casilla: 'He leído este aviso y autorizo la grabación de mi sesión de evaluación',
  aceptar: 'Aceptar e iniciar',
  cancelar: 'Cancelar',
} as const;

/** Diálogo modal con el aviso de grabación: se acepta con una casilla obligatoria antes de iniciar. */
@Component({
  selector: 'app-recording-notice',
  imports: [ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown)': 'alTeclear($event)' },
  template: `
    <div class="fondo">
      <div class="dialogo" role="dialog" aria-modal="true" tabindex="-1" [attr.aria-labelledby]="idTitulo">
        <h2 [id]="idTitulo">{{ aviso.titulo }}</h2>
        @for (parrafo of aviso.parrafos; track $index) {
          <p>{{ parrafo }}</p>
        }
        <label class="casilla">
          <input type="checkbox" [checked]="leido()" [disabled]="procesando()" (change)="leido.set($any($event.target).checked)" />
          <span>{{ aviso.casilla }}</span>
        </label>
        <div class="acciones">
          <app-button variante="secundario" [deshabilitado]="procesando()" (click)="cancelar.emit()">{{ aviso.cancelar }}</app-button>
          <app-button [cargando]="procesando()" [deshabilitado]="!leido()" (click)="aceptar.emit()">{{ aviso.aceptar }}</app-button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .fondo { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: var(--espacio-4); background: rgba(8, 26, 74, 0.55); }
    .dialogo {
      display: grid; gap: var(--espacio-4); width: min(560px, 100%); max-height: 100%; overflow-y: auto; padding: var(--espacio-5);
      background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-menu);
    }
    .dialogo:focus { outline: none; box-shadow: var(--sombra-menu); }
    p { color: var(--color-texto-suave); }
    .casilla { display: flex; align-items: flex-start; gap: var(--espacio-3); font-weight: 600; cursor: pointer; }
    .casilla input { flex: none; width: 1.25rem; height: 1.25rem; margin-top: 2px; }
    .acciones { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--espacio-3); }
    @media (max-width: 639px) { .acciones app-button { flex: 1 1 140px; } }
  `,
})
export class RecordingNoticeComponent {
  readonly procesando = input(false);
  readonly aceptar = output<void>();
  readonly cancelar = output<void>();

  protected readonly aviso = AVISO_GRABACION;
  protected readonly leido = signal(false);
  protected readonly idTitulo = `aviso-grabacion-titulo-${++contador}`;
  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly previo = document.activeElement as HTMLElement | null;

  constructor() {
    afterNextRender(() => this.enfocables()[0]?.focus());
    // Un control deshabilitado pierde el foco: se conserva dentro del diálogo mientras se procesa.
    effect(() => {
      if (this.procesando()) this.raiz.querySelector<HTMLElement>('[role="dialog"]')?.focus();
    });
    inject(DestroyRef).onDestroy(() => this.previo?.focus());
  }

  protected alTeclear(evento: KeyboardEvent): void {
    if (evento.key === 'Escape') {
      if (!this.procesando()) this.cancelar.emit();
      return;
    }
    if (evento.key !== 'Tab') return;
    const controles = this.enfocables();
    const primero = controles[0];
    const ultimo = controles[controles.length - 1];
    if (primero === undefined) {
      evento.preventDefault();
    } else if (evento.shiftKey && document.activeElement === primero) {
      evento.preventDefault();
      ultimo.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
      evento.preventDefault();
      primero.focus();
    }
  }

  private enfocables(): HTMLElement[] {
    return [...this.raiz.querySelectorAll<HTMLElement>('input:not([disabled]), button:not([disabled])')];
  }
}
