import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-pagina-assessments',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h1>Assessments</h1>`,
  styles: `h1 { font-size: 1.75rem; }`,
})
export class PaginaAssessments {}
