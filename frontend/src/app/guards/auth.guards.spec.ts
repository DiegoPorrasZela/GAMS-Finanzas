import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { Permiso } from '../models/finanzas.models';
import { permisoGuard, politicaGuard } from './auth.guards';

function sesionCon(permisos: Permiso[], politicaAceptada?: boolean) {
  localStorage.setItem(
    'gams-sesion',
    JSON.stringify({
      token: 't',
      expiraEn: '2099-01-01T00:00:00Z',
      usuario: { id: 1, nombre: 'X', email: 'x@x.pe', rol: 'ANALISTA', permisos, politicaAceptada },
    }),
  );
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
}

const probar = (guard: ReturnType<typeof permisoGuard>, url = '/') =>
  TestBed.runInInjectionContext(() => guard({} as never, { url } as never));

describe('politicaGuard', () => {
  afterEach(() => localStorage.clear());

  it('should let in an account that accepted the privacy policy', () => {
    sesionCon(['FINANZAS_PROPIAS'], true);
    expect(probar(politicaGuard)).toBe(true);
  });

  it('should send an account that has not accepted it to read the policy, and remember where it was going', () => {
    sesionCon(['FINANZAS_PROPIAS'], false);
    const resultado = probar(politicaGuard, '/metas') as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(resultado)).toBe('/privacidad?volver=%2Fmetas');
  });

  it('should also ask a session saved by the previous version (it does not know yet)', () => {
    sesionCon(['FINANZAS_PROPIAS']);
    expect(probar(politicaGuard)).not.toBe(true);
  });
});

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
