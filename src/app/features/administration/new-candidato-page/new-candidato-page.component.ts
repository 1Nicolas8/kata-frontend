import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { ButtonComponent } from '../../../shared/button/button.component';
import { TextFieldComponent } from '../../../shared/text-field/text-field.component';
import { esCorreoValido } from '../../../shared/utils/validations';
import { translateError } from '../../../core/error-translator';
import { CandidatosService } from '../candidatos.service';

const LONGITUD_MINIMA_CLAVE = 8;

@Component({
  selector: 'app-new-candidato-page',
  imports: [ReactiveFormsModule, RouterLink, AlertMessageComponent, ButtonComponent, TextFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './new-candidato-page.component.html',
  styleUrl: './new-candidato-page.component.css',
})
export class NewCandidatoPageComponent {
  private readonly candidatos = inject(CandidatosService);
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
        const traducido = translateError(error);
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
