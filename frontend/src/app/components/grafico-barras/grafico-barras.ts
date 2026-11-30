import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconoCategoria } from '../icono-categoria/icono-categoria';

export interface FilaBarra {
  clave: string;
  etiqueta: string;
  // Largo de la barra. null = dato oculto (grupo de menos de 5 personas): no se dibuja barra
  valor: number | null;
  texto: string; // el valor escrito a la derecha ("33.1 %")
  detalle?: string; // texto chico debajo del nombre ("S/ 19,330.10")
  icono?: { nombre: string; color: string };
  apagada?: boolean; // en gris (ej. "Otros grupos"): no compite con los grupos de verdad
}

// Lista de barras horizontales: nombre, barra y valor en cada fila (el valor siempre está escrito, así no hace
// falta pasar el mouse ni distinguir colores). En celular la barra baja debajo del nombre.
// Un solo color (azul) para todas las barras: lo que se compara es el largo, no el color.
@Component({
  selector: 'app-grafico-barras',
  imports: [IconoCategoria],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="space-y-3" [attr.aria-label]="descripcion()">
      @for (fila of filas(); track fila.clave) {
        <li
          class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_6rem]"
        >
          <div class="flex min-w-0 items-center gap-2">
            @if (fila.icono; as icono) {
              <app-icono-categoria [icono]="icono.nombre" [color]="icono.color" tamano="chico" />
            }
            <div class="min-w-0">
              <p class="text-sm text-gray-700">{{ fila.etiqueta }}</p>
              @if (fila.detalle) {
                <p class="text-xs text-gray-500 tabular-nums">{{ fila.detalle }}</p>
              }
            </div>
          </div>
          <p
            class="text-right text-sm tabular-nums sm:order-last"
            [class.font-semibold]="fila.valor !== null"
            [class.text-gray-900]="fila.valor !== null"
            [class.text-gray-500]="fila.valor === null"
          >
            {{ fila.texto }}
          </p>
          <div
            class="col-span-2 h-2.5 rounded-full bg-[#257de0]/10 sm:col-span-1"
            aria-hidden="true"
          >
            @if (fila.valor !== null && fila.valor > 0) {
              <div
                class="h-full rounded-full"
                [style.background-color]="fila.apagada ? '#9ca3af' : '#257de0'"
                [style.width.%]="ancho(fila.valor)"
              ></div>
            }
          </div>
        </li>
      }
    </ul>
  `,
})
export class GraficoBarras {
  readonly filas = input.required<FilaBarra[]>();
  // El 100 % de la barra. Sin él, la fila más grande llena la barra
  readonly maximo = input<number | null>(null);
  readonly descripcion = input<string>('');

  private readonly tope = computed(
    () => this.maximo() ?? Math.max(0, ...this.filas().map((f) => f.valor ?? 0)),
  );

  protected ancho(valor: number): number {
    const tope = this.tope();
    // Un valor muy chico igual se ve (al menos 1 %), pero nunca pasa del 100 %
    return tope <= 0 ? 0 : Math.min(100, Math.max(1, (valor * 100) / tope));
  }
}
