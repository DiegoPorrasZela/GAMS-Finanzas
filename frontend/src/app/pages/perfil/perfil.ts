import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Opcion, Perfil as DatosDelPerfil } from '../../models/finanzas.models';
import { DialogoService } from '../../services/dialogo.service';
import { mensajeDeError } from '../../services/errores';
import { PerfilService } from '../../services/perfil.service';
import { PrivacidadService } from '../../services/privacidad.service';
import { ToastService } from '../../services/toast.service';
import { hoy } from '../../utils/fechas';

// Las contraseñas nuevas tienen que coincidir
const coinciden = (grupo: { value: { nueva?: string; confirmar?: string } }) =>
  grupo.value.nueva === grupo.value.confirmar ? null : { noCoinciden: true };

// "Mi perfil": datos personales (opcionales salvo los nombres), nombre de usuario, contraseña y privacidad
@Component({
  imports: [ReactiveFormsModule, RouterLink, DatePipe],
  selector: 'app-perfil',
  templateUrl: './perfil.html',
})
export class Perfil {
  private readonly servicio = inject(PerfilService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly privacidad = inject(PrivacidadService);
  private readonly dialogo = inject(DialogoService);
  private readonly router = inject(Router);

  protected readonly hoy = hoy();
  protected readonly perfil = signal<DatosDelPerfil | null>(null);
  protected readonly error = signal<string | null>(null);

  // Listas
  protected readonly sexos = signal<Opcion[]>([]);
  protected readonly estadosCiviles = signal<Opcion[]>([]);
  protected readonly departamentos = signal<Opcion[]>([]);
  protected readonly provincias = signal<Opcion[]>([]);
  protected readonly distritos = signal<Opcion[]>([]);

  // ---- Datos personales ----
  protected readonly guardandoDatos = signal(false);
  protected readonly datos = this.fb.group({
    nombres: ['', [Validators.required, Validators.maxLength(80)]],
    apellidos: ['', Validators.maxLength(80)],
    sexoId: this.fb.control<number | null>(null),
    estadoCivilId: this.fb.control<number | null>(null),
    fechaNacimiento: [''],
    departamentoId: this.fb.control<number | null>(null),
    provinciaId: this.fb.control<number | null>(null),
    distritoId: this.fb.control<number | null>(null),
  });

  // ---- Cuenta ----
  protected readonly guardandoUsuario = signal(false);
  protected readonly cuenta = this.fb.group({
    nombreUsuario: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9._]{3,50}$/)]],
  });

  protected readonly guardandoPassword = signal(false);
  protected readonly password = this.fb.group(
    {
      actual: ['', Validators.required],
      nueva: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(72)]],
      confirmar: ['', Validators.required],
    },
    { validators: coinciden },
  );

  // ---- Privacidad ----
  protected readonly descargando = signal(false);
  protected readonly confirmandoEliminacion = signal(false); // muestra el campo de la contraseña
  protected readonly eliminando = signal(false);
  protected readonly eliminacion = this.fb.group({ password: ['', Validators.required] });

  constructor() {
    // Hasta que llegue el perfil, los formularios no se pueden usar (si no, lo que elija se borraría al llegar)
    this.datos.disable();
    this.cuenta.disable();
    this.servicio.sexos().subscribe((lista) => this.sexos.set(lista));
    this.servicio.estadosCiviles().subscribe((lista) => this.estadosCiviles.set(lista));
    this.servicio.departamentos().subscribe((lista) => this.departamentos.set(lista));
    this.servicio.obtener().subscribe({
      next: (perfil) => this.mostrar(perfil),
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }

  // ---- Ubicación en cascada: departamento → provincia → distrito ----
  protected alElegirDepartamento(): void {
    const id = this.datos.controls.departamentoId.value;
    this.datos.patchValue({ provinciaId: null, distritoId: null });
    this.habilitarUbicacion();
    this.provincias.set([]);
    this.distritos.set([]);
    if (id !== null) this.servicio.provincias(id).subscribe((lista) => this.provincias.set(lista));
  }

  protected alElegirProvincia(): void {
    const id = this.datos.controls.provinciaId.value;
    this.datos.patchValue({ distritoId: null });
    this.habilitarUbicacion();
    this.distritos.set([]);
    if (id !== null) this.servicio.distritos(id).subscribe((lista) => this.distritos.set(lista));
  }

  protected guardarDatos(): void {
    this.datos.markAllAsTouched();
    if (this.datos.invalid || this.guardandoDatos()) return;
    const valor = this.datos.getRawValue();
    this.guardandoDatos.set(true);
    this.servicio
      .actualizar({
        nombres: valor.nombres.trim(),
        apellidos: valor.apellidos.trim() || null,
        sexoId: valor.sexoId,
        estadoCivilId: valor.estadoCivilId,
        distritoId: valor.distritoId,
        fechaNacimiento: valor.fechaNacimiento || null,
      })
      .subscribe({
        next: (perfil) => {
          this.guardandoDatos.set(false);
          this.perfil.set(perfil);
          this.toast.exito('Tus datos se guardaron.');
        },
        error: (e) => {
          this.guardandoDatos.set(false);
          this.toast.error(mensajeDeError(e));
        },
      });
  }

  protected guardarUsuario(): void {
    this.cuenta.markAllAsTouched();
    if (this.cuenta.invalid || this.guardandoUsuario()) return;
    const nombreUsuario = this.cuenta.getRawValue().nombreUsuario.trim().toLowerCase();
    this.guardandoUsuario.set(true);
    this.servicio.cambiarNombreUsuario(nombreUsuario).subscribe({
      next: (sesion) => {
        this.guardandoUsuario.set(false);
        this.cuenta.reset({ nombreUsuario: sesion.usuario.nombreUsuario ?? nombreUsuario });
        this.toast.exito(
          `Tu usuario ahora es "${sesion.usuario.nombreUsuario}". Úsalo para iniciar sesión.`,
        );
      },
      error: (e) => {
        this.guardandoUsuario.set(false);
        this.toast.error(mensajeDeError(e));
      },
    });
  }

  protected guardarPassword(): void {
    this.password.markAllAsTouched();
    if (this.password.invalid || this.guardandoPassword()) return;
    const { actual, nueva } = this.password.getRawValue();
    this.guardandoPassword.set(true);
    this.servicio.cambiarPassword(actual, nueva).subscribe({
      next: () => {
        this.guardandoPassword.set(false);
        this.password.reset();
        this.toast.exito(
          'Contraseña cambiada. Por seguridad, cerramos tus sesiones abiertas en otros equipos.',
        );
      },
      error: (e) => {
        this.guardandoPassword.set(false);
        this.toast.error(mensajeDeError(e));
      },
    });
  }

  protected descargarMisDatos(): void {
    if (this.descargando()) return;
    this.descargando.set(true);
    this.privacidad.descargarMisDatos().subscribe({
      next: () => {
        this.descargando.set(false);
        this.toast.exito('Se descargó el archivo con todos tus datos.');
      },
      error: (e) => {
        this.descargando.set(false);
        this.toast.error(mensajeDeError(e));
      },
    });
  }

  protected empezarEliminacion(): void {
    this.eliminacion.reset();
    this.confirmandoEliminacion.set(true);
  }

  protected cancelarEliminacion(): void {
    this.confirmandoEliminacion.set(false);
    this.eliminacion.reset();
  }

  // Se pide la contraseña y, además, una última confirmación: no se puede deshacer
  protected async eliminarCuenta(): Promise<void> {
    this.eliminacion.markAllAsTouched();
    if (this.eliminacion.invalid || this.eliminando()) return;
    const confirmado = await this.dialogo.confirmar({
      tono: 'peligro',
      titulo: '¿Eliminar tu cuenta para siempre?',
      mensaje:
        'Se borrarán tu cuenta y todos tus datos: movimientos, metas, presupuestos y perfil.',
      detalle: 'No se puede deshacer. Si quieres guardar una copia, primero descarga tus datos.',
      confirmar: 'Eliminar mi cuenta',
    });
    if (!confirmado) return;
    this.eliminando.set(true);
    this.privacidad.eliminarCuenta(this.eliminacion.getRawValue().password).subscribe({
      next: () => {
        this.toast.exito('Tu cuenta y todos tus datos se eliminaron.');
        this.router.navigate(['/login']);
      },
      error: (e) => {
        this.eliminando.set(false);
        this.toast.error(mensajeDeError(e));
      },
    });
  }

  protected tieneError(
    grupo: 'datos' | 'cuenta' | 'password' | 'eliminacion',
    campo: string,
  ): boolean {
    const formulario: AbstractControl = this[grupo];
    const control = formulario.get(campo);
    return !!control && control.invalid && control.touched;
  }

  protected noCoinciden(): boolean {
    return this.password.hasError('noCoinciden') && this.password.controls.confirmar.touched;
  }

  // La provincia se elige después del departamento, y el distrito después de la provincia
  private habilitarUbicacion(): void {
    const { departamentoId, provinciaId, distritoId } = this.datos.controls;
    if (departamentoId.value === null) provinciaId.disable();
    else provinciaId.enable();
    if (provinciaId.value === null) distritoId.disable();
    else distritoId.enable();
  }

  private mostrar(perfil: DatosDelPerfil): void {
    this.perfil.set(perfil);
    this.datos.enable();
    this.cuenta.enable();
    this.datos.reset({
      nombres: perfil.nombres,
      apellidos: perfil.apellidos ?? '',
      sexoId: perfil.sexo?.id ?? null,
      estadoCivilId: perfil.estadoCivil?.id ?? null,
      fechaNacimiento: perfil.fechaNacimiento ?? '',
      departamentoId: perfil.departamento?.id ?? null,
      provinciaId: perfil.provincia?.id ?? null,
      distritoId: perfil.distrito?.id ?? null,
    });
    this.cuenta.reset({ nombreUsuario: perfil.nombreUsuario });
    this.habilitarUbicacion();
    // Si ya tiene ubicación, se cargan sus listas para que los selectores muestren lo elegido
    if (perfil.departamento) {
      this.servicio
        .provincias(perfil.departamento.id)
        .subscribe((lista) => this.provincias.set(lista));
    }
    if (perfil.provincia) {
      this.servicio.distritos(perfil.provincia.id).subscribe((lista) => this.distritos.set(lista));
    }
  }
}
