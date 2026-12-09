export function saludoSegunHora(hora: number): string {
  if (hora >= 6 && hora < 12) return 'Buenos días';
  if (hora >= 12 && hora < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

function palabras(nombre: string): string[] {
  return nombre.split(/\s+/).filter((palabra) => palabra !== '');
}

export function iniciales(nombre: string): string {
  return palabras(nombre)
    .slice(0, 2)
    .map((palabra) => palabra[0].toLocaleUpperCase('es'))
    .join('');
}

export function primerNombre(nombre: string): string {
  return palabras(nombre)[0] ?? '';
}
