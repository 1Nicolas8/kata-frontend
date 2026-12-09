import { HttpErrorResponse } from '@angular/common/http';
import { traducirError } from './traductor-errores';

const http = (status: number, error: unknown) => new HttpErrorResponse({ status, error });

describe('traducirError', () => {
  it('campos obligatorios: un mensaje por cada campo faltante', () => {
    const r = traducirError(
      http(400, { codigo: 'CAMPOS_OBLIGATORIOS', mensaje: 'Faltan campos obligatorios: correo.', campos: ['correo'] }),
    );
    expect(r.codigo).toBe('CAMPOS_OBLIGATORIOS');
    expect(r.campos).toEqual({ correo: 'Este campo es obligatorio.' });
  });

  it('correo duplicado se muestra junto al campo correo', () => {
    const r = traducirError(http(409, { codigo: 'CORREO_YA_REGISTRADO', mensaje: 'El correo ya está registrado.' }));
    expect(r.campos).toEqual({ correo: 'El correo ya está registrado.' });
    expect(r.mensaje).toBe('El correo ya está registrado.');
  });

  it('correo inválido y clave inválida se asocian a su campo', () => {
    expect(traducirError(http(400, { codigo: 'CORREO_INVALIDO', mensaje: 'm1' })).campos).toEqual({ correo: 'm1' });
    expect(traducirError(http(400, { codigo: 'CLAVE_INVALIDA', mensaje: 'm2' })).campos).toEqual({ clave: 'm2' });
  });

  it('credenciales inválidas se muestran como aviso, sin campos', () => {
    const r = traducirError(http(401, { codigo: 'CREDENCIALES_INVALIDAS', mensaje: 'Las credenciales son inválidas.' }));
    expect(r.mensaje).toBe('Las credenciales son inválidas.');
    expect(r.campos).toEqual({});
  });

  it('sin conexión', () => {
    const r = traducirError(http(0, null));
    expect(r.codigo).toBe('SIN_CONEXION');
    expect(r.mensaje).toBe('No fue posible conectar con el servidor.');
  });

  it('una respuesta sin la forma esperada nunca expone su contenido', () => {
    const r = traducirError(http(500, '<html>Error: at Object.<anonymous> (/app/x.js:1)</html>'));
    expect(r.codigo).toBe('ERROR_INESPERADO');
    expect(r.mensaje).toBe('Ocurrió un error inesperado.');
  });

  it('un valor que no es HttpErrorResponse produce el mensaje genérico', () => {
    expect(traducirError(new Error('x')).mensaje).toBe('Ocurrió un error inesperado.');
  });
});
