import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { mensajeDeError } from '../../services/errores';
import { PrivacidadService } from '../../services/privacidad.service';
import { ToastService } from '../../services/toast.service';
import { POLITICA } from '../../utils/politica';

// Política de privacidad (pública). Si hay sesión y todavía no la aceptó, aquí la acepta (ver politicaGuard).
@Component({
  imports: [NgTemplateOutlet, RouterLink],
  selector: 'app-privacidad',
  templateUrl: './privacidad.html',
})
export class Privacidad {
  private readonly auth = inject(AuthService);
  private readonly privacidad = inject(PrivacidadService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  // A dónde quería ir antes de que se le pidiera aceptar
  private readonly volver = inject(ActivatedRoute).snapshot.queryParamMap.get('volver');

  protected readonly politica = POLITICA;
  protected readonly aceptando = signal(false);
  protected readonly conSesion = computed(() => this.auth.usuario() !== null);
  protected readonly pideAceptar = computed(
    () => this.conSesion() && this.auth.usuario()?.politicaAceptada !== true,
  );

  constructor() {
    // Una sesión guardada por la versión anterior no sabe si ya la aceptó: se pregunta al backend
    if (this.auth.sesionVigente() && this.auth.usuario()?.politicaAceptada === undefined) {
      this.auth.refrescarUsuario().subscribe((usuario) => {
        if (usuario.politicaAceptada && this.volver) this.irAdelante();
      });
    }
  }

  protected aceptar(): void {
    if (this.aceptando()) return;
    this.aceptando.set(true);
    this.privacidad.aceptarPolitica().subscribe({
      next: () => {
        this.toast.exito('¡Gracias! Ya puedes seguir usando GAMS Finanzas.');
        this.irAdelante();
      },
      error: (e) => {
        this.aceptando.set(false);
        this.toast.error(mensajeDeError(e));
      },
    });
  }

  protected cerrarSesion(): void {
    this.auth.cerrarSesion();
    this.router.navigate(['/login']);
  }

  private irAdelante(): void {
    // Solo rutas de la app (que empiecen con "/" y no con "//"): nada de enlaces a otros sitios
    const destino =
      this.volver?.startsWith('/') && !this.volver.startsWith('//') ? this.volver : null;
    this.router.navigateByUrl(destino ?? this.auth.rutaInicial());
  }
}
