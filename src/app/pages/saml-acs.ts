import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';

import { decodeSamlResponse, samlLoginUrl, SamlProfile } from '../shared/saml';

interface SamlState {
  profile: SamlProfile | null;
  relayState: string;
  error: string;
}

@Component({
  selector: 'app-saml-acs',
  imports: [RouterLink],
  template: `
    <main class="page">
      <nav>
        <a routerLink="/">Back</a>
        <a [href]="loginUrl">Login again</a>
      </nav>

      @if (state().profile; as profile) {
        <section class="success">
          <p class="eyebrow">SAML assertion received</p>
          <h1>Welcome {{ profile.firstName || profile.username || profile.nameId || 'test user' }}</h1>
          <p>RelayState: {{ state().relayState || 'none' }}</p>
        </section>

        <section class="summary">
          <h2>Decoded profile</h2>
          <dl>
            <div><dt>NameID</dt><dd>{{ profile.nameId || 'not provided' }}</dd></div>
            <div><dt>Username</dt><dd>{{ profile.username || 'not provided' }}</dd></div>
            <div><dt>Email</dt><dd>{{ profile.email || 'not provided' }}</dd></div>
            <div><dt>First name</dt><dd>{{ profile.firstName || 'not provided' }}</dd></div>
            <div><dt>Last name</dt><dd>{{ profile.lastName || 'not provided' }}</dd></div>
            <div><dt>Issuer</dt><dd>{{ profile.issuer || 'not provided' }}</dd></div>
            <div><dt>Issued at</dt><dd>{{ profile.issuedAt || 'not provided' }}</dd></div>
          </dl>
        </section>

        <section class="xml">
          <h2>Raw SAML XML</h2>
          <pre>{{ profile.rawXml }}</pre>
        </section>
      } @else {
        <section class="empty">
          <p class="eyebrow">Assertion consumer service</p>
          <h1>{{ state().error || 'Waiting for a SAMLResponse query parameter.' }}</h1>
          <p>
            Use the login button from the home page. Keycloak will redirect back here after a successful
            login with the seeded test user.
          </p>
          <a class="button" [href]="loginUrl">Login with Keycloak SAML</a>
        </section>
      }
    </main>
  `,
  styleUrl: './saml-acs.scss',
})
export class SamlAcs {
  private readonly route = inject(ActivatedRoute);
  protected readonly loginUrl = samlLoginUrl();
  private readonly params = toSignal(this.route.queryParamMap.pipe(map((params) => params)), {
    initialValue: this.route.snapshot.queryParamMap,
  });

  protected readonly state = computed<SamlState>(() => {
    const samlResponse = this.params().get('SAMLResponse');
    const relayState = this.params().get('RelayState') ?? '';

    if (!samlResponse) {
      return { profile: null, relayState, error: '' };
    }

    try {
      return { profile: decodeSamlResponse(samlResponse), relayState, error: '' };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The SAML response could not be decoded.';
      return { profile: null, relayState, error: message };
    }
  });
}
