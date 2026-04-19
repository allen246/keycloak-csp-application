import { Component, inject, signal } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ActivatedRoute } from '@angular/router';

import { exchangeOidcCode, OidcProfile, startOidcLogin } from '../shared/oidc';

@Component({
  selector: 'app-oidc-callback',
  imports: [JsonPipe, RouterLink],
  template: `
    <main class="page">
      <nav>
        <a routerLink="/">Back</a>
        <button type="button" (click)="loginAgain()">Login again</button>
      </nav>

      @if (profile(); as profile) {
        <section class="success">
          <p class="eyebrow">Normal login complete</p>
          <h1>Welcome {{ profile.firstName || profile.username || 'test user' }}</h1>
          <p>OIDC Authorization Code + PKCE finished successfully.</p>
        </section>

        <section class="summary">
          <h2>Decoded OIDC profile</h2>
          <dl>
            <div><dt>Subject</dt><dd>{{ profile.subject || 'not provided' }}</dd></div>
            <div><dt>Username</dt><dd>{{ profile.username || 'not provided' }}</dd></div>
            <div><dt>Email</dt><dd>{{ profile.email || 'not provided' }}</dd></div>
            <div><dt>First name</dt><dd>{{ profile.firstName || 'not provided' }}</dd></div>
            <div><dt>Last name</dt><dd>{{ profile.lastName || 'not provided' }}</dd></div>
            <div><dt>Issuer</dt><dd>{{ profile.issuer || 'not provided' }}</dd></div>
            <div><dt>Audience</dt><dd>{{ profile.audience || 'not provided' }}</dd></div>
            <div><dt>Expires at</dt><dd>{{ profile.expiresAt || 'not provided' }}</dd></div>
          </dl>
        </section>

        <section class="xml">
          <h2>Raw OIDC claims</h2>
          <pre>{{ profile.rawClaims | json }}</pre>
        </section>
      } @else {
        <section class="empty">
          <p class="eyebrow">OIDC callback</p>
          <h1>{{ error() || 'Completing normal login...' }}</h1>
          <p>Use the normal login button from the home page to start a fresh PKCE flow.</p>
          <button class="button" type="button" (click)="loginAgain()">Normal login</button>
        </section>
      }
    </main>
  `,
  styleUrl: './oidc-callback.scss',
})
export class OidcCallback {
  private readonly route = inject(ActivatedRoute);
  protected readonly profile = signal<OidcProfile | null>(null);
  protected readonly error = signal('');

  constructor() {
    void this.completeLogin();
  }

  protected loginAgain(): void {
    void startOidcLogin();
  }

  private async completeLogin(): Promise<void> {
    const code = this.route.snapshot.queryParamMap.get('code');
    const state = this.route.snapshot.queryParamMap.get('state');
    const keycloakError = this.route.snapshot.queryParamMap.get('error_description');

    if (keycloakError) {
      this.error.set(keycloakError);
      return;
    }

    if (!code || !state) {
      this.error.set('No OIDC authorization code was found on this callback URL.');
      return;
    }

    try {
      this.profile.set(await exchangeOidcCode(code, state));
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Normal login could not be completed.');
    }
  }
}
