import { razonDeContraste } from '../app/compartido/utilidades/contraste';

const AA_TEXTO = 4.5;

// Réplica de los colores de variables.css (el ejecutor de pruebas no carga las hojas de estilo): al cambiar uno hay que cambiar ambos.
const PALETA: Record<string, string> = {
  'color-marino-800': '#0b2260',
  'color-marino-700': '#0f2f7a',
  'color-marino-50': '#eef3fb',
  'color-estado-curso-texto': '#7a5600',
  'color-estado-curso-fondo': '#fff4d1',
  'color-texto-suave': '#4a5578',
  'color-texto-tenue': '#5f6b8c',
  'color-fondo': '#f3f6fb',
  'color-superficie': '#ffffff',
  'color-error': '#b3261e',
  'color-error-fondo': '#fdecea',
  'color-exito': '#17722f',
  'color-exito-fondo': '#e3f5e8',
};

function color(nombre: string): string {
  return PALETA[nombre];
}

// Pares texto/fondo que usan las pantallas del candidato y los componentes compartidos.
const PARES: [string, string, string][] = [
  ['Pendiente', 'color-marino-800', 'color-marino-50'],
  ['En curso', 'color-estado-curso-texto', 'color-estado-curso-fondo'],
  ['Finalizada', 'color-exito', 'color-exito-fondo'],
  ['texto suave sobre superficie', 'color-texto-suave', 'color-superficie'],
  ['texto suave sobre fondo', 'color-texto-suave', 'color-fondo'],
  ['texto suave sobre marino 50', 'color-texto-suave', 'color-marino-50'],
  ['texto tenue (marcador de posición) sobre superficie', 'color-texto-tenue', 'color-superficie'],
  ['texto tenue sobre fondo', 'color-texto-tenue', 'color-fondo'],
  ['éxito sobre superficie', 'color-exito', 'color-superficie'],
  ['éxito sobre marino 50', 'color-exito', 'color-marino-50'],
  ['error sobre fondo de error', 'color-error', 'color-error-fondo'],
  ['error sobre superficie', 'color-error', 'color-superficie'],
  ['marino 800 sobre superficie', 'color-marino-800', 'color-superficie'],
  ['superficie sobre marino 800 (botón primario y barra)', 'color-superficie', 'color-marino-800'],
  ['marino 700 sobre fondo (enlaces)', 'color-marino-700', 'color-fondo'],
];

describe('Contraste de colores (WCAG AA)', () => {
  it.each(PARES)('Pulido de Release 1 · %s alcanza al menos 4.5:1', (_nombre, texto, fondo) => {
    expect(razonDeContraste(color(texto), color(fondo))).toBeGreaterThanOrEqual(AA_TEXTO);
  });
});
