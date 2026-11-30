import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { ReporteFinanzas, ReporteSegmentos, ReporteUsuarios } from '../../models/finanzas.models';
import { mesActual, mesesHastaIncluido } from '../../utils/fechas';
import { Reportes, porciento } from './reportes';

const api = `${environment.apiUrl}/reportes`;
const periodo = { desde: '2026-06', hasta: '2026-11', minimoPersonas: 5 };

const pocos: [ReporteUsuarios, ReporteFinanzas, ReporteSegmentos] = [
  {
    ...periodo,
    suficientes: false,
    cuentas: 3,
    nuevas: 0,
    activas: 0,
    porcentajeActivas: null,
    meses: [],
    embudo: { base: 0, suficiente: false, pasos: [] },
    usos: [],
    cohortes: [],
    cohortesOcultas: 0,
  },
  {
    ...periodo,
    suficientes: false,
    personas: 3,
    ingresos: null,
    gastos: null,
    tasaAhorro: null,
    gastoMensualPorPersona: null,
    movimientos: 0,
    meses: [],
    categorias: [],
    nivelesAhorro: [],
    presupuestos: null,
    metas: null,
    dias: [],
    otraMoneda: null,
  },
  { ...periodo, suficientes: false, personas: 3, dimensiones: [], completitud: [] },
];

async function abrir() {
  await TestBed.configureTestingModule({
    imports: [Reportes],
    providers: [provideHttpClient(), provideHttpClientTesting()],
  }).compileComponents();
  const fixture = TestBed.createComponent(Reportes);
  const http = TestBed.inject(HttpTestingController);
  return { fixture, http, pagina: fixture.nativeElement as HTMLElement };
}

function responder(http: HttpTestingController, datos = pocos) {
  ['usuarios', 'finanzas', 'segmentos'].forEach((r, i) =>
    http.expectOne((p) => p.url === `${api}/${r}`).flush(datos[i]),
  );
}

describe('Reportes', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('should ask for the last 6 months by default, the same period for the three reports', async () => {
    const { http } = await abrir();
    const pedidos = http.match((p) => p.url.startsWith(api));
    expect(pedidos.length).toBe(3);
    for (const pedido of pedidos) {
      expect(pedido.request.params.get('desde')).toBe(mesesHastaIncluido(mesActual(), 6)[0]);
      expect(pedido.request.params.get('hasta')).toBe(mesActual());
    }
    pedidos.forEach((p, i) => p.flush(pocos[i]));
  });

  it('should explain that there are not enough people instead of showing numbers', async () => {
    const { fixture, http, pagina } = await abrir();
    responder(http);
    await fixture.whenStable();
    expect(pagina.textContent).toContain('Todavía no hay suficientes personas');
    expect(pagina.textContent).toContain('Hay 3 cuentas');
    expect(pagina.querySelector('app-grafico-barras')).toBeNull();
  });

  it('should ask again for the three reports when another period is chosen', async () => {
    const { fixture, http, pagina } = await abrir();
    responder(http);
    await fixture.whenStable();
    const boton = [...pagina.querySelectorAll('button')].find((b) =>
      b.textContent!.includes('3 meses'),
    )!;
    boton.click();
    const pedidos = http.match((p) => p.url.startsWith(api));
    expect(pedidos.map((p) => p.request.params.get('desde'))).toEqual(
      Array(3).fill(mesesHastaIncluido(mesActual(), 3)[0]),
    );
    pedidos.forEach((p, i) => p.flush(pocos[i]));
  });
});

// Sin TestBed: es una función común
describe('porciento', () => {
  it('should write percentages with at most one decimal', () => {
    expect(porciento(33.3)).toBe('33.3 %');
    expect(porciento(21.74)).toBe('21.7 %');
    expect(porciento(100)).toBe('100 %');
    expect(porciento(null)).toBe('—');
  });
});
