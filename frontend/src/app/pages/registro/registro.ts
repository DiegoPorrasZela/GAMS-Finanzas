import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Logo } from '../../components/logo/logo';
import { VerPassword } from '../../components/ver-password/ver-password';
import { AuthService } from '../../services/auth.service';
import { mensajeDeError } from '../../services/errores';
import { POLITICA } from '../../utils/politica';

// Valida que las dos contraseñas sean iguales
function contrasenasIguales(grupo: AbstractControl): ValidationErrors | null {
  const { password, confirmar } = grupo.value;
  return password === confirmar ? null : { noCoinciden: true };
}

@Component({
  imports: [ReactiveFormsModule, RouterLink, Logo, VerPassword],
  selector: 'app-registro',
  templateUrl: './registro.html',
})
export class Registro {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly enviando = signal(false);
  protected readonly verPassword = signal(false);
  protected readonly enviado = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly formulario = this.fb.group(
    {
      nombres: ['', [Validators.required, Validators.maxLength(80)]],
      apellidos: ['', [Validators.required, Validators.maxLength(80)]],
      // Las mismas reglas que el backend: 3 a 50 letras, números, punto o guion bajo
      nombreUsuario: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9._]{3,50}$/)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
      password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(72)]],
      confirmar: ['', Validators.required],
      // Sin aceptar la política de privacidad no se puede crear la cuenta
      aceptaPolitica: [false, Validators.requiredTrue],
    },
    { validators: contrasenasIguales },
  );

  protected tieneError(campo: keyof typeof this.formulario.controls): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || this.enviado());
  }

  // Al entrar al campo de usuario (si está vacío), propone lo que va antes de la @ del correo.
  // La sugerencia queda seleccionada: si escribe, la reemplaza; si pasa al siguiente campo, la acepta.
  protected sugerirUsuario(evento: FocusEvent): void {
    const control = this.formulario.controls.nombreUsuario;
    const email = this.formulario.controls.email.value;
    if (control.value || !email.includes('@')) return;
    const sugerido = email
      .split('@')[0]
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '') // quita las tildes (á -> a, ñ -> n)
      .replace(/[^a-z0-9._]/g, '')
      .slice(0, 50);
    if (sugerido.length < 3) return;
    control.setValue(sugerido);
    (evento.target as HTMLInputElement).select();
  }

  protected noCoinciden(): boolean {
    const confirmar = this.formulario.controls.confirmar;
    return (
      this.formulario.hasError('noCoinciden') &&
      confirmar.value !== '' &&
      (confirmar.touched || this.enviado())
    );
  }

  protected registrar(): void {
    this.enviado.set(true);
    if (this.formulario.invalid || this.enviando()) return;

    this.enviando.set(true);
    this.error.set(null);
    const { nombres, apellidos, nombreUsuario, email, password } = this.formulario.getRawValue();
    const usuario = nombreUsuario.trim().toLowerCase();
    this.auth
      .registrar(nombres.trim(), apellidos.trim(), usuario, email, password, POLITICA.version)
      .subscribe({
        next: () => this.router.navigateByUrl('/'),
        error: (e) => {
          this.error.set(mensajeDeError(e));
          this.enviando.set(false);
        },
      });
  }
}
