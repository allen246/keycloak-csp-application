import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { startOidcLogin } from '../shared/oidc';
import { samlLoginUrl } from '../shared/saml';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <main class="page">
      <section class="hero">
        <p class="eyebrow">Angular 20 + Keycloak</p>
        <h1>Test normal login and SAML login from one seeded realm.</h1>
        <p class="lede">
          Start the Docker stack, choose a login method, and sign in with the default test user.
        </p>

        <div class="actions">
          <button class="button primary" type="button" (click)="normalLogin()">Normal login</button>
          <a class="button secondary" [href]="samlLoginUrl">SAML login</a>
          <a class="button secondary" routerLink="/oidc/callback">Open OIDC callback</a>
          <a class="button secondary" routerLink="/saml/acs">Open ACS page</a>
        </div>
      </section>

      <section class="details" aria-label="Test credentials">
        <article>
          <h2>Application user</h2>
          <dl>
            <div>
              <dt>Username</dt>
              <dd>testuser</dd>
            </div>
            <div>
              <dt>Password</dt>
              <dd>password</dd>
            </div>
            <div>
              <dt>Realm</dt>
              <dd>saml-demo</dd>
            </div>
            <div>
              <dt>Normal client</dt>
              <dd>angular-oidc</dd>
            </div>
            <div>
              <dt>SAML client</dt>
              <dd>angular-saml</dd>
            </div>
          </dl>
        </article>

        <article>
          <h2>Admin console</h2>
          <dl>
            <div>
              <dt>URL</dt>
              <dd><a href="http://localhost:8080/admin" target="_blank" rel="noreferrer">localhost:8080/admin</a></dd>
            </div>
            <div>
              <dt>Username</dt>
              <dd>admin</dd>
            </div>
            <div>
              <dt>Password</dt>
              <dd>admin123</dd>
            </div>
          </dl>
        </article>
      </section>
    </main>
  `,
  styleUrl: './home.scss',
})
export class Home {
  protected readonly samlLoginUrl = samlLoginUrl();

  protected normalLogin(): void {
    void startOidcLogin();
  }
}
