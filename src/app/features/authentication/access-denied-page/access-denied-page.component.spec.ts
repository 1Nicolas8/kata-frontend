import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Rol } from '../../../core/roles';
import { SessionService } from '../../../core/session.service';
import { AccessDeniedPageComponent } from './access-denied-page.component';

describe('AccessDeniedPageComponent', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('HU-R1-001 · Acceso no autorizado por rol: informa que no cuenta con permisos y ofrece volver', () => {
    TestBed.inject(SessionService).iniciar({ token: 't', usuario: { id: '1', nombre: 'Ana', rol: Rol.Candidato } });
    const f = TestBed.createComponent(AccessDeniedPageComponent);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.textContent).toContain('No cuentas con permisos para realizar esta acción.');
    expect(el.querySelector('a')!.getAttribute('href')).toBe('/presentacion');
  });

  it('sin sesión el enlace lleva al inicio de sesión', () => {
    const f = TestBed.createComponent(AccessDeniedPageComponent);
    f.detectChanges();
    expect(f.nativeElement.querySelector('a').getAttribute('href')).toBe('/inicio-sesion');
  });
});
