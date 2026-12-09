import { TestBed } from '@angular/core/testing';
import { Candidato } from '../models';
import { CandidatosSelectorComponent } from './candidatos-selector.component';

const candidato = (id: string, nombre: string): Candidato => ({
  id, nombre, correo: `${id}@ejemplo.com`, activo: true, fechaCreacion: '2026-12-08T10:00:00Z', cantidadAssessmentsAsignados: 0,
});
const candidatos = [candidato('c1', 'Ana Gómez'), candidato('c2', 'Luis Soto'), candidato('c3', 'Eva Ríos')];

function crear(entradas: Record<string, unknown> = {}) {
  const f = TestBed.createComponent(CandidatosSelectorComponent);
  f.componentRef.setInput('candidatos', candidatos);
  f.componentRef.setInput('asignados', ['c2']);
  for (const [k, v] of Object.entries(entradas)) f.componentRef.setInput(k, v);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const emitidos: string[][] = [];
  f.componentInstance.asignar.subscribe((ids) => emitidos.push(ids));
  const casilla = (id: string) => el.querySelector<HTMLInputElement>(`#candidato-${id}`)!;
  const enviar = () => {
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    f.detectChanges();
  };
  return { f, el, emitidos, casilla, enviar };
}

describe('CandidatosSelectorComponent', () => {
  it('lista los candidatos con su nombre y correo', () => {
    const { el } = crear();
    expect(el.querySelectorAll('input[type="checkbox"]').length).toBe(3);
    expect(el.querySelector('label[for="candidato-c1"]')!.textContent).toContain('Ana Gómez');
    expect(el.querySelector('label[for="candidato-c1"]')!.textContent).toContain('c1@ejemplo.com');
  });

  it('los candidatos ya asignados aparecen marcados e inhabilitados', () => {
    const { el, casilla } = crear();
    expect(casilla('c2').checked).toBe(true);
    expect(casilla('c2').disabled).toBe(true);
    expect(el.querySelector('label[for="candidato-c2"]')!.textContent).toContain('Ya asignado');
    expect(casilla('c1').checked).toBe(false);
    expect(casilla('c1').disabled).toBe(false);
  });

  it('HU-R1-007 · Asignación exitosa: emite los candidatos seleccionados sin los ya asignados', () => {
    const { casilla, emitidos, enviar } = crear();
    casilla('c3').click();
    casilla('c1').click();
    enviar();
    expect(emitidos).toEqual([['c3', 'c1']]);
  });

  it('desmarcar un candidato lo quita de la selección', () => {
    const { casilla, emitidos, enviar } = crear();
    casilla('c1').click();
    casilla('c3').click();
    casilla('c1').click();
    enviar();
    expect(emitidos).toEqual([['c3']]);
  });

  it('sin seleccionar candidatos informa y no emite', () => {
    const { el, emitidos, enviar } = crear();
    enviar();
    expect(emitidos).toEqual([]);
    expect(el.querySelector('.error-seleccion')!.textContent).toContain('Selecciona al menos un candidato.');
  });

  it('HU-R1-007 · Assessment incompleto: muestra el aviso y la lista de lo que falta', () => {
    const { el } = crear({
      aviso: 'El assessment está incompleto y no puede asignarse.',
      faltantes: ['La pregunta 1 no tiene casos de prueba ocultos.', 'Faltan 2 preguntas por registrar.'],
    });
    expect(el.querySelector('app-alert-message')!.textContent).toContain('El assessment está incompleto y no puede asignarse.');
    const items = [...el.querySelectorAll('ul.faltantes li')].map((li) => li.textContent?.trim());
    expect(items).toEqual(['La pregunta 1 no tiene casos de prueba ocultos.', 'Faltan 2 preguntas por registrar.']);
  });

  it('no emite mientras envía', () => {
    const { casilla, emitidos, enviar } = crear({ enviando: true });
    casilla('c1').click();
    enviar();
    expect(emitidos).toEqual([]);
  });

  it('muestra un mensaje cuando no hay candidatos registrados', () => {
    const { el } = crear({ candidatos: [] });
    expect(el.textContent).toContain('No hay candidatos registrados.');
    expect(el.querySelector('button[type="submit"]')).toBeNull();
  });

  it('reiniciar limpia la selección', () => {
    const { f, casilla } = crear();
    casilla('c1').click();
    f.detectChanges();
    f.componentInstance.reiniciar();
    f.detectChanges();
    expect(casilla('c1').checked).toBe(false);
  });

  describe('panel de asignación', () => {
    const buscar = (f: ReturnType<typeof crear>['f'], el: HTMLElement, texto: string) => {
      const campo = el.querySelector<HTMLInputElement>('#busqueda-candidatos')!;
      campo.value = texto;
      campo.dispatchEvent(new Event('input'));
      f.detectChanges();
    };
    const visibles = (el: HTMLElement) => [...el.querySelectorAll('ul.candidatos li')].map((li) => li.textContent!.replace(/\s+/g, ' ').trim());

    it('busca por nombre o por correo sin distinguir mayúsculas', () => {
      const { f, el } = crear();
      expect(el.querySelector('label[for="busqueda-candidatos"]')!.textContent).toContain('Buscar candidato');
      buscar(f, el, 'ana');
      expect(visibles(el)).toHaveLength(1);
      expect(visibles(el)[0]).toContain('Ana Gómez');
      buscar(f, el, 'C3@EJEMPLO');
      expect(visibles(el)).toHaveLength(1);
      expect(visibles(el)[0]).toContain('Eva Ríos');
      buscar(f, el, '');
      expect(visibles(el)).toHaveLength(3);
    });

    it('informa cuando ningún candidato coincide con la búsqueda', () => {
      const { f, el } = crear();
      buscar(f, el, 'zzz');
      expect(visibles(el)).toHaveLength(0);
      expect(el.textContent).toContain('Ningún candidato coincide con la búsqueda.');
    });

    it('«Seleccionar todos» marca solo los disponibles y el contador los cuenta', () => {
      const { f, el, casilla, emitidos, enviar } = crear();
      expect(el.querySelector('.contador')!.textContent).toContain('0 seleccionados');
      el.querySelector<HTMLButtonElement>('button.seleccionar-todos')!.click();
      f.detectChanges();
      expect(casilla('c1').checked).toBe(true);
      expect(casilla('c3').checked).toBe(true);
      expect(el.querySelector('.contador')!.textContent).toContain('2 seleccionados');
      enviar();
      expect(emitidos).toEqual([['c1', 'c3']]);
    });

    it('«Seleccionar todos» respeta la búsqueda activa y no duplica lo ya seleccionado', () => {
      const { f, el, casilla } = crear();
      casilla('c3').click();
      buscar(f, el, 'ana');
      el.querySelector<HTMLButtonElement>('button.seleccionar-todos')!.click();
      f.detectChanges();
      buscar(f, el, '');
      expect(casilla('c1').checked).toBe(true);
      expect(casilla('c3').checked).toBe(true);
      expect(el.querySelector('.contador')!.textContent).toContain('2 seleccionados');
    });

    it('el contador usa el singular con un candidato seleccionado', () => {
      const { f, el, casilla } = crear();
      casilla('c1').click();
      f.detectChanges();
      expect(el.querySelector('.contador')!.textContent).toContain('1 seleccionado');
      expect(el.querySelector('.contador')!.textContent).not.toContain('1 seleccionados');
    });

    it('sin candidatos disponibles «Seleccionar todos» está inhabilitado', () => {
      const { el } = crear({ asignados: ['c1', 'c2', 'c3'] });
      expect(el.querySelector<HTMLButtonElement>('button.seleccionar-todos')!.disabled).toBe(true);
    });
  });
});
