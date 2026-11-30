import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { Admin } from './admin';

const api = environment.apiUrl;
// Una página de cuentas como la envía el backend
const paginaDe = (contenido: unknown[], total = contenido.length, numero = 0) => ({
  contenido,
  pagina: numero,
  tamano: 10,
  total,
  totalPaginas: Math.ceil(total / 10),
});

describe('Admin (categorías)', () => {
  let fixture: ComponentFixture<Admin>;
  let http: HttpTestingController;
  let pagina: HTMLElement;

  beforeEach(async () => {
    // Administrador con todos los permisos (la página muestra cada sección según los permisos del rol)
    localStorage.setItem(
      'gams-sesion',
      JSON.stringify({
        token: 't',
        expiraEn: '2099-01-01T00:00:00Z',
        usuario: {
          id: 1,
          nombre: 'Administrador',
          email: 'admin@gams.pe',
          rol: 'ADMIN',
          permisos: [
            'CATEGORIAS_GESTIONAR',
            'USUARIOS_GESTIONAR',
            'ROLES_GESTIONAR',
            'REPORTES_VER',
            'FINANZAS_PROPIAS',
            'PERFIL_PROPIO',
          ],
        },
      }),
    );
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
    http.expectOne((r) => r.url === `${api}/usuarios`).flush(paginaDe([]));
    http.expectOne(`${api}/roles`).flush([
      {
        id: 1,
        nombre: 'ADMIN',
        descripcion: 'Administra',
        estado: 'ACTIVO',
        permisos: ['ROLES_GESTIONAR', 'USUARIOS_GESTIONAR'],
      },
      {
        id: 3,
        nombre: 'ANALISTA',
        descripcion: 'Ve reportes',
        estado: 'ACTIVO',
        permisos: ['REPORTES_VER'],
      },
    ]);
    http.expectOne(`${api}/permisos`).flush([
      { id: 4, nombre: 'USUARIOS_GESTIONAR', descripcion: 'Gestionar cuentas', estado: 'ACTIVO' },
      { id: 5, nombre: 'ROLES_GESTIONAR', descripcion: 'Gestionar roles', estado: 'ACTIVO' },
      { id: 6, nombre: 'REPORTES_VER', descripcion: 'Ver reportes', estado: 'ACTIVO' },
    ]);
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('should give a role a permission from the matrix, and not let ADMIN lose its fixed ones', async () => {
    const casilla = (etiqueta: string) =>
      pagina.querySelector<HTMLInputElement>(`input[aria-label="${etiqueta}"]`)!;
    expect(casilla('Gestionar roles y permisos para ADMIN').disabled).toBe(true);

    casilla('Gestionar cuentas para ANALISTA').click();
    const peticion = http.expectOne({ method: 'PUT', url: `${api}/roles/3/permisos` });
    expect(peticion.request.body).toEqual({ permisos: ['REPORTES_VER', 'USUARIOS_GESTIONAR'] });
    peticion.flush({
      id: 3,
      nombre: 'ANALISTA',
      descripcion: 'Ve reportes',
      estado: 'ACTIVO',
      permisos: ['REPORTES_VER', 'USUARIOS_GESTIONAR'],
    });
    await fixture.whenStable();
    expect(casilla('Gestionar cuentas para ANALISTA').checked).toBe(true);
  });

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
    fixture.componentInstance['paginaUsuarios'].set(paginaDe([usuario]) as never);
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

  it('should search accounts in the backend after typing stops (not one request per letter)', async () => {
    vi.useFakeTimers();
    const buscador = pagina.querySelector<HTMLInputElement>('input[type=search]')!;
    for (const texto of ['l', 'lu', 'luc', 'lucia']) {
      buscador.value = texto;
      buscador.dispatchEvent(new Event('input'));
    }
    vi.advanceTimersByTime(300);
    vi.useRealTimers();
    const pedido = http.expectOne((r) => r.url === `${api}/usuarios`);
    expect(pedido.request.params.get('texto')).toBe('lucia');
    expect(pedido.request.params.get('pagina')).toBe('0');
    pedido.flush(paginaDe([]));
    await fixture.whenStable();
    expect(pagina.textContent).toContain('Ninguna cuenta coincide con la búsqueda');
  });

  it('should go to the next page of accounts', async () => {
    const cuentas = Array.from({ length: 10 }, (_, i) => ({
      id: 100 + i,
      nombre: `Cuenta ${i}`,
      nombreUsuario: `cuenta${i}`,
      email: `c${i}@x.pe`,
      rol: 'USUARIO',
      estado: 'ACTIVO',
      bloqueado: false,
      bloqueadoHasta: null,
      intentosFallidos: 0,
      ultimoAcceso: null,
      fechaCreacion: '2026-10-01T05:00:00Z',
      politicaAceptada: true,
      fechaAceptacionPolitica: '2026-10-01T05:00:00Z',
    }));
    fixture.componentInstance['paginaUsuarios'].set(paginaDe(cuentas, 35) as never);
    await fixture.whenStable();
    expect(pagina.textContent).toContain('Mostrando 1–10 de 35');
    expect(pagina.textContent).toContain('Página 1 de 4');
    [...pagina.querySelectorAll('button')]
      .find((b) => b.textContent?.trim() === 'Siguiente')!
      .click();
    const pedido = http.expectOne((r) => r.url === `${api}/usuarios`);
    expect(pedido.request.params.get('pagina')).toBe('1');
    pedido.flush(paginaDe(cuentas.slice(0, 5), 35, 1));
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
