import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Aviso } from '../../../compartido/aviso/aviso';
import { Boton } from '../../../compartido/boton/boton';
import { CampoTexto } from '../../../compartido/campo-texto/campo-texto';
import { esCorreoValido } from '../../../compartido/utilidades/validaciones';
import { traducirError } from '../../../nucleo/traductor-errores';
import { CandidatosServicio } from '../candidatos.servicio';

const LONGITUD_MINIMA_CLAVE = 8;

@Component({
  selector: 'app-pagina-nuevo-candidato',
  imports: [ReactiveFormsModule, RouterLink, Aviso, Boton, CampoTexto],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pagina-nuevo-candidato.html',
  styleUrl: './pagina-nuevo-candidato.css',
})
export class PaginaNuevoCandidato {
  private readonly candidatos = inject(CandidatosServicio);
  private readonly router = inject(Router);

  protected readonly formulario = new FormGroup({
    nombre: new FormControl('', { nonNullable: true }),
    correo: new FormControl('', { nonNullable: true }),
    clave: new FormControl('', { nonNullable: true }),
  });
  protected readonly errores = signal<Record<string, string>>({});
  protected readonly aviso = signal<string | null>(null);
  protected readonly enviando = signal(false);

  protected enviar(): void {
    if (this.enviando()) return;
    const { nombre, correo, clave } = this.formulario.getRawValue();
    const errores = this.validar(nombre.trim(), correo.trim(), clave);
    this.errores.set(errores);
    this.aviso.set(null);
    if (Object.keys(errores).length > 0) return;

    this.enviando.set(true);
    this.candidatos.crear({ nombre: nombre.trim(), correo: correo.trim(), clave }).subscribe({
      next: () => void this.router.navigateByUrl('/administracion/candidatos'),
      error: (error: unknown) => {
        const traducido = traducirError(error);
        this.errores.set(traducido.campos);
        if (Object.keys(traducido.campos).length === 0) this.aviso.set(traducido.mensaje);
        this.enviando.set(false);
      },
    });
  }

  private validar(nombre: string, correo: string, clave: string): Record<string, string> {
    const errores: Record<string, string> = {};
    if (nombre === '') errores['nombre'] = 'Ingresa el nombre.';
    if (correo === '') errores['correo'] = 'Ingresa el correo electrónico.';
    else if (!esCorreoValido(correo)) errores['correo'] = 'El correo no tiene un formato válido.';
    if (clave.trim() === '') errores['clave'] = 'Ingresa una contraseña inicial.';
    else if (clave.length < LONGITUD_MINIMA_CLAVE) errores['clave'] = 'La contraseña debe tener al menos 8 caracteres.';
    return errores;
  }
}
