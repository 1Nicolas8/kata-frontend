const LONGITUD_MAXIMA_CORREO = 254;

/** Misma regla que el backend: validación lineal, sin expresiones regulares. */
export function esCorreoValido(correo: string): boolean {
  if (correo.length > LONGITUD_MAXIMA_CORREO) return false;
  const arroba = correo.indexOf('@');
  if (arroba <= 0 || arroba !== correo.lastIndexOf('@')) return false;
  const dominio = correo.slice(arroba + 1);
  const ultimoPunto = dominio.lastIndexOf('.');
  if (ultimoPunto <= 0 || ultimoPunto === dominio.length - 1) return false;
  return ![...correo].some((caracter) => caracter.trim() === '');
}
