import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Usuario } from '../models/finanzas.models';
import { hoy } from '../utils/fechas';
import { POLITICA } from '../utils/politica';
import { AuthService } from './auth.service';

// Privacidad de la propia cuenta: aceptar la política, descargar mis datos y eliminar mi cuenta
@Injectable({ providedIn: 'root' })
export class PrivacidadService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly api = `${environment.apiUrl}/privacidad`;

  // Acepta la versión que se muestra en la página; la sesión queda con politicaAceptada = true
  aceptarPolitica(): Observable<Usuario> {
    return this.http
      .post<Usuario>(`${this.api}/aceptar`, { version: POLITICA.version })
      .pipe(tap((usuario) => this.auth.actualizarUsuario(usuario)));
  }

  // Pide todos sus datos y los guarda como un archivo .json
  descargarMisDatos(): Observable<unknown> {
    return this.http.get<unknown>(`${this.api}/mis-datos`).pipe(
      tap((datos) => {
        const archivo = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(archivo);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = `gams-mis-datos-${hoy()}.json`;
        enlace.click();
        URL.revokeObjectURL(url);
      }),
    );
  }

  // Elimina la cuenta para siempre (pide la contraseña). Después, la sesión ya no sirve: se cierra.
  eliminarCuenta(password: string): Observable<void> {
    return this.http
      .delete<void>(`${this.api}/cuenta`, { body: { password } })
      .pipe(tap(() => this.auth.cerrarSesion()));
  }
}
