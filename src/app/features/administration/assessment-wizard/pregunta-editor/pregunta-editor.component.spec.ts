import { TestBed } from '@angular/core/testing';
import { plantillaInicial } from '../../../presentation/plantillas';
import { BorradorPregunta, crearCasoVacio, crearPreguntaVacia } from '../draft';
import { PreguntaEditorComponent } from './pregunta-editor.component';

/** Se comporta como el contenedor: cada cambio emitido vuelve como nueva entrada. */
function crear(pregunta: BorradorPregunta = crearPreguntaVacia(), numero = 1) {
  const f = TestBed.createComponent(PreguntaEditorComponent);
  f.componentRef.setInput('pregunta', pregunta);
  f.componentRef.setInput('numero', numero);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const emitidos: BorradorPregunta[] = [];
  f.componentInstance.cambio.subscribe((p) => {
    emitidos.push(p);
    f.componentRef.setInput('pregunta', p);
    f.detectChanges();
  });
  const escribir = (id: string, valor: string) => {
    const campo = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    f.detectChanges();
  };
  const pestanas = () => [...el.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const resumen = () => el.querySelector('.resumen')!.textContent!.replace(/\s+/g, ' ').trim();
  return { f, el, emitidos, escribir, pestanas, resumen };
}

const completa = (): BorradorPregunta => ({
  ...crearPreguntaVacia(),
  titulo: 'Suma', descripcion: 'Suma dos números', puntaje: '10', lenguajes: [1, 3],
  casos: [{ ...crearCasoVacio(), salidaEsperada: '5' }, { ...crearCasoVacio(), salidaEsperada: '0', esOculto: true }],
});

describe('PreguntaEditorComponent', () => {
  it('muestra el número de la pregunta y los campos con su etiqueta asociada', () => {
    const { el } = crear(crearPreguntaVacia(), 3);
    expect(el.querySelector('h3')!.textContent).toContain('Pregunta 3');
    expect(el.querySelector('label[for="pregunta-titulo"]')!.textContent).toContain('Título');
    expect(el.querySelector('label[for="pregunta-descripcion"]')!.textContent).toContain('Enunciado');
    expect(el.querySelector('label[for="pregunta-puntaje"]')!.textContent).toContain('Puntaje');
  });

  it('HU-R1-005 · Creación de pregunta: escribir título, enunciado y puntaje emite la pregunta actualizada', () => {
    const { escribir, emitidos } = crear();
    escribir('pregunta-titulo', 'Suma');
    escribir('pregunta-descripcion', 'Suma dos números');
    escribir('pregunta-puntaje', '10');
    expect(emitidos.at(-1)).toMatchObject({ titulo: 'Suma', descripcion: 'Suma dos números', puntaje: '10' });
    expect(emitidos).toHaveLength(3);
  });

  it('ofrece chips conmutables para Java, JavaScript y Python con los ids del catálogo y aria-pressed', () => {
    const { el } = crear();
    const chips = [...el.querySelectorAll<HTMLButtonElement>('fieldset#pregunta-lenguajes button')];
    expect(chips.map((t) => t.id)).toEqual(['lenguaje-1', 'lenguaje-2', 'lenguaje-3']);
    expect(chips.map((t) => t.textContent!.trim())).toEqual(['Java', 'JavaScript', 'Python']);
    expect(chips.map((t) => t.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'false']);
    expect(el.querySelector('fieldset#pregunta-lenguajes legend')!.textContent).toContain('Lenguajes permitidos');
  });

  it('el chip activo marca aria-pressed y muestra un icono de check; el inactivo no', () => {
    const { el } = crear(completa());
    const chip = (id: number) => el.querySelector<HTMLButtonElement>(`#lenguaje-${id}`)!;
    expect(chip(1).getAttribute('aria-pressed')).toBe('true');
    expect(chip(1).querySelector('app-icon')).not.toBeNull();
    expect(chip(2).getAttribute('aria-pressed')).toBe('false');
    expect(chip(2).querySelector('app-icon')).toBeNull();
  });

  it('HU-R1-005 · Campos obligatorios: activar y desactivar un lenguaje lo agrega y lo quita, en orden de catálogo', () => {
    const { el, emitidos, f } = crear();
    el.querySelector<HTMLButtonElement>('#lenguaje-3')!.click();
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('#lenguaje-1')!.click();
    f.detectChanges();
    expect(emitidos.at(-1)!.lenguajes).toEqual([1, 3]);
    el.querySelector<HTMLButtonElement>('#lenguaje-3')!.click();
    expect(emitidos.at(-1)!.lenguajes).toEqual([1]);
  });

  it('HU-R1-005 · Plantilla de código por lenguaje: al activar un lenguaje se precarga su plantilla base', () => {
    const { el, f, emitidos } = crear();
    el.querySelector<HTMLButtonElement>('#lenguaje-2')!.click();
    f.detectChanges();
    expect(emitidos.at(-1)!.plantillas[2]).toBe(plantillaInicial(2));
    expect(el.querySelector<HTMLTextAreaElement>('textarea#plantilla-2')!.value).toBe(plantillaInicial(2));
  });

  it('al activar un lenguaje con plantilla ya escrita no la sobrescribe, y desactivar y reactivar no pierde lo escrito', () => {
    const { el, f, escribir, emitidos } = crear({ ...completa(), plantillas: { 1: 'mi código' } });
    expect(emitidos).toHaveLength(0);
    escribir('plantilla-1', 'class Main {}');
    el.querySelector<HTMLButtonElement>('#lenguaje-1')!.click();
    f.detectChanges();
    expect(emitidos.at(-1)!.lenguajes).toEqual([3]);
    el.querySelector<HTMLButtonElement>('#lenguaje-1')!.click();
    f.detectChanges();
    expect(emitidos.at(-1)!.lenguajes).toEqual([1, 3]);
    expect(emitidos.at(-1)!.plantillas[1]).toBe('class Main {}');
    expect(el.querySelector<HTMLTextAreaElement>('textarea#plantilla-1')!.value).toBe('class Main {}');
  });

  it('HU-R1-005 · Plantilla de código por lenguaje: una pestaña por lenguaje activado, con el primero seleccionado', () => {
    const { el, pestanas } = crear(completa());
    expect(pestanas().map((p) => p.textContent!.trim())).toEqual(['Java', 'Python']);
    expect(pestanas().map((p) => p.getAttribute('aria-selected'))).toEqual(['true', 'false']);
    expect(el.querySelector('[role="tablist"]')!.getAttribute('aria-label')).toBe('Plantilla de código por lenguaje');
    const area = el.querySelector<HTMLTextAreaElement>('textarea#plantilla-1')!;
    expect(area).not.toBeNull();
    expect(el.querySelector('textarea#plantilla-3')).toBeNull();
    expect(el.querySelector('label[for="plantilla-1"]')!.textContent).toContain('Plantilla de Java');
    expect(area.getAttribute('spellcheck')).toBe('false');
    expect(area.getAttribute('rows')).toBe('12');
    expect(el.querySelector('[role="tabpanel"]')!.getAttribute('aria-labelledby')).toBe(pestanas()[0].id);
  });

  it('sin lenguajes activados pide activar uno para definir su plantilla', () => {
    const { el, pestanas } = crear();
    expect(pestanas()).toHaveLength(0);
    expect(el.textContent).toContain('Activa un lenguaje para definir su plantilla de código.');
  });

  it('cambiar de pestaña muestra la plantilla del otro lenguaje y escribir la guarda por lenguaje', () => {
    const { el, f, pestanas, escribir, emitidos } = crear(completa());
    escribir('plantilla-1', 'class Main {}');
    pestanas()[1].click();
    f.detectChanges();
    expect(pestanas().map((p) => p.getAttribute('aria-selected'))).toEqual(['false', 'true']);
    expect(el.querySelector('textarea#plantilla-1')).toBeNull();
    escribir('plantilla-3', 'print(1)');
    expect(emitidos.at(-1)!.plantillas).toEqual({ 1: 'class Main {}', 3: 'print(1)' });
  });

  it('las flechas recorren las pestañas de forma circular y mueven el foco', async () => {
    const { f, pestanas } = crear(completa());
    const tecla = (key: string) => {
      pestanas().find((p) => p.getAttribute('aria-selected') === 'true')!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      f.detectChanges();
    };
    tecla('ArrowRight');
    await f.whenStable();
    expect(pestanas().map((p) => p.getAttribute('aria-selected'))).toEqual(['false', 'true']);
    expect(document.activeElement).toBe(pestanas()[1]);
    tecla('ArrowRight');
    expect(pestanas().map((p) => p.getAttribute('aria-selected'))).toEqual(['true', 'false']);
    tecla('ArrowLeft');
    expect(pestanas().map((p) => p.getAttribute('aria-selected'))).toEqual(['false', 'true']);
    tecla('a');
    expect(pestanas().map((p) => p.getAttribute('aria-selected'))).toEqual(['false', 'true']);
  });

  it('si el lenguaje de la pestaña activa se desactiva, pasa a otro lenguaje activado', () => {
    const { el, f, pestanas } = crear(completa());
    el.querySelector<HTMLButtonElement>('#lenguaje-1')!.click();
    f.detectChanges();
    expect(pestanas().map((p) => p.textContent!.trim())).toEqual(['Python']);
    expect(el.querySelector('textarea#plantilla-3')).not.toBeNull();
  });

  it('HU-R1-005 · Plantilla de código por lenguaje: «Restablecer plantilla» vuelve a la base del lenguaje', () => {
    const { el, f, emitidos, pestanas, escribir } = crear(completa());
    const restablecer = () =>
      [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent!.trim() === 'Restablecer plantilla')!;
    expect(el.textContent).not.toContain('Usar plantilla sugerida');
    escribir('plantilla-1', 'otra cosa');
    restablecer().click();
    f.detectChanges();
    expect(emitidos.at(-1)!.plantillas[1]).toBe(plantillaInicial(1));
    expect(el.querySelector<HTMLTextAreaElement>('textarea#plantilla-1')!.value).toBe(plantillaInicial(1));
    pestanas()[1].click();
    f.detectChanges();
    restablecer().click();
    expect(emitidos.at(-1)!.plantillas[3]).toBe(plantillaInicial(3));
  });

  it('indica que la plantilla es opcional', () => {
    expect(crear(completa()).el.textContent).toContain('es opcional');
  });

  it('HU-R1-006 · Registro de caso de prueba: los casos se editan en la tabla y se emiten con la pregunta', () => {
    const { el, f, emitidos } = crear(completa());
    expect(el.querySelectorAll('app-casos-table tbody tr')).toHaveLength(2);
    el.querySelector<HTMLButtonElement>('button.agregar-caso')!.click();
    f.detectChanges();
    expect(emitidos.at(-1)!.casos).toHaveLength(3);
  });

  it('una pregunta recién creada no muestra el recuadro de lo que falta', () => {
    const { el } = crear();
    expect(el.querySelector('.resumen')).toBeNull();
  });

  it('el resumen de lo que falta aparece al editar un campo y se actualiza', () => {
    const { resumen, escribir } = crear();
    escribir('pregunta-titulo', 'Suma');
    expect(resumen()).toBe('Falta: enunciado, puntaje, al menos un lenguaje, al menos un caso visible, al menos un caso oculto.');
    escribir('pregunta-descripcion', 'Suma dos números');
    expect(resumen()).not.toContain('enunciado');
  });

  it('el resumen aparece desde el primer momento si el usuario ya intentó avanzar', () => {
    const { f, el, resumen } = crear();
    f.componentRef.setInput('intentoAvanzar', true);
    f.detectChanges();
    expect(resumen()).toBe(
      'Falta: título, enunciado, puntaje, al menos un lenguaje, al menos un caso visible, al menos un caso oculto.',
    );
    expect(el.querySelector('.resumen')).not.toBeNull();
  });

  it('una pregunta completa lo indica', () => {
    const { el, resumen } = crear(completa());
    expect(resumen()).toBe('La pregunta está completa.');
    expect(el.querySelector('.resumen')!.getAttribute('aria-live')).toBe('polite');
  });

  it('separa el editor en secciones tituladas: Datos, Lenguajes y plantillas, Casos de prueba', () => {
    const { el } = crear();
    const titulos = [...el.querySelectorAll('section > h4')].map((h) => h.textContent!.trim());
    expect(titulos).toEqual(['Datos', 'Lenguajes y plantillas', 'Casos de prueba']);
  });

  it('HU-R1-005 · Puntaje inválido: se informa junto al campo mientras se escribe, no cuando está vacío', () => {
    const { el, escribir } = crear();
    expect(el.querySelector('#pregunta-puntaje-error')!.textContent!.trim()).toBe('');
    escribir('pregunta-puntaje', '0');
    expect(el.querySelector('#pregunta-puntaje-error')!.textContent!.trim()).toBe('El puntaje debe ser un entero entre 1 y 32767.');
    expect(el.querySelector('#pregunta-puntaje')!.getAttribute('aria-invalid')).toBe('true');
  });

  it('un título de más de 150 caracteres y una plantilla de más de 20000 se informan junto a su campo', () => {
    const { el, escribir } = crear(completa());
    escribir('pregunta-titulo', 'a'.repeat(151));
    expect(el.querySelector('#pregunta-titulo-error')!.textContent).toContain('El título no puede superar los 150 caracteres.');
    escribir('plantilla-1', 'a'.repeat(20001));
    expect(el.querySelector('#plantilla-1-error')!.textContent).toContain('La plantilla de Java no puede superar los 20000 caracteres.');
  });

  describe('enfocar', () => {
    const enfocar = async (c: ReturnType<typeof crear>, campo: string) => {
      c.f.componentInstance.enfocar(campo);
      c.f.detectChanges();
      await c.f.whenStable();
    };

    it('lleva el foco a título, enunciado, puntaje y al grupo de lenguajes', async () => {
      const c = crear(completa());
      for (const campo of ['pregunta-titulo', 'pregunta-descripcion', 'pregunta-puntaje', 'pregunta-lenguajes']) {
        await enfocar(c, campo);
        expect(document.activeElement).toBe(c.el.querySelector(`#${campo}`));
      }
    });

    it('selecciona la pestaña del lenguaje antes de enfocar su plantilla', async () => {
      const c = crear(completa());
      await enfocar(c, 'plantilla-3');
      expect(c.pestanas()[1].getAttribute('aria-selected')).toBe('true');
      expect(document.activeElement).toBe(c.el.querySelector('#plantilla-3'));
    });

    it('lleva el foco a la tabla de casos', async () => {
      const c = crear(completa());
      await enfocar(c, 'tabla-casos');
      expect(document.activeElement).toBe(c.el.querySelector('#tabla-casos'));
    });
  });

  describe('solo lectura', () => {
    function crearLectura() {
      const f = TestBed.createComponent(PreguntaEditorComponent);
      f.componentRef.setInput('pregunta', completa());
      f.componentRef.setInput('numero', 1);
      f.componentRef.setInput('soloLectura', true);
      f.detectChanges();
      return { f, el: f.nativeElement as HTMLElement };
    }

    it('HU-R2-003 · Assessment con envíos: datos, lenguajes, plantilla y casos aparecen deshabilitados', () => {
      const { el } = crearLectura();
      for (const id of ['pregunta-titulo', 'pregunta-descripcion', 'pregunta-puntaje', 'plantilla-1']) {
        const campo = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)!;
        expect(campo.disabled, id).toBe(true);
        expect(getComputedStyle(campo).cursor, id).toBe('not-allowed');
      }
      expect([...el.querySelectorAll<HTMLButtonElement>('button.chip')].every((b) => b.disabled)).toBe(true);
      expect(el.querySelector('button.restablecer')).toBeNull();
      expect([...el.querySelectorAll<HTMLTextAreaElement>('app-casos-table textarea')].every((t) => t.disabled)).toBe(true);
      expect(el.querySelector('button.agregar-caso')).toBeNull();
    });

    it('las pestañas de plantilla siguen disponibles para recorrer los lenguajes', () => {
      const { el } = crearLectura();
      const pestanas = [...el.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
      expect(pestanas).toHaveLength(2);
      expect(pestanas.every((p) => !p.disabled)).toBe(true);
    });
  });
});
