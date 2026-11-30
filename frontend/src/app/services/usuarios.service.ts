import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { EstadoRegistro, Rol, UsuarioAdmin } from '../models/finanzas.models';

// Gestión de usuarios (solo ADMIN)
@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/usuarios`;

  listar(): Observable<UsuarioAdmin[]> {
    return this.http.get<UsuarioAdmin[]>(this.api);
  }

  // Desactivar: no puede entrar, pero su cuenta y sus datos se conservan
  cambiarEstado(id: number, estado: EstadoRegistro): Observable<UsuarioAdmin> {
    return this.http.put<UsuarioAdmin>(`${this.api}/${id}/estado`, { estado });
  }

  // Su sesión abierta se cierra, para que entre con los permisos del nuevo rol
  cambiarRol(id: number, rol: Rol): Observable<UsuarioAdmin> {
    return this.http.put<UsuarioAdmin>(`${this.api}/${id}/rol`, { rol });
  }

  // Quitar el bloqueo por contraseñas equivocadas antes de que venza
  desbloquear(id: number): Observable<UsuarioAdmin> {
    return this.http.post<UsuarioAdmin>(`${this.api}/${id}/desbloquear`, {});
  }

  // Eliminar DEFINITIVAMENTE la cuenta y todos sus datos

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`);
  }
}
