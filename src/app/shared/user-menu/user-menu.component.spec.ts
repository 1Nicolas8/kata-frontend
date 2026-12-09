import { TestBed } from '@angular/core/testing';
import { UserMenuComponent } from './user-menu.component';

function crear() {
  const f = TestBed.createComponent(UserMenuComponent);
  f.componentRef.setInput('nombre', 'Juan Pérez');
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  return { f, el, disparador: () => el.querySelector<HTMLButtonElement>('button.disparador')! };
}

describe('UserMenuComponent', () => {
  it('muestra el nombre y las iniciales', () => {
    const { el } = crear();
    expect(el.textContent).toContain('Juan Pérez');
    expect(el.querySelector('.avatar')!.textContent?.trim()).toBe('JP');
  });

  it('el menú está cerrado y se abre con el botón', () => {
    const { f, el, disparador } = crear();
    expect(el.querySelector('[role="menu"]')).toBeNull();
    expect(disparador().getAttribute('aria-expanded')).toBe('false');
    disparador().click();
    f.detectChanges();
    expect(el.querySelector('[role="menu"]')).not.toBeNull();
    expect(disparador().getAttribute('aria-expanded')).toBe('true');
  });

  it('HU-R1-002 · Cierre de sesión emite el evento', () => {
    const { f, el, disparador } = crear();
    const emitido = vi.fn();
    f.componentInstance.cerrarSesion.subscribe(emitido);
    disparador().click();
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('[role="menuitem"]')!.click();
    expect(emitido).toHaveBeenCalledOnce();
  });

  it('por defecto el menú se despliega hacia arriba (barra lateral)', () => {
    const { f, el, disparador } = crear();
    disparador().click();
    f.detectChanges();
    expect(el.querySelector('[role="menu"]')!.classList.contains('hacia-arriba')).toBe(true);
  });

  it('en un encabezado el menú se despliega hacia abajo para no salirse de la pantalla', () => {
    const { f, el, disparador } = crear();
    f.componentRef.setInput('direccion', 'abajo');
    f.detectChanges();
    disparador().click();
    f.detectChanges();
    const menu = el.querySelector('[role="menu"]')!;
    expect(menu.classList.contains('hacia-abajo')).toBe(true);
    expect(menu.classList.contains('hacia-arriba')).toBe(false);
  });

  it('Escape cierra el menú', () => {
    const { f, el, disparador } = crear();
    disparador().click();
    f.detectChanges();
    el.querySelector('.menu-usuario')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    f.detectChanges();
    expect(el.querySelector('[role="menu"]')).toBeNull();
  });

  it('muestra el rol cuando se indica', () => {
    const { f, el } = crear();
    f.componentRef.setInput('rol', 'Administrador');
    f.detectChanges();
    expect(el.querySelector('.rol')!.textContent).toContain('Administrador');
  });

  it('en modo compacto solo muestra el avatar y conserva el nombre accesible', () => {
    const { f, el, disparador } = crear();
    f.componentRef.setInput('rol', 'Administrador');
    f.componentRef.setInput('compacto', true);
    f.detectChanges();
    expect(el.querySelector('.avatar')).not.toBeNull();
    expect(el.querySelector('.datos-usuario')).toBeNull();
    expect(disparador().getAttribute('aria-label')).toBe('Menú de usuario: Juan Pérez');
    expect(disparador().getAttribute('title')).toBe('Juan Pérez');
  });
});
