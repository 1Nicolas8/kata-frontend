import { Injectable } from '@angular/core';
import { BorradorAssessment, esBorradorVacio } from './draft';

const CLAVE = 'kata.borrador-assessment';

/** El borrador de creación usa `CLAVE`; el de edición de un assessment usa `CLAVE.<id>`, aparte. */
const claveDe = (idAssessment?: string): string => (idAssessment === undefined ? CLAVE : `${CLAVE}.${idAssessment}`);

const esTexto = (v: unknown): v is string => typeof v === 'string';

function esCaso(v: unknown): boolean {
  const c = v as Record<string, unknown> | null;
  return typeof c === 'object' && c !== null && esTexto(c['clave']) && esTexto(c['entrada']) && esTexto(c['salidaEsperada']) && typeof c['esOculto'] === 'boolean';
}

function esPregunta(v: unknown): boolean {
  const p = v as Record<string, unknown> | null;
  if (typeof p !== 'object' || p === null) return false;
  const plantillas = p['plantillas'];
  return (
    esTexto(p['clave']) &&
    esTexto(p['titulo']) &&
    esTexto(p['descripcion']) &&
    esTexto(p['puntaje']) &&
    Array.isArray(p['lenguajes']) &&
    p['lenguajes'].every((id) => typeof id === 'number') &&
    typeof plantillas === 'object' &&
    plantillas !== null &&
    Object.values(plantillas).every(esTexto) &&
    Array.isArray(p['casos']) &&
    p['casos'].every(esCaso)
  );
}

function esBorrador(v: unknown): v is BorradorAssessment {
  const b = v as Record<string, unknown> | null;
  return (
    typeof b === 'object' &&
    b !== null &&
    esTexto(b['nombre']) &&
    esTexto(b['descripcion']) &&
    esTexto(b['tiempoLimiteMin']) &&
    Array.isArray(b['preguntas']) &&
    b['preguntas'].every(esPregunta)
  );
}

/** Conserva el borrador del asistente en sessionStorage; si el navegador lo impide, el asistente sigue funcionando en memoria. */
@Injectable({ providedIn: 'root' })
export class DraftStorage {
  cargar(idAssessment?: string): BorradorAssessment | null {
    try {
      const crudo = sessionStorage.getItem(claveDe(idAssessment));
      if (crudo === null) return null;
      const valor: unknown = JSON.parse(crudo);
      return esBorrador(valor) ? valor : null;
    } catch {
      return null;
    }
  }

  guardar(borrador: BorradorAssessment, idAssessment?: string): void {
    if (esBorradorVacio(borrador)) {
      this.borrar(idAssessment);
      return;
    }
    try {
      sessionStorage.setItem(claveDe(idAssessment), JSON.stringify(borrador));
    } catch {
      /* sin almacenamiento disponible: el borrador solo vive en memoria */
    }
  }

  borrar(idAssessment?: string): void {
    try {
      sessionStorage.removeItem(claveDe(idAssessment));
    } catch {
      /* sin almacenamiento disponible */
    }
  }
}
