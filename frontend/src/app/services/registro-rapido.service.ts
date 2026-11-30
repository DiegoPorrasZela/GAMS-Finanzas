import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

// Abre el registro rápido de movimientos desde cualquier pantalla (botón "+" de la barra inferior,
// botón "+ Registrar" de la barra superior o el acceso de Inicio).
@Injectable({ providedIn: 'root' })
export class RegistroRapidoService {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly abiertoSignal = signal(false);
  readonly abierto = this.abiertoSignal.asReadonly();

  abrir(): void {
    // Como las pantallas (politicaGuard): sin aceptar la política de privacidad, primero a leerla
    if (this.auth.usuario()?.politicaAceptada !== true) {
      this.router.navigate(['/privacidad'], { queryParams: { volver: this.router.url } });
      return;
    }
    this.abiertoSignal.set(true);
  }

  cerrar(): void {
    this.abiertoSignal.set(false);
  }
}
