import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home').then((module) => module.Home),
  },
  {
    path: 'saml/acs',
    loadComponent: () => import('./pages/saml-acs').then((module) => module.SamlAcs),
  },
  {
    path: 'oidc/callback',
    loadComponent: () => import('./pages/oidc-callback').then((module) => module.OidcCallback),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
