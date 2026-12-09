import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'publicaciones' },
  {
    path: 'publicaciones',
    title: 'Publicaciones · Collectiverse',
    loadComponent: () => import('./pages/publicaciones/publicaciones').then(m => m.PublicacionesPage),
  },
  {
    path: 'cuenta',
    title: 'Mi cuenta · Collectiverse',
    loadComponent: () => import('./pages/cuenta/cuenta').then(m => m.CuentaPage),
  },
  {
    path: 'publicar',
    title: 'Publicar · Collectiverse',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/publicar/publicar').then(m => m.PublicarPage),
  },
  {
    path: 'carrito',
    title: 'Mi carrito · Collectiverse',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/carrito/carrito').then(m => m.CarritoPage),
  },
  {
    path: 'publicaciones/:id/editar',
    title: 'Editar publicación · Collectiverse',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/editar/editar').then(m => m.EditarPage),
  },

  // ===== Panel de administración (solo ROLE_ADMIN) =====
  {
    path: 'admin',
    canActivate: [adminGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'moderacion' },
      {
        path: 'moderacion',
        title: 'Moderación · Admin Collectiverse',
        loadComponent: () => import('./pages/admin/moderacion/moderacion').then(m => m.ModeracionPage),
      },
      {
        path: 'usuarios',
        title: 'Usuarios · Admin Collectiverse',
        loadComponent: () => import('./pages/admin/usuarios/usuarios').then(m => m.UsuariosPage),
      },
    ],
  },

  { path: '**', redirectTo: 'publicaciones' },
];