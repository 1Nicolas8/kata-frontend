import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Rol } from '../../../nucleo/roles';
import { SesionServicio } from '../../../nucleo/sesion.servicio';
import { LayoutAdministracion } from './layout-administracion';

function crear() {
  sessionStorage.clear();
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
});
