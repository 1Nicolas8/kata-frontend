import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Boton } from './boton';

@Component({
  imports: [Boton],
  template: `<app-boton [variante]="variante()" [tipo]="'submit'" [cargando]="cargando()" [deshabilitado]="deshabilitado()">Ingresar</app-boton>`,
})
class Anfitrion {
  variante = signal<'primario' | 'secundario'>('primario');
  cargando = signal(false);
  deshabilitado = signal(false);
}

function crear() {
  const f = TestBed.createComponent(Anfitrion);
  f.detectChanges();
  const boton = (): HTMLButtonElement => f.nativeElement.querySelector('button');
  return { f, boton };
}

describe('Boton', () => {
  it('proyecta su contenido y usa el tipo indicado', () => {
    const { boton } = crear();
    expect(boton().textContent).toContain('Ingresar');
    expect(boton().type).toBe('submit');
    expect(boton().classList).toContain('primario');
  });

  it('aplica la variante secundaria', () => {
    const { f, boton } = crear();
    f.componentInstance.variante.set('secundario');
    f.changeDetectorRef.detectChanges();
    expect(boton().classList).toContain('secundario');
  });

  it('se deshabilita al cargar y lo indica con aria-busy', () => {
    const { f, boton } = crear();
    f.componentInstance.cargando.set(true);
    f.changeDetectorRef.detectChanges();
    expect(boton().disabled).toBe(true);
    expect(boton().getAttribute('aria-busy')).toBe('true');
  });

  it('se deshabilita cuando se pide', () => {
    const { f, boton } = crear();
    f.componentInstance.deshabilitado.set(true);
    f.changeDetectorRef.detectChanges();
    expect(boton().disabled).toBe(true);
  });
});
