import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RecordingNoticeComponent } from './recording-notice.component';

@Component({
  imports: [RecordingNoticeComponent],
  template: `
    <button id="disparador" type="button">Iniciar</button>
    @if (abierto()) {
      <app-recording-notice [procesando]="procesando()" (aceptar)="aceptadas.update((n) => n + 1)" (cancelar)="cancelaciones.update((n) => n + 1)" />
    }
  `,
})
class Anfitrion {
  readonly abierto = signal(false);
  readonly procesando = signal(false);
  readonly aceptadas = signal(0);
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
  const casilla = () => el.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
  const boton = (texto: string) => [...el.querySelectorAll('button')].find((b) => b.textContent!.trim() === texto)!;
  const tecla = (key: string, shiftKey = false) =>
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }));
  return { f, el, disparador, dialogo, casilla, boton, tecla };
}

describe('RecordingNoticeComponent', () => {
  it('Aviso de grabación: se expone como diálogo modal con título asociado', async () => {
    const { f, dialogo } = abrir();
    await f.whenStable();
    expect(dialogo().getAttribute('aria-modal')).toBe('true');
    const titulo = document.getElementById(dialogo().getAttribute('aria-labelledby')!)!;
    expect(titulo.textContent).toContain('Aviso de grabación');
  });

  it('Aviso de grabación: informa qué se graba, qué no, la finalidad, quién lo ve y los derechos de habeas data', () => {
    const { el } = abrir();
    const texto = el.textContent!.replace(/\s+/g, ' ');
    expect(texto).toContain('Esta evaluación se graba');
    expect(texto).toContain('desde que la inicias hasta que finalizas o se agota el tiempo');
    expect(texto).toContain('No se graba nada fuera de la evaluación ni se captura tu contraseña');
    expect(texto).toContain('integridad y la trazabilidad');
    expect(texto).toContain('Solo la ve el equipo evaluador');
    expect(texto).toContain('conocer, actualizar y solicitar la supresión de tus datos');
    expect(texto).toContain('Ley 1581 de 2012');
  });

  it('Aviso de grabación: sin marcar la casilla no se puede aceptar e iniciar', () => {
    const { f, el, boton, casilla } = abrir();
    expect(casilla().checked).toBe(false);
    expect(el.textContent).toContain('He leído este aviso y autorizo la grabación de mi sesión de evaluación');
    expect(boton('Aceptar e iniciar').disabled).toBe(true);
    boton('Aceptar e iniciar').click();
    expect(f.componentInstance.aceptadas()).toBe(0);
  });

  it('Aviso de grabación: al marcar la casilla se habilita Aceptar e iniciar y emite la aceptación', () => {
    const { f, boton, casilla } = abrir();
    casilla().click();
    f.changeDetectorRef.detectChanges();
    expect(boton('Aceptar e iniciar').disabled).toBe(false);
    boton('Aceptar e iniciar').click();
    expect(f.componentInstance.aceptadas()).toBe(1);
  });

  it('Aviso de grabación: desmarcar la casilla vuelve a inhabilitar Aceptar e iniciar', () => {
    const { f, boton, casilla } = abrir();
    casilla().click();
    casilla().click();
    f.changeDetectorRef.detectChanges();
    expect(boton('Aceptar e iniciar').disabled).toBe(true);
  });

  it('Aviso de grabación: Cancelar cierra sin aceptar', () => {
    const { f, boton } = abrir();
    boton('Cancelar').click();
    expect(f.componentInstance.cancelaciones()).toBe(1);
    expect(f.componentInstance.aceptadas()).toBe(0);
  });

  it('Aviso de grabación: Escape cierra sin aceptar', async () => {
    const { f, tecla } = abrir();
    await f.whenStable();
    tecla('Escape');
    expect(f.componentInstance.cancelaciones()).toBe(1);
  });

  it('Aviso de grabación: el foco inicial queda en la casilla y se atrapa dentro del diálogo', async () => {
    const { f, casilla, boton, tecla } = abrir();
    casilla().click();
    f.changeDetectorRef.detectChanges();
    casilla().focus();
    tecla('Tab', true);
    expect(document.activeElement).toBe(boton('Aceptar e iniciar'));
    tecla('Tab');
    expect(document.activeElement).toBe(casilla());
    await f.whenStable();
  });

  it('Aviso de grabación: con la casilla sin marcar el Tab desde Cancelar vuelve a la casilla', () => {
    const { casilla, boton, tecla } = abrir();
    boton('Cancelar').focus();
    tecla('Tab');
    expect(document.activeElement).toBe(casilla());
  });

  it('Aviso de grabación: devuelve el foco al disparador al cerrarse', () => {
    const { f, disparador } = abrir();
    f.componentInstance.abierto.set(false);
    f.changeDetectorRef.detectChanges();
    expect(document.activeElement).toBe(disparador);
  });

  it('Aviso de grabación: mientras procesa no se cierra con Escape ni se puede cancelar', () => {
    const { f, boton, tecla } = abrir();
    f.componentInstance.procesando.set(true);
    f.changeDetectorRef.detectChanges();
    expect(boton('Cancelar').disabled).toBe(true);
    tecla('Escape');
    expect(f.componentInstance.cancelaciones()).toBe(0);
  });

  it('Aviso de grabación: otras teclas y el Tab entre controles intermedios no se interceptan', () => {
    const { f, casilla, tecla } = abrir();
    casilla().click();
    f.changeDetectorRef.detectChanges();
    casilla().focus();
    expect(tecla('a')).toBe(true);
    expect(tecla('Tab')).toBe(true);
  });

  it('Aviso de grabación: mientras procesa no hay controles enfocables y el Tab no saca el foco del diálogo', () => {
    const { f, dialogo, tecla } = abrir();
    f.componentInstance.procesando.set(true);
    f.changeDetectorRef.detectChanges();
    expect(document.activeElement).toBe(dialogo());
    expect(tecla('Tab')).toBe(false);
  });
});
