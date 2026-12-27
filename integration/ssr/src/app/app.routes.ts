import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    children: [
      { path: 'bootstrap', loadChildren: () => import('./ui/bootstrap.config').then((m) => m.appRoutes) },
      { path: 'lazy', loadChildren: () => import('./ui/lazy.config').then((m) => m.appRoutes) },
      { path: 'material', loadChildren: () => import('./ui/material.config').then((m) => m.appRoutes) },
      { path: 'optimus-ui', loadChildren: () => import('./ui/optimus-ui.config').then((m) => m.appRoutes) },
      { path: 'primeng', loadChildren: () => import('./ui/primeng.config').then((m) => m.appRoutes) },
      { path: 'kendo', loadChildren: () => import('./ui/kendo.config').then((m) => m.appRoutes) },
      { path: 'ionic', loadChildren: () => import('./ui/ionic.config').then((m) => m.appRoutes) },
      {
        path: 'antd',
        loadChildren: () => import('./ui/antd.config').then((m) => m.appRoutes),
      },
    ],
  },
];
