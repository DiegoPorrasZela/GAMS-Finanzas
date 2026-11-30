import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { Permiso } from '../models/finanzas.models';
import { permisoGuard } from './auth.guards';

function sesionCon(permisos: Permiso[]) {
  localStorage.setItem(
    'gams-sesion',
    JSON.stringify({
      token: 't',
      expiraEn: '2099-01-01T00:00:00Z',
      usuario: { id: 1, nombre: 'X', email: 'x@x.pe', rol: 'ANALISTA', permisos },
    }),
  );
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
}

const probar = (guard: ReturnType<typeof permisoGuard>) =>
  TestBed.runInInjectionContext(() => guard({} as never, {} as never));

describe('permisoGuard', () => {
  afterEach(() => localStorage.clear());

  it('should let in a role that has the permission', () => {
    sesionCon(['FINANZAS_PROPIAS']);
    expect(probar(permisoGuard('FINANZAS_PROPIAS'))).toBe(true);
  });

  it('should send an ANALISTA from the finances pages to the reports', () => {
    sesionCon(['REPORTES_VER', 'PERFIL_PROPIO']);
    const resultado = probar(permisoGuard('FINANZAS_PROPIAS')) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(resultado)).toBe('/reportes');
  });

  it('should accept any of several permissions (Admin has three sections)', () => {
    sesionCon(['CATEGORIAS_GESTIONAR']);
    expect(
      probar(permisoGuard('CATEGORIAS_GESTIONAR', 'USUARIOS_GESTIONAR', 'ROLES_GESTIONAR')),
    ).toBe(true);
  });
});
