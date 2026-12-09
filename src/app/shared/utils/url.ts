/** Verdadero solo para direcciones absolutas con protocolo https. */
export function isHttpsUrl(valor: string): boolean {
  try {
    return new URL(valor).protocol === 'https:';
  } catch {
    return false;
  }
}
