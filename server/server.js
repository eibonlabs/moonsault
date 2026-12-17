/**
 * @module server/server
 * @description The development server (`npm run start`, or
 * `npm run start:nobuild` to serve `src/` without a build), and production
 * server (`npm run start:prod` / `node server/server.js --prod`). In
 * development, it serves the site, runs each app's backend services
 * (`api/services.js`), and hosts moonsault create on its own origin
 * (`CREATE_PORT`), separate from the site's (`PORT`), so apps on the site
 * cannot call `/create/api/*`. In production (`--prod`), it serves `public/`
 * and backend services without moonsault create, the wiki, or the API explorer.
 * Settings come from environment variables or `.env.local` / `.env`
 * (`HOST`, `PORT`, `CREATE_PORT`, `CSP`); see the Development Server and Security wiki page.
 */
const fs = require('fs');
const path = require('path');
// settings from .env.local / .env (see .env.example), before anything reads them
require('./env').loadEnv();
const { createApp, serveStatic } = require('./http-app');
const apiDocs = require('./api-docs');
const { isServerOnlyPath, isServerOnlyRequest } = require('./service-source');
const appsIndex = require('./apps-index');
const { createAppServices } = require('./app-services');

// Set the PORT environment variable to use a different port.
const port = Number(process.env.PORT) || 8080;
// moonsault create runs on its own port/origin so apps on PORT cannot call /create/api/*
const createPort = Number(process.env.CREATE_PORT) || (port === 8080 ? 8081 : port + 2);

// The development server (and the moonsault create tool it hosts, which can
// write files into src/) only listens on this machine by default. Set the HOST
// environment variable (e.g. HOST=0.0.0.0) to expose it to your network.
const host = process.env.HOST || '127.0.0.1';

// `node server/server.js --src` (npm run start:nobuild) serves src/ directly,
// without a build. `--prod` (npm run start:prod) serves public/ and backend
// services without moonsault create, the wiki, or the API explorer.
const prod = process.argv.includes('--prod');
const source = !prod && process.argv.includes('--src') ? 'src' : 'public';

const serveAppFrom = path.resolve(source);
// backend services run straight from the source; they aren't copied to public/
const appsDirectory = path.resolve('src', 'apps');
const serveDocsFrom = path.resolve('docs');
const serveCreateFrom = path.resolve('create');

// Set the CSP environment variable to send a Content-Security-Policy header,
// to check that your app works under your site's policy. CSP=strict is short
// for "default-src 'self'". The create tool is left out: it's a development
// tool that uses inline scripts and styles.
const csp = process.env.CSP === 'strict' ? "default-src 'self'" : process.env.CSP;

/**
 * Extracts the lowercase hostname from a Host header (handles IPv6 brackets).
 *
 * @param {string} header
 * @returns {string}
 */
const hostNameFrom = (header) => {
  const value = String(header || '').trim().toLowerCase();
  if (value.startsWith('[')) {
    const end = value.indexOf(']');
    return end === -1 ? '' : value.slice(1, end);
  }
  return value.split(':')[0];
};

/**
 * Decodes and normalizes a request path for prefix checks so URL-encoded
 * characters (`%61`) or repeated slashes (`//`) cannot bypass guards.
 *
 * @param {string} requestPath
 * @returns {string|null} Normalized path, or null on malformed encoding.
 */
const canonicalPath = (requestPath) => {
  try {
    return path.posix.normalize(decodeURIComponent(requestPath).replace(/\\+/g, '/'));
  } catch {
    return null;
  }
};

/**
 * Builds the origin URL for another port on the same host the client used.
 *
 * @param {object} req
 * @param {number} targetPort
 * @returns {string}
 */
const originForPort = (req, targetPort) => {
  const reqHost = hostNameFrom(req.headers.host) || host;
  const formatted = reqHost.includes(':') ? `[${reqHost}]` : reqHost;
  return `http://${formatted}:${targetPort}`;
};

const allowedHosts = new Set(['localhost', '127.0.0.1', '::1', host.toLowerCase()]);
const openBind = host === '0.0.0.0' || host === '::';

/**
 * Applies shared Host/Origin checks, request logging, CSP, and server-only
 * path blocking to a server instance.
 *
 * @param {object} targetApp
 */
const applySecurityMiddleware = (targetApp) => {
  targetApp.use((req, res, next) => {
    const reqHost = hostNameFrom(req.headers.host);
    if (!openBind && (!reqHost || !allowedHosts.has(reqHost))) {
      res.status(403).type('txt').send('Forbidden');
      return;
    }
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const fetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
      if (fetchSite === 'cross-site') {
        res.status(403).type('txt').send('Forbidden');
        return;
      }
      const origin = req.headers.origin;
      if (origin) {
        let originHost;
        try {
          originHost = new URL(origin).host.toLowerCase();
        } catch {
          originHost = '';
        }
        if (!originHost || originHost !== String(req.headers.host || '').toLowerCase()) {
          res.status(403).type('txt').send('Forbidden');
          return;
        }
      }
    }
    next();
  });

  targetApp.use('/', (req, res, next) => {
    console.log(req.url);
    next();
  });

  if (csp) {
    targetApp.use((req, res, next) => {
      const clean = canonicalPath(req.path);
      if (!clean || !/^\/create(?:\/|$)/i.test(clean)) {
        res.set('Content-Security-Policy', csp);
      }
      next();
    });
  }

  targetApp.use((req, res, next) => {
    if (isServerOnlyRequest(req.path)) {
      res.sendStatus(403);
    } else {
      next();
    }
  });
};

// the apps' backend services: started now, and stopped, started, and added
// while the server runs (server/app-services.js).
const services = createAppServices({ appsDirectory });
services.startAll().catch(console.error);

// ---- 1. Site server (PORT) ----
const app = createApp();
applySecurityMiddleware(app);
app.use(services.handle);
if (!prod) {
  apiDocs.start(app, { appsDirectory });
}
appsIndex.start(app, serveAppFrom);
app.use(serveStatic(serveAppFrom, { allow: (rel) => !isServerOnlyPath(rel) }));
if (!prod) {
  app.get('/docs/', (req, res) => res.redirect(301, '/wiki/#api/Home'));
  app.use(serveStatic(serveDocsFrom));
}
// Redirect /create on the site port to moonsault create's own origin; /create/api/* is never hosted here
/**
 * Extracts the query string (including `?`) from a request URL, if present.
 *
 * @param {object} req - Incoming HTTP request.
 * @returns {string} The query string or an empty string.
 */
const queryOf = (req) => {
  const q = req.url.indexOf('?');
  return q === -1 ? '' : req.url.slice(q);
};

/**
 * Redirects requests for moonsault create on the site port to `CREATE_PORT`.
 *
 * @param {object} req - Incoming HTTP request.
 * @param {object} res - Outgoing HTTP response.
 */
const redirectToCreate = (req, res) => res.redirect(302, `${originForPort(req, createPort)}/create/${queryOf(req)}`);
if (!prod) {
  app.get('/create', redirectToCreate);
  app.get('/create/', redirectToCreate);
  app.get('/create/index.html', redirectToCreate);
}
app.use(services.explain);

// ---- 2. moonsault create server (CREATE_PORT, isolated origin) ----
let createServerApp = null;
if (!prod) {
  createServerApp = createApp();
  applySecurityMiddleware(createServerApp);
  createServerApp.use(services.handle);
  createServerApp.get('/create/api/site', (req, res) => res.json({ origin: originForPort(req, port), port }));
  const createServices = require(path.join(serveCreateFrom, 'create', 'api', 'services.js'));
  createServices.start(createServerApp, { services });
  const serveCreateStatic = serveStatic(serveCreateFrom, {
    allow: (rel) => {
      const normalized = rel.split(path.sep).join('/').toLowerCase();
      return normalized.startsWith('create/') && !normalized.startsWith('create/api/');
    },
  });
  createServerApp.use((req, res, next) => {
    const clean = canonicalPath(req.path);
    if (clean && /^\/create(?:\/|$)/i.test(clean) && !/^\/create\/api(?:\/|$)/i.test(clean)) {
      return serveCreateStatic(req, res, next);
    }
    next();
  });
  // Redirect site navigation links from the create origin back to the site port
  createServerApp.get('/', (req, res) => res.redirect(302, `${originForPort(req, port)}/`));
  createServerApp.get('/apps/apps.json', (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.type('json').send(appsIndex.renderAppsJson(path.join(serveAppFrom, 'apps')));
  });
  createServerApp.get('/apps', (req, res) => res.redirect(302, `${originForPort(req, port)}/apps/`));
  createServerApp.get('/apps/', (req, res) => res.redirect(302, `${originForPort(req, port)}/apps/`));
  createServerApp.get('/wiki', (req, res) => res.redirect(302, `${originForPort(req, port)}/wiki/`));
  createServerApp.get('/wiki/', (req, res) => res.redirect(302, `${originForPort(req, port)}/wiki/`));
  createServerApp.get('/api/docs', (req, res) => res.redirect(302, `${originForPort(req, port)}/api/docs/`));
  createServerApp.get('/api/docs/', (req, res) => res.redirect(302, `${originForPort(req, port)}/api/docs/`));
  // Static files for previews and accessibility checks
  createServerApp.use(serveStatic(serveAppFrom, { allow: (rel) => !isServerOnlyPath(rel) }));
  createServerApp.use(services.explain);
}

/**
 * Starts listening on a port and exits with a helpful message on EADDRINUSE.
 *
 * @param {object} targetApp
 * @param {number} listenPort
 * @param {Function} [onListening]
 * @returns {object} The HTTP server.
 */
const listenOn = (targetApp, listenPort, onListening) => {
  const srv = targetApp.listen(listenPort, host, onListening);
  srv.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      const envName = listenPort === createPort ? 'CREATE_PORT' : 'PORT';
      console.error(`\nPort ${listenPort} on ${host} is already in use. Stop the other server, or start this one on another port (e.g. ${envName}=${listenPort + 1} npm run start).\n`);
      process.exit(1);
    }
    throw err;
  });
  return srv;
};

if (createServerApp) {
  listenOn(createServerApp, createPort);
}
listenOn(app, port, () => {
  console.log('');
  if (!prod && (!fs.existsSync(appsDirectory) || !fs.readdirSync(appsDirectory, { withFileTypes: true }).some((entry) => entry.isDirectory()))) {
    console.log(`You haven't created an app yet!\n\nGo to http://${host}:${createPort}/create/ or run 'node create' from the command line to create an app.\n`);
  }
  console.log('Serving files from:');
  console.log(serveAppFrom + (source === 'src' ? ' (no build)' : ''));
  console.log(`Listening on http://${host}:${port}`);
  if (csp) {
    console.log(`Content-Security-Policy: ${csp}`);
  }
  console.log(`Apps: http://${host}:${port}/apps/`);
  if (prod) {
    console.log('Production mode: moonsault create, the wiki, and the API explorer are disabled.');
  } else {
    console.log(`Create apps: http://${host}:${createPort}/create/`);
    console.log(`Wiki: http://${host}:${port}/wiki/`);
    console.log(`API explorer: http://${host}:${port}/api/docs/`);
  }
});

// let the services finish what they're doing (like saving a file) before exiting;
// a second Ctrl+C doesn't wait. (With npm run start, one Ctrl+C arrives twice:
// from the terminal, and from server/dev.js.)
let exitingSince = 0;
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    if (exitingSince) {
      if (Date.now() - exitingSince > 500) {
        process.exit(1);
      }
      return;
    }
    exitingSince = Date.now();
    services.stopAll().finally(() => process.exit(0));
  });
}
