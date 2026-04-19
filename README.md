# Angular 20 Keycloak Login Demo

This project is a local test application for Keycloak normal login and SAML login.
It starts Keycloak, PostgreSQL, and the Angular demo from Docker Compose, imports a
ready-to-use realm, and applies the Keycloak CSP configuration that was tested for
web pages, static assets, admin APIs, OIDC APIs, and SAML endpoints.

## What's Included

- Angular `20.3.x` standalone application
- Keycloak image: `bitnamilegacy/keycloak:26.1.2-debian-12-r0`
- PostgreSQL container for Keycloak storage
- Imported Keycloak realm: `saml-demo`
- OIDC client for normal login: `angular-oidc`
- SAML client for dummy SAML login: `angular-saml`
- Default test user: `testuser`
- Quarkus HTTP filters for Keycloak CSP on pages, APIs, and static resources

## Requirements

Install these before starting:

- Docker Desktop or Docker Engine with Docker Compose
- Node.js `22.x` and npm, if you want to use the npm helper commands

If Node.js is not installed on the host machine, you can still start the full stack
with the direct Docker Compose command shown below.

## Credentials

| Purpose | URL | Username | Password |
| --- | --- | --- | --- |
| Keycloak admin | <http://localhost:8080/admin> | `admin` | `admin123` |
| App normal login | <http://localhost:4200> | `testuser` | `password` |
| App SAML login | <http://localhost:4200> | `testuser` | `password` |

## Quick Start

From the project folder, start everything:

```bash
npm run compose:start
```

The same command without npm is:

```bash
docker compose --profile app up -d
```

First startup can take a few minutes because the Angular container copies the
project into an internal Docker volume, runs `npm install` there, and Keycloak
imports the demo realm. The host machine does not need a `node_modules` folder
for the Docker flow.

Watch the logs:

```bash
npm run compose:logs
```

Open the app:

```text
http://localhost:4200
```

Open Keycloak admin:

```text
http://localhost:8080/admin
```

## Test The Login Flows

### Normal Login

1. Open <http://localhost:4200>.
2. Click **Normal login**.
3. Sign in with `testuser` / `password`.
4. Keycloak redirects back to:

```text
http://localhost:4200/oidc/callback
```

The app exchanges the OIDC authorization code with PKCE and displays the decoded
profile claims.

### SAML Login

1. Open <http://localhost:4200>.
2. Click **SAML login**.
3. Sign in with `testuser` / `password`.
4. Keycloak posts the SAML response back to:

```text
http://localhost:4200/saml/acs
```

The local SAML dev bridge converts the SAML `POST` response into a browser route
that the Angular demo can display. This keeps the project simple for testing.

## Useful URLs

- App: <http://localhost:4200>
- OIDC callback route: <http://localhost:4200/oidc/callback>
- SAML ACS route: <http://localhost:4200/saml/acs>
- Keycloak admin: <http://localhost:8080/admin>
- Keycloak realm: <http://localhost:8080/realms/saml-demo>
- OIDC discovery: <http://localhost:8080/realms/saml-demo/.well-known/openid-configuration>
- SAML login endpoint: <http://localhost:8080/realms/saml-demo/protocol/saml/clients/angular-saml>

## Common Commands

Install local npm packages:

```bash
npm install
```

Build Angular:

```bash
npm run build
```

Clean local generated files:

```bash
npm run clean
```

Remove a local host `node_modules` folder if you created one while running
Angular outside Docker:

```bash
rm -rf node_modules
```

Stop containers but keep database data:

```bash
npm run compose:stop
```

Reset Keycloak data and re-import the realm:

```bash
npm run keycloak:reset
npm run compose:start
```

## Running Angular Locally

Use this option when you want Keycloak and PostgreSQL in Docker, but Angular on
your host machine:

```bash
npm install
npm run keycloak:start
npm start
```

`npm start` runs the local SAML dev bridge on port `4200` and Angular on internal
dev-server port `4201`.

## CSP Configuration

Keycloak CSP is configured in:

```text
keycloak/conf/quarkus.properties
```

Docker Compose mounts that file into the Keycloak container at:

```text
/opt/bitnami/keycloak/conf/quarkus.properties
```

The realm-level `browserSecurityHeaders.contentSecurityPolicy` value is intentionally
blank in the realm import. This avoids duplicate CSP headers. Other realm security
headers remain enabled.

The Quarkus filters are grouped for:

- Keycloak web pages, including admin console, login, OIDC auth, and SAML client pages
- Discovery and realm APIs
- OIDC protocol APIs
- SAML protocol APIs
- Admin APIs
- Static resources under `/resources/...` and `/js/...`

## Troubleshooting

If <http://localhost:8080/admin> does not open, check the Keycloak logs:

```bash
docker compose logs -f keycloak
```

If <http://localhost:4200> does not open, check the Angular container logs:

```bash
docker compose --profile app logs -f angular
```

If the realm import does not appear, reset the Docker volume and start again:

```bash
npm run keycloak:reset
npm run compose:start
```

If port `8080` or `4200` is already used by another process, stop that process or
change the port mapping in `docker-compose.yml`.

## Production Note

This project is intentionally a dummy browser-only login demo. Production SAML
applications should terminate SAML responses on a backend service, validate
signatures, create an application session, and then redirect the browser to the
frontend.
