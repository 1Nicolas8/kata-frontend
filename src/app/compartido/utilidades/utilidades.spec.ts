import { esCorreoValido, esEnteroEnRango } from './validaciones';
import { iniciales, primerNombre, saludoSegunHora } from './texto';

describe('esCorreoValido', () => {
  it.each(['a@b.co', 'nombre@ejemplo.com'])('acepta %s', (c) => expect(esCorreoValido(c)).toBe(true));
  it.each(['', 'sin-arroba', '@b.co', 'a@b', 'a@b.', 'a@@b.co', 'a b@c.co', 'a@.co'])('rechaza "%s"', (c) =>
    expect(esCorreoValido(c)).toBe(false),
  );
});

describe('texto', () => {
  it('saludo según la hora', () => {
    expect(saludoSegunHora(6)).toBe('Buenos días');
    expect(saludoSegunHora(12)).toBe('Buenas tardes');
    expect(saludoSegunHora(19)).toBe('Buenas noches');
    expect(saludoSegunHora(2)).toBe('Buenas noches');
  });
  it('iniciales', () => {
    expect(iniciales('Juan Pérez')).toBe('JP');
    expect(iniciales('  maría ')).toBe('M');
    expect(iniciales('')).toBe('');
    expect(iniciales('ana maría gómez')).toBe('AM');
  });
  it('primer nombre', () => {
    expect(primerNombre('Juan Pérez')).toBe('Juan');
    expect(primerNombre('')).toBe('');
  });
});

describe('esEnteroEnRango', () => {
  it.each(['1', '60', '600', ' 25 '])('acepta "%s" entre 1 y 600', (t) => expect(esEnteroEnRango(t, 1, 600)).toBe(true));
  it.each(['', '0', '-3', '601', '1.5', 'abc', '1e2', '12a', '+5'])('rechaza "%s" entre 1 y 600', (t) =>
    expect(esEnteroEnRango(t, 1, 600)).toBe(false),
  );
});
