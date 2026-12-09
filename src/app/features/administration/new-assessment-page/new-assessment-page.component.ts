import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AssessmentWizardPageComponent } from '../assessment-wizard-page/assessment-wizard-page.component';

/** Crear un assessment: el asistente de 3 pasos en modo creación. */
@Component({
  selector: 'app-new-assessment-page',
  imports: [AssessmentWizardPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `:host { display: block; }`,
  template: `<app-assessment-wizard-page modo="crear" />`,
})
export class NewAssessmentPageComponent {}
