import { TestBed } from '@angular/core/testing';
import { Asignacion } from '../models';
import { AsignacionesListComponent } from './asignaciones-list.component';

const base: Asignacion = {
  id: 'a1', nombre: 'Algoritmos', descripcion: 'Lógica básica', tiempoLimiteMin: 60, cantidadPreguntas: 3, estado: 'Pendiente',
};

function crear(asignaciones: Asignacion[], iniciando: string | null = null) {
  const f = TestBed.createComponent(AsignacionesListComponent);
  f.componentRef.setInput('asignaciones', asignaciones);
  f.componentRef.setInput('iniciando', iniciando);
  const iniciar: string[] = [];
  const continuar: string[] = [];
  const verResultados: string[] = [];
  f.componentInstance.iniciar.subscribe((id) => iniciar.push(id));
  f.componentInstance.continuar.subscribe((id) => continuar.push(id));
  f.componentInstance.verResultados.subscribe((id) => verResultados.push(id));
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  return { f, el, iniciar, continuar, verResultados, botones: () => [...el.querySelectorAll('button')] };
}

describe('AsignacionesListComponent', () => {
  it('HU-R1-008 · Listado de assessments asignados muestra nombre, descripción, tiempo límite, preguntas y estado', () => {
    const { el } = crear([base]);
    const texto = el.textContent!;
    expect(texto).toContain('Algoritmos');
    expect(texto).toContain('Lógica básica');
    expect(texto).toContain('60 min');
    expect(texto).toContain('3 preguntas');
    expect(el.querySelector('.estado')!.textContent!.trim()).toBe('Pendiente');
  });

  it('usa el singular cuando solo hay una pregunta', () => {
    expect(crear([{ ...base, cantidadPreguntas: 1 }]).el.textContent).toContain('1 pregunta');
    expect(crear([{ ...base, cantidadPreguntas: 1 }]).el.textContent).not.toContain('1 preguntas');
  });

  it('HU-R1-009 · Inicio del assessment: una asignación Pendiente ofrece Iniciar', () => {
    const { botones, iniciar, f } = crear([base]);
    expect(botones().map((b) => b.textContent!.trim())).toEqual(['Iniciar']);
    botones()[0].click();
    f.detectChanges();
    expect(iniciar).toEqual(['a1']);
  });

  it('HU-R1-009 · Reanudación del assessment: una asignación En curso ofrece Continuar', () => {
    const { botones, continuar } = crear([{ ...base, estado: 'En curso' }]);
    expect(botones().map((b) => b.textContent!.trim())).toEqual(['Continuar']);
    botones()[0].click();
    expect(continuar).toEqual(['a1']);
  });

  it('HU-R1-009 · Assessment finalizado: no ofrece resolverlo y solo permite ver sus resultados', () => {
    const { el, botones, verResultados, iniciar, continuar } = crear([{ ...base, estado: 'Finalizada' }]);
    expect(el.querySelector('.estado')!.textContent!.trim()).toBe('Finalizada');
    expect(botones().map((b) => b.textContent!.trim())).toEqual(['Ver resultados']);
    botones()[0].click();
    expect(verResultados).toEqual(['a1']);
    expect(iniciar).toEqual([]);
    expect(continuar).toEqual([]);
  });

  it('mientras se inicia una asignación su botón queda en carga y se impide repetir la acción', () => {
    const { botones, iniciar } = crear([base, { ...base, id: 'a2', nombre: 'Otro' }], 'a1');
    expect(botones()[0].disabled).toBe(true);
    expect(botones()[0].getAttribute('aria-busy')).toBe('true');
    expect(botones()[1].disabled).toBe(true);
    botones()[0].click();
    expect(iniciar).toEqual([]);
  });
});
