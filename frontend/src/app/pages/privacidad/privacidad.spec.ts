import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../services/auth.service';
import { POLITICA } from '../../utils/politica';
import { Privacidad } from './privacidad';

const usuario = (politicaAceptada?: boolean) => ({
  id: 1,
  nombre: 'Ana Torres',
  email: 'ana@x.pe',
  rol: 'USUARIO',
  permisos: ['FINANZAS_PROPIAS', 'PERFIL_PROPIO'],
  politicaAceptada,
});

async function abrir(sesion: ReturnType<typeof usuario> | null, volver: string | null = null) {
  if (sesion) {
    localStorage.setItem(
      'gams-sesion',
      JSON.stringify({ token: 't', expiraEn: '2099-01-01T00:00:00Z', usuario: sesion }),
    );
  }
  await TestBed.configureTestingModule({
    imports: [Privacidad],
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { queryParamMap: convertToParamMap(volver ? { volver } : {}) } },
      },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(Privacidad);
  await fixture.whenStable();
  return fixture;
}

describe('Privacidad', () => {
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    localStorage.clear();
  });

  it('should show the policy with its version to anyone, without asking to accept it', async () => {
    const fixture = await abrir(null);
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain(`Versión ${POLITICA.version}`);
    expect(texto).not.toContain('Antes de seguir');
  });

  it('should not ask again an account that already accepted it', async () => {
    const fixture = await abrir(usuario(true));
    expect(fixture.nativeElement.textContent).toContain('Ya aceptaste esta política');
  });

  it('should accept the shown version and continue to where it was going', async () => {
    const fixture = await abrir(usuario(false), '/metas');
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const pagina: HTMLElement = fixture.nativeElement;
    expect(pagina.textContent).toContain('Antes de seguir');

    pagina.querySelector<HTMLButtonElement>('button')!.click();
    const peticion = TestBed.inject(HttpTestingController).expectOne(
      `${environment.apiUrl}/privacidad/aceptar`,
    );
    expect(peticion.request.body).toEqual({ version: POLITICA.version });
    peticion.flush(usuario(true));

    expect(TestBed.inject(AuthService).usuario()?.politicaAceptada).toBe(true);
    expect(navegar).toHaveBeenCalledWith('/metas');
  });

  it('should not follow a "volver" that leads to another site', async () => {
    const fixture = await abrir(usuario(false), '//sitio-malo.com');
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button')!.click();
    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.apiUrl}/privacidad/aceptar`)
      .flush(usuario(true));
    expect(navegar).toHaveBeenCalledWith('/');
  });
});
