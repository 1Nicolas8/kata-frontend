export const Rol = { Administrador: 1, Candidato: 2 } as const;
export type IdRol = (typeof Rol)[keyof typeof Rol];

export function esIdRol(valor: unknown): valor is IdRol {
  return valor === Rol.Administrador || valor === Rol.Candidato;
}

export function rutaInicialPorRol(rol: IdRol): string {
  return rol === Rol.Administrador ? '/administracion' : '/presentacion';
}
