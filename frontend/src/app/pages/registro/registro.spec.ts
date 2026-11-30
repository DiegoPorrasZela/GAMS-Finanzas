import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { POLITICA } from '../../utils/politica';
import { Registro } from './registro';

describe('Registro', () => {
  let http: HttpTestingController;
  let pagina: HTMLElement;

  const escribir = (id: string, valor: string) => {
    const input = pagina.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
  };

  const aceptarPolitica = () => {
    const casilla = pagina.querySelector<HTMLInputElement>('#acepta-politica')!;
    casilla.click(); // marca la casilla y avisa al formulario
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
    const usuario = pagina.querySelector<HTMLInputElement>('#nombre-usuario')!;
    usuario.dispatchEvent(new FocusEvent('focus'));
    expect(usuario.value).toBe('jose.nunez');
    // Queda seleccionada: si escribe, la reemplaza (no se pega al final)
    expect(usuario.selectionStart).toBe(0);
    expect(usuario.selectionEnd).toBe('jose.nunez'.length);
  });

  it('should send the names, last names and the chosen username in lowercase', () => {
    escribir('nombres', 'Ana');
    escribir('apellidos', 'Torres');
    escribir('email', 'ana.torres@correo.pe');
    escribir('nombre-usuario', 'Ana.Torres');
    escribir('password', 'secreto1');
    escribir('confirmar', 'secreto1');
    aceptarPolitica();
    pagina.querySelector('form')!.dispatchEvent(new Event('submit'));

    const peticion = http.expectOne(`${environment.apiUrl}/auth/registro`);
    expect(peticion.request.body).toEqual({
      nombres: 'Ana',
      apellidos: 'Torres',
      nombreUsuario: 'ana.torres',
      email: 'ana.torres@correo.pe',
      password: 'secreto1',
      versionPolitica: POLITICA.version,
    });
  });

  it('should not create the account without accepting the privacy policy', () => {
    escribir('nombres', 'Ana');
    escribir('apellidos', 'Torres');
    escribir('email', 'ana@correo.pe');
    escribir('nombre-usuario', 'ana.torres');
    escribir('password', 'secreto1');
    escribir('confirmar', 'secreto1');
    pagina.querySelector('form')!.dispatchEvent(new Event('submit'));
    // http.verify() comprueba que no se envió nada
  });

  it('should not send a username with spaces or accents', () => {
    escribir('nombres', 'Ana');
    escribir('apellidos', 'Torres');
    escribir('email', 'ana@correo.pe');
    escribir('nombre-usuario', 'ana torres');
    escribir('password', 'secreto1');
    escribir('confirmar', 'secreto1');
    aceptarPolitica();
    pagina.querySelector('form')!.dispatchEvent(new Event('submit'));
    // http.verify() comprueba que no se envió nada
  });
});
