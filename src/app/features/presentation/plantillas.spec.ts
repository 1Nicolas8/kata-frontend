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

  it('las plantillas son retos completos: función solution y lectura de la entrada estándar', () => {
    expect(plantillaInicial(2)).toBe(
      [
        'function solution(entrada) {',
        '  // Escribe tu solución aquí',
        "  return '';",
        '}',
        '',
        "const datos = require('fs').readFileSync(0, 'utf8').trim();",
        'console.log(solution(datos));',
        '',
      ].join('\n'),
    );
    expect(plantillaInicial(3)).toBe(
      [
        'import sys',
        '',
        '',
        'def solution(entrada):',
        '    # Escribe tu solución aquí',
        '    pass',
        '',
        '',
        'print(solution(sys.stdin.read().strip()))',
        '',
      ].join('\n'),
    );
    const java = plantillaInicial(1);
    expect(java).toContain('public class Main {');
    expect(java).toContain('public static String solution(String entrada) {');
    expect(java).toContain('        // Escribe tu solución aquí\n        return "";');
    expect(java).toContain('new Scanner(System.in).useDelimiter("\\A");');
    expect(java).toContain('System.out.println(solution(entrada));');
    expect(java.endsWith('}\n')).toBe(true);
  });
});
