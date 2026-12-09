import { TestBed } from '@angular/core/testing';
import { BorradorPregunta, MAXIMO_PREGUNTAS, crearCasoVacio, crearPreguntaVacia } from '../draft';
import { PreguntasStepComponent } from './preguntas-step.component';

const completa = (titulo: string): BorradorPregunta => ({
  ...crearPreguntaVacia(), titulo, descripcion: 'e', puntaje: '10', lenguajes: [1],
  casos: [{ ...crearCasoVacio(), salidaEsperada: '1' }, { ...crearCasoVacio(), salidaEsperada: '2', esOculto: true }],
});

/** Se comporta como el contenedor de la página: aplica los cambios y la selección. */
function crear(inicial: BorradorPregunta[], seleccionada: string | null = inicial[0]?.clave ?? null) {
  const f = TestBed.createComponent(PreguntasStepComponent);
  f.componentRef.setInput('preguntas', inicial);
  f.componentRef.setInput('seleccionada', seleccionada);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const estado = { lista: inicial, seleccion: seleccionada };
  f.componentInstance.cambio.subscribe((lista) => {
    estado.lista = lista;
    f.componentRef.setInput('preguntas', lista);
    f.detectChanges();
  });
  f.componentInstance.seleccionar.subscribe((clave) => {
    estado.seleccion = clave;
    f.componentRef.setInput('seleccionada', clave);
    f.detectChanges();
  });
  const items = () => [...el.querySelectorAll<HTMLElement>('ol.lista > li')];
  const boton = (texto: string) => [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent!.trim() === texto)!;
  const asentar = async () => {
    f.detectChanges();
    await f.whenStable();
  };
  return { f, el, estado, items, boton, asentar };
}

describe('PreguntasStepComponent', () => {
  it('sin preguntas invita a agregar la primera', () => {
    const { el, boton } = crear([]);
    expect(el.textContent).toContain('Aún no hay preguntas.');
    expect(boton('Agregar pregunta').id).toBe('agregar-pregunta');
    expect(el.querySelector('app-pregunta-editor')).toBeNull();
  });

  it('lista las preguntas numeradas y muestra el editor de la seleccionada a la derecha', () => {
    const a = completa('Suma');
    const b = completa('Resta');
    const { el, items } = crear([a, b], b.clave);
    expect(items()).toHaveLength(2);
    expect(items()[0].textContent).toContain('Pregunta 1');
    expect(items()[0].textContent).toContain('Suma');
    expect(items()[1].querySelector('button.seleccionar')!.getAttribute('aria-current')).toBe('true');
    expect(items()[0].querySelector('button.seleccionar')!.getAttribute('aria-current')).toBeNull();
    expect(el.querySelector('app-pregunta-editor h3')!.textContent).toContain('Pregunta 2');
    expect(el.querySelector<HTMLInputElement>('#pregunta-titulo')!.value).toBe('Resta');
  });

  it('una pregunta sin título aparece como «Sin título»', () => {
    const { items } = crear([crearPreguntaVacia()]);
    expect(items()[0].textContent).toContain('Sin título');
  });

  it('si la selección no existe muestra la primera pregunta', () => {
    const { el } = crear([completa('Suma')], 'inexistente');
    expect(el.querySelector('app-pregunta-editor h3')!.textContent).toContain('Pregunta 1');
  });

  it('HU-R1-006 · Casos mínimos por pregunta: cada pregunta muestra una insignia corta Completa o Incompleta, sin la lista de faltantes', () => {
    const incompleta = { ...completa('Resta'), lenguajes: [], casos: [] };
    const { items } = crear([completa('Suma'), incompleta]);
    expect(items()[0].querySelector('.estado')!.textContent!.trim()).toBe('Completa');
    expect(items()[0].querySelector('.estado')!.classList).toContain('completa');
    const estado = items()[1].querySelector('.estado')!;
    expect(estado.textContent!.trim()).toBe('Incompleta');
    expect(estado.classList).toContain('incompleta');
    expect(items()[1].textContent).not.toContain('Faltan');
  });

  it('el título ocupa una sola línea con elipsis y los iconos de acciones van en una fila propia', () => {
    const { items } = crear([completa('Suma')]);
    const nombre = items()[0].querySelector('.nombre')!;
    expect(nombre.getAttribute('title')).toContain('Suma');
    expect(items()[0].querySelector('.acciones')!.querySelectorAll('app-icon-button')).toHaveLength(4);
  });

  it('la pregunta recién agregada no muestra en el editor el recuadro de lo que falta, salvo si ya se intentó avanzar', () => {
    const { f, el } = crear([crearPreguntaVacia()]);
    expect(el.querySelector('.resumen')).toBeNull();
    f.componentRef.setInput('intentoAvanzar', true);
    f.detectChanges();
    expect(el.querySelector('.resumen')!.textContent).toContain('Falta:');
  });

  it('el editor no lleva tarjeta propia: sin fondo, sombra ni borde dentro de la tarjeta del paso', () => {
    const { el } = crear([completa('Suma')]);
    const editor = el.querySelector<HTMLElement>('section.editor')!;
    expect(editor.classList).toContain('editor');
    expect(el.querySelector('aside')!.classList).toContain('lateral');
  });

  it('seleccionar otra pregunta emite su clave', () => {
    const a = completa('A');
    const b = completa('B');
    const { items, estado } = crear([a, b]);
    items()[1].querySelector<HTMLButtonElement>('button.seleccionar')!.click();
    expect(estado.seleccion).toBe(b.clave);
  });

  it('«Agregar pregunta» añade una vacía, la selecciona y lleva el foco a su título', async () => {
    const a = completa('A');
    const { boton, estado, el, asentar } = crear([a]);
    boton('Agregar pregunta').click();
    await asentar();
    expect(estado.lista).toHaveLength(2);
    expect(estado.seleccion).toBe(estado.lista[1].clave);
    expect(el.querySelector('app-pregunta-editor h3')!.textContent).toContain('Pregunta 2');
    expect(document.activeElement).toBe(el.querySelector('#pregunta-titulo'));
  });

  it('con 50 preguntas no se pueden agregar ni duplicar más y lo explica', () => {
    const llena = Array.from({ length: MAXIMO_PREGUNTAS }, (_, i) => completa(`P${i}`));
    const { boton, el } = crear(llena);
    expect(boton('Agregar pregunta').disabled).toBe(true);
    expect(el.querySelector<HTMLButtonElement>('button[aria-label^="Duplicar pregunta"]')!.disabled).toBe(true);
    expect(el.textContent).toContain('Máximo 50 preguntas por assessment.');
  });

  it('duplicar inserta una copia justo después y la selecciona', () => {
    const a = completa('A');
    const b = completa('B');
    const { items, estado } = crear([a, b]);
    expect(items()[0].querySelector('button[aria-label^="Duplicar pregunta"]')!.getAttribute('aria-label')).toBe('Duplicar pregunta 1');
    items()[0].querySelector<HTMLButtonElement>('button[aria-label^="Duplicar pregunta"]')!.click();
    expect(estado.lista.map((p) => p.titulo)).toEqual(['A', 'A', 'B']);
    expect(estado.seleccion).toBe(estado.lista[1].clave);
    expect(estado.lista[1].clave).not.toBe(a.clave);
  });

  it('subir y bajar reordenan; los extremos quedan inhabilitados y la selección se conserva', () => {
    const a = completa('A');
    const b = completa('B');
    const c = completa('C');
    const { items, estado } = crear([a, b, c], b.clave);
    expect(items()[0].querySelector<HTMLButtonElement>('button[aria-label^="Subir pregunta"]')!.disabled).toBe(true);
    expect(items()[2].querySelector<HTMLButtonElement>('button[aria-label^="Bajar pregunta"]')!.disabled).toBe(true);
    expect(items()[1].querySelector('button[aria-label^="Subir pregunta"]')!.getAttribute('aria-label')).toBe('Subir pregunta 2');
    items()[1].querySelector<HTMLButtonElement>('button[aria-label^="Subir pregunta"]')!.click();
    expect(estado.lista.map((p) => p.titulo)).toEqual(['B', 'A', 'C']);
    items()[1].querySelector<HTMLButtonElement>('button[aria-label^="Bajar pregunta"]')!.click();
    expect(estado.lista.map((p) => p.titulo)).toEqual(['B', 'C', 'A']);
    expect(items()[0].querySelector('button.seleccionar')!.getAttribute('aria-current')).toBe('true');
  });

  it('las acciones de cada pregunta son botones de icono agrupados junto al título, sin texto visible', () => {
    const { items } = crear([completa('A')]);
    const barra = items()[0].querySelector('.acciones')!;
    const botones = [...barra.querySelectorAll<HTMLButtonElement>('app-icon-button button')];
    expect(botones.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Subir pregunta 1', 'Bajar pregunta 1', 'Duplicar pregunta 1', 'Eliminar pregunta 1',
    ]);
    expect(botones.map((b) => b.getAttribute('title'))).toEqual(botones.map((b) => b.getAttribute('aria-label')));
    expect(botones.every((b) => b.textContent!.trim() === '')).toBe(true);
    expect(botones[3].classList.contains('peligro')).toBe(true);
    expect(items()[0].querySelector('button.seleccionar')!.nextElementSibling).toBe(barra);
  });

  it('«Agregar pregunta» conserva el texto y lleva un icono «+» al inicio', () => {
    const { boton } = crear([]);
    const agregar = boton('Agregar pregunta');
    expect(agregar.firstElementChild!.tagName).toBe('APP-ICON');
  });

  describe('eliminar con confirmación', () => {
    const abrirDialogo = (c: ReturnType<typeof crear>, indice: number) => {
      c.items()[indice].querySelector<HTMLButtonElement>('button[aria-label^="Eliminar pregunta"]')!.click();
      c.f.detectChanges();
    };
    const botonDialogo = (c: ReturnType<typeof crear>, texto: string) =>
      [...c.el.querySelectorAll<HTMLButtonElement>('app-confirm-dialog button')].find((b) => b.textContent!.trim() === texto)!;

    it('pide confirmación con el número y título, y no elimina hasta confirmar', () => {
      const c = crear([completa('A'), completa('B')]);
      expect(c.items()[1].querySelector('button[aria-label^="Eliminar pregunta"]')!.getAttribute('aria-label')).toBe('Eliminar pregunta 2');
      abrirDialogo(c, 1);
      const dialogo = c.el.querySelector('[role="dialog"]')!;
      expect(dialogo.textContent).toContain('Eliminar pregunta 2');
      expect(dialogo.textContent).toContain('B');
      expect(c.estado.lista).toHaveLength(2);
    });

    it('cancelar cierra el diálogo y conserva la pregunta', () => {
      const c = crear([completa('A'), completa('B')]);
      abrirDialogo(c, 0);
      botonDialogo(c, 'Cancelar').click();
      c.f.detectChanges();
      expect(c.el.querySelector('app-confirm-dialog')).toBeNull();
      expect(c.estado.lista).toHaveLength(2);
    });

    it('confirmar elimina la pregunta y selecciona la que ocupa su lugar', async () => {
      const a = completa('A');
      const b = completa('B');
      const d = completa('D');
      const c = crear([a, b, d], b.clave);
      abrirDialogo(c, 1);
      botonDialogo(c, 'Eliminar pregunta').click();
      await c.asentar();
      expect(c.estado.lista.map((p) => p.titulo)).toEqual(['A', 'D']);
      expect(c.estado.seleccion).toBe(d.clave);
      expect(c.el.querySelector('app-confirm-dialog')).toBeNull();
      expect(document.activeElement).toBe(c.items()[1].querySelector('button.seleccionar'));
    });

    it('al eliminar la última de la lista selecciona la anterior', () => {
      const a = completa('A');
      const b = completa('B');
      const c = crear([a, b], b.clave);
      abrirDialogo(c, 1);
      botonDialogo(c, 'Eliminar pregunta').click();
      expect(c.estado.seleccion).toBe(a.clave);
    });

    it('eliminar una pregunta que no está seleccionada conserva la selección', () => {
      const a = completa('A');
      const b = completa('B');
      const c = crear([a, b], a.clave);
      abrirDialogo(c, 1);
      botonDialogo(c, 'Eliminar pregunta').click();
      expect(c.estado.seleccion).toBe(a.clave);
      expect(c.estado.lista).toHaveLength(1);
    });

    it('al eliminar la única pregunta vuelve al estado vacío', async () => {
      const c = crear([completa('A')]);
      abrirDialogo(c, 0);
      botonDialogo(c, 'Eliminar pregunta').click();
      await c.asentar();
      expect(c.estado.lista).toEqual([]);
      expect(c.el.textContent).toContain('Aún no hay preguntas.');
    });
  });

  describe('editar', () => {
    it('los cambios del editor reemplazan solo la pregunta seleccionada', () => {
      const a = completa('A');
      const b = completa('B');
      const { el, estado } = crear([a, b], b.clave);
      const campo = el.querySelector<HTMLInputElement>('#pregunta-titulo')!;
      campo.value = 'B2';
      campo.dispatchEvent(new Event('input'));
      expect(estado.lista.map((p) => p.titulo)).toEqual(['A', 'B2']);
      expect(estado.lista[0]).toBe(a);
    });
  });

  describe('enfocar', () => {
    const enfocar = async (c: ReturnType<typeof crear>, campo: string) => {
      c.f.componentInstance.enfocar(campo);
      await c.asentar();
    };

    it('lleva el foco al botón de agregar cuando falta alguna pregunta', async () => {
      const c = crear([]);
      await enfocar(c, 'agregar-pregunta');
      expect(document.activeElement).toBe(c.el.querySelector('#agregar-pregunta'));
    });

    it('delega los campos de la pregunta en el editor', async () => {
      const c = crear([completa('A')]);
      await enfocar(c, 'pregunta-puntaje');
      expect(document.activeElement).toBe(c.el.querySelector('#pregunta-puntaje'));
    });
  });

  describe('solo lectura', () => {
    function crearLectura() {
      const f = TestBed.createComponent(PreguntasStepComponent);
      f.componentRef.setInput('preguntas', [completa('A'), completa('B')]);
      f.componentRef.setInput('soloLectura', true);
      f.detectChanges();
      return { f, el: f.nativeElement as HTMLElement };
    }

    it('HU-R2-003 · Assessment con envíos: no hay botones de agregar, duplicar, eliminar, subir ni bajar', () => {
      const { el } = crearLectura();
      expect(el.querySelector('#agregar-pregunta')).toBeNull();
      expect(el.querySelector('.acciones')).toBeNull();
      expect(el.querySelectorAll('button.seleccionar')).toHaveLength(2);
    });

    it('permite seguir seleccionando una pregunta para verla, y el editor está deshabilitado', () => {
      const { f, el } = crearLectura();
      const elegidas: string[] = [];
      f.componentInstance.seleccionar.subscribe((c) => elegidas.push(c));
      el.querySelectorAll<HTMLButtonElement>('button.seleccionar')[1].click();
      expect(elegidas).toHaveLength(1);
      expect(el.querySelector<HTMLInputElement>('#pregunta-titulo')!.disabled).toBe(true);
    });
  });
});
