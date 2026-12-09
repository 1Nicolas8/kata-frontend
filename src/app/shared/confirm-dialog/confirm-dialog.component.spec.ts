import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ConfirmDialogComponent } from './confirm-dialog.component';

@Component({
  imports: [ConfirmDialogComponent],
  template: `
    <button id="disparador" type="button">Abrir</button>
    @if (abierto()) {
      <app-confirm-dialog
        titulo="Finalizar assessment"
        mensaje="Tienes 2 preguntas sin responder."
        textoConfirmar="Finalizar de todos modos"
        textoCancelar="Cancelar"
        [procesando]="procesando()"
        (confirmar)="confirmadas.update(n => n + 1)"
        (cancelar)="cancelaciones.update(n => n + 1)"
      />
    }
  `,
})
class Anfitrion {
  readonly abierto = signal(false);
  readonly procesando = signal(false);
  readonly confirmadas = signal(0);
  readonly cancelaciones = signal(0);
}

function abrir() {
  const f = TestBed.createComponent(Anfitrion);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const disparador = el.querySelector<HTMLButtonElement>('#disparador')!;
  disparador.focus();
  f.componentInstance.abierto.set(true);
  f.changeDetectorRef.detectChanges();
  const dialogo = () => el.querySelector<HTMLElement>('[role="dialog"]')!;
  const boton = (texto: string) => [...el.querySelectorAll('button')].find((b) => b.textContent!.trim() === texto)!;
  const tecla = (key: string, shiftKey = false) =>
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }));
  return { f, el, disparador, dialogo, boton, tecla };
}

describe('ConfirmDialogComponent', () => {
  it('HU-R1-014 · Preguntas sin responder: se expone como diálogo modal con título y texto asociados', async () => {
    const { f, dialogo } = abrir();
    await f.whenStable();
    expect(dialogo().getAttribute('aria-modal')).toBe('true');
    const titulo = document.getElementById(dialogo().getAttribute('aria-labelledby')!)!;
    expect(titulo.textContent).toContain('Finalizar assessment');
    const descripcion = document.getElementById(dialogo().getAttribute('aria-describedby')!)!;
    expect(descripcion.textContent).toContain('Tienes 2 preguntas sin responder.');
  });

  it('HU-R1-014 · Preguntas sin responder: ofrece Cancelar y Finalizar de todos modos, con el foco inicial en Cancelar', async () => {
    const { f, boton } = abrir();
    await f.whenStable();
    expect(boton('Cancelar')).toBeDefined();
    expect(boton('Finalizar de todos modos')).toBeDefined();
    expect(document.activeElement).toBe(boton('Cancelar'));
  });

  it('el foco queda atrapado: Tab desde el último botón vuelve al primero y Mayús+Tab desde el primero va al último', async () => {
    const { f, boton, tecla } = abrir();
    await f.whenStable();
    boton('Finalizar de todos modos').focus();
    expect(tecla('Tab')).toBe(false);
    expect(document.activeElement).toBe(boton('Cancelar'));
    expect(tecla('Tab', true)).toBe(false);
    expect(document.activeElement).toBe(boton('Finalizar de todos modos'));
  });

  it('Tab entre los dos botones no interfiere con la navegación natural', async () => {
    const { f, tecla } = abrir();
    await f.whenStable();
    expect(tecla('Tab')).toBe(true);
  });

  it('Escape cierra el diálogo emitiendo cancelar', async () => {
    const { f, tecla } = abrir();
    await f.whenStable();
    tecla('Escape');
    expect(f.componentInstance.cancelaciones()).toBe(1);
  });

  it('otras teclas no cancelan', async () => {
    const { f, tecla } = abrir();
    await f.whenStable();
    tecla('a');
    expect(f.componentInstance.cancelaciones()).toBe(0);
  });

  it('Cancelar y Finalizar de todos modos emiten su evento', async () => {
    const { f, boton } = abrir();
    await f.whenStable();
    boton('Cancelar').click();
    expect(f.componentInstance.cancelaciones()).toBe(1);
    boton('Finalizar de todos modos').click();
    expect(f.componentInstance.confirmadas()).toBe(1);
  });

  it('al cerrarse devuelve el foco al elemento que lo tenía antes de abrir', async () => {
    const { f, disparador } = abrir();
    await f.whenStable();
    f.componentInstance.abierto.set(false);
    f.changeDetectorRef.detectChanges();
    expect(document.activeElement).toBe(disparador);
  });

  it('mientras procesa, bloquea ambos botones, marca la carga e ignora Escape', async () => {
    const { f, boton, dialogo } = abrir();
    await f.whenStable();
    f.componentInstance.procesando.set(true);
    f.changeDetectorRef.detectChanges();
    expect(boton('Cancelar').disabled).toBe(true);
    expect(boton('Finalizar de todos modos').disabled).toBe(true);
    expect(boton('Finalizar de todos modos').getAttribute('aria-busy')).toBe('true');
    dialogo().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(f.componentInstance.cancelaciones()).toBe(0);
    expect(document.activeElement).toBe(dialogo());
  });
});
