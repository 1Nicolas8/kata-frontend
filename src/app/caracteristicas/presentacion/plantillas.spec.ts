import { LENGUAJE_EDITOR_POR_ID, plantillaInicial } from './plantillas';

describe('plantillas iniciales', () => {
  it('HU-R1-011 · Selección de lenguaje: cada lenguaje tiene su propia plantilla no vacía', () => {
    const plantillas = [1, 2, 3].map((id) => plantillaInicial(id));
    plantillas.forEach((p) => expect(p.trim()).not.toBe(''));
    expect(new Set(plantillas).size).toBe(3);
  });

  it('asocia cada identificador de lenguaje con el lenguaje del editor', () => {
    expect(LENGUAJE_EDITOR_POR_ID[1]).toBe('java');
    expect(LENGUAJE_EDITOR_POR_ID[2]).toBe('javascript');
    expect(LENGUAJE_EDITOR_POR_ID[3]).toBe('python');
  });

  it('devuelve una plantilla vacía para un lenguaje desconocido', () => {
    expect(plantillaInicial(99)).toBe('');
  });
});
