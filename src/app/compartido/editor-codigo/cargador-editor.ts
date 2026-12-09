import { Injectable } from '@angular/core';

export type LenguajeEditor = 'java' | 'javascript' | 'python';

export interface OpcionesEditor {
  codigo: string;
  lenguaje: LenguajeEditor;
  soloLectura: boolean;
}

/** Editor ya creado dentro de un contenedor. Oculta los detalles de la librería que lo implementa. */
export interface InstanciaEditor {
  obtenerCodigo(): string;
  fijarCodigo(codigo: string): void;
  fijarLenguaje(lenguaje: LenguajeEditor): void;
  fijarSoloLectura(soloLectura: boolean): void;
  alCambiar(oyente: (codigo: string) => void): void;
  destruir(): void;
}

/**
 * Punto de acceso al editor de código. La implementación real descarga Monaco con una importación
 * dinámica; las pruebas proporcionan un doble para no descargarlo.
 */
@Injectable()
export abstract class CargadorEditor {
  abstract crear(contenedor: HTMLElement, opciones: OpcionesEditor): Promise<InstanciaEditor>;
}
