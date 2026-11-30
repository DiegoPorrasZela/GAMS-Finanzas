import { TestBed } from '@angular/core/testing';
import { FilaBarra, GraficoBarras } from './grafico-barras';

async function dibujar(filas: FilaBarra[], maximo: number | null = null) {
  await TestBed.configureTestingModule({ imports: [GraficoBarras] }).compileComponents();
  const fixture = TestBed.createComponent(GraficoBarras);
  fixture.componentRef.setInput('filas', filas);
  fixture.componentRef.setInput('maximo', maximo);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

const anchos = (pagina: HTMLElement) =>
  [...pagina.querySelectorAll<HTMLElement>('li [style*="width"]')].map((b) => b.style.width);

describe('GraficoBarras', () => {
  it('should write every value next to its name (no need to hover or tell colors apart)', async () => {
    const pagina = await dibujar([
      { clave: 'a', etiqueta: 'Comida', valor: 33.1, texto: '33.1 %', detalle: 'S/ 19,330.10' },
      { clave: 'b', etiqueta: 'Salud', valor: 5.8, texto: '5.8 %' },
    ]);
    const filas = [...pagina.querySelectorAll('li')].map((li) =>
      [...li.querySelectorAll('p')].map((p) => p.textContent!.trim()),
    );
    expect(filas).toEqual([
      ['Comida', 'S/ 19,330.10', '33.1 %'],
      ['Salud', '5.8 %'],
    ]);
  });

  it('should measure the bars against the given maximum (e.g. 100 %)', async () => {
    const pagina = await dibujar(
      [
        { clave: 'a', etiqueta: 'Metas', valor: 50, texto: '50 %' },
        { clave: 'b', etiqueta: 'Presupuesto', valor: 25, texto: '25 %' },
      ],
      100,
    );
    expect(anchos(pagina)).toEqual(['50%', '25%']);
  });

  it('should let the largest value fill the bar when there is no maximum', async () => {
    const pagina = await dibujar([
      { clave: 'a', etiqueta: 'Sábado', valor: 20, texto: '20 %' },
      { clave: 'b', etiqueta: 'Lunes', valor: 10, texto: '10 %' },
    ]);
    expect(anchos(pagina)).toEqual(['100%', '50%']);
  });

  it('should not draw a bar for a hidden group (less than 5 people), only its text', async () => {
    const pagina = await dibujar([
      { clave: 'a', etiqueta: 'Ahorran 20 % o más', valor: null, texto: 'Menos de 5' },
    ]);
    expect(anchos(pagina)).toEqual([]);
    expect(pagina.textContent).toContain('Menos de 5');
  });
});
