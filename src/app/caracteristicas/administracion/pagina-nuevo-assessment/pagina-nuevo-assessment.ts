import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AreaTexto } from '../../../compartido/area-texto/area-texto';
import { Aviso } from '../../../compartido/aviso/aviso';
import { Boton } from '../../../compartido/boton/boton';
import { CampoTexto } from '../../../compartido/campo-texto/campo-texto';
import { esEnteroEnRango } from '../../../compartido/utilidades/validaciones';
import { traducirError } from '../../../nucleo/traductor-errores';
import { AssessmentsServicio } from '../assessments.servicio';

const LONGITUD_MAXIMA_NOMBRE = 150;
const MAXIMO_TIEMPO_MIN = 600;
const MAXIMO_PREGUNTAS = 50;

@Component({
  selector: 'app-pagina-nuevo-assessment',
  imports: [ReactiveFormsModule, RouterLink, Aviso, AreaTexto, Boton, CampoTexto],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pagina-nuevo-assessment.html',
  styleUrl: './pagina-nuevo-assessment.css',
})
export class PaginaNuevoAssessment {
  private readonly assessments = inject(AssessmentsServicio);
  private readonly router = inject(Router);

  protected readonly formulario = new FormGroup({
    nombre: new FormControl('', { nonNullable: true }),
    descripcion: new FormControl('', { nonNullable: true }),
    tiempoLimiteMin: new FormControl('', { nonNullable: true }),
    cantidadPreguntas: new FormControl('', { nonNullable: true }),
  });
  protected readonly errores = signal<Record<string, string>>({});
  protected readonly aviso = signal<string | null>(null);
  protected readonly enviando = signal(false);

  protected enviar(): void {
    if (this.enviando()) return;
    const valores = this.formulario.getRawValue();
    const nombre = valores.nombre.trim();
    const descripcion = valores.descripcion.trim();
    const errores = this.validar(nombre, descripcion, valores.tiempoLimiteMin, valores.cantidadPreguntas);
    this.errores.set(errores);
    this.aviso.set(null);
    if (Object.keys(errores).length > 0) return;

    this.enviando.set(true);
    this.assessments
      .crear({
        nombre,
        descripcion,
        tiempoLimiteMin: Number(valores.tiempoLimiteMin.trim()),
        cantidadPreguntas: Number(valores.cantidadPreguntas.trim()),
      })
      .subscribe({
        next: (creado) => void this.router.navigateByUrl(`/administracion/assessments/${creado.id}`),
        error: (error: unknown) => {
          const traducido = traducirError(error);
          this.errores.set(traducido.campos);
          if (Object.keys(traducido.campos).length === 0) this.aviso.set(traducido.mensaje);
          this.enviando.set(false);
        },
      });
  }

  private validar(nombre: string, descripcion: string, tiempo: string, cantidad: string): Record<string, string> {
    const errores: Record<string, string> = {};
    if (nombre === '') errores['nombre'] = 'Ingresa el nombre.';
    else if (nombre.length > LONGITUD_MAXIMA_NOMBRE) errores['nombre'] = 'El nombre no puede superar los 150 caracteres.';
    if (descripcion === '') errores['descripcion'] = 'Ingresa la descripción.';
    if (tiempo.trim() === '') errores['tiempoLimiteMin'] = 'Ingresa el tiempo límite en minutos.';
    else if (!esEnteroEnRango(tiempo, 1, MAXIMO_TIEMPO_MIN)) errores['tiempoLimiteMin'] = 'Ingresa un número entero entre 1 y 600.';
    if (cantidad.trim() === '') errores['cantidadPreguntas'] = 'Ingresa la cantidad de preguntas.';
    else if (!esEnteroEnRango(cantidad, 1, MAXIMO_PREGUNTAS)) errores['cantidadPreguntas'] = 'Ingresa un número entero entre 1 y 50.';
    return errores;
  }
}
