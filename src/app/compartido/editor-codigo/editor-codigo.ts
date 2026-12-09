import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CargadorEditor, InstanciaEditor, LenguajeEditor } from './cargador-editor';

@Component({
  selector: 'app-editor-codigo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (estado() === 'cargando') {
      <p class="estado" aria-live="polite">Cargando editor…</p>
    }
    @if (estado() === 'error') {
      <p class="estado error" role="alert">No fue posible cargar el editor.</p>
    }
    <div #contenedor class="contenedor" role="group" aria-label="Editor de código"></div>
  `,
  styles: `
    :host { display: block; position: relative; min-height: 320px; }
    .contenedor {
      height: 100%; min-height: 320px; overflow: hidden; border: 1px solid var(--color-borde); border-radius: var(--radio-md);
    }
    .estado { position: absolute; inset: 0; display: grid; place-items: center; color: var(--color-texto-suave); }
    .error { color: var(--color-error); }
  `,
})
export class EditorCodigo {
  readonly codigo = input.required<string>();
  readonly lenguaje = input.required<LenguajeEditor>();
  readonly soloLectura = input(false);
  readonly codigoCambia = output<string>();

  protected readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  private readonly contenedor = viewChild.required<ElementRef<HTMLElement>>('contenedor');
  private readonly cargador = inject(CargadorEditor);
  private readonly instancia = signal<InstanciaEditor | null>(null);
  private destruido = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destruido = true;
      this.instancia()?.destruir();
    });
    afterNextRender(() => void this.crearEditor());
    effect(() => {
      const instancia = this.instancia();
      const codigo = this.codigo();
      const lenguaje = this.lenguaje();
      const soloLectura = this.soloLectura();
      if (instancia === null) return;
      if (instancia.obtenerCodigo() !== codigo) instancia.fijarCodigo(codigo);
      instancia.fijarLenguaje(lenguaje);
      instancia.fijarSoloLectura(soloLectura);
    });
  }

  private async crearEditor(): Promise<void> {
    try {
      const instancia = await this.cargador.crear(this.contenedor().nativeElement, {
        codigo: this.codigo(),
        lenguaje: this.lenguaje(),
        soloLectura: this.soloLectura(),
      });
      if (this.destruido) {
        instancia.destruir();
        return;
      }
      instancia.alCambiar((codigo) => this.codigoCambia.emit(codigo));
      this.instancia.set(instancia);
      this.estado.set('listo');
    } catch {
      if (!this.destruido) this.estado.set('error');
    }
  }
}
