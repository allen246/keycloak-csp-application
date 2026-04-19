export interface OidcTokens {
  access_token: string;
  expires_in: number;
  id_token?: string;
  refresh_token?: string;
  scope?: string;
  token_type: string;
}

export interface OidcProfile {
  subject: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  issuer: string;
  audience: string;
  expiresAt: string;
  rawClaims: Record<string, unknown>;
  tokens: OidcTokens;
}

const REALM_URL = 'http://localhost:8080/realms/saml-demo';
const CLIENT_ID = 'angular-oidc';
const REDIRECT_URI = 'http://localhost:4200/oidc/callback';
const STORAGE_KEY = 'angular-oidc-pkce';

interface StoredLogin {
  verifier: string;
  state: string;
}

export async function startOidcLogin(): Promise<void> {
  const verifier = randomString(64);
  const state = randomString(32);
  const challenge = await sha256Base64Url(verifier);

  sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ verifier, state }));

  const url = new URL(`${REALM_URL}/protocol/openid-connect/auth`);
  url.searchParams.set('client_id', CLIENT_ID);
  url.searchParams.set('redirect_uri', REDIRECT_URI);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid profile email');
  url.searchParams.set('state', state);
  url.searchParams.set('code_challenge', challenge);
  url.searchParams.set('code_challenge_method', 'S256');

  window.location.href = url.toString();
}

export async function exchangeOidcCode(code: string, returnedState: string): Promise<OidcProfile> {
  const storedLogin = readStoredLogin();

  if (!storedLogin || storedLogin.state !== returnedState) {
    throw new Error('The OIDC state value does not match this browser session.');
  }

  const body = new URLSearchParams({
    client_id: CLIENT_ID,
    code,
    code_verifier: storedLogin.verifier,
    grant_type: 'authorization_code',
    redirect_uri: REDIRECT_URI,
  });

  const response = await fetch(`${REALM_URL}/protocol/openid-connect/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });

  sessionStorage.removeItem(STORAGE_KEY);

  if (!response.ok) {
    throw new Error(`OIDC token exchange failed with HTTP ${response.status}.`);
  }

  const tokens = (await response.json()) as OidcTokens;
  const claims = decodeJwt(tokens.id_token ?? tokens.access_token);

  return {
    subject: asString(claims['sub']),
    username: asString(claims['preferred_username']),
    email: asString(claims['email']),
    firstName: asString(claims['given_name']),
    lastName: asString(claims['family_name']),
    issuer: asString(claims['iss']),
    audience: Array.isArray(claims['aud']) ? claims['aud'].join(', ') : asString(claims['aud']),
    expiresAt: formatJwtTime(claims['exp']),
    rawClaims: claims,
    tokens,
  };
}

function readStoredLogin(): StoredLogin | null {
  const rawValue = sessionStorage.getItem(STORAGE_KEY);

  if (!rawValue) {
    return null;
  }

  try {
    return JSON.parse(rawValue) as StoredLogin;
  } catch {
    return null;
  }
}

function decodeJwt(token: string): Record<string, unknown> {
  const [, payload] = token.split('.');

  if (!payload) {
    throw new Error('The OIDC token is not a valid JWT.');
  }

  return JSON.parse(new TextDecoder().decode(base64UrlToBytes(payload))) as Record<string, unknown>;
}

function formatJwtTime(value: unknown): string {
  return typeof value === 'number' ? new Date(value * 1000).toISOString() : '';
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function randomString(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes).slice(0, length);
}

async function sha256Base64Url(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return base64UrlEncode(new Uint8Array(hash));
}

function base64UrlEncode(bytes: Uint8Array): string {
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}
