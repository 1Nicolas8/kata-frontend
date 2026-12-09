import { TestBed } from '@angular/core/testing';
import { BorradorAssessment, Problema, crearCasoVacio, crearPreguntaVacia } from '../draft';
import { ReviewStepComponent } from './review-step.component';

const pregunta = (titulo: string, puntaje: string, lenguajes: number[]) => ({
  ...crearPreguntaVacia(), titulo, descripcion: 'e', puntaje, lenguajes,
  casos: [
    { ...crearCasoVacio(), salidaEsperada: '1' }, { ...crearCasoVacio(), salidaEsperada: '2' },
    { ...crearCasoVacio(), salidaEsperada: '3', esOculto: true },
  ],
});
const completo = (): BorradorAssessment => ({
  nombre: 'Algoritmos', descripcion: 'Lógica básica', tiempoLimiteMin: '60',
  preguntas: [pregunta('Suma', '10', [1, 3]), pregunta('Resta', '15', [2])],
});

function crear(borrador = completo(), entradas: Record<string, unknown> = {}) {
  const f = TestBed.createComponent(ReviewStepComponent);
  f.componentRef.setInput('borrador', borrador);
  for (const [k, v] of Object.entries(entradas)) f.componentRef.setInput(k, v);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const guardar: number[] = [];
  const irA: Problema[] = [];
  f.componentInstance.guardar.subscribe(() => guardar.push(1));
  f.componentInstance.ir.subscribe((p) => irA.push(p));
  const texto = () => el.textContent!.replace(/\s+/g, ' ');
  const botonGuardar = () => [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent!.trim() === 'Guardar assessment')!;
  return { f, el, guardar, irA, texto, botonGuardar };
}

describe('ReviewStepComponent', () => {
  it('resume los datos básicos, la cantidad de preguntas y el puntaje total', () => {
    const { texto, el } = crear();
    expect(el.querySelector('h2')!.textContent).toContain('Revisión y guardado');
    expect(texto()).toContain('Algoritmos');
    expect(texto()).toContain('Lógica básica');
    expect(texto()).toContain('60 min');
    const datos = Object.fromEntries(
      [...el.querySelectorAll('dl.resumen div')].map((d) => [d.querySelector('dt')!.textContent, d.querySelector('dd')!.textContent]),
    );
    expect(datos['Preguntas']).toBe('2');
    expect(datos['Puntaje total']).toBe('25');
  });

  it('resume por pregunta sus lenguajes y la cantidad de casos visibles y ocultos', () => {
    const { el } = crear();
    const filas = [...el.querySelectorAll('ol.preguntas > li')].map((li) => li.textContent!.replace(/\s+/g, ' ').trim());
    expect(filas[0]).toContain('Pregunta 1 · Suma');
    expect(filas[0]).toContain('10 puntos');
    expect(filas[0]).toContain('Java, Python');
    expect(filas[0]).toContain('2 casos visibles y 1 oculto');
    expect(filas[1]).toContain('JavaScript');
  });

  it('sin problemas muestra que está listo y habilita «Guardar assessment»', () => {
    const { el, botonGuardar } = crear();
    expect(el.querySelector('ul.problemas')).toBeNull();
    expect(el.textContent).toContain('Todo listo para guardar.');
    expect(botonGuardar().disabled).toBe(false);
  });

  it('HU-R1-004 · Creación completa del assessment: «Guardar assessment» emite el guardado', () => {
    const { botonGuardar, guardar } = crear();
    botonGuardar().click();
    expect(guardar).toHaveLength(1);
  });

  it('con problemas los lista, inhabilita el guardado y muestra el motivo', () => {
    const borrador = completo();
    borrador.nombre = '';
    borrador.preguntas[1].casos = [];
    const { el, botonGuardar, guardar } = crear(borrador);
    const problemas = [...el.querySelectorAll('ul.problemas li')].map((li) => li.textContent!.trim());
    expect(problemas).toEqual([
      'Ingresa el nombre.',
      'Pregunta 2: falta al menos un caso visible.',
      'Pregunta 2: falta al menos un caso oculto.',
    ]);
    expect(botonGuardar().disabled).toBe(true);
    const motivo = el.querySelector('#motivo-guardado')!;
    expect(motivo.textContent).toContain('Resuelve los 3 problemas indicados para poder guardar.');
    botonGuardar().click();
    expect(guardar).toHaveLength(0);
  });

  it('con un solo problema el motivo usa el singular', () => {
    const borrador = completo();
    borrador.nombre = '';
    expect(crear(borrador).el.querySelector('#motivo-guardado')!.textContent).toContain('Resuelve el problema indicado para poder guardar.');
  });

  it('cada problema es un enlace que emite hacia dónde ir', () => {
    const borrador = completo();
    borrador.nombre = '';
    borrador.preguntas[0].lenguajes = [];
    const { el, irA } = crear(borrador);
    const enlaces = el.querySelectorAll<HTMLButtonElement>('ul.problemas button.problema');
    enlaces[0].click();
    enlaces[1].click();
    expect(irA).toEqual([
      { texto: 'Ingresa el nombre.', paso: 1, campo: 'nombre', clavePregunta: null },
      { texto: 'Pregunta 1: falta al menos un lenguaje.', paso: 2, campo: 'pregunta-lenguajes', clavePregunta: borrador.preguntas[0].clave },
    ]);
  });

  it('mientras guarda muestra el estado de carga y no emite de nuevo', () => {
    const { botonGuardar, guardar, f } = crear(completo(), { guardando: true });
    expect(botonGuardar().getAttribute('aria-busy')).toBe('true');
    expect(botonGuardar().disabled).toBe(true);
    f.componentInstance['alGuardar']();
    expect(guardar).toHaveLength(0);
  });

  it('muestra el error del servidor y los faltantes que informa', () => {
    const { el } = crear(completo(), { errorServidor: 'Alguna pregunta está incompleta.', faltantesServidor: ['La pregunta 2 no tiene casos ocultos.'] });
    expect(el.querySelector('app-alert-message')!.textContent).toContain('Alguna pregunta está incompleta.');
    expect([...el.querySelectorAll('ul.faltantes-servidor li')].map((li) => li.textContent!.trim())).toEqual(['La pregunta 2 no tiene casos ocultos.']);
  });

  it('HU-R2-001 · Edición de assessment: el botón de guardado puede decir «Guardar cambios»', () => {
    const { el } = crear(completo(), { etiquetaGuardar: 'Guardar cambios' });
    const botones = [...el.querySelectorAll<HTMLButtonElement>('button')].map((b) => b.textContent!.trim());
    expect(botones).toContain('Guardar cambios');
    expect(botones).not.toContain('Guardar assessment');
  });

  it('HU-R2-001 · Assessment con envíos: las preguntas incompletas no bloquean, solo los datos generales', () => {
    const incompleto = { ...completo(), preguntas: [] };
    const { el, guardar } = crear(incompleto, { soloDatosGenerales: true, etiquetaGuardar: 'Guardar cambios' });
    expect(el.querySelector('.bloqueos')).toBeNull();
    const boton = [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent!.trim() === 'Guardar cambios')!;
    boton.click();
    expect(guardar).toHaveLength(1);
  });

  it('HU-R2-001 · Assessment con envíos: un nombre inválido sigue bloqueando el guardado', () => {
    const { el } = crear({ ...completo(), nombre: '' }, { soloDatosGenerales: true });
    expect([...el.querySelectorAll('.problemas button')].map((b) => b.textContent!.trim())).toEqual(['Ingresa el nombre.']);
  });
});
