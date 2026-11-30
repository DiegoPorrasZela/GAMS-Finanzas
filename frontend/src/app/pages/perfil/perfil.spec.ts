import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Perfil } from './perfil';

const api = environment.apiUrl;

describe('Perfil', () => {
  let fixture: ComponentFixture<Perfil>;
  let http: HttpTestingController;
  let pagina: HTMLElement;

  const elegir = (id: string, indice: number) => {
    const select = pagina.querySelector<HTMLSelectElement>(`#${id}`)!;
    select.selectedIndex = indice;
    select.dispatchEvent(new Event('change'));
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Perfil],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(Perfil);
    http = TestBed.inject(HttpTestingController);
    pagina = fixture.nativeElement;

    http.expectOne(`${api}/catalogos/sexos`).flush([{ id: 1, nombre: 'Femenino' }]);
    http.expectOne(`${api}/catalogos/estados-civiles`).flush([{ id: 1, nombre: 'Soltero(a)' }]);
    http.expectOne(`${api}/ubigeo/departamentos`).flush([
      { id: 4, nombre: 'Arequipa' },
      { id: 15, nombre: 'Lima' },
    ]);
    http.expectOne(`${api}/perfil`).flush({
      nombreUsuario: 'ana.torres',
      email: 'ana@x.pe',
      rol: 'USUARIO',
      nombres: 'Ana',
      apellidos: 'Torres',
      sexo: null,
      estadoCivil: null,
      departamento: null,
      provincia: null,
      distrito: null,
      fechaNacimiento: null,
    });
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('should show the profile and leave the district disabled until a province is chosen', () => {
    expect(pagina.querySelector<HTMLInputElement>('#nombres')!.value).toBe('Ana');
    expect(pagina.querySelector<HTMLInputElement>('#nombre-usuario')!.value).toBe('ana.torres');
    expect(pagina.querySelector<HTMLSelectElement>('#provincia')!.disabled).toBe(true);
    expect(pagina.querySelector<HTMLSelectElement>('#distrito')!.disabled).toBe(true);
  });

  it('should load provinces and districts in cascade and save the chosen district', async () => {
    elegir('departamento', 2); // Lima
    http
      .expectOne(`${api}/ubigeo/departamentos/15/provincias`)
      .flush([{ id: 1501, nombre: 'Lima' }]);
    await fixture.whenStable();
    elegir('provincia', 1);
    http
      .expectOne(`${api}/ubigeo/provincias/1501/distritos`)
      .flush([{ id: 150122, nombre: 'Miraflores' }]);
    await fixture.whenStable();
    elegir('distrito', 1);
    elegir('sexo', 1);
    pagina.querySelector('form')!.dispatchEvent(new Event('submit'));

    const peticion = http.expectOne({ method: 'PUT', url: `${api}/perfil` });
    expect(peticion.request.body).toEqual({
      nombres: 'Ana',
      apellidos: 'Torres',
      sexoId: 1,
      estadoCivilId: null,
      distritoId: 150122,
      fechaNacimiento: null,
    });
  });

  it('should not change the password when the new ones do not match', async () => {
    const escribir = (id: string, valor: string) => {
      const input = pagina.querySelector<HTMLInputElement>(`#${id}`)!;
      input.value = valor;
      input.dispatchEvent(new Event('input'));
    };
    escribir('actual', 'secreto1');
    escribir('nueva', 'nueva123');
    escribir('confirmar', 'otra123');
    pagina.querySelectorAll('form')[2].dispatchEvent(new Event('submit'));
    // http.verify() comprueba que no se envió nada
  });
});
