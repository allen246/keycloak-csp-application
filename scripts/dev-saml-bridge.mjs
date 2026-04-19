#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { createServer, request as httpRequest } from 'node:http';
import { connect as netConnect } from 'node:net';

const publicPort = Number(process.env.PORT ?? 4200);
const angularPort = Number(process.env.ANGULAR_DEV_PORT ?? 4201);
const angularHost = '127.0.0.1';
const ngBin = process.platform === 'win32' ? 'node_modules/.bin/ng.cmd' : 'node_modules/.bin/ng';
const shouldOpen = process.argv.includes('--open');

const angular = spawn(ngBin, ['serve', '--host', '0.0.0.0', '--port', String(angularPort)], {
  cwd: process.cwd(),
  env: process.env,
  stdio: ['ignore', 'pipe', 'pipe'],
});

angular.stdout.on('data', (chunk) => process.stdout.write(chunk));
angular.stderr.on('data', (chunk) => process.stderr.write(chunk));
angular.on('exit', (code, signal) => {
  if (signal) {
    process.exit(0);
  }

  process.exit(code ?? 1);
});

const server = createServer((req, res) => {
  const requestUrl = new URL(req.url ?? '/', `http://localhost:${publicPort}`);

  if (req.method === 'POST' && requestUrl.pathname === '/saml/acs') {
    handleSamlPost(req, res);
    return;
  }

  proxyToAngular(req, res);
});

server.on('upgrade', (req, socket, head) => {
  const upstream = netConnect(angularPort, angularHost, () => {
    upstream.write(`${req.method} ${req.url} HTTP/${req.httpVersion}\r\n`);

    for (const [key, value] of Object.entries({ ...req.headers, host: `localhost:${angularPort}` })) {
      if (Array.isArray(value)) {
        for (const item of value) {
          upstream.write(`${key}: ${item}\r\n`);
        }
      } else if (value !== undefined) {
        upstream.write(`${key}: ${value}\r\n`);
      }
    }

    upstream.write('\r\n');

    if (head.length) {
      upstream.write(head);
    }

    upstream.pipe(socket);
    socket.pipe(upstream);
  });

  upstream.on('error', () => socket.destroy());
  socket.on('error', () => upstream.destroy());
});

server.listen(publicPort, () => {
  const url = `http://localhost:${publicPort}`;
  console.log(`SAML dev bridge listening on ${url}`);
  console.log(`Angular dev server is proxied from http://localhost:${angularPort}`);

  if (shouldOpen) {
    openBrowser(url);
  }
});

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

function handleSamlPost(req, res) {
  let body = '';

  req.setEncoding('utf8');
  req.on('data', (chunk) => {
    body += chunk;

    if (body.length > 10 * 1024 * 1024) {
      req.destroy();
    }
  });
  req.on('end', () => {
    const posted = new URLSearchParams(body);
    const target = new URL('/saml/acs', `http://localhost:${publicPort}`);

    for (const key of ['SAMLResponse', 'RelayState']) {
      const value = posted.get(key);

      if (value) {
        target.searchParams.set(key, value);
      }
    }

    res.writeHead(303, {
      location: `${target.pathname}${target.search}`,
      'cache-control': 'no-store',
    });
    res.end();
  });
}

function proxyToAngular(req, res) {
  const proxyReq = httpRequest(
    {
      hostname: angularHost,
      port: angularPort,
      path: req.url,
      method: req.method,
      headers: { ...req.headers, host: `localhost:${angularPort}` },
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode ?? 502, proxyRes.headers);
      proxyRes.pipe(res);
    },
  );

  proxyReq.on('error', () => {
    res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Angular dev server is not ready yet.');
  });

  req.pipe(proxyReq);
}

function shutdown() {
  server.close();
  angular.kill('SIGTERM');
}

function openBrowser(url) {
  if (process.platform === 'darwin') {
    spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    return;
  }

  if (process.platform === 'win32') {
    spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    return;
  }

  spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
}
