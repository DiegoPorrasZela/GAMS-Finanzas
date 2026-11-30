import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Permiso } from '../models/finanzas.models';
import { AuthService } from '../services/auth.service';

// Solo deja entrar con sesión; si no, lleva al login y recuerda a dónde quería ir
export const autenticadoGuard: CanActivateFn = (_ruta, estado) => {
  const auth = inject(AuthService);
  if (auth.sesionVigente()) return true;
  return inject(Router).createUrlTree(['/login'], { queryParams: { volver: estado.url } });
};

// Solo deja entrar si su rol tiene alguno de estos permisos; si no, lo lleva a su pantalla inicial
// (el backend también lo verifica en cada petición)
export const permisoGuard =
  (...permisos: Permiso[]): CanActivateFn =>
  () => {
    const auth = inject(AuthService);
    if (permisos.some((permiso) => auth.tiene(permiso))) return true;
    return inject(Router).createUrlTree([auth.rutaInicial()]);
  };

// Login y registro: si ya hay sesión, no tiene sentido mostrarlos
export const invitadoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (!auth.sesionVigente()) return true;
  return inject(Router).createUrlTree([auth.rutaInicial()]);
};
