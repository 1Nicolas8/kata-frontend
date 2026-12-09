import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type NombreIcono =
  | 'correo'
  | 'candado'
  | 'ojo'
  | 'ojoTachado'
  | 'inicio'
  | 'assessments'
  | 'candidatos'
  | 'mas'
  | 'usuarioMas'
  | 'flecha'
  | 'chevron'
  | 'flechaArriba'
  | 'flechaAbajo'
  | 'duplicar'
  | 'papelera'
  | 'menu'
  | 'cerrar'
  | 'check';

const TRAZOS: Record<NombreIcono, string[]> = {
  correo: ['M3 6h18v12H3z', 'M3 7l9 7 9-7'],
  candado: ['M5 11h14v9H5z', 'M8 11V8a4 4 0 0 1 8 0v3', 'M12 15v2'],
  ojo: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  ojoTachado: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', 'M4 4l16 16'],
  inicio: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'],
  assessments: ['M7 4h10a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', 'M9 3h6v3H9z', 'M9 11h6', 'M9 15h6'],
  candidatos: ['M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M3 19a6 6 0 0 1 12 0', 'M16 5a3 3 0 0 1 0 6', 'M18 14a5 5 0 0 1 3 5'],
  mas: ['M12 5v14', 'M5 12h14'],
  usuarioMas: ['M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M3 19a6 6 0 0 1 12 0', 'M19 8v6', 'M16 11h6'],
  flecha: ['M5 12h14', 'M13 6l6 6-6 6'],
  chevron: ['M6 9l6 6 6-6'],
  flechaArriba: ['M12 19V5', 'M6 11l6-6 6 6'],
  flechaAbajo: ['M12 5v14', 'M6 13l6 6 6-6'],
  duplicar: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
  papelera: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13', 'M10 11v5', 'M14 11v5'],
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  cerrar: ['M6 6l12 12', 'M18 6L6 18'],
  check: ['M5 12l5 5L20 7'],
};

@Component({
  selector: 'app-icono',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"
         stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      @for (trazo of trazos(); track trazo) {
        <path [attr.d]="trazo" />
      }
    </svg>
  `,
  styles: `
    :host { display: inline-flex; line-height: 0; }
  `,
})
export class Icono {
  readonly nombre = input.required<NombreIcono>();
  protected readonly trazos = computed(() => TRAZOS[this.nombre()]);
}
