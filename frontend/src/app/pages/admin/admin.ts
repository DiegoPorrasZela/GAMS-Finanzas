import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Icono } from '../../components/icono/icono';
import { IconoCategoria } from '../../components/icono-categoria/icono-categoria';
import {
  COLORES,
  COLORES_DE_CATEGORIA,
  ColorCategoria,
  ICONOS_DE_CATEGORIA,
} from '../../components/icono-categoria/apariencia';
import {
  Categoria,
  EstadoRegistro,
  NOMBRE_PERMISO,
  Pagina,
  PERMISOS_FIJOS_DEL_ADMIN,
  PermisoInfo,
  Rol,
  RolConPermisos,
  TipoMovimiento,
  UsuarioAdmin,
  esCategoriaDelSistema,
} from '../../models/finanzas.models';
import { AuthService } from '../../services/auth.service';
import { CategoriasService } from '../../services/categorias.service';
import { DialogoService } from '../../services/dialogo.service';
import { mensajeDeError } from '../../services/errores';
import { RolesService } from '../../services/roles.service';
import { ToastService } from '../../services/toast.service';
import { UsuariosService } from '../../services/usuarios.service';

// Panel de administración. Cada sección aparece solo si el rol tiene su permiso:
// categorías (CATEGORIAS_GESTIONAR), cuentas (USUARIOS_GESTIONAR) y roles y permisos (ROLES_GESTIONAR)
@Component({
  imports: [ReactiveFormsModule, DatePipe, Icono, IconoCategoria],
  selector: 'app-admin',
  templateUrl: './admin.html',
})
export class Admin {
  private readonly categoriasService = inject(CategoriasService);
  private readonly usuariosService = inject(UsuariosService);
  private readonly rolesService = inject(RolesService);
  private readonly auth = inject(AuthService);

  protected readonly gestionaCategorias = this.auth.tiene('CATEGORIAS_GESTIONAR');
  protected readonly gestionaUsuarios = this.auth.tiene('USUARIOS_GESTIONAR');
  protected readonly gestionaRoles = this.auth.tiene('ROLES_GESTIONAR');
  private readonly dialogo = inject(DialogoService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly idActual = computed(() => this.auth.usuario()?.id);
  private readonly toast = inject(ToastService);

  // ---- Categorías ----
  protected readonly grupos = computed(() => {
    const categorias = this.categoriasService.categorias();
    return [
      { titulo: 'Ingresos', lista: categorias.filter((c) => c.tipo === 'ingreso') },
      { titulo: 'Gastos', lista: categorias.filter((c) => c.tipo === 'gasto') },
    ];
  });
  // Saldo inicial, Ahorro y Retiro de ahorros son del sistema: el backend no deja editarlas ni eliminarlas
  protected readonly esDelSistema = (categoria: Categoria) => esCategoriaDelSistema(categoria);
  protected readonly editando = signal<Categoria | null>(null);
  protected readonly enviado = signal(false);
  protected readonly guardando = signal(false);

  protected readonly formulario = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(50)]],
    tipo: this.fb.control<TipoMovimiento>('gasto'),
    icono: ['etiqueta'],
    color: this.fb.control<ColorCategoria>('gris'),
  });

  // Opciones de apariencia y vista previa de la categoría mientras se llena el formulario
  protected readonly iconos = ICONOS_DE_CATEGORIA;
  protected readonly colores = COLORES.map((clave) => ({ clave, ...COLORES_DE_CATEGORIA[clave] }));
  protected readonly vistaPrevia = toSignal(this.formulario.valueChanges, {
    initialValue: this.formulario.getRawValue(),
  });

  // ---- Usuarios (por páginas: la búsqueda y los filtros los hace el backend) ----
  private readonly TAMANO_PAGINA = 10;
  protected readonly paginaUsuarios = signal<Pagina<UsuarioAdmin> | null>(null);
  protected readonly usuarios = computed(() => this.paginaUsuarios()?.contenido ?? []);
  protected readonly estadoUsuarios = signal<'cargando' | 'listo' | 'error'>('cargando');
  protected readonly textoBusqueda = signal('');
  protected readonly filtroRol = signal<Rol | ''>('');
  protected readonly filtroEstado = signal<EstadoRegistro | ''>('');
  // "Mostrando 11–20 de 40"
  protected readonly rangoUsuarios = computed(() => {
    const p = this.paginaUsuarios();
    if (!p || p.total === 0) return null;
    const desde = p.pagina * p.tamano + 1;
    return { desde, hasta: desde + p.contenido.length - 1, total: p.total };
  });
  private numeroPagina = 0;
  private esperaBusqueda?: ReturnType<typeof setTimeout>;
  private pedidoUsuarios?: Subscription;

  // ---- Roles y permisos ----
  protected readonly roles = signal<RolConPermisos[]>([]);
  protected readonly permisos = signal<PermisoInfo[]>([]);
  protected readonly guardandoRol = signal<number | null>(null);
  protected readonly NOMBRE_PERMISO = NOMBRE_PERMISO;

  constructor() {
    // Solo se pide lo que su rol puede ver (lo demás respondería 403)
    if (this.gestionaCategorias) this.categoriasService.cargar();
    if (this.gestionaUsuarios) this.cargarUsuarios(0);
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.esperaBusqueda);
      this.pedidoUsuarios?.unsubscribe();
    });
    if (this.gestionaUsuarios || this.gestionaRoles) {
      this.rolesService.listar().subscribe({
        next: (roles) => this.roles.set(roles),
        error: (e) => this.mostrar(mensajeDeError(e), true),
      });
    }
    if (this.gestionaRoles) {
      this.rolesService.listarPermisos().subscribe({
        next: (permisos) => this.permisos.set(permisos),
        error: (e) => this.mostrar(mensajeDeError(e), true),
      });
    }
  }

  protected tieneErrorNombre(): boolean {
    const control = this.formulario.controls.nombre;
    return control.invalid && (control.touched || this.enviado());
  }

  protected guardarCategoria(): void {
    this.enviado.set(true);
    if (this.formulario.invalid || this.guardando()) return;

    const { nombre, tipo, icono, color } = this.formulario.getRawValue();
    const datos = { nombre: nombre.trim(), tipo, icono, color };
    const editando = this.editando();
    const peticion = editando
      ? this.categoriasService.actualizar(editando.id, datos)
      : this.categoriasService.crear(datos);

    this.guardando.set(true);
    peticion.subscribe({
      next: (categoria) => {
        this.mostrar(`Categoría "${categoria.nombre}" ${editando ? 'actualizada' : 'creada'}.`);
        this.guardando.set(false);
        this.cancelarEdicion();
      },
      error: (e) => {
        this.mostrar(mensajeDeError(e), true);
        this.guardando.set(false);
      },
    });
  }

  protected editarCategoria(categoria: Categoria): void {
    this.editando.set(categoria);
    this.formulario.setValue({
      nombre: categoria.nombre,
      tipo: categoria.tipo,
      icono: categoria.icono,
      color: categoria.color as ColorCategoria,
    });
    document.getElementById('nombre-categoria')?.focus();
  }

  protected cancelarEdicion(): void {
    this.editando.set(null);
    this.formulario.reset({
      nombre: '',
      tipo: this.formulario.controls.tipo.value,
      icono: 'etiqueta',
      color: 'gris',
    });
    this.enviado.set(false);
  }

  // Una categoría con movimientos no se puede borrar, pero sí desactivar
  protected alternarEstado(categoria: Categoria): void {
    const activar = categoria.estado === 'INACTIVO';
    this.categoriasService.cambiarEstado(categoria.id, activar).subscribe({
      next: () =>
        this.mostrar(
          activar
            ? `Categoría "${categoria.nombre}" activada: vuelve a aparecer al registrar movimientos.`
            : `Categoría "${categoria.nombre}" desactivada: ya no aparece para movimientos nuevos.`,
        ),
      error: (e) => this.mostrar(mensajeDeError(e), true),
    });
  }

  protected async eliminarCategoria(categoria: Categoria): Promise<void> {
    const confirmado = await this.dialogo.confirmar({
      tono: 'peligro',
      titulo: `¿Eliminar la categoría "${categoria.nombre}"?`,
      mensaje: `Categoría de ${categoria.tipo === 'ingreso' ? 'ingresos' : 'gastos'}.`,
      detalle: 'Solo se puede eliminar si ningún usuario la usa en sus movimientos.',
      confirmar: 'Eliminar categoría',
    });
    if (!confirmado) return;

    this.categoriasService.eliminar(categoria.id).subscribe({
      next: () => {
        this.mostrar(`Categoría "${categoria.nombre}" eliminada.`);
        if (this.editando()?.id === categoria.id) this.cancelarEdicion();
      },
      error: (e) => this.mostrar(mensajeDeError(e), true),
    });
  }

  // Desactivar en vez de eliminar: no puede entrar, pero su cuenta y sus datos se conservan
  protected async alternarEstadoUsuario(usuario: UsuarioAdmin): Promise<void> {
    const desactivar = usuario.estado === 'ACTIVO';
    if (
      desactivar &&
      !(await this.dialogo.confirmar({
        tono: 'aviso',
        titulo: `¿Desactivar la cuenta de ${usuario.nombre}?`,
        mensaje: `${usuario.nombreUsuario ?? usuario.email} no podrá iniciar sesión, y si tiene una sesión abierta se cerrará.`,
        detalle: 'Sus datos se conservan: puedes reactivarla cuando quieras.',
        confirmar: 'Desactivar cuenta',
      }))
    ) {
      return;
    }
    this.usuariosService.cambiarEstado(usuario.id, desactivar ? 'INACTIVO' : 'ACTIVO').subscribe({
      next: (actualizado) => {
        this.reemplazarUsuario(actualizado);
        this.mostrar(
          desactivar
            ? `Cuenta de ${usuario.nombre} desactivada.`
            : `Cuenta de ${usuario.nombre} reactivada: ya puede iniciar sesión.`,
        );
      },
      error: (e) => this.mostrar(mensajeDeError(e), true),
    });
  }

  protected desbloquearUsuario(usuario: UsuarioAdmin): void {
    this.usuariosService.desbloquear(usuario.id).subscribe({
      next: (actualizado) => {
        this.reemplazarUsuario(actualizado);
        this.mostrar(
          `Cuenta de ${usuario.nombre} desbloqueada: ya puede intentar entrar de nuevo.`,
        );
      },
      error: (e) => this.mostrar(mensajeDeError(e), true),
    });
  }

  // ---- Cambiar el rol de una cuenta ----
  protected async cambiarRol(usuario: UsuarioAdmin, evento: Event): Promise<void> {
    const select = evento.target as HTMLSelectElement;
    const nuevo = select.value as Rol;
    const rol = this.roles().find((r) => r.nombre === nuevo);
    const confirmado = await this.dialogo.confirmar({
      tono: 'info',
      titulo: `¿Cambiar el rol de ${usuario.nombre} a ${nuevo}?`,
      mensaje: rol?.descripcion ?? '',
      detalle:
        'Si tiene una sesión abierta, se cerrará para que entre con los permisos del nuevo rol.',
      confirmar: 'Cambiar rol',
    });
    if (!confirmado) {
      select.value = usuario.rol; // vuelve a mostrar el rol que tenía
      return;
    }
    this.usuariosService.cambiarRol(usuario.id, nuevo).subscribe({
      next: (actualizado) => {
        this.reemplazarUsuario(actualizado);
        this.mostrar(`${usuario.nombre} ahora tiene el rol ${nuevo}.`);
      },
      error: (e) => {
        select.value = usuario.rol;
        this.mostrar(mensajeDeError(e), true);
      },
    });
  }

  // ---- Matriz de roles y permisos ----
  protected tienePermiso(rol: RolConPermisos, permiso: PermisoInfo): boolean {
    return rol.permisos.includes(permiso.nombre);
  }

  // El backend no deja quitarle al ADMIN la gestión de cuentas ni de roles
  protected esFijo(rol: RolConPermisos, permiso: PermisoInfo): boolean {
    return rol.nombre === 'ADMIN' && PERMISOS_FIJOS_DEL_ADMIN.includes(permiso.nombre);
  }

  protected alternarPermiso(rol: RolConPermisos, permiso: PermisoInfo, evento: Event): void {
    const casilla = evento.target as HTMLInputElement;
    const nuevos = casilla.checked
      ? [...rol.permisos, permiso.nombre]
      : rol.permisos.filter((p) => p !== permiso.nombre);
    this.guardandoRol.set(rol.id);
    this.rolesService.cambiarPermisos(rol.id, nuevos).subscribe({
      next: (actualizado) => {
        this.guardandoRol.set(null);
        this.roles.update((lista) => lista.map((r) => (r.id === actualizado.id ? actualizado : r)));
        this.mostrar(
          `${rol.nombre} ${casilla.checked ? 'ahora puede' : 'ya no puede'}: ${NOMBRE_PERMISO[permiso.nombre].toLowerCase()}. ` +
            'Se aplica cuando esos usuarios vuelvan a iniciar sesión.',
        );
      },
      error: (e) => {
        this.guardandoRol.set(null);
        casilla.checked = !casilla.checked;
        this.mostrar(mensajeDeError(e), true);
      },
    });
  }

  // ---- Búsqueda, filtros y páginas de la lista de cuentas ----

  // Espera a que termine de escribir (300 ms) para no pedir una página por cada letra
  protected buscarUsuarios(texto: string): void {
    this.textoBusqueda.set(texto);
    clearTimeout(this.esperaBusqueda);
    this.esperaBusqueda = setTimeout(() => this.cargarUsuarios(0), 300);
  }

  protected filtrarPorRol(rol: string): void {
    this.filtroRol.set(rol as Rol | '');
    this.cargarUsuarios(0);
  }

  protected filtrarPorEstado(estado: string): void {
    this.filtroEstado.set(estado as EstadoRegistro | '');
    this.cargarUsuarios(0);
  }

  protected irAPaginaDeUsuarios(numero: number): void {
    this.cargarUsuarios(numero);
  }

  private cargarUsuarios(numero = this.numeroPagina): void {
    this.numeroPagina = numero;
    this.estadoUsuarios.set('cargando');
    // Si se pide otra página antes de que llegue la anterior, la anterior se descarta
    this.pedidoUsuarios?.unsubscribe();
    this.pedidoUsuarios = this.usuariosService
      .buscar({
        texto: this.textoBusqueda(),
        rol: this.filtroRol(),
        estado: this.filtroEstado(),
        pagina: numero,
        tamano: this.TAMANO_PAGINA,
      })
      .subscribe({
        next: (pagina) => {
          this.paginaUsuarios.set(pagina);
          this.estadoUsuarios.set('listo');
        },
        error: (e) => {
          this.estadoUsuarios.set('error');
          this.mostrar(mensajeDeError(e), true);
        },
      });
  }

  private reemplazarUsuario(actualizado: UsuarioAdmin): void {
    this.paginaUsuarios.update(
      (p) =>
        p && {
          ...p,
          contenido: p.contenido.map((u) => (u.id === actualizado.id ? actualizado : u)),
        },
    );
  }

  protected async eliminarUsuario(usuario: UsuarioAdmin): Promise<void> {
    const confirmado = await this.dialogo.confirmar({
      tono: 'peligro',
      titulo: `¿Eliminar definitivamente la cuenta de ${usuario.nombre}?`,
      mensaje: usuario.email,
      detalle:
        'Se borrarán para siempre sus movimientos, presupuestos, metas y ahorros. Si solo quieres que no pueda entrar, mejor desactívala.',
      confirmar: 'Eliminar definitivamente',
    });
    if (!confirmado) return;

    this.usuariosService.eliminar(usuario.id).subscribe({
      next: () => {
        // Se vuelve a pedir la página (entra la siguiente cuenta); si era la última de su página, la anterior
        const quedaVacia = this.usuarios().length === 1 && this.numeroPagina > 0;
        this.cargarUsuarios(quedaVacia ? this.numeroPagina - 1 : this.numeroPagina);
        this.mostrar(`Cuenta de ${usuario.nombre} eliminada.`);
      },
      error: (e) => this.mostrar(mensajeDeError(e), true),
    });
  }

  // Éxito y errores de las acciones se muestran como notificaciones flotantes
  private mostrar(texto: string, error = false): void {
    if (error) this.toast.error(texto);
    else this.toast.exito(texto);
  }
}
