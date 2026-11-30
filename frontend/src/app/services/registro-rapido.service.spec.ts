import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { RegistroRapidoService } from './registro-rapido.service';

function conSesion(politicaAceptada: boolean) {
  localStorage.setItem(
    'gams-sesion',
    JSON.stringify({
      token: 't',
      expiraEn: '2099-01-01T00:00:00Z',
      usuario: {
        id: 1,
        nombre: 'Ana',
        email: 'ana@x.pe',
        rol: 'USUARIO',
        permisos: [],
        politicaAceptada,
      },
    }),
  );
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
  return TestBed.inject(RegistroRapidoService);
}

describe('RegistroRapidoService', () => {
  afterEach(() => localStorage.clear());

  it('should open the quick add when the privacy policy is accepted', () => {
    const servicio = conSesion(true);
    servicio.abrir();
    expect(servicio.abierto()).toBe(true);
  });

  it('should send to the privacy policy first if it was not accepted (like the pages)', () => {
    const servicio = conSesion(false);
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    servicio.abrir();
    expect(servicio.abierto()).toBe(false);
    expect(navegar).toHaveBeenCalledWith(['/privacidad'], { queryParams: { volver: '/' } });
  });
});
