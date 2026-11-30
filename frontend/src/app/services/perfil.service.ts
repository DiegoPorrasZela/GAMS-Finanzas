import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, shareReplay, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { DatosPerfil, Opcion, Perfil } from '../models/finanzas.models';
import { AuthService, Sesion } from './auth.service';

// "Mi perfil" y las listas para llenarlo. Las listas no cambian: se piden una sola vez.
@Injectable({ providedIn: 'root' })
export class PerfilService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly api = environment.apiUrl;
  private readonly listas = new Map<string, Observable<Opcion[]>>();

  obtener(): Observable<Perfil> {
    return this.http.get<Perfil>(`${this.api}/perfil`);
  }

  actualizar(datos: DatosPerfil): Observable<Perfil> {
    return this.http
      .put<Perfil>(`${this.api}/perfil`, datos)
      .pipe(tap((perfil) => this.auth.actualizarNombre(nombreCompleto(perfil))));
  }

  cambiarNombreUsuario(nombreUsuario: string): Observable<Sesion> {
    return this.http
      .put<Sesion>(`${this.api}/perfil/usuario`, { nombreUsuario })
      .pipe(tap((sesion) => this.auth.reemplazarSesion(sesion)));
  }

  // Cierra las sesiones de otros equipos: el backend entrega una sesión nueva para este
  cambiarPassword(actual: string, nueva: string): Observable<Sesion> {
    return this.http
      .put<Sesion>(`${this.api}/perfil/password`, { actual, nueva })
      .pipe(tap((sesion) => this.auth.reemplazarSesion(sesion)));
  }

  sexos(): Observable<Opcion[]> {
    return this.lista('/catalogos/sexos');
  }

  estadosCiviles(): Observable<Opcion[]> {
    return this.lista('/catalogos/estados-civiles');
  }

  departamentos(): Observable<Opcion[]> {
    return this.lista('/ubigeo/departamentos');
  }

  provincias(departamentoId: number): Observable<Opcion[]> {
    return this.lista(`/ubigeo/departamentos/${departamentoId}/provincias`);
  }

  distritos(provinciaId: number): Observable<Opcion[]> {
    return this.lista(`/ubigeo/provincias/${provinciaId}/distritos`);
  }

  private lista(ruta: string): Observable<Opcion[]> {
    let pedido = this.listas.get(ruta);
    if (!pedido) {
      pedido = this.http.get<Opcion[]>(this.api + ruta).pipe(
        tap({ error: () => this.listas.delete(ruta) }), // si falla, se vuelve a pedir la próxima vez
        shareReplay(1),
      );
      this.listas.set(ruta, pedido);
    }
    return pedido;
  }
}

export const nombreCompleto = (perfil: { nombres: string; apellidos: string | null }) =>
  perfil.apellidos ? `${perfil.nombres} ${perfil.apellidos}` : perfil.nombres;
