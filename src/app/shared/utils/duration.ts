/** Tiempo legible en horas, minutos y segundos; omite las unidades en cero (salvo `0 s`). */
export function formatDuration(totalSegundos: number): string {
  const total = Math.max(0, Math.floor(totalSegundos));
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const segundos = total % 60;
  const partes = [
    horas > 0 ? `${horas} h` : '',
    minutos > 0 ? `${minutos} min` : '',
    segundos > 0 ? `${segundos} s` : '',
  ].filter((p) => p !== '');
  return partes.length > 0 ? partes.join(' ') : '0 s';
}
