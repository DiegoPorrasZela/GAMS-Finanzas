import { Routes } from '@angular/router';
import { autenticadoGuard, invitadoGuard, permisoGuard } from './guards/auth.guards';

// Las finanzas personales: solo los roles con ese permiso (el ANALISTA no lo tiene)
const finanzas = [autenticadoGuard, permisoGuard('FINANZAS_PROPIAS')];

// Carga diferida (lazy loading): cada página se descarga recién cuando se visita.
// Así la primera carga es más liviana, sobre todo en el celular.
export const routes: Routes = [
  // Solo sin sesión
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
    canActivate: [invitadoGuard],
    title: 'Iniciar sesión | GAMS Finanzas',
  },
  {
    path: 'registro',
    loadComponent: () => import('./pages/registro/registro').then((m) => m.Registro),
    canActivate: [invitadoGuard],
    title: 'Crear cuenta | GAMS Finanzas',
  },

  // Requieren sesión
  {
    path: '',
    loadComponent: () => import('./pages/inicio/inicio').then((m) => m.Inicio),
    canActivate: finanzas,
    title: 'Inicio | GAMS Finanzas',
  },
  {
    path: 'movimientos',
    loadComponent: () => import('./pages/movimientos/movimientos').then((m) => m.Movimientos),
    canActivate: finanzas,
    title: 'Movimientos | GAMS Finanzas',
  },
  {
    path: 'metas',
    loadComponent: () => import('./pages/metas/metas').then((m) => m.Metas),
    canActivate: finanzas,
    title: 'Metas de ahorro | GAMS Finanzas',
  },

  // Según los permisos del rol
  {
    path: 'admin',
    loadComponent: () => import('./pages/admin/admin').then((m) => m.Admin),
    canActivate: [
      autenticadoGuard,
      permisoGuard('CATEGORIAS_GESTIONAR', 'USUARIOS_GESTIONAR', 'ROLES_GESTIONAR'),
    ],
    title: 'Administración | GAMS Finanzas',
  },
  {
    path: 'perfil',
    loadComponent: () => import('./pages/perfil/perfil').then((m) => m.Perfil),
    canActivate: [autenticadoGuard, permisoGuard('PERFIL_PROPIO')],
    title: 'Mi perfil | GAMS Finanzas',
  },
  {
    path: 'reportes',
    loadComponent: () => import('./pages/reportes/reportes').then((m) => m.Reportes),
    canActivate: [autenticadoGuard, permisoGuard('REPORTES_VER')],
    title: 'Reportes | GAMS Finanzas',
  },

  // Públicas
  {
    path: 'tipo-cambio',
    loadComponent: () => import('./pages/tipo-cambio/tipo-cambio').then((m) => m.TipoCambio),
    title: 'Tipo de Cambio | GAMS Finanzas',
  },
  {
    path: 'acerca',
    loadComponent: () => import('./pages/acerca/acerca').then((m) => m.Acerca),
    title: 'Acerca | GAMS Finanzas',
  },
  { path: '**', redirectTo: '' },
];
