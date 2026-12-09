import { Injectable } from '@angular/core';
import { CargadorEditor, InstanciaEditor, LenguajeEditor, OpcionesEditor } from './cargador-editor';

type Monaco = typeof import('./monaco-carga');

/**
 * Las hojas de estilo de Monaco se empaquetan aparte (`monaco.css`, ver `angular.json`) para que no pesen en el
 * paquete inicial; se enlazan una sola vez al abrir el primer editor.
 */
function cargarHojaDeEstilos(): Promise<void> {
  if (document.querySelector('link[data-monaco]') !== null) return Promise.resolve();
  return new Promise((resolver) => {
    const enlace = document.createElement('link');
    enlace.rel = 'stylesheet';
    enlace.href = 'monaco.css';
    enlace.dataset['monaco'] = 'true';
    enlace.onload = () => resolver();
    enlace.onerror = () => resolver();
    document.head.appendChild(enlace);
  });
}

/**
 * Implementación real del cargador: descarga Monaco con una importación dinámica la primera vez que se
 * abre un editor. No se mide en la cobertura de pruebas porque necesita un navegador real.
 */
@Injectable()
export class CargadorEditorMonaco extends CargadorEditor {
  private monaco: Promise<Monaco> | null = null;

  async crear(contenedor: HTMLElement, opciones: OpcionesEditor): Promise<InstanciaEditor> {
    const monaco = await this.cargar();
    const editor = monaco.editor.create(contenedor, {
      value: opciones.codigo,
      language: opciones.lenguaje,
      readOnly: opciones.soloLectura,
      minimap: { enabled: false },
      automaticLayout: true,
      tabSize: 4,
      insertSpaces: true,
      theme: 'vs',
      fontFamily: "ui-monospace, Menlo, Consolas, 'Courier New', monospace",
      fontSize: 14,
      lineNumbers: 'on',
      wordWrap: 'off',
      scrollBeyondLastLine: false,
    });
    return {
      obtenerCodigo: () => editor.getValue(),
      fijarCodigo: (codigo: string) => editor.setValue(codigo),
      fijarLenguaje: (lenguaje: LenguajeEditor) => {
        const modelo = editor.getModel();
        if (modelo !== null) monaco.editor.setModelLanguage(modelo, lenguaje);
      },
      fijarSoloLectura: (soloLectura: boolean) => editor.updateOptions({ readOnly: soloLectura }),
      alCambiar: (oyente: (codigo: string) => void) => {
        editor.onDidChangeModelContent(() => oyente(editor.getValue()));
      },
      destruir: () => {
        editor.getModel()?.dispose();
        editor.dispose();
      },
    };
  }

  private cargar(): Promise<Monaco> {
    this.monaco ??= Promise.all([import('./monaco-carga'), cargarHojaDeEstilos()]).then(([modulo]) => {
      (self as unknown as { MonacoEnvironment: unknown }).MonacoEnvironment = {
        getWorker: () => new Worker(new URL('./editor.worker', import.meta.url), { type: 'module' }),
      };
      return modulo;
    });
    return this.monaco;
  }
}
