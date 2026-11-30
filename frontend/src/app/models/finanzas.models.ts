// Tipos que usa toda la aplicación. El backend envía el tipo en mayúsculas (INGRESO/GASTO);
// los servicios lo convierten a minúsculas para usarlo en las pantallas.

export type TipoMovimiento = 'ingreso' | 'gasto';

// Categorías del sistema (el backend no deja editarlas ni eliminarlas)
export const CATEGORIA_SALDO_INICIAL = 'Saldo inicial'; // dinero con el que empieza (una sola vez)
export const CATEGORIA_AHORRO = 'Ahorro'; // sale del saldo hacia los ahorros
export const CATEGORIA_RETIRO = 'Retiro de ahorros'; // vuelve de los ahorros al saldo

type ConCategoria = { categoria?: string; nombre?: string; tipo: TipoMovimiento };
const nombreDe = (item: ConCategoria) => item.categoria ?? item.nombre;

export const esSaldoInicial = (item: ConCategoria) =>
  item.tipo === 'ingreso' && nombreDe(item) === CATEGORIA_SALDO_INICIAL;
export const esAhorro = (item: ConCategoria) =>
  item.tipo === 'gasto' && nombreDe(item) === CATEGORIA_AHORRO;
export const esRetiro = (item: ConCategoria) =>
  item.tipo === 'ingreso' && nombreDe(item) === CATEGORIA_RETIRO;
export const esCategoriaDelSistema = (item: ConCategoria) =>
  esSaldoInicial(item) || esAhorro(item) || esRetiro(item);

// Qué es realmente un movimiento: el ahorro sale del saldo pero NO es un gasto,
// y el saldo inicial o un retiro de ahorros entran al saldo pero NO son ingresos ganados
export type Clase = 'ingreso' | 'gasto' | 'ahorro' | 'retiro' | 'saldoInicial';
export function clasificar(item: ConCategoria): Clase {
  if (esAhorro(item)) return 'ahorro';
  if (esRetiro(item)) return 'retiro';
  if (esSaldoInicial(item)) return 'saldoInicial';
  return item.tipo;
}

// QUINCENAL = el 15 y el último día de cada mes
export type Frecuencia = 'DIARIA' | 'SEMANAL' | 'QUINCENAL' | 'MENSUAL';

// En la frecuencia mensual, el día 31 significa "el último día del mes" (28, 29, 30 o 31)
export const ULTIMO_DIA = 31;

// Monedas en que se puede registrar un pago. El monto siempre se guarda en soles;
// si se pagó en dólares o euros, también se guarda el monto original.
export type Moneda = 'PEN' | 'USD' | 'EUR';
export type MonedaExtranjera = Exclude<Moneda, 'PEN'>;
export const SIMBOLO_MONEDA: Record<Moneda, string> = { PEN: 'S/', USD: 'US$', EUR: '€' };

export interface Movimiento {
  id: number;
  descripcion: string;
  monto: number; // en soles
  fecha: string; // AAAA-MM-DD
  tipo: TipoMovimiento;
  categoriaId: number;
  categoria: string; // nombre de la categoría
  automatico: boolean; // lo registró un movimiento automático (ej. el sueldo)
  monedaOriginal: MonedaExtranjera | null; // null si se pagó en soles
  montoOriginal: number | null;
}

// Ingreso, gasto o ahorro que se registra solo cada día, semana o mes
export interface Recurrente {
  id: number;
  descripcion: string;
  monto: number;
  tipo: TipoMovimiento;
  categoriaId: number;
  categoria: string;
  frecuencia: Frecuencia;
  dia: number; // día del mes (frecuencia mensual)
  proximoCargo: string; // próxima fecha en que se registrará
  activo: boolean;
}

// Lo que se envía al crear o editar (el tipo lo define la categoría)
export interface DatosMovimiento {
  descripcion: string;
  monto: number; // en soles
  fecha: string;
  categoriaId: number;
  monedaOriginal?: MonedaExtranjera;
  montoOriginal?: number;
}

// Una categoría INACTIVA ya no se ofrece para movimientos nuevos, pero los que ya la usan la conservan
export type EstadoRegistro = 'ACTIVO' | 'INACTIVO';

// Una página de resultados que arma el backend (pagina empieza en 0)
export interface Pagina<T> {
  contenido: T[];
  pagina: number;
  tamano: number;
  total: number;
  totalPaginas: number;
}

// Filtros de la lista de cuentas del administrador ('' = sin filtrar)
export interface FiltroUsuarios {
  texto: string;
  rol: Rol | '';
  estado: EstadoRegistro | '';
  pagina: number;
  tamano: number;
}

export interface Categoria {
  id: number;
  nombre: string;
  tipo: TipoMovimiento;
  icono: string; // clave del ícono (ej. "comida")
  color: string; // clave del color (ej. "naranja")
  estado: EstadoRegistro;
}

export interface DatosCategoria {
  nombre: string;
  tipo: TipoMovimiento;
  icono: string;
  color: string;
}

// Plan de un mes: cuánto se quiere gastar como máximo y cuánto ahorrar
export interface PresupuestoMensual {
  anio: number;
  mes: number; // 1 a 12
  limiteGasto: number;
  ahorroObjetivo: number;
}

export interface Aporte {
  id: number;
  monto: number;
  fecha: string;
}

// Meta de ahorro con su avance (calculado por el backend a partir de los aportes)
export interface MetaAhorro {
  id: number;
  nombre: string;
  montoObjetivo: number;
  fechaLimite: string | null;
  ahorrado: number;
  faltante: number;
  porcentaje: number;
  aportes: Aporte[];
}

export interface DatosMeta {
  nombre: string;
  montoObjetivo: number;
  fechaLimite: string | null;
}

export type Rol = 'ADMIN' | 'USUARIO' | 'ANALISTA';

// Lo que permite hacer un rol (tablas permiso y rol_permiso del backend)
export type Permiso =
  | 'FINANZAS_PROPIAS'
  | 'PERFIL_PROPIO'
  | 'CATEGORIAS_GESTIONAR'
  | 'USUARIOS_GESTIONAR'
  | 'ROLES_GESTIONAR'
  | 'REPORTES_VER';

// Nombre corto de cada permiso para las pantallas (el backend envía además una descripción)
export const NOMBRE_PERMISO: Record<Permiso, string> = {
  FINANZAS_PROPIAS: 'Sus finanzas',
  PERFIL_PROPIO: 'Su perfil',
  CATEGORIAS_GESTIONAR: 'Gestionar categorías',
  USUARIOS_GESTIONAR: 'Gestionar cuentas',
  ROLES_GESTIONAR: 'Gestionar roles y permisos',
  REPORTES_VER: 'Ver reportes',
};

// Permisos que el backend no deja quitarle al ADMIN (nadie podría volver a administrar la app)
export const PERMISOS_FIJOS_DEL_ADMIN: readonly Permiso[] = [
  'USUARIOS_GESTIONAR',
  'ROLES_GESTIONAR',
];

// Una opción de una lista (sexo, estado civil, departamento, provincia, distrito)
export interface Opcion {
  id: number;
  nombre: string;
}

// "Mi perfil": la cuenta y los datos personales (solo los nombres son obligatorios)
export interface Perfil {
  nombreUsuario: string;
  email: string;
  rol: Rol;
  nombres: string;
  apellidos: string | null;
  sexo: Opcion | null;
  estadoCivil: Opcion | null;
  departamento: Opcion | null;
  provincia: Opcion | null;
  distrito: Opcion | null;
  fechaNacimiento: string | null; // AAAA-MM-DD
  // Privacidad
  versionPolitica: string | null; // versión de la política que aceptó
  fechaAceptacionPolitica: string | null; // cuándo la aceptó (ISO)
  motivoNoEliminable: string | null; // null = puede eliminar su cuenta; si no, por qué
  cuentaDemo: boolean; // la demo es compartida: su usuario y contraseña no se pueden cambiar
}

export interface DatosPerfil {
  nombres: string;
  apellidos: string | null;
  sexoId: number | null;
  estadoCivilId: number | null;
  distritoId: number | null;
  fechaNacimiento: string | null;
}

export interface RolConPermisos {
  id: number;
  nombre: Rol;
  descripcion: string | null;
  estado: EstadoRegistro;
  permisos: Permiso[];
}

export interface PermisoInfo {
  id: number;
  nombre: Permiso;
  descripcion: string;
  estado: EstadoRegistro;
}

export interface Usuario {
  id: number;
  nombre: string;
  // Con él se inicia sesión. Puede faltar en una sesión guardada por la versión anterior de la app
  nombreUsuario?: string | null;
  email: string;
  rol: Rol;
  // Los permisos de su rol: deciden qué pantallas se muestran (la seguridad real la aplica el backend)
  permisos?: Permiso[];
  // false: todavía no acepta la política de privacidad vigente (se le pide antes de seguir).
  // Falta en una sesión guardada por la versión anterior de la app
  politicaAceptada?: boolean;
}

// Usuario tal como lo ve el administrador: con el estado de su cuenta y su actividad
export interface UsuarioAdmin extends Usuario {
  estado: EstadoRegistro;
  bloqueado: boolean; // bloqueada ahora mismo por contraseñas equivocadas
  bloqueadoHasta: string | null; // fecha y hora ISO en que se libera sola
  intentosFallidos: number;
  ultimoAcceso: string | null; // último inicio de sesión (ISO); null si nunca entró
  fechaAceptacionPolitica: string | null; // cuándo aceptó la política de privacidad (ISO)
  fechaCreacion: string; // ISO
}

// ---- Reportes del negocio (solo datos agregados; null = grupo de menos de 5 personas) ----

interface PeriodoDeReporte {
  desde: string; // AAAA-MM
  hasta: string; // AAAA-MM
  minimoPersonas: number;
  suficientes: boolean; // false: hay menos de 5 personas y no se calcula nada más
}

export interface ReporteUsuarios extends PeriodoDeReporte {
  cuentas: number;
  nuevas: number;
  activas: number;
  porcentajeActivas: number | null;
  meses: { mes: string; nuevas: number; activas: number }[];
  embudo: { base: number; suficiente: boolean; pasos: PasoReporte[] };
  usos: PasoReporte[];
  // retencion[0..2]: % que volvió 1, 2 y 3 meses después (null si ese mes todavía no llega)
  cohortes: { mes: string; cuentas: number; retencion: (number | null)[] }[];
  cohortesOcultas: number;
}

export interface PasoReporte {
  nombre: string;
  personas: number;
  porcentaje: number | null;
}

export interface Cumplimiento {
  total: number;
  cumplidos: number | null;
  porcentaje: number | null;
  avancePromedio: number | null;
}

export interface ReporteFinanzas extends PeriodoDeReporte {
  personas: number;
  ingresos: number | null;
  gastos: number | null;
  tasaAhorro: number | null;
  gastoMensualPorPersona: number | null;
  movimientos: number;
  meses: { mes: string; ingresos: number | null; gastos: number | null }[];
  categorias: {
    nombre: string;
    icono: string;
    color: string;
    total: number;
    porcentaje: number | null;
    otras: boolean;
  }[];
  nivelesAhorro: { nombre: string; personas: number | null }[];
  presupuestos: Cumplimiento | null;
  metas: Cumplimiento | null;
  dias: { dia: number; nombre: string; total: number | null; porcentaje: number | null }[];
  otraMoneda: {
    personas: number;
    movimientos: number | null;
    porcentaje: number | null;
    soles: number | null;
  } | null;
}

export interface Segmento {
  nombre: string;
  personas: number;
  gastoMensualPorPersona: number;
  tasaAhorro: number | null;
  otros: boolean;
}

export interface ReporteSegmentos extends PeriodoDeReporte {
  personas: number;
  dimensiones: { clave: string; nombre: string; segmentos: Segmento[] }[];
  completitud: { dato: string; personas: number; porcentaje: number | null }[];
}
