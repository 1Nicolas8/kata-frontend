import { LenguajeEditor } from '../../compartido/editor-codigo/cargador-editor';

/** Identificadores de lenguaje del catálogo del backend: 1 Java, 2 JavaScript (Node.js), 3 Python. */
export const LENGUAJE_EDITOR_POR_ID: Record<number, LenguajeEditor> = {
  1: 'java',
  2: 'javascript',
  3: 'python',
};

const PLANTILLAS: Record<number, string> = {
  1: [
    'import java.util.Scanner;',
    '',
    'public class Main {',
    '    public static String solution(String entrada) {',
    '        // Escribe tu solución aquí',
    '        return "";',
    '    }',
    '',
    '    public static void main(String[] args) {',
    '        Scanner scanner = new Scanner(System.in).useDelimiter("\\A");',
    '        String entrada = scanner.hasNext() ? scanner.next().trim() : "";',
    '        System.out.println(solution(entrada));',
    '    }',
    '}',
    '',
  ].join('\n'),
  2: [
    'function solution(entrada) {',
    '  // Escribe tu solución aquí',
    "  return '';",
    '}',
    '',
    "const datos = require('fs').readFileSync(0, 'utf8').trim();",
    'console.log(solution(datos));',
    '',
  ].join('\n'),
  3: [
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
};

export function plantillaInicial(idLenguaje: number): string {
  return PLANTILLAS[idLenguaje] ?? '';
}
