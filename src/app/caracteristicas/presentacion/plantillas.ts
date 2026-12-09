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
    '    public static void main(String[] args) {',
    '        Scanner entrada = new Scanner(System.in);',
    '        // Escribe tu solución aquí',
    '    }',
    '}',
    '',
  ].join('\n'),
  2: [
    "const lineas = require('fs').readFileSync(0, 'utf8').split('\\n');",
    '// Escribe tu solución aquí',
    '',
  ].join('\n'),
  3: ['# Lee la entrada con input() e imprime el resultado con print()', '# Escribe tu solución aquí', ''].join('\n'),
};

export function plantillaInicial(idLenguaje: number): string {
  return PLANTILLAS[idLenguaje] ?? '';
}
