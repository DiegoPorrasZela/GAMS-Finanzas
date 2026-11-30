import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Logo } from '../../components/logo/logo';
import { AuthService } from '../../services/auth.service';
import { mensajeDeError } from '../../services/errores';

// "¿Olvidaste tu contraseña?": pide el usuario o el correo y envía un enlace por correo.
// Siempre muestra el mismo mensaje, exista o no la cuenta (así nadie averigua quién está registrado).
@Component({
  imports: [ReactiveFormsModule, RouterLink, Logo],
  selector: 'app-recuperar',
  templateUrl: './recuperar.html',
})
export class Recuperar {
  private readonly auth = inject(AuthService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly enviando = signal(false);
  protected readonly intentado = signal(false);
  protected readonly enviado = signal(false); // ya se pidió: se muestra el aviso
  protected readonly error = signal<string | null>(null);

  protected readonly formulario = this.fb.group({
    // pattern(/\S/): al menos una letra o número (solo espacios no cuenta)
    usuario: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(120)]],
  });

  protected tieneError(): boolean {
    const control = this.formulario.controls.usuario;
    return control.invalid && (control.touched || this.intentado());
  }

  protected enviar(): void {
    this.intentado.set(true);
    if (this.formulario.invalid || this.enviando()) return;
    this.enviando.set(true);
    this.error.set(null);
    this.auth.recuperar(this.formulario.getRawValue().usuario.trim()).subscribe({
      next: () => {
        this.enviando.set(false);
        this.enviado.set(true);
      },
      error: (e) => {
        // Solo falla por problemas que no dependen de la cuenta (ej. demasiados pedidos seguidos)
        this.enviando.set(false);
        this.error.set(mensajeDeError(e));
      },
    });
  }

  protected otraVez(): void {
    this.enviado.set(false);
    this.intentado.set(false);
    this.formulario.reset();
  }
}
