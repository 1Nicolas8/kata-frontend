import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Rol } from '../../../core/roles';
import { SessionService } from '../../../core/session.service';
import { AdministrationLayoutComponent } from './administration-layout.component';

function crear(anchoVentana = 1280) {
  sessionStorage.clear();
  vi.stubGlobal('innerWidth', anchoVentana);
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
  const sesion = TestBed.inject(SessionService);
  sesion.iniciar({ token: 't', usuario: { id: '1', nombre: 'Juan Pérez', rol: Rol.Administrador } });
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  const f = TestBed.createComponent(AdministrationLayoutComponent);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement, sesion, navegar };
}

describe('AdministrationLayoutComponent', () => {
  it('muestra la barra lateral con Inicio, Assessments, Resultados y Candidatos', () => {
    const { el } = crear();
    const enlaces = [...el.querySelectorAll('nav a')].map((a) => [a.textContent?.trim(), a.getAttribute('href')]);
    expect(enlaces).toEqual([
      ['Inicio', '/administracion'],
      ['Assessments', '/administracion/assessments'],
      ['Resultados', '/administracion/resultados'],
      ['Candidatos', '/administracion/candidatos'],
    ]);
    expect(el.querySelector('.logotipo')!.textContent).toContain('Kata');
    expect(el.querySelector('img')).toBeNull();
  });

  it('muestra el usuario y permite cerrar sesión', () => {
    const { f, el, sesion, navegar } = crear();
    expect(el.textContent).toContain('Juan Pérez');
    el.querySelector<HTMLButtonElement>('button.disparador')!.click();
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('[role="menuitem"]')!.click();
    expect(sesion.estaAutenticado()).toBe(false);
    expect(navegar).toHaveBeenCalledWith('/inicio-sesion');
  });

  it('incluye una salida para las páginas hijas', () => {
    expect(crear().el.querySelector('router-outlet')).not.toBeNull();
  });

  describe('barra lateral comprimible', () => {
    const CLAVE = 'kata.barraLateral';
    afterEach(() => {
      localStorage.clear();
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });
    const boton = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('button.alternar')!;
    const lateral = (el: HTMLElement) => el.querySelector('aside')!;

    it('arranca expandida y alternar la comprime y la expande', () => {
      localStorage.clear();
      const { f, el } = crear();
      expect(boton(el).getAttribute('aria-expanded')).toBe('true');
      expect(boton(el).getAttribute('aria-label')).toBe('Comprimir barra lateral');
      expect(lateral(el).classList.contains('comprimida')).toBe(false);
      boton(el).click();
      f.detectChanges();
      expect(boton(el).getAttribute('aria-expanded')).toBe('false');
      expect(boton(el).getAttribute('aria-label')).toBe('Expandir barra lateral');
      expect(lateral(el).classList.contains('comprimida')).toBe(true);
      boton(el).click();
      f.detectChanges();
      expect(lateral(el).classList.contains('comprimida')).toBe(false);
    });

    it('el logotipo muestra «Kata» expandida y solo la «K» comprimida, con el nombre accesible completo', () => {
      localStorage.clear();
      const { f, el } = crear();
      const logotipo = () => el.querySelector('.logotipo')!;
      expect(logotipo().textContent?.trim()).toBe('Kata');
      boton(el).click();
      f.detectChanges();
      expect(logotipo().textContent?.trim()).toBe('K');
      expect(logotipo().getAttribute('aria-label')).toBe('Kata');
      boton(el).click();
      f.detectChanges();
      expect(logotipo().textContent?.trim()).toBe('Kata');
    });

    it('cada opción conserva su nombre accesible y su título', () => {
      localStorage.clear();
      const { f, el } = crear();
      boton(el).click();
      f.detectChanges();
      const enlaces = [...el.querySelectorAll('nav a')].map((a) => [a.getAttribute('aria-label'), a.getAttribute('title')]);
      expect(enlaces).toEqual([
        ['Inicio', 'Inicio'],
        ['Assessments', 'Assessments'],
        ['Resultados', 'Resultados'],
        ['Candidatos', 'Candidatos'],
      ]);
    });

    it('la tarjeta de usuario muestra avatar, nombre y rol, y al comprimirse solo el avatar', () => {
      localStorage.clear();
      const { f, el } = crear();
      expect(el.querySelector('.avatar')!.textContent).toContain('JP');
      expect(el.querySelector('.datos-usuario')!.textContent).toContain('Juan Pérez');
      expect(el.querySelector('.datos-usuario')!.textContent).toContain('Administrador');
      boton(el).click();
      f.detectChanges();
      expect(el.querySelector('.avatar')).not.toBeNull();
      expect(el.querySelector('.datos-usuario')).toBeNull();
    });

    it('recuerda la preferencia entre visitas', () => {
      localStorage.clear();
      const primera = crear();
      boton(primera.el).click();
      primera.f.detectChanges();
      expect(localStorage.getItem(CLAVE)).toBe('comprimida');
      TestBed.resetTestingModule();
      const segunda = crear();
      expect(lateral(segunda.el).classList.contains('comprimida')).toBe(true);
      boton(segunda.el).click();
      expect(localStorage.getItem(CLAVE)).toBe('expandida');
    });

    it('en pantallas estrechas arranca comprimida si no hay preferencia guardada', () => {
      localStorage.clear();
      expect(lateral(crear(800).el).classList.contains('comprimida')).toBe(true);
    });

    it('la preferencia guardada manda sobre el ancho de la pantalla', () => {
      localStorage.setItem(CLAVE, 'expandida');
      expect(lateral(crear(800).el).classList.contains('comprimida')).toBe(false);
    });

    it('sigue funcionando sin almacenamiento', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('bloqueado');
      });
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('bloqueado');
      });
      const { f, el } = crear();
      expect(lateral(el).classList.contains('comprimida')).toBe(false);
      boton(el).click();
      f.detectChanges();
      expect(lateral(el).classList.contains('comprimida')).toBe(true);
    });
  });

  describe('menú móvil', () => {
    afterEach(() => {
      localStorage.clear();
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });
    const hamburguesa = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('button.hamburguesa')!;
    const panel = (el: HTMLElement) => el.querySelector('aside')!;

    it('la barra superior tiene la «K», el botón de menú y el menú de usuario', () => {
      const { el } = crear();
      const barra = el.querySelector('header.barra-superior')!;
      expect(barra.querySelector('.logotipo-movil')!.textContent!.trim()).toBe('K');
      expect(barra.querySelector('button.hamburguesa')).not.toBeNull();
      expect(barra.querySelector('app-user-menu')).not.toBeNull();
    });

    it('el botón de menú anuncia su estado y abre y cierra el panel', async () => {
      const { f, el } = crear(360);
      expect(hamburguesa(el).getAttribute('aria-expanded')).toBe('false');
      expect(hamburguesa(el).getAttribute('aria-controls')).toBe(panel(el).id);
      expect(el.querySelector('.fondo')).toBeNull();
      hamburguesa(el).click();
      f.detectChanges();
      expect(hamburguesa(el).getAttribute('aria-expanded')).toBe('true');
      expect(panel(el).classList.contains('abierto')).toBe(true);
      expect(el.querySelector('.fondo')).not.toBeNull();
      hamburguesa(el).click();
      f.detectChanges();
      expect(panel(el).classList.contains('abierto')).toBe(false);
    });

    it('al abrir lleva el foco al primer enlace del panel', async () => {
      const { f, el } = crear(360);
      document.body.appendChild(el);
      hamburguesa(el).click();
      f.detectChanges();
      await f.whenStable();
      expect(document.activeElement).toBe(el.querySelector('nav a'));
      el.remove();
    });

    it('Escape cierra el panel y devuelve el foco al botón de menú', async () => {
      const { f, el } = crear(360);
      document.body.appendChild(el);
      hamburguesa(el).click();
      f.detectChanges();
      await f.whenStable();
      const enfocar = vi.spyOn(hamburguesa(el), 'focus');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      f.detectChanges();
      await f.whenStable();
      expect(panel(el).classList.contains('abierto')).toBe(false);
      expect(hamburguesa(el).getAttribute('aria-expanded')).toBe('false');
      expect(enfocar).toHaveBeenCalled();
      el.remove();
    });

    it('tocar fuera (el fondo atenuado) cierra el panel', () => {
      const { f, el } = crear(360);
      hamburguesa(el).click();
      f.detectChanges();
      el.querySelector<HTMLElement>('.fondo')!.click();
      f.detectChanges();
      expect(panel(el).classList.contains('abierto')).toBe(false);
      expect(el.querySelector('.fondo')).toBeNull();
    });

    it('el menú de usuario de la barra superior permite cerrar sesión', () => {
      const { f, el, sesion, navegar } = crear(360);
      el.querySelector<HTMLButtonElement>('header .disparador')!.click();
      f.detectChanges();
      el.querySelector<HTMLButtonElement>('header [role="menuitem"]')!.click();
      expect(sesion.estaAutenticado()).toBe(false);
      expect(navegar).toHaveBeenCalledWith('/inicio-sesion');
    });

    it('el menú de usuario de la barra lateral también permite cerrar sesión', () => {
      const { f, el, sesion } = crear();
      el.querySelector<HTMLButtonElement>('aside .disparador')!.click();
      f.detectChanges();
      el.querySelector<HTMLButtonElement>('aside [role="menuitem"]')!.click();
      expect(sesion.estaAutenticado()).toBe(false);
    });

    it('Escape con el panel cerrado no hace nada', () => {
      const { f, el } = crear(360);
      const enfocar = vi.spyOn(hamburguesa(el), 'focus');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      f.detectChanges();
      expect(enfocar).not.toHaveBeenCalled();
      expect(hamburguesa(el).getAttribute('aria-expanded')).toBe('false');
    });

    it('sin usuario en la sesión las barras se muestran sin nombre', () => {
      const { f, el, sesion } = crear(360);
      sesion.cerrar();
      f.detectChanges();
      expect(el.querySelector('.usuario-movil .avatar')!.textContent!.trim()).toBe('');
    });

    it('navegar a una opción cierra el panel', () => {
      const { f, el } = crear(360);
      hamburguesa(el).click();
      f.detectChanges();
      el.querySelector<HTMLAnchorElement>('nav a')!.click();
      f.detectChanges();
      expect(panel(el).classList.contains('abierto')).toBe(false);
    });
  });
});
