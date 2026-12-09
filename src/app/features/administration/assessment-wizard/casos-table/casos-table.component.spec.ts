import { TestBed } from '@angular/core/testing';
import { BorradorCaso } from '../draft';
import { CasosTableComponent } from './casos-table.component';

const caso = (clave: string, extra: Partial<BorradorCaso> = {}): BorradorCaso => ({
  clave, entrada: '', salidaEsperada: '', esOculto: false, ...extra,
});

/** Se comporta como el contenedor: cada cambio emitido vuelve como nueva entrada. */
function crear(casos: BorradorCaso[] = []) {
  const f = TestBed.createComponent(CasosTableComponent);
  f.componentRef.setInput('casos', casos);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const emitidos: BorradorCaso[][] = [];
  f.componentInstance.cambio.subscribe((lista) => {
    emitidos.push(lista);
    f.componentRef.setInput('casos', lista);
  });
  const escribir = (id: string, valor: string) => {
    const campo = el.querySelector<HTMLTextAreaElement>(`#${id}`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    f.detectChanges();
  };
  const agregar = async () => {
    el.querySelector<HTMLButtonElement>('button.agregar-caso')!.click();
    f.detectChanges();
    await f.whenStable();
  };
  return { f, el, emitidos, escribir, agregar, filas: () => [...el.querySelectorAll('tbody tr')] };
}

describe('CasosTableComponent', () => {
  it('muestra una tabla con columnas de entrada, salida esperada y oculto, y un contenedor enfocable', () => {
    const { el } = crear([caso('a')]);
    const columnas = [...el.querySelectorAll('thead th')].map((th) => th.textContent!.trim());
    expect(columnas).toEqual(['Caso', 'Entrada', 'Salida esperada', 'Oculto', 'Acciones']);
    expect(el.querySelector('#tabla-casos')!.getAttribute('tabindex')).toBe('-1');
  });

  it('sin casos muestra un bloque vacío con explicación y botones para caso visible y oculto, sin tabla', () => {
    const { el, filas } = crear();
    expect(filas()).toHaveLength(0);
    expect(el.querySelector('table')).toBeNull();
    const bloque = el.querySelector('.vacio')!;
    expect(bloque.textContent).toContain('Aún no hay casos de prueba.');
    const botones = [...bloque.querySelectorAll('button')].map((b) => b.textContent!.trim());
    expect(botones).toEqual(['Caso visible', 'Caso oculto']);
    expect(el.querySelector('button.agregar-caso')).toBeNull();
    expect(el.querySelector('#tabla-casos')).not.toBeNull();
  });

  it('HU-R1-006 · Registro de caso de prueba: «+ Caso visible» y «+ Caso oculto» crean el caso con el oculto ya definido', async () => {
    const { el, f, emitidos } = crear();
    el.querySelector<HTMLButtonElement>('button.agregar-visible')!.click();
    f.detectChanges();
    expect(emitidos[0]).toHaveLength(1);
    expect(emitidos[0][0].esOculto).toBe(false);
    f.componentRef.setInput('casos', []);
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('button.agregar-oculto')!.click();
    f.detectChanges();
    await f.whenStable();
    expect(emitidos[1][0].esOculto).toBe(true);
  });

  it('con casos la tabla mantiene su forma y el interruptor de oculto es un interruptor', () => {
    const { el } = crear([caso('a', { esOculto: true })]);
    expect(el.querySelector('.vacio')).toBeNull();
    const interruptor = el.querySelector<HTMLInputElement>('#caso-oculto-a')!;
    expect(interruptor.getAttribute('role')).toBe('switch');
    expect(interruptor.checked).toBe(true);
    expect(el.querySelector('button.agregar-caso')!.textContent).toContain('Agregar caso');
  });

  it('HU-R1-006 · Registro de caso de prueba: «Agregar caso» añade una fila vacía y visible', async () => {
    const { agregar, emitidos, filas } = crear([caso('a', { entrada: '1', salidaEsperada: '2' })]);
    await agregar();
    expect(emitidos).toHaveLength(1);
    expect(emitidos[0]).toHaveLength(2);
    expect(emitidos[0][1]).toMatchObject({ entrada: '', salidaEsperada: '', esOculto: false });
    expect(emitidos[0][1].clave).not.toBe('a');
    expect(filas()).toHaveLength(2);
  });

  it('una fila nueva ya viene enfocada en su entrada', async () => {
    const { agregar, el, emitidos } = crear([caso('a')]);
    await agregar();
    const nueva = el.querySelector<HTMLTextAreaElement>(`#caso-entrada-${emitidos[0][1].clave}`)!;
    expect(document.activeElement).toBe(nueva);
  });

  it('escribir en entrada o salida emite los casos actualizados sin tocar los demás', () => {
    const { escribir, emitidos } = crear([caso('a'), caso('b', { esOculto: true })]);
    escribir('caso-entrada-a', '2 3');
    escribir('caso-salida-a', '5');
    expect(emitidos.at(-1)).toEqual([caso('a', { entrada: '2 3', salidaEsperada: '5' }), caso('b', { esOculto: true })]);
  });

  it('HU-R1-006 · Caso de prueba oculto: el interruptor «Oculto» marca y desmarca el caso', () => {
    const { el, emitidos, f } = crear([caso('a')]);
    const interruptor = el.querySelector<HTMLInputElement>('#caso-oculto-a')!;
    expect(interruptor.getAttribute('role')).toBe('switch');
    expect(interruptor.checked).toBe(false);
    interruptor.click();
    f.detectChanges();
    expect(emitidos.at(-1)![0].esOculto).toBe(true);
    expect(el.querySelector<HTMLInputElement>('#caso-oculto-a')!.checked).toBe(true);
    el.querySelector<HTMLInputElement>('#caso-oculto-a')!.click();
    expect(emitidos.at(-1)![0].esOculto).toBe(false);
  });

  it('cada campo tiene un nombre accesible que identifica el caso', () => {
    const { el } = crear([caso('a'), caso('b')]);
    expect(el.querySelector('#caso-entrada-b')!.getAttribute('aria-label')).toBe('Entrada del caso 2');
    expect(el.querySelector('#caso-salida-b')!.getAttribute('aria-label')).toBe('Salida esperada del caso 2');
    expect(el.querySelector('label[for="caso-oculto-b"]')!.textContent).toContain('Oculto');
    expect(el.querySelector('#caso-salida-b')!.getAttribute('aria-required')).toBe('true');
    expect(el.querySelector('button[aria-label^="Quitar caso"]')!.getAttribute('aria-label')).toBe('Quitar caso 1');
  });

  it('quitar es un botón de icono peligroso sin texto visible y «Agregar caso» lleva «+»', () => {
    const { el } = crear([caso('a')]);
    const quitar = el.querySelector<HTMLButtonElement>('app-icon-button button')!;
    expect(quitar.getAttribute('aria-label')).toBe('Quitar caso 1');
    expect(quitar.getAttribute('title')).toBe('Quitar caso 1');
    expect(quitar.classList.contains('peligro')).toBe(true);
    expect(quitar.textContent!.trim()).toBe('');
    const agregar = el.querySelector<HTMLButtonElement>('button.agregar-caso')!;
    expect(agregar.firstElementChild!.tagName).toBe('APP-ICON');
    expect(agregar.textContent!.trim()).toBe('Agregar caso');
  });

  it('quitar fila emite la lista sin ese caso', () => {
    const { el, emitidos, filas, f } = crear([caso('a'), caso('b'), caso('c')]);
    el.querySelectorAll<HTMLButtonElement>('button[aria-label^="Quitar caso"]')[1].click();
    f.detectChanges();
    expect(emitidos.at(-1)!.map((c) => c.clave)).toEqual(['a', 'c']);
    expect(filas()).toHaveLength(2);
  });

  it('enfocar() lleva el foco al contenedor de la tabla', () => {
    const { f, el } = crear([caso('a')]);
    f.componentInstance.enfocar();
    expect(document.activeElement).toBe(el.querySelector('#tabla-casos'));
  });

  describe('solo lectura', () => {
    it('HU-R2-003 · Assessment con envíos: los casos se ven deshabilitados y sin acciones de agregar ni quitar', () => {
      const f = TestBed.createComponent(CasosTableComponent);
      f.componentRef.setInput('casos', [caso('a', { entrada: '1', salidaEsperada: '2' })]);
      f.componentRef.setInput('soloLectura', true);
      f.detectChanges();
      const el: HTMLElement = f.nativeElement;
      expect([...el.querySelectorAll<HTMLTextAreaElement>('textarea')].every((t) => t.disabled)).toBe(true);
      expect(el.querySelector<HTMLInputElement>('input[role="switch"]')!.disabled).toBe(true);
      expect(el.querySelector('button.agregar-caso')).toBeNull();
      expect(el.querySelector('button[aria-label^="Quitar caso"]')).toBeNull();
      expect(getComputedStyle(el.querySelector('textarea')!).cursor).toBe('not-allowed');
    });

    it('sin casos no ofrece agregar', () => {
      const f = TestBed.createComponent(CasosTableComponent);
      f.componentRef.setInput('casos', []);
      f.componentRef.setInput('soloLectura', true);
      f.detectChanges();
      const el: HTMLElement = f.nativeElement;
      expect(el.querySelector('button.agregar-visible')).toBeNull();
      expect(el.querySelector('button.agregar-oculto')).toBeNull();
      expect(el.textContent).toContain('Aún no hay casos de prueba.');
    });
  });
});
