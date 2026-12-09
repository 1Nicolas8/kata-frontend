import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AssessmentWizardPageComponent } from '../assessment-wizard-page/assessment-wizard-page.component';

/** Editar un assessment: el mismo asistente de 3 pasos en modo edición, con el assessment de la ruta. */
@Component({
  selector: 'app-edit-assessment-page',
  imports: [AssessmentWizardPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `:host { display: block; }`,
  template: `<app-assessment-wizard-page modo="editar" [idAssessment]="id" />`,
})
export class EditAssessmentPageComponent {
  protected readonly id = inject(ActivatedRoute).snapshot.paramMap.get('idAssessment') ?? '';
}
