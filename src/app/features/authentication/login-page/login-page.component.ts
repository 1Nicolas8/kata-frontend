import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { ButtonComponent } from '../../../shared/button/button.component';
import { TextFieldComponent } from '../../../shared/text-field/text-field.component';
import { IconComponent } from '../../../shared/icon/icon.component';
import { rutaInicialPorRol } from '../../../core/roles';
import { SessionService } from '../../../core/session.service';
import { translateError } from '../../../core/error-translator';
import { AuthenticationService } from '../authentication.service';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, AlertMessageComponent, ButtonComponent, TextFieldComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.css',
})
export class LoginPageComponent {
  private readonly autenticacion = inject(AuthenticationService);
  private readonly router = inject(Router);

  protected readonly formulario = new FormGroup({
    correo: new FormControl('', { nonNullable: true }),
    clave: new FormControl('', { nonNullable: true }),
  });
  protected readonly errores = signal<Record<string, string>>({});
  protected readonly aviso = signal<string | null>(inject(SessionService).consumirAviso());
  protected readonly enviando = signal(false);

  protected enviar(): void {
    if (this.enviando()) return;
    const { correo, clave } = this.formulario.getRawValue();
    const errores: Record<string, string> = {};
    if (correo.trim() === '') errores['correo'] = 'Ingresa tu correo electrónico.';
    if (clave.trim() === '') errores['clave'] = 'Ingresa tu contraseña.';
    this.errores.set(errores);
    this.aviso.set(null);
    if (Object.keys(errores).length > 0) return;

    this.enviando.set(true);
    this.autenticacion.iniciarSesion(correo.trim(), clave).subscribe({
      next: (usuario) => void this.router.navigateByUrl(rutaInicialPorRol(usuario.rol)),
      error: (error: unknown) => {
        const traducido = translateError(error);
        this.errores.set(traducido.campos);
        if (Object.keys(traducido.campos).length === 0) this.aviso.set(traducido.mensaje);
        this.enviando.set(false);
      },
    });
  }
}
