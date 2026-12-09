import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Rol } from '../../../nucleo/roles';
import { SesionServicio } from '../../../nucleo/sesion.servicio';
import { LayoutAdministracion } from './layout-administracion';

function crear(anchoVentana = 1280) {
  sessionStorage.clear();
  vi.stubGlobal('innerWidth', anchoVentana);
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
  const sesion = TestBed.inject(SesionServicio);
  sesion.iniciar({ token: 't', usuario: { id: '1', nombre: 'Juan Pérez', rol: Rol.Administrador } });
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  const f = TestBed.createComponent(LayoutAdministracion);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement, sesion, navegar };
}

describe('LayoutAdministracion', () => {
  it('muestra la barra lateral con Inicio, Assessments y Candidatos', () => {
    const { el } = crear();
    const enlaces = [...el.querySelectorAll('nav a')].map((a) => [a.textContent?.trim(), a.getAttribute('href')]);
    expect(enlaces).toEqual([
      ['Inicio', '/administracion'],
      ['Assessments', '/administracion/assessments'],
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
});
