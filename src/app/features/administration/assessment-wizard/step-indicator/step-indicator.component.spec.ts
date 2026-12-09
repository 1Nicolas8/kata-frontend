import { TestBed } from '@angular/core/testing';
import { StepIndicatorComponent } from './step-indicator.component';

function crear(actual: number) {
  const f = TestBed.createComponent(StepIndicatorComponent);
  f.componentRef.setInput('pasos', ['Datos básicos', 'Preguntas', 'Revisión y guardado']);
  f.componentRef.setInput('actual', actual);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const irA: number[] = [];
  f.componentInstance.ir.subscribe((n) => irA.push(n));
  return { f, el, irA, items: () => [...el.querySelectorAll('li')] };
}

describe('StepIndicatorComponent', () => {
  it('es una navegación con nombre accesible y muestra los tres pasos numerados', () => {
    const { el, items } = crear(1);
    expect(el.querySelector('nav')!.getAttribute('aria-label')).toBe('Progreso de la creación');
    expect(items().map((li) => li.querySelector('.numero')!.textContent)).toEqual(['1', '2', '3']);
    expect(items().map((li) => li.querySelector('.numero')!.nextElementSibling!.textContent)).toEqual([
      'Datos básicos',
      'Preguntas',
      'Revisión y guardado',
    ]);
  });

  it('marca solo el paso actual con aria-current="step"', () => {
    const { items } = crear(2);
    expect(items().map((li) => li.getAttribute('aria-current'))).toEqual([null, 'step', null]);
  });

  it('los pasos anteriores son botones y llevan hacia atrás', () => {
    const { el, items, irA } = crear(3);
    const botones = el.querySelectorAll<HTMLButtonElement>('button');
    expect(botones.length).toBe(2);
    botones[0].click();
    botones[1].click();
    expect(irA).toEqual([1, 2]);
    expect(items()[2].querySelector('button')).toBeNull();
  });

  it('el paso actual y los siguientes no son clicables', () => {
    const { el, items } = crear(1);
    expect(el.querySelectorAll('button').length).toBe(0);
    expect(items()[1].querySelector('button')).toBeNull();
  });

  it('repite el nombre del paso actual debajo (para móvil, donde cada paso es solo su círculo)', () => {
    const { el } = crear(2);
    const actual = el.querySelector('.nombre-actual')!;
    expect(actual.textContent!.trim()).toBe('Preguntas');
    expect(actual.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelectorAll('li .texto')).toHaveLength(3);
  });

  it('el nombre accesible de la navegación puede indicar la edición', () => {
    const f = TestBed.createComponent(StepIndicatorComponent);
    f.componentRef.setInput('pasos', ['Datos básicos', 'Preguntas', 'Revisión y guardado']);
    f.componentRef.setInput('actual', 1);
    f.componentRef.setInput('etiqueta', 'Progreso de la edición');
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('nav')!.getAttribute('aria-label')).toBe('Progreso de la edición');
  });
});
