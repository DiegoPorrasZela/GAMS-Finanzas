import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { Admin } from './admin';

const api = environment.apiUrl;

describe('Admin (categorías)', () => {
  let fixture: ComponentFixture<Admin>;
  let http: HttpTestingController;
  let pagina: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Admin],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Admin);
    http = TestBed.inject(HttpTestingController);
    pagina = fixture.nativeElement;

    http.expectOne(`${api}/categorias`).flush([
      { id: 6, nombre: 'Comida', tipo: 'GASTO', icono: 'comida', color: 'naranja' },
      { id: 3, nombre: 'Ahorro', tipo: 'GASTO', icono: 'alcancia', color: 'cielo' },
    ]);
    http.expectOne(`${api}/usuarios`).flush([]);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('should show a locked account and unlock it', async () => {
    const usuario = {
      id: 9,
      nombre: 'Ana Torres',
      nombreUsuario: 'ana.torres',
      email: 'ana@x.pe',
      rol: 'USUARIO',
      estado: 'ACTIVO',
      bloqueado: true,
      bloqueadoHasta: '2026-11-30T15:15:00Z',
      intentosFallidos: 5,
      ultimoAcceso: null,
      fechaCreacion: '2026-10-01T05:00:00Z',
    };
    fixture.componentInstance['usuarios'].set([usuario as never]);
    await fixture.whenStable();
    const fila = () =>
      [...pagina.querySelectorAll('li')].find((li) => li.textContent?.includes('Ana Torres'))!;
    expect(fila().textContent).toContain('Bloqueada hasta las');
    expect(fila().textContent).toContain('Último acceso: nunca');

    [...fila().querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Desbloquear'))!
      .click();
    const peticion = http.expectOne({ method: 'POST', url: `${api}/usuarios/9/desbloquear` });
    peticion.flush({ ...usuario, bloqueado: false, bloqueadoHasta: null, intentosFallidos: 0 });
    await fixture.whenStable();
    expect(fila().textContent).not.toContain('Bloqueada');
  });

  it('should deactivate a category (it is kept, but marked as inactive)', async () => {
    const fila = () =>
      [...pagina.querySelectorAll('li')].find((li) => li.textContent?.includes('Comida'))!;
    [...fila().querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Desactivar'))!
      .click();

    const peticion = http.expectOne({ method: 'PUT', url: `${api}/categorias/6/estado` });
    expect(peticion.request.body).toEqual({ estado: 'INACTIVO' });
    peticion.flush({
      id: 6,
      nombre: 'Comida',
      tipo: 'GASTO',
      icono: 'comida',
      color: 'naranja',
      estado: 'INACTIVO',
    });
    await fixture.whenStable();
    expect(fila().textContent).toContain('Inactiva');
    expect(fila().textContent).toContain('Activar');
  });

  it('should create a category with the chosen icon and color', async () => {
    const nombre = pagina.querySelector<HTMLInputElement>('#nombre-categoria')!;
    nombre.value = 'Gimnasio';
    nombre.dispatchEvent(new Event('input'));
    pagina.querySelector<HTMLInputElement>('input[aria-label="Gimnasio (pesa)"]')!.click();
    pagina.querySelector<HTMLInputElement>('input[aria-label="Violeta"]')!.click();
    pagina.querySelector('form')!.dispatchEvent(new Event('submit'));

    const peticion = http.expectOne({ method: 'POST', url: `${api}/categorias` });
    expect(peticion.request.body).toEqual({
      nombre: 'Gimnasio',
      tipo: 'GASTO',
      icono: 'pesa',
      color: 'violeta',
    });
  });

  it('should load the icon and color of the category being edited', async () => {
    [...pagina.querySelectorAll<HTMLButtonElement>('button')]
      .find((b) => b.textContent?.trim() === 'Editar')!
      .click();
    await fixture.whenStable();

    expect(pagina.querySelector<HTMLInputElement>('input[aria-label="Comida"]')!.checked).toBe(
      true,
    );
    expect(pagina.querySelector<HTMLInputElement>('input[aria-label="Naranja"]')!.checked).toBe(
      true,
    );
  });
});
