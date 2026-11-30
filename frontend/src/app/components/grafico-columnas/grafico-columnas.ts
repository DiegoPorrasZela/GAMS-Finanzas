import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export interface SerieColumnas {
  nombre: string;
  color: string; // color de la columna (validado para daltonismo junto con las otras series)
}

export interface PuntoColumnas {
  clave: string;
  etiqueta: string; // debajo de la columna ("nov")
  nombre: string; // en el detalle y la tabla ("Noviembre de 2026")
  valores: number[]; // uno por serie, en el mismo orden
}

// Paso "redondo" para las marcas del eje: 1, 2, 2.5 o 5 × 10ⁿ (como en el gráfico de Inicio)
function pasoRedondo(aproximado: number): number {
  const potencia = 10 ** Math.floor(Math.log10(aproximado));
  const base = aproximado / potencia;
  const redondo = base <= 1 ? 1 : base <= 2 ? 2 : base <= 2.5 ? 2.5 : base <= 5 ? 5 : 10;
  return redondo * potencia;
}

// Columnas agrupadas por mes, de 1 a 3 series con un solo eje (ej. cuentas nuevas y usuarios activos).
// Tiene leyenda, el detalle de cada mes al pasar el mouse o con el teclado, y los mismos datos en una tabla.
@Component({
  selector: 'app-grafico-columnas',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './grafico-columnas.html',
})
export class GraficoColumnas {
  readonly series = input.required<SerieColumnas[]>();
  readonly puntos = input.required<PuntoColumnas[]>();
  readonly descripcion = input<string>('');
  readonly unidad = input<string>(''); // se agrega al valor en el detalle ("personas")

  private readonly escala = computed(() => {
    const maximo = Math.max(0, ...this.puntos().flatMap((p) => p.valores));
    if (maximo === 0) return { tope: 1, marcas: [{ valor: 0, posicion: 0 }] };
    // Con números enteros chicos (personas), el paso nunca es menor que 1
    const paso = Math.max(1, pasoRedondo(maximo / 4));
    const tope = Math.ceil(maximo / paso) * paso;
    const marcas = [];
    for (let valor = 0; valor <= tope + paso / 2; valor += paso) {
      marcas.push({ valor, posicion: (valor * 100) / tope });
    }
    return { tope, marcas };
  });

  protected readonly marcas = computed(() => this.escala().marcas);

  protected altura(valor: number): number {
    return (valor * 100) / this.escala().tope;
  }

  protected numero(valor: number): string {
    return valor.toLocaleString('en-US');
  }

  // Lo que lee el lector de pantalla al llegar a un mes
  protected descripcionDe(punto: PuntoColumnas): string {
    const partes = this.series().map(
      (serie, i) => `${serie.nombre}: ${this.numero(punto.valores[i])}`,
    );
    return `${punto.nombre}. ${partes.join(', ')}`;
  }
}
