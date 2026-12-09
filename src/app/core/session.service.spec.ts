import { TestBed } from '@angular/core/testing';
import { SessionService } from './session.service';
import { Rol } from './roles';

const CLAVE = 'kata.sesion';
const usuario = { id: 'u1', nombre: 'Juan Pérez', rol: Rol.Administrador };

function crear(): SessionService {
  TestBed.resetTestingModule();
  return TestBed.inject(SessionService);
}

describe('SessionService', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('sin sesión guardada no está autenticado', () => {
    const sesion = crear();
    expect(sesion.estaAutenticado()).toBe(false);
    expect(sesion.usuario()).toBeNull();
    expect(sesion.token()).toBeNull();
    expect(sesion.rol()).toBeNull();
  });

  it('iniciar guarda token y usuario en sessionStorage y expone el rol', () => {
    const sesion = crear();
    sesion.iniciar({ token: 'abc', usuario });
    expect(sesion.estaAutenticado()).toBe(true);
    expect(sesion.token()).toBe('abc');
    expect(sesion.rol()).toBe(Rol.Administrador);
    expect(JSON.parse(sessionStorage.getItem(CLAVE)!)).toEqual({ token: 'abc', usuario });
  });

  it('recupera la sesión guardada al crearse', () => {
    sessionStorage.setItem(CLAVE, JSON.stringify({ token: 'xyz', usuario }));
    const sesion = crear();
    expect(sesion.estaAutenticado()).toBe(true);
    expect(sesion.usuario()?.nombre).toBe('Juan Pérez');
  });

  it('ignora y limpia contenido corrupto', () => {
    sessionStorage.setItem(CLAVE, '{no es json');
    const sesion = crear();
    expect(sesion.estaAutenticado()).toBe(false);
    expect(sessionStorage.getItem(CLAVE)).toBeNull();
  });

  it('ignora una sesión guardada con forma inesperada', () => {
    sessionStorage.setItem(CLAVE, JSON.stringify({ token: 5, usuario: { rol: 9 } }));
    expect(crear().estaAutenticado()).toBe(false);
  });

  it('no falla si sessionStorage no está disponible', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const sesion = crear();
    expect(sesion.estaAutenticado()).toBe(false);
    sesion.iniciar({ token: 'abc', usuario });
    expect(sesion.estaAutenticado()).toBe(true);
  });

  it('HU-R1-002 · Cierre de sesión descarta el token', () => {
    const sesion = crear();
    sesion.iniciar({ token: 'abc', usuario });
    sesion.cerrar();
    expect(sesion.estaAutenticado()).toBe(false);
    expect(sesion.token()).toBeNull();
    expect(sessionStorage.getItem(CLAVE)).toBeNull();
  });

  it('el aviso se entrega una sola vez', () => {
    const sesion = crear();
    sesion.avisar('La sesión expiró.');
    expect(sesion.consumirAviso()).toBe('La sesión expiró.');
    expect(sesion.consumirAviso()).toBeNull();
  });
});
