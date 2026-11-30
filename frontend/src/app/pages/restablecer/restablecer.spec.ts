import { TestBed } from '@angular/core/testing';
import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Restablecer } from './restablecer';

async function abrir(token: string | null) {
  await TestBed.configureTestingModule({
    imports: [Restablecer],
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { queryParamMap: convertToParamMap(token ? { token } : {}) } },
      },
    ],
  }).compileComponents();
  const reemplazar = vi.spyOn(TestBed.inject(Location), 'replaceState');
  const fixture = TestBed.createComponent(Restablecer);
  await fixture.whenStable();
  return { fixture, pagina: fixture.nativeElement as HTMLElement, reemplazar };
}

const escribir = (pagina: HTMLElement, id: string, valor: string) => {
  const input = pagina.querySelector<HTMLInputElement>(`#${id}`)!;
  input.value = valor;
  input.dispatchEvent(new Event('input'));
};

describe('Restablecer', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('should hide the secret code from the address bar as soon as the page opens', async () => {
    const { reemplazar } = await abrir('codigo-secreto');
    expect(reemplazar).toHaveBeenCalledWith('/restablecer');
  });

  it('should send the code with the new password and go to the login', async () => {
    const { fixture, pagina } = await abrir('codigo-secreto');
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    escribir(pagina, 'password', 'nueva123');
    escribir(pagina, 'confirmar', 'nueva123');
    pagina.querySelector('form')!.dispatchEvent(new Event('submit'));
    const peticion = TestBed.inject(HttpTestingController).expectOne(
      `${environment.apiUrl}/auth/restablecer`,
    );
    expect(peticion.request.body).toEqual({ token: 'codigo-secreto', password: 'nueva123' });
    peticion.flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();
    expect(navegar).toHaveBeenCalledWith(['/login']);
  });

  it('should not send different passwords', async () => {
    const { fixture, pagina } = await abrir('codigo-secreto');
    escribir(pagina, 'password', 'nueva123');
    escribir(pagina, 'confirmar', 'otra1234');
    pagina.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    // http.verify() comprueba que no se envió nada
    expect(pagina.textContent).toContain('Las contraseñas no coinciden');
  });

  it('should offer a new link when the link is incomplete', async () => {
    const { pagina } = await abrir(null);
    expect(pagina.querySelector('form')).toBeNull();
    expect(pagina.textContent).toContain('Pedir un enlace nuevo');
  });
});
