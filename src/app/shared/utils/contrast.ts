function canales(hex: string): [number, number, number] {
  let digitos = hex.replace('#', '');
  if (digitos.length === 3) digitos = [...digitos].map((d) => d + d).join('');
  return [0, 2, 4].map((i) => Number.parseInt(digitos.slice(i, i + 2), 16) / 255) as [number, number, number];
}

function luminancia(hex: string): number {
  const [r, g, b] = canales(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razón de contraste WCAG entre dos colores hexadecimales (de 1 a 21). */
export function razonDeContraste(colorA: string, colorB: string): number {
  const [claro, oscuro] = [luminancia(colorA), luminancia(colorB)].sort((a, b) => b - a);
  return (claro + 0.05) / (oscuro + 0.05);
}
