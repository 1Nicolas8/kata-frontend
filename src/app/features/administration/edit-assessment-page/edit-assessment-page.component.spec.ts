import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { AssessmentWizardPageComponent } from '../assessment-wizard-page/assessment-wizard-page.component';
import { EditAssessmentPageComponent } from './edit-assessment-page.component';

describe('EditAssessmentPageComponent', () => {
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    sessionStorage.clear();
  });

  function crear() {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ idAssessment: 'a9' }), queryParamMap: convertToParamMap({}) } } },
      ],
    });
    const f = TestBed.createComponent(EditAssessmentPageComponent);
    f.detectChanges();
    return f;
  }

  it('HU-R2-001 · Mismo asistente: es un envoltorio del asistente en modo edición con el assessment de la ruta', () => {
    const f = crear();
    const asistente = f.debugElement.children[0].componentInstance as AssessmentWizardPageComponent;
    expect(asistente).toBeInstanceOf(AssessmentWizardPageComponent);
    expect(asistente.modo()).toBe('editar');
    expect(asistente.idAssessment()).toBe('a9');
    const peticion = TestBed.inject(HttpTestingController).expectOne('/api/administracion/assessments/a9');
    expect(peticion.request.method).toBe('GET');
    expect((f.nativeElement as HTMLElement).querySelector('h1')!.textContent).toContain('Editar assessment');
  });
});
