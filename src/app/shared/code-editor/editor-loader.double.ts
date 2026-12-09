import { EditorLoader, EditorInstance, OpcionesEditor } from './editor-loader';

/** Doble de pruebas de `EditorInstance`: guarda el estado sin necesitar un editor real. */
export class EditorInstanceDouble implements EditorInstance {
  codigo: string;
  lenguaje: OpcionesEditor['lenguaje'];
  soloLectura: boolean;
  destruida = false;
  private oyente: (codigo: string) => void = () => undefined;

  constructor(opciones: OpcionesEditor) {
    this.codigo = opciones.codigo;
    this.lenguaje = opciones.lenguaje;
    this.soloLectura = opciones.soloLectura;
  }

  obtenerCodigo(): string {
    return this.codigo;
  }
  fijarCodigo(codigo: string): void {
    this.codigo = codigo;
  }
  fijarLenguaje(lenguaje: OpcionesEditor['lenguaje']): void {
    this.lenguaje = lenguaje;
  }
  fijarSoloLectura(soloLectura: boolean): void {
    this.soloLectura = soloLectura;
  }
  alCambiar(oyente: (codigo: string) => void): void {
    this.oyente = oyente;
  }
  destruir(): void {
    this.destruida = true;
  }
  /** Simula que la persona escribe en el editor. */
  escribir(codigo: string): void {
    this.codigo = codigo;
    this.oyente(codigo);
  }
}

/** Doble de pruebas de `EditorLoader`: no descarga Monaco; la carga se resuelve a demanda. */
export class EditorLoaderDouble extends EditorLoader {
  instancias: EditorInstanceDouble[] = [];
  llamadas = 0;
  fallar = false;
  private pendientes: Array<() => void> = [];
  retener = false;

  crear(_contenedor: HTMLElement, opciones: OpcionesEditor): Promise<EditorInstance> {
    this.llamadas++;
    return new Promise((resolver, rechazar) => {
      const terminar = () => {
        if (this.fallar) {
          rechazar(new Error('no se pudo cargar'));
          return;
        }
        const instancia = new EditorInstanceDouble(opciones);
        this.instancias.push(instancia);
        resolver(instancia);
      };
      if (this.retener) this.pendientes.push(terminar);
      else terminar();
    });
  }

  liberar(): void {
    this.pendientes.splice(0).forEach((terminar) => terminar());
  }

  get ultima(): EditorInstanceDouble {
    return this.instancias[this.instancias.length - 1];
  }
}
