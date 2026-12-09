import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Aviso } from '../../../compartido/aviso/aviso';
import { Boton } from '../../../compartido/boton/boton';
import { CampoTexto } from '../../../compartido/campo-texto/campo-texto';
import { Icono } from '../../../compartido/icono/icono';
import { rutaInicialPorRol } from '../../../nucleo/roles';
import { SesionServicio } from '../../../nucleo/sesion.servicio';
import { traducirError } from '../../../nucleo/traductor-errores';
import { AutenticacionServicio } from '../autenticacion.servicio';

@Component({
  selector: 'app-pagina-inicio-sesion',
  imports: [ReactiveFormsModule, Aviso, Boton, CampoTexto, Icono],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pagina-inicio-sesion.html',
  styleUrl: './pagina-inicio-sesion.css',
})
export class PaginaInicioSesion {
  private readonly autenticacion = inject(AutenticacionServicio);
  private readonly router = inject(Router);

  protected readonly formulario = new FormGroup({
    correo: new FormControl('', { nonNullable: true }),
    clave: new FormControl('', { nonNullable: true }),
  });
  protected readonly errores = signal<Record<string, string>>({});
  protected readonly aviso = signal<string | null>(inject(SesionServicio).consumirAviso());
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
        const traducido = traducirError(error);
        this.errores.set(traducido.campos);
        if (Object.keys(traducido.campos).length === 0) this.aviso.set(traducido.mensaje);
        this.enviando.set(false);
      },
    });
  }
}
