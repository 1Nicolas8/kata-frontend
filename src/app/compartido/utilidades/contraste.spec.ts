import { razonDeContraste } from './contraste';

describe('razonDeContraste', () => {
  it('negro sobre blanco es la razón máxima de 21:1', () => {
    expect(razonDeContraste('#000000', '#ffffff')).toBeCloseTo(21, 5);
  });

  it('un color sobre sí mismo es 1:1', () => {
    expect(razonDeContraste('#4a5578', '#4a5578')).toBeCloseTo(1, 5);
  });

  it('no depende del orden de los colores', () => {
    expect(razonDeContraste('#0b2260', '#ffffff')).toBeCloseTo(razonDeContraste('#ffffff', '#0b2260'), 10);
  });

  it('acepta la forma abreviada de tres dígitos', () => {
    expect(razonDeContraste('#fff', '#000')).toBeCloseTo(21, 5);
  });
});
