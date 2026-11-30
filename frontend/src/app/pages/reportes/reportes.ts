import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Subscription, forkJoin } from 'rxjs';
import { FilaBarra, GraficoBarras } from '../../components/grafico-barras/grafico-barras';
import {
  GraficoColumnas,
  PuntoColumnas,
  SerieColumnas,
} from '../../components/grafico-columnas/grafico-columnas';
import { GraficoMeses, ResumenMes } from '../../components/grafico-meses/grafico-meses';
import {
  Cumplimiento,
  PasoReporte,
  ReporteFinanzas,
  ReporteSegmentos,
  ReporteUsuarios,
} from '../../models/finanzas.models';
import { mensajeDeError } from '../../services/errores';
import { ReportesService } from '../../services/reportes.service';
import {
  capitalizar,
  mesActual,
  mesCorto,
  mesesHastaIncluido,
  nombreMes,
} from '../../utils/fechas';
import { soles } from '../../utils/formato';

const PRESETS = [3, 6, 12] as const;
const MENOS_DE_5 = 'Menos de 5 personas';
const MENOS_DE_5_CORTO = 'Menos de 5'; // cabe en la columna del valor, también en celular

// "21.7 %" (con un decimal solo si hace falta)
export const porciento = (valor: number | null) =>
  valor === null ? '—' : `${valor.toLocaleString('en-US', { maximumFractionDigits: 1 })} %`;
const personas = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'persona' : 'personas'}`;

// Panel de reportes del negocio (permiso REPORTES_VER: ADMIN y ANALISTA). Solo datos agregados: el backend
// nunca envía una fila por persona y oculta los grupos de menos de 5 personas.
@Component({
  selector: 'app-reportes',
  imports: [GraficoBarras, GraficoColumnas, GraficoMeses],
  templateUrl: './reportes.html',
})
export class Reportes {
  private readonly servicio = inject(ReportesService);

  protected readonly presets = PRESETS;
  protected readonly mesMaximo = mesActual();
  protected readonly desde = signal(mesesHastaIncluido(mesActual(), 6)[0]);
  protected readonly hasta = signal(mesActual());
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly usuarios = signal<ReporteUsuarios | null>(null);
  protected readonly finanzas = signal<ReporteFinanzas | null>(null);
  protected readonly segmentos = signal<ReporteSegmentos | null>(null);

  private peticion?: Subscription;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.peticion?.unsubscribe());
    this.cargar();
  }

  // ---- Filtro del período (aplica a todo lo de abajo) ----

  protected presetActivo(meses: number): boolean {
    return (
      this.hasta() === mesActual() && this.desde() === mesesHastaIncluido(mesActual(), meses)[0]
    );
  }

  protected elegirUltimos(meses: number): void {
    this.hasta.set(mesActual());
    this.desde.set(mesesHastaIncluido(mesActual(), meses)[0]);
    this.cargar();
  }

  protected cambiarDesde(valor: string): void {
    if (!valor) return;
    this.desde.set(valor);
    this.cargar();
  }

  protected cambiarHasta(valor: string): void {
    if (!valor) return;
    this.hasta.set(valor);
    this.cargar();
  }

  private cargar(): void {
    if (this.desde() > this.hasta()) {
      this.error.set('El mes de inicio no puede ser posterior al mes final.');
      return;
    }
    this.error.set(null);
    this.cargando.set(true);
    // Si cambia el filtro antes de que llegue la respuesta anterior, esa se descarta
    this.peticion?.unsubscribe();
    const [desde, hasta] = [this.desde(), this.hasta()];
    this.peticion = forkJoin({
      usuarios: this.servicio.usuarios(desde, hasta),
      finanzas: this.servicio.finanzas(desde, hasta),
      segmentos: this.servicio.segmentos(desde, hasta),
    }).subscribe({
      next: ({ usuarios, finanzas, segmentos }) => {
        this.usuarios.set(usuarios);
        this.finanzas.set(finanzas);
        this.segmentos.set(segmentos);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(mensajeDeError(e));
        this.cargando.set(false);
      },
    });
  }

  // ---- Usuarios ----

  protected readonly seriesUsuarios: SerieColumnas[] = [
    { nombre: 'Cuentas nuevas', color: '#f47230' },
    { nombre: 'Usuarios activos', color: '#257de0' },
  ];

  protected readonly mesesUsuarios = computed<PuntoColumnas[]>(() =>
    (this.usuarios()?.meses ?? []).map((m) => ({
      clave: m.mes,
      etiqueta: mesCorto(m.mes),
      nombre: capitalizar(nombreMes(m.mes)),
      valores: [m.nuevas, m.activas],
    })),
  );

  protected readonly embudo = computed(() => this.filasDePasos(this.usuarios()?.embudo.pasos));
  protected readonly usos = computed(() => this.filasDePasos(this.usuarios()?.usos));

  protected readonly cohortes = computed(() =>
    (this.usuarios()?.cohortes ?? []).map((c) => ({
      ...c,
      nombre: capitalizar(nombreMes(c.mes)),
    })),
  );

  // ---- Dinero ----

  // Solo los meses con al menos 5 personas (los demás no se muestran)
  protected readonly mesesDinero = computed<ResumenMes[]>(() =>
    (this.finanzas()?.meses ?? [])
      .filter((m) => m.ingresos !== null && m.gastos !== null)
      .map((m) => ({
        clave: m.mes,
        etiqueta: mesCorto(m.mes),
        nombre: capitalizar(nombreMes(m.mes)),
        ingresos: m.ingresos ?? 0,
        gastos: m.gastos ?? 0,
        ahorro: 0,
      })),
  );
  protected readonly mesesDineroOcultos = computed(
    () => (this.finanzas()?.meses ?? []).filter((m) => m.ingresos === null).length,
  );

  protected readonly categorias = computed<FilaBarra[]>(() =>
    (this.finanzas()?.categorias ?? []).map((c) => ({
      clave: c.nombre,
      etiqueta: c.nombre,
      valor: c.porcentaje,
      texto: porciento(c.porcentaje),
      detalle: soles(c.total),
      icono: c.otras ? undefined : { nombre: c.icono, color: c.color },
      apagada: c.otras,
    })),
  );

  protected readonly niveles = computed<FilaBarra[]>(() =>
    (this.finanzas()?.nivelesAhorro ?? []).map((n) => ({
      clave: n.nombre,
      etiqueta: n.nombre,
      valor: n.personas,
      texto: n.personas === null ? MENOS_DE_5_CORTO : personas(n.personas),
    })),
  );

  protected readonly dias = computed<FilaBarra[]>(() =>
    (this.finanzas()?.dias ?? []).map((d) => ({
      clave: String(d.dia),
      etiqueta: d.nombre,
      valor: d.porcentaje,
      texto: d.porcentaje === null ? MENOS_DE_5_CORTO : porciento(d.porcentaje),
      detalle: d.total === null ? undefined : soles(d.total),
    })),
  );

  // ---- Perfil de los usuarios ----

  protected readonly dimensiones = computed(() =>
    (this.segmentos()?.dimensiones ?? []).map((d) => ({
      ...d,
      filas: d.segmentos.map<FilaBarra>((s) => ({
        clave: s.nombre,
        etiqueta: s.nombre,
        valor: s.gastoMensualPorPersona,
        texto: soles(s.gastoMensualPorPersona),
        detalle: `${personas(s.personas)} · ${
          s.tasaAhorro === null ? 'sin ingresos' : `ahorran ${porciento(s.tasaAhorro)}`
        }`,
        apagada: s.otros,
      })),
    })),
  );

  protected readonly completitud = computed<FilaBarra[]>(() =>
    (this.segmentos()?.completitud ?? []).map((c) => ({
      clave: c.dato,
      etiqueta: c.dato,
      valor: c.porcentaje,
      texto: porciento(c.porcentaje),
      detalle: personas(c.personas),
    })),
  );

  // ---- Ayudas para la plantilla ----

  protected readonly porciento = porciento;
  protected readonly soles = (monto: number | null) => (monto === null ? '—' : soles(monto));

  protected cumplimientoTexto(c: Cumplimiento | null, nombre: string): string {
    if (!c || c.total === 0) return `Todavía no hay ${nombre}.`;
    if (c.cumplidos === null) return `${MENOS_DE_5} los usan: no se muestra.`;
    return `${c.cumplidos} de ${c.total}`;
  }

  private filasDePasos(pasos: PasoReporte[] | undefined): FilaBarra[] {
    return (pasos ?? []).map((p) => ({
      clave: p.nombre,
      etiqueta: p.nombre,
      valor: p.porcentaje,
      texto: porciento(p.porcentaje),
      detalle: personas(p.personas),
    }));
  }
}
