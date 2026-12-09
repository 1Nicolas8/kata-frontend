import { TestBed } from '@angular/core/testing';
import { EditorLoader } from './editor-loader';
import { EditorLoaderDouble } from './editor-loader.double';
import { CodeEditorComponent } from './code-editor.component';

async function crear(retener = false) {
  const cargador = new EditorLoaderDouble();
  cargador.retener = retener;
  TestBed.configureTestingModule({ providers: [{ provide: EditorLoader, useValue: cargador }] });
  const f = TestBed.createComponent(CodeEditorComponent);
  f.componentRef.setInput('codigo', 'print(1)');
  f.componentRef.setInput('lenguaje', 'python');
  const cambios: string[] = [];
  f.componentInstance.codigoCambia.subscribe((c) => cambios.push(c));
  f.detectChanges();
  const estabilizar = async () => {
    await f.whenStable();
    f.detectChanges();
  };
  if (!retener) await estabilizar();
  return { f, el: f.nativeElement as HTMLElement, cargador, cambios, estabilizar };
}

describe('CodeEditorComponent', () => {
  it('crea el editor con el código, el lenguaje y la opción de solo lectura', async () => {
    const { cargador, el } = await crear();
    expect(cargador.llamadas).toBe(1);
    expect(cargador.ultima.codigo).toBe('print(1)');
    expect(cargador.ultima.lenguaje).toBe('python');
    expect(cargador.ultima.soloLectura).toBe(false);
    expect(el.querySelector('[aria-label="Editor de código"]')).not.toBeNull();
  });

  it('indica la carga mientras Monaco se descarga y la oculta después', async () => {
    const { el, cargador, estabilizar } = await crear(true);
    expect(el.textContent).toContain('Cargando editor');
    cargador.liberar();
    await estabilizar();
    expect(el.textContent).not.toContain('Cargando editor');
  });

  it('avisa cuando el editor no pudo cargarse', async () => {
    const cargador = new EditorLoaderDouble();
    cargador.fallar = true;
    TestBed.configureTestingModule({ providers: [{ provide: EditorLoader, useValue: cargador }] });
    const f = TestBed.createComponent(CodeEditorComponent);
    f.componentRef.setInput('codigo', '');
    f.componentRef.setInput('lenguaje', 'java');
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('No fue posible cargar el editor.');
  });

  it('emite codigoCambia cuando la persona escribe', async () => {
    const { cargador, cambios } = await crear();
    cargador.ultima.escribir('print(2)');
    expect(cambios).toEqual(['print(2)']);
  });

  it('refleja en el editor los cambios de código, lenguaje y solo lectura', async () => {
    const { f, cargador, estabilizar } = await crear();
    f.componentRef.setInput('codigo', 'x = 1');
    f.componentRef.setInput('lenguaje', 'javascript');
    f.componentRef.setInput('soloLectura', true);
    await estabilizar();
    expect(cargador.ultima.codigo).toBe('x = 1');
    expect(cargador.ultima.lenguaje).toBe('javascript');
    expect(cargador.ultima.soloLectura).toBe(true);
  });

  it('no reescribe el código si el editor ya lo contiene', async () => {
    const { f, cargador, estabilizar } = await crear();
    const fijar = vi.spyOn(cargador.ultima, 'fijarCodigo');
    cargador.ultima.escribir('nuevo');
    f.componentRef.setInput('codigo', 'nuevo');
    await estabilizar();
    expect(fijar).not.toHaveBeenCalled();
  });

  it('aplica los valores vigentes cuando el editor termina de cargar', async () => {
    const { f, cargador, estabilizar } = await crear(true);
    f.componentRef.setInput('codigo', 'cambió antes de cargar');
    cargador.liberar();
    await estabilizar();
    expect(cargador.ultima.codigo).toBe('cambió antes de cargar');
  });

  it('destruye el editor al destruirse el componente', async () => {
    const { f, cargador } = await crear();
    f.destroy();
    expect(cargador.ultima.destruida).toBe(true);
  });

  it('destruye el editor si el componente se destruye antes de que termine la carga', async () => {
    const { f, cargador } = await crear(true);
    f.destroy();
    cargador.liberar();
    await Promise.resolve();
    await Promise.resolve();
    expect(cargador.ultima.destruida).toBe(true);
  });
});
