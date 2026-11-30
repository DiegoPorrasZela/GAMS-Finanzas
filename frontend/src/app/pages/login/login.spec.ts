import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Login } from './login';

describe('Login', () => {
  it('should show and hide the password with the eye button', async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(Login);
    await fixture.whenStable();
    const pagina = fixture.nativeElement as HTMLElement;
    const password = pagina.querySelector<HTMLInputElement>('#password')!;
    const ojo = () => pagina.querySelector<HTMLButtonElement>('app-ver-password button')!;

    expect(password.type).toBe('password');
    expect(ojo().getAttribute('aria-label')).toBe('Mostrar contraseña');

    ojo().click();
    await fixture.whenStable();
    expect(password.type).toBe('text');
    expect(ojo().getAttribute('aria-label')).toBe('Ocultar contraseña');
    expect(ojo().getAttribute('aria-pressed')).toBe('true');

    ojo().click();
    await fixture.whenStable();
    expect(password.type).toBe('password');
  });

  it('should log in with the username (the demo button fills "demo")', async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(Login);
    const http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
    const pagina = fixture.nativeElement as HTMLElement;

    expect(pagina.querySelector('label[for="usuario"]')?.textContent).toContain('Usuario');
    [...pagina.querySelectorAll<HTMLButtonElement>('button')]
      .find((b) => b.textContent?.includes('cuenta demo'))!
      .click();
    pagina.querySelector('form')!.dispatchEvent(new Event('submit'));

    const peticion = http.expectOne(`${environment.apiUrl}/auth/login`);
    expect(peticion.request.body).toEqual({ usuario: 'demo', password: 'demo123' });
    http.verify();
  });
});
