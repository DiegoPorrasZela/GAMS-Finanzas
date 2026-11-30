import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Recuperar } from './recuperar';

describe('Recuperar', () => {
  let http: HttpTestingController;
  let pagina: HTMLElement;
  let fixture: ReturnType<typeof TestBed.createComponent<Recuperar>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Recuperar],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(Recuperar);
    http = TestBed.inject(HttpTestingController);
    pagina = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  const pedir = (texto: string) => {
    const input = pagina.querySelector<HTMLInputElement>('#usuario')!;
    input.value = texto;
    input.dispatchEvent(new Event('input'));
    pagina.querySelector('form')!.dispatchEvent(new Event('submit'));
  };

  it('should send what was typed and always show the same message (it does not say if the account exists)', async () => {
    pedir('  ana.torres ');
    const peticion = http.expectOne(`${environment.apiUrl}/auth/recuperar`);
    expect(peticion.request.body).toEqual({ usuario: 'ana.torres' });
    peticion.flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();
    expect(pagina.textContent).toContain('Si existe una cuenta con ese usuario o correo');
  });

  it('should not send an empty form', () => {
    pedir('   ');
    pagina.querySelector('form')!.dispatchEvent(new Event('submit'));
    // http.verify() comprueba que no se envió nada
    expect(pagina.querySelector('form')).not.toBeNull();
  });
});
