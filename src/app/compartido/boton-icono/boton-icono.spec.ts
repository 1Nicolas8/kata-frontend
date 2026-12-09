import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BotonIcono } from './boton-icono';

@Component({
  imports: [BotonIcono],
  template: `<app-boton-icono icono="papelera" etiqueta="Eliminar" [peligro]="peligro()" [deshabilitado]="deshabilitado()" (pulsar)="pulsos = pulsos + 1" />`,
})
class Anfitrion {
  peligro = signal(false);
  deshabilitado = signal(false);
  pulsos = 0;
}

describe('BotonIcono', () => {
  function crear() {
    const f = TestBed.createComponent(Anfitrion);
    f.detectChanges();
    const boton: HTMLButtonElement = f.nativeElement.querySelector('button');
    return { f, boton };
  }

  it('expone la etiqueta como aria-label y como title y dibuja el icono', () => {
    const { f, boton } = crear();
    expect(boton.getAttribute('aria-label')).toBe('Eliminar');
    expect(boton.getAttribute('title')).toBe('Eliminar');
    expect(boton.type).toBe('button');
    expect(f.nativeElement.querySelector('app-icono svg')).not.toBeNull();
  });

  it('emite pulsar al hacer clic', () => {
    const { f, boton } = crear();
    boton.click();
    expect(f.componentInstance.pulsos).toBe(1);
  });

  it('deshabilitado no emite y queda inhabilitado', () => {
    const { f, boton } = crear();
    f.componentInstance.deshabilitado.set(true);
    f.detectChanges();
    expect(boton.disabled).toBe(true);
    boton.click();
    expect(f.componentInstance.pulsos).toBe(0);
  });

  it('la variante peligro añade la clase peligro', () => {
    const { f, boton } = crear();
    expect(boton.classList.contains('peligro')).toBe(false);
    f.componentInstance.peligro.set(true);
    f.detectChanges();
    expect(boton.classList.contains('peligro')).toBe(true);
  });
});
