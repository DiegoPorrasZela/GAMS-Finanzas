import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Permiso, Usuario } from '../models/finanzas.models';

// Respuesta del backend al iniciar sesión o registrarse
export interface Sesion {
  token: string;
  expiraEn: string; // fecha ISO en la que vence el token
  usuario: Usuario;
}

const CLAVE = 'gams-sesion';

// Maneja la sesión: guarda el token JWT y los datos del usuario mientras el token siga vigente
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/auth`;

  private readonly sesion = signal<Sesion | null>(leerSesionGuardada());

  readonly usuario = computed(() => this.sesion()?.usuario ?? null);
  readonly token = computed(() => this.sesion()?.token ?? null);
  readonly esAdmin = computed(() => this.usuario()?.rol === 'ADMIN');

  // ---- Permisos del rol (qué pantallas se muestran) ----
  private readonly permisos = computed(() => new Set<Permiso>(this.usuario()?.permisos ?? []));
  readonly puedeFinanzas = computed(() => this.permisos().has('FINANZAS_PROPIAS'));
  readonly puedeVerReportes = computed(() => this.permisos().has('REPORTES_VER'));
  readonly puedeAdministrar = computed(() =>
    (['CATEGORIAS_GESTIONAR', 'USUARIOS_GESTIONAR', 'ROLES_GESTIONAR'] as const).some((p) =>
      this.permisos().has(p),
    ),
  );

  tiene(permiso: Permiso): boolean {
    return this.permisos().has(permiso);
  }

  // A dónde ir después de iniciar sesión (o si entra a una pantalla que su rol no permite)
  rutaInicial(): string {
    if (this.puedeFinanzas()) return '/';
    if (this.puedeVerReportes()) return '/reportes';
    if (this.puedeAdministrar()) return '/admin';
    return '/acerca';
  }

  // "usuario" puede ser el nombre de usuario o el correo (el backend acepta los dos)
  login(usuario: string, password: string): Observable<Usuario> {
    return this.http.post<Sesion>(`${this.api}/login`, { usuario, password }).pipe(
      tap((sesion) => this.guardar(sesion)),
      map((sesion) => sesion.usuario),
    );
  }

  // versionPolitica: la versión de la política de privacidad que aceptó al marcar la casilla
  registrar(
    nombres: string,
    apellidos: string,
    nombreUsuario: string,
    email: string,
    password: string,
    versionPolitica: string,
  ): Observable<Usuario> {
    const datos = { nombres, apellidos, nombreUsuario, email, password, versionPolitica };
    return this.http.post<Sesion>(`${this.api}/registro`, datos).pipe(
      tap((sesion) => this.guardar(sesion)),
      map((sesion) => sesion.usuario),
    );
  }

  // "¿Olvidaste tu contraseña?": el backend responde igual exista o no la cuenta
  recuperar(usuario: string): Observable<void> {
    return this.http.post<void>(`${this.api}/recuperar`, { usuario });
  }

  // Contraseña nueva con el código del enlace que llegó por correo
  restablecer(token: string, password: string): Observable<void> {
    return this.http.post<void>(`${this.api}/restablecer`, { token, password });
  }

  // Tareas que deben terminar mientras el token sigue vigente (patrón Observer).
  // Ej.: MovimientosService envía las eliminaciones que esperaban el "Deshacer".
  private readonly antesDeCerrar: Array<() => void> = [];

  alCerrarSesion(tarea: () => void): void {
    this.antesDeCerrar.push(tarea);
  }

  cerrarSesion(): void {
    for (const tarea of this.antesDeCerrar) tarea();
    this.sesion.set(null);
    try {
      localStorage.removeItem(CLAVE);
    } catch {
      // Si no se puede borrar, igual la sesión ya no está en memoria
    }
  }

  // true si hay sesión y el token no venció; si venció, cierra la sesión
  sesionVigente(): boolean {
    const sesion = this.sesion();
    if (!sesion) return false;
    if (estaVencida(sesion)) {
      this.cerrarSesion();
      return false;
    }
    return true;
  }

  // Al cambiar el nombre de usuario, el backend entrega una sesión nueva
  reemplazarSesion(sesion: Sesion): void {
    this.guardar(sesion);
  }

  // Al editar el perfil cambia el nombre que se muestra ("Hola, Diego")
  actualizarNombre(nombre: string): void {
    const sesion = this.sesion();
    if (sesion) this.guardar({ ...sesion, usuario: { ...sesion.usuario, nombre } });
  }

  // Cambiaron los datos del usuario pero no el token (ej. aceptó la política de privacidad)
  actualizarUsuario(usuario: Usuario): void {
    const sesion = this.sesion();
    if (sesion) this.guardar({ ...sesion, usuario });
  }

  // Vuelve a pedir los datos del usuario de la sesión (ej. una sesión guardada por la versión anterior)
  refrescarUsuario(): Observable<Usuario> {
    return this.http
      .get<Usuario>(`${this.api}/yo`)
      .pipe(tap((usuario) => this.actualizarUsuario(usuario)));
  }

  private guardar(sesion: Sesion): void {
    this.sesion.set(sesion);
    try {
      localStorage.setItem(CLAVE, JSON.stringify(sesion));
    } catch {
      // Sin localStorage la sesión dura mientras la pestaña esté abierta
    }
  }
}

function estaVencida(sesion: Sesion): boolean {
  return new Date(sesion.expiraEn).getTime() <= Date.now();
}

function leerSesionGuardada(): Sesion | null {
  try {
    const texto = localStorage.getItem(CLAVE);
    if (!texto) return null;
    const sesion: Sesion = JSON.parse(texto);
    // Una sesión guardada por la versión anterior no trae los permisos: hay que volver a iniciar sesión
    if (!Array.isArray(sesion.usuario?.permisos)) return null;
    return estaVencida(sesion) ? null : sesion;
  } catch {
    return null;
  }
}
