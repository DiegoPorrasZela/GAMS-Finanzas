import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ReporteFinanzas, ReporteSegmentos, ReporteUsuarios } from '../models/finanzas.models';

// Reportes del negocio (permiso REPORTES_VER). El período va en meses: desde y hasta en formato AAAA-MM.
@Injectable({ providedIn: 'root' })
export class ReportesService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/reportes`;

  usuarios(desde: string, hasta: string): Observable<ReporteUsuarios> {
    return this.http.get<ReporteUsuarios>(`${this.api}/usuarios`, { params: { desde, hasta } });
  }

  finanzas(desde: string, hasta: string): Observable<ReporteFinanzas> {
    return this.http.get<ReporteFinanzas>(`${this.api}/finanzas`, { params: { desde, hasta } });
  }

  segmentos(desde: string, hasta: string): Observable<ReporteSegmentos> {
    return this.http.get<ReporteSegmentos>(`${this.api}/segmentos`, { params: { desde, hasta } });
  }
}
