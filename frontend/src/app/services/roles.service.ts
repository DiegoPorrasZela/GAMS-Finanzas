import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Permiso, PermisoInfo, RolConPermisos } from '../models/finanzas.models';

// Roles y permisos (quien tiene ROLES_GESTIONAR; la lista de roles también la usa USUARIOS_GESTIONAR)
@Injectable({ providedIn: 'root' })
export class RolesService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  listar(): Observable<RolConPermisos[]> {
    return this.http.get<RolConPermisos[]>(`${this.api}/roles`);
  }

  listarPermisos(): Observable<PermisoInfo[]> {
    return this.http.get<PermisoInfo[]>(`${this.api}/permisos`);
  }

  // Deja exactamente estos permisos en el rol (aplican cuando sus usuarios vuelven a iniciar sesión)
  cambiarPermisos(id: number, permisos: Permiso[]): Observable<RolConPermisos> {
    return this.http.put<RolConPermisos>(`${this.api}/roles/${id}/permisos`, { permisos });
  }
}
