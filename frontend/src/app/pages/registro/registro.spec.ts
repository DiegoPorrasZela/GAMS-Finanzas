import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Registro } from './registro';

describe('Registro', () => {
  let http: HttpTestingController;
  let pagina: HTMLElement;

  const escribir = (id: string, valor: string) => {
    const input = pagina.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Registro],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(Registro);
    http = TestBed.inject(HttpTestingController);
    pagina = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('should suggest a username from the email, without accents', () => {
    escribir('email', 'José.Ñúñez@correo.pe');
    pagina.querySelector('#email')!.dispatchEvent(new Event('blur'));
    expect(pagina.querySelector<HTMLInputElement>('#nombre-usuario')!.value).toBe('jose.nunez');
  });

  it('should send the chosen username in lowercase', () => {
    escribir('nombre', 'Ana Torres');
    escribir('email', 'ana.torres@correo.pe');
    escribir('nombre-usuario', 'Ana.Torres');
    escribir('password', 'secreto1');
    escribir('confirmar', 'secreto1');
    pagina.querySelector('form')!.dispatchEvent(new Event('submit'));

    const peticion = http.expectOne(`${environment.apiUrl}/auth/registro`);
    expect(peticion.request.body).toEqual({
      nombre: 'Ana Torres',
      nombreUsuario: 'ana.torres',
      email: 'ana.torres@correo.pe',
      password: 'secreto1',
    });
  });

  it('should not send a username with spaces or accents', () => {
    escribir('nombre', 'Ana Torres');
    escribir('email', 'ana@correo.pe');
    escribir('nombre-usuario', 'ana torres');
    escribir('password', 'secreto1');
    escribir('confirmar', 'secreto1');
    pagina.querySelector('form')!.dispatchEvent(new Event('submit'));
    // http.verify() comprueba que no se envió nada
  });
});
