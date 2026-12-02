/**
 * Development server of the quotation app: the API (OpenSilk core + this module) and the web page drawn by the
 * core's web-shell. Development only: listens on 127.0.0.1, needs DEV=1, signs in with per-run synthetic
 * API keys shown in a role switcher. A production install signs people in with the core's login / SSO.
 *
 *   DEV=1 DATABASE_URL=postgres://… node src/server.ts        → http://127.0.0.1:4310 (PORT to change)
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

if (process.env.DEV !== '1') { console.error('Development server: set DEV=1 (it signs in with synthetic keys, never use it in production).'); process.exit(2); }
const { buildApp } = await import('./app.ts');

export async function startServer({ port = Number(process.env.PORT ?? 4310), tenantCode = process.env.TENANT ?? 'demo', log = console.log } = {}) {
  const here = dirname(fileURLToPath(import.meta.url));
  const web = join(here, '..', 'web');
  const req = createRequire(import.meta.url);
  const shellDir = dirname(req.resolve('@bizcity/web-shell/action-client'));
  const reactUmd = join(dirname(req.resolve('react/package.json')), 'umd', 'react.development.js');
  const domUmd = join(dirname(req.resolve('react-dom/package.json')), 'umd', 'react-dom.development.js');
  const { app, tenant } = await buildApp({ tenantCode, log: (m) => log(`migration: ${m}`) });
  const users = [tenant.sales, tenant.manager].map((u) => ({ name: u.name, role: u.role, key: u.key }));
  const files: Record<string, [string, string]> = {
    '/': [join(web, 'index.html'), 'text/html; charset=utf-8'],
    '/app.mjs': [join(web, 'app.mjs'), 'text/javascript'],
    '/lines.mjs': [join(web, 'lines.mjs'), 'text/javascript'],
    '/app.css': [join(web, 'app.css'), 'text/css'],
    '/vendor/react.js': [reactUmd, 'text/javascript'],
    '/vendor/react-dom.js': [domUmd, 'text/javascript'],
    '/vendor/react.mjs': [join(web, 'vendor', 'react.mjs'), 'text/javascript'],
    '/vendor/jsx-runtime.mjs': [join(web, 'vendor', 'jsx-runtime.mjs'), 'text/javascript'],
    '/vendor/react-dom-client.mjs': [join(web, 'vendor', 'react-dom-client.mjs'), 'text/javascript'],
  };
  for (const [url, [file, type]] of Object.entries(files)) {
    app.get(url, { config: { public: true } } as any, async (_req, reply) => {
      let body = readFileSync(file, 'utf8');
      if (url === '/') body = body.replace('"__DEV_USERS__"', JSON.stringify(users).replace(/</g, '\\u003c'));
      return reply.type(type).header('cache-control', 'no-store').send(body);
    });
  }
  // web-shell modules: a fixed name pattern, read from the installed package only
  app.get('/web-shell/:file', { config: { public: true } } as any, async (req: any, reply) => {
    const f = String(req.params.file);
    const p = join(shellDir, f);
    if (!/^[a-z][a-z-]*\.js$/.test(f) || !existsSync(p)) return reply.code(404).send('');
    return reply.type('text/javascript').header('cache-control', 'no-store').send(readFileSync(p, 'utf8'));
  });
  await app.listen({ host: '127.0.0.1', port });
  const bound = (app.server.address() as { port: number }).port;
  log(`quotation app on http://127.0.0.1:${bound}  (synthetic users: ${users.map((u) => u.name).join(', ')})`);
  return { app, port: bound, tenant };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await startServer();
