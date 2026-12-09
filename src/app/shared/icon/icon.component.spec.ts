import { TestBed } from '@angular/core/testing';
import { IconComponent } from './icon.component';

describe('IconComponent', () => {
  it('dibuja un svg decorativo para el nombre indicado', () => {
    const f = TestBed.createComponent(IconComponent);
    f.componentRef.setInput('nombre', 'correo');
    f.detectChanges();
    const svg: SVGElement = f.nativeElement.querySelector('svg');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelectorAll('path').length).toBeGreaterThan(0);
  });
});

describe('IconComponent: trazos de acciones', () => {
  it.each(['flechaArriba', 'flechaAbajo', 'duplicar', 'papelera', 'menu', 'cerrar', 'check', 'editar', 'desactivar', 'reactivar', 'resultados', 'historial', 'codigo'] as const)('dibuja %s', (nombre) => {
    const f = TestBed.createComponent(IconComponent);
    f.componentRef.setInput('nombre', nombre);
    f.detectChanges();
    expect(f.nativeElement.querySelectorAll('svg path').length).toBeGreaterThan(0);
  });
});
