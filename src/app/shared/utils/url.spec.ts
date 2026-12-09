import { isHttpsUrl } from './url';

describe('isHttpsUrl', () => {
  it('acepta direcciones https', () => {
    expect(isHttpsUrl('https://ph.ejemplo.com/replay/s1')).toBe(true);
  });

  it.each([['http://ph.ejemplo.com'], ['javascript:alert(1)'], ['data:text/html,x'], ['//ph.ejemplo.com'], ['no es una url'], ['']])(
    'rechaza %s',
    (valor) => expect(isHttpsUrl(valor)).toBe(false),
  );
});
