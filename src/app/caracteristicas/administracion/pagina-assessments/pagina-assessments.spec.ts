import { TestBed } from '@angular/core/testing';
import { PaginaAssessments } from './pagina-assessments';

describe('PaginaAssessments', () => {
  it('muestra el título de la sección', () => {
    const f = TestBed.createComponent(PaginaAssessments);
    f.detectChanges();
    expect(f.nativeElement.querySelector('h1').textContent).toBe('Assessments');
  });
});
