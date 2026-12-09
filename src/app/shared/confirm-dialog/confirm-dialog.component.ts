import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, effect, inject, input, output } from '@angular/core';
import { ButtonComponent } from '../button/button.component';

let contador = 0;

/** Diálogo modal presentacional: atrapa el foco, se cierra con Escape y devuelve el foco al cerrarse. */
@Component({
  selector: 'app-confirm-dialog',
  imports: [ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown)': 'alTeclear($event)' },
  template: `
    <div class="fondo">
      <div
        class="dialogo"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        [attr.aria-labelledby]="idTitulo"
        [attr.aria-describedby]="idMensaje"
      >
        <h2 [id]="idTitulo">{{ titulo() }}</h2>
        <p [id]="idMensaje">{{ mensaje() }}</p>
        <div class="acciones">
          <app-button variante="secundario" [deshabilitado]="procesando()" (click)="cancelar.emit()">{{ textoCancelar() }}</app-button>
          <app-button [cargando]="procesando()" (click)="confirmar.emit()">{{ textoConfirmar() }}</app-button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .fondo { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: var(--espacio-4); background: rgba(8, 26, 74, 0.55); }
    .dialogo {
      display: grid; gap: var(--espacio-4); width: min(460px, 100%); padding: var(--espacio-5);
      background: var(--color-superficie); border-radius: var(--radio-lg); box-shadow: var(--sombra-menu);
    }
    .dialogo:focus { outline: none; box-shadow: var(--sombra-menu); }
    p { color: var(--color-texto-suave); }
    .acciones { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--espacio-3); }
  `,
})
export class ConfirmDialogComponent {
  readonly titulo = input.required<string>();
  readonly mensaje = input.required<string>();
  readonly textoConfirmar = input.required<string>();
  readonly textoCancelar = input('Cancelar');
  readonly procesando = input(false);
  readonly confirmar = output<void>();
  readonly cancelar = output<void>();

  protected readonly idTitulo = `dialogo-titulo-${++contador}`;
  protected readonly idMensaje = `dialogo-mensaje-${contador}`;
  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly previo = document.activeElement as HTMLElement | null;

  constructor() {
    afterNextRender(() => this.botones()[0]?.focus());
    // Un botón deshabilitado pierde el foco: se conserva dentro del diálogo mientras se procesa.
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
    const botones = this.botones();
    const primero = botones[0];
    const ultimo = botones[botones.length - 1];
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

  private botones(): HTMLButtonElement[] {
    return [...this.raiz.querySelectorAll<HTMLButtonElement>('button:not([disabled])')];
  }
}
