/** Fecha y hora locales legibles (dd/mm/aaaa hh:mm); vacía si no hay fecha. */
export function formatDate(iso: string | null): string {
  if (iso === null) return '';
  return new Date(iso).toLocaleString('es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}
