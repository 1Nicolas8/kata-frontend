import { TestBed } from '@angular/core/testing';
import { Icono } from './icono';

describe('Icono', () => {
  it('dibuja un svg decorativo para el nombre indicado', () => {
    const f = TestBed.createComponent(Icono);
    f.componentRef.setInput('nombre', 'correo');
    f.detectChanges();
    const svg: SVGElement = f.nativeElement.querySelector('svg');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelectorAll('path').length).toBeGreaterThan(0);
  });
});
