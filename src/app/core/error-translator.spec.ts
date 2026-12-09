import { HttpErrorResponse } from '@angular/common/http';
import { translateError } from './error-translator';

const http = (status: number, error: unknown) => new HttpErrorResponse({ status, error });

describe('translateError', () => {
  it('campos obligatorios: un mensaje por cada campo faltante', () => {
    const r = translateError(
      http(400, { codigo: 'CAMPOS_OBLIGATORIOS', mensaje: 'Faltan campos obligatorios: correo.', campos: ['correo'] }),
    );
    expect(r.codigo).toBe('CAMPOS_OBLIGATORIOS');
    expect(r.campos).toEqual({ correo: 'Este campo es obligatorio.' });
  });

  it('correo duplicado se muestra junto al campo correo', () => {
    const r = translateError(http(409, { codigo: 'CORREO_YA_REGISTRADO', mensaje: 'El correo ya está registrado.' }));
    expect(r.campos).toEqual({ correo: 'El correo ya está registrado.' });
    expect(r.mensaje).toBe('El correo ya está registrado.');
  });

  it('correo inválido y clave inválida se asocian a su campo', () => {
    expect(translateError(http(400, { codigo: 'CORREO_INVALIDO', mensaje: 'm1' })).campos).toEqual({ correo: 'm1' });
    expect(translateError(http(400, { codigo: 'CLAVE_INVALIDA', mensaje: 'm2' })).campos).toEqual({ clave: 'm2' });
  });

  it('credenciales inválidas se muestran como aviso, sin campos', () => {
    const r = translateError(http(401, { codigo: 'CREDENCIALES_INVALIDAS', mensaje: 'Las credenciales son inválidas.' }));
    expect(r.mensaje).toBe('Las credenciales son inválidas.');
    expect(r.campos).toEqual({});
  });

  it('sin conexión', () => {
    const r = translateError(http(0, null));
    expect(r.codigo).toBe('SIN_CONEXION');
    expect(r.mensaje).toBe('No fue posible conectar con el servidor.');
  });

  it('una respuesta sin la forma esperada nunca expone su contenido', () => {
    const r = translateError(http(500, '<html>Error: at Object.<anonymous> (/app/x.js:1)</html>'));
    expect(r.codigo).toBe('ERROR_INESPERADO');
    expect(r.mensaje).toBe('Ocurrió un error inesperado.');
  });

  it('un valor que no es HttpErrorResponse produce el mensaje genérico', () => {
    expect(translateError(new Error('x')).mensaje).toBe('Ocurrió un error inesperado.');
  });

  it('HU-R1-004 · Valores numéricos inválidos: un mensaje con el rango real por cada campo', () => {
    const r = translateError(
      http(400, { codigo: 'VALORES_NUMERICOS_INVALIDOS', mensaje: 'x', campos: ['tiempoLimiteMin', 'cantidadPreguntas', 'puntaje'] }),
    );
    expect(r.campos).toEqual({
      tiempoLimiteMin: 'Ingresa un número entero entre 1 y 600.',
      cantidadPreguntas: 'Ingresa un número entero entre 1 y 50.',
      puntaje: 'Ingresa un número entero entre 1 y 32767.',
    });
  });

  it('un campo numérico desconocido recibe un mensaje general de entero positivo', () => {
    const r = translateError(http(400, { codigo: 'VALORES_NUMERICOS_INVALIDOS', mensaje: 'x', campos: ['otro'] }));
    expect(r.campos).toEqual({ otro: 'Ingresa un número entero mayor que cero.' });
  });

  it('nombre y título demasiado largos se asocian a su campo con mensaje traducido', () => {
    const n = translateError(http(400, { codigo: 'NOMBRE_INVALIDO', mensaje: 'crudo' }));
    expect(n.campos).toEqual({ nombre: 'El nombre no puede superar los 150 caracteres.' });
    const t = translateError(http(400, { codigo: 'TITULO_INVALIDO', mensaje: 'crudo' }));
    expect(t.campos).toEqual({ titulo: 'El título no puede superar los 150 caracteres.' });
  });

  it('HU-R1-005 · Lenguaje no permitido: se asocia al campo lenguajes', () => {
    const r = translateError(http(400, { codigo: 'LENGUAJE_NO_PERMITIDO', mensaje: 'crudo' }));
    expect(r.campos).toEqual({ lenguajes: 'Alguno de los lenguajes seleccionados no está soportado.' });
  });

  it('HU-R1-005 · Límite de preguntas: aviso traducido sin campos', () => {
    const r = translateError(http(409, { codigo: 'LIMITE_PREGUNTAS_ALCANZADO', mensaje: 'ya alcanzó (3)' }));
    expect(r.mensaje).toBe('El assessment ya alcanzó la cantidad de preguntas definida.');
    expect(r.campos).toEqual({});
  });

  it('HU-R1-007 · Asignación duplicada: aviso traducido', () => {
    const r = translateError(http(409, { codigo: 'ASIGNACION_DUPLICADA', mensaje: 'crudo' }));
    expect(r.mensaje).toBe('El assessment ya está asignado a alguno de los candidatos seleccionados.');
  });

  it('HU-R1-007 · Assessment incompleto: conserva la lista de faltantes', () => {
    const r = translateError(
      http(409, { codigo: 'ASSESSMENT_INCOMPLETO', mensaje: 'crudo', faltantes: ['La pregunta 1 no tiene casos de prueba ocultos.'] }),
    );
    expect(r.mensaje).toBe('El assessment está incompleto y no puede asignarse.');
    expect(r.faltantes).toEqual(['La pregunta 1 no tiene casos de prueba ocultos.']);
  });

  it.each([
    ['ASSESSMENT_CON_ENVIOS', 409, 'El assessment tiene envíos registrados: no puede modificarse ni eliminarse. Puedes desactivarlo para conservar los resultados.'],
    ['ASSESSMENT_INACTIVO', 409, 'El assessment está inactivo y no puede asignarse.'],
    ['CASO_PRUEBA_NO_ENCONTRADO', 404, 'El caso de prueba indicado no existe.'],
    ['CUENTA_INACTIVA', 403, 'La cuenta está inactiva. Contacta al administrador.'],
  ])('HU-R2 · %s se traduce a un mensaje comprensible', (codigo, estado, mensaje) => {
    expect(translateError(http(estado, { codigo, mensaje: 'crudo' })).mensaje).toBe(mensaje);
  });

  it('HU-R2-001 · Cantidad de preguntas inferior a las registradas: el error queda junto al campo', () => {
    const r = translateError(http(400, { codigo: 'CANTIDAD_PREGUNTAS_INFERIOR_A_REGISTRADAS', mensaje: 'crudo' }));
    expect(r.mensaje).toBe('La cantidad de preguntas no puede ser menor que las preguntas ya registradas.');
    expect(r.campos).toEqual({ cantidadPreguntas: 'La cantidad de preguntas no puede ser menor que las preguntas ya registradas.' });
  });

  it('sin faltantes en el cuerpo la lista queda vacía', () => {
    expect(translateError(http(409, { codigo: 'ASSESSMENT_INCOMPLETO', mensaje: 'm' })).faltantes).toEqual([]);
    expect(translateError(new Error('x')).faltantes).toEqual([]);
  });

  it.each([
    ['ASSESSMENT_NO_ENCONTRADO', 'El assessment indicado no existe.'],
    ['PREGUNTA_NO_ENCONTRADA', 'La pregunta indicada no existe.'],
    ['CANDIDATO_NO_ENCONTRADO', 'Alguno de los candidatos seleccionados no existe.'],
    ['IDENTIFICADOR_INVALIDO', 'El identificador indicado no es válido.'],
  ])('%s se traduce a un mensaje comprensible', (codigo, mensaje) => {
    expect(translateError(http(404, { codigo, mensaje: 'crudo' })).mensaje).toBe(mensaje);
  });

  it.each([
    ['GRABACION_NO_ACEPTADA', 'Debes aceptar el aviso de grabación para iniciar la evaluación.'],
    ['URL_GRABACION_INVALIDA', 'El enlace de la grabación no es válido.'],
    ['TIEMPO_AGOTADO', 'El tiempo del assessment terminó.'],
    ['LENGUAJE_NO_PERMITIDO_EN_PREGUNTA', 'El lenguaje seleccionado no está permitido para esta pregunta.'],
    ['CODIGO_VACIO', 'Debes escribir una solución antes de ejecutar o enviar.'],
    ['CODIGO_DEMASIADO_LARGO', 'El código supera el tamaño máximo permitido de 100000 caracteres.'],
    ['CUERPO_DEMASIADO_GRANDE', 'El código enviado es demasiado grande.'],
    ['ASSESSMENT_FINALIZADO', 'El assessment ya finalizó y no puede resolverse. Consulta tus resultados.'],
    ['ASSESSMENT_NO_INICIADO', 'El assessment aún no ha sido iniciado.'],
    ['ASIGNACION_NO_ENCONTRADA', 'La asignación indicada no existe.'],
    ['PREGUNTA_NO_ENCONTRADA_EN_ASIGNACION', 'La pregunta indicada no pertenece al assessment.'],
    ['PREGUNTA_SIN_CASOS', 'La pregunta no tiene casos de prueba disponibles.'],
    ['ENVIO_NO_ENCONTRADO', 'El envío indicado no existe.'],
  ])('traduce el código %s del candidato aunque el servidor cambie el texto', (codigo, esperado) => {
    expect(translateError(http(409, { codigo, mensaje: 'texto del servidor' })).mensaje).toBe(esperado);
  });

  it('HU-R1-014 · Preguntas sin responder: conserva la cantidad que informa el servidor', () => {
    const r = translateError(
      http(409, { codigo: 'CONFIRMACION_REQUERIDA', mensaje: 'Tienes 2 pregunta(s) sin responder.', preguntasSinResponder: 2 }),
    );
    expect(r.codigo).toBe('CONFIRMACION_REQUERIDA');
    expect(r.preguntasSinResponder).toBe(2);
  });

  it('un error sin cantidad de preguntas sin responder no la inventa', () => {
    expect(translateError(http(409, { codigo: 'ASSESSMENT_NO_INICIADO', mensaje: 'm' })).preguntasSinResponder).toBeUndefined();
  });

  it.each([
    ['ASSESSMENT_NO_FINALIZADO', 'Los resultados solo están disponibles cuando el assessment ha finalizado.'],
    ['ERROR_INTERNO', 'Ocurrió un error inesperado.'],
    ['CONFIRMACION_REQUERIDA', 'Tienes preguntas sin responder. Confirma para finalizar; obtendrán puntaje cero.'],
    ['ACCESO_DENEGADO', 'No tienes permiso para realizar esta acción.'],
  ])('traduce el código %s sin mostrar el texto del servidor', (codigo, mensaje) => {
    expect(translateError(http(409, { codigo, mensaje: 'texto crudo del servidor' })).mensaje).toBe(mensaje);
  });

  it('creación de assessment: traduce los errores nuevos de pregunta, cantidad y plantilla', () => {
    const mensaje = (codigo: string) => translateError(http(400, { codigo, mensaje: 'crudo' })).mensaje;
    expect(mensaje('CANTIDAD_PREGUNTAS_INCONSISTENTE')).toBe('La cantidad de preguntas no coincide con las preguntas enviadas.');
    expect(mensaje('PLANTILLA_DEMASIADO_LARGA')).toBe('Una plantilla de código supera el máximo de 20000 caracteres.');
    expect(mensaje('PLANTILLA_INVALIDA')).toBe('Una plantilla de código no es válida.');
  });

  it('pregunta incompleta: traduce el mensaje y conserva los faltantes', () => {
    const r = translateError(
      http(400, { codigo: 'PREGUNTA_INCOMPLETA', mensaje: 'crudo', faltantes: ['La pregunta 2 no tiene casos ocultos.'] }),
    );
    expect(r.mensaje).toBe('Alguna pregunta está incompleta.');
    expect(r.faltantes).toEqual(['La pregunta 2 no tiene casos ocultos.']);
  });
});
