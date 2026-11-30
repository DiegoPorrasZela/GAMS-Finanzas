import { Location } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Logo } from '../../components/logo/logo';
import { VerPassword } from '../../components/ver-password/ver-password';
import { AuthService } from '../../services/auth.service';
import { mensajeDeError } from '../../services/errores';
import { ToastService } from '../../services/toast.service';

function contrasenasIguales(grupo: AbstractControl): ValidationErrors | null {
  const { password, confirmar } = grupo.value;
  return password === confirmar ? null : { noCoinciden: true };
}

// Se llega desde el enlace del correo (/restablecer?token=...) para elegir una contraseña nueva
@Component({
  imports: [ReactiveFormsModule, RouterLink, Logo, VerPassword],
  selector: 'app-restablecer',
  templateUrl: './restablecer.html',
})
export class Restablecer {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);

  // El código secreto del enlace. Se quita de la barra de direcciones apenas se lee: así no queda en el
  // historial del navegador ni se ve si alguien mira la pantalla
  protected readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token') ?? '';

  protected readonly enviando = signal(false);
  protected readonly enviado = signal(false);
  protected readonly verPassword = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly formulario = this.fb.group(
    {
      password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(72)]],
      confirmar: ['', Validators.required],
    },
    { validators: contrasenasIguales },
  );

  constructor() {
    if (this.token) inject(Location).replaceState('/restablecer');
  }

  protected tieneError(campo: 'password' | 'confirmar'): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || this.enviado());
  }

  protected noCoinciden(): boolean {
    const confirmar = this.formulario.controls.confirmar;
    return (
      this.formulario.hasError('noCoinciden') &&
      confirmar.value !== '' &&
      (confirmar.touched || this.enviado())
    );
  }

  protected guardar(): void {
    this.enviado.set(true);
    if (this.formulario.invalid || this.enviando()) return;
    this.enviando.set(true);
    this.error.set(null);
    this.auth.restablecer(this.token, this.formulario.getRawValue().password).subscribe({
      next: () => {
        this.toast.exito('Listo: tu contraseña cambió. Inicia sesión con la nueva.');
        this.router.navigate(['/login']);
      },
      error: (e) => {
        this.enviando.set(false);
        this.error.set(mensajeDeError(e));
      },
    });
  }
}
