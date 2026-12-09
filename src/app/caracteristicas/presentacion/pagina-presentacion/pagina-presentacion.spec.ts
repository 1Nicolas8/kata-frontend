import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Rol } from '../../../nucleo/roles';
import { SesionServicio } from '../../../nucleo/sesion.servicio';
import { PaginaPresentacion } from './pagina-presentacion';

describe('PaginaPresentacion', () => {
  it('HU-R1-002 · Cierre de sesión del candidato lleva al inicio de sesión', () => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
    const sesion = TestBed.inject(SesionServicio);
    sesion.iniciar({ token: 't', usuario: { id: '1', nombre: 'Ana Gómez', rol: Rol.Candidato } });
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const f = TestBed.createComponent(PaginaPresentacion);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.textContent).toContain('Ana Gómez');
    el.querySelector<HTMLButtonElement>('button.disparador')!.click();
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('[role="menuitem"]')!.click();
    expect(sesion.estaAutenticado()).toBe(false);
    expect(navegar).toHaveBeenCalledWith('/inicio-sesion');
  });

  it('incluye una salida para las páginas del candidato bajo el encabezado «Kata»', () => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
    TestBed.inject(SesionServicio).iniciar({ token: 't', usuario: { id: '1', nombre: 'Ana Gómez', rol: Rol.Candidato } });
    const f = TestBed.createComponent(PaginaPresentacion);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('.logotipo')!.textContent).toContain('Kata');
    expect(el.querySelector('main router-outlet')).not.toBeNull();
  });
});
