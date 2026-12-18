/**
 * @module server/http-app
 * @description moonsault's small web server, built on Node.js's `http`
 * module, so the development server needs no packages.
 *
 * Apps' backend services get the `app` object in `start(app, appName)` and
 * register routes on it:
 *
 *     app.get(`/apps/${appName}/api/items/:id`, (request, response) => {
 *         response.send({ id: request.params.id });
 *     });
 *
 * **app**
 * - `app.get(path, handler)`, `app.post`, `app.put`, `app.patch`, `app.delete`:
 *   handle a method and path. `:name` in the path matches one segment, which is
 *   available as `request.params.name`. A trailing `/` is optional, and paths
 *   aren't case-sensitive. `get` also answers `HEAD`.
 * - `app.use([pathPrefix], handler)`: runs for every request (under the
 *   prefix, if given). Call `next()` to continue to the next handler.
 * - Handlers are `(request, response, next)`, and can be `async`. An error
 *   (thrown, rejected, or passed to `next(error)`) sends a 500 response.
 *
 * **request** (Node.js's `http.IncomingMessage`, plus)
 * - `request.path`: the URL path, e.g. `/apps/Todo/api/todos/3`.
 * - `request.params`: the `:name` parts of the route, decoded.
 * - `request.query`: the URL parameters, e.g. `{ page: '2' }`.
 * - `request.body`: the parsed JSON body (`{}` when there isn't one, or it's `null`).
 *   Requests with `Content-Type: application/json` that aren't valid JSON get
 *   a 400 response; bodies over 1 MB get a 413.
 *
 * **response** (Node.js's `http.ServerResponse`, plus)
 * - `response.status(code)`: sets the status; returns the response, so it can
 *   be chained: `response.status(404).send({ message: 'Not found' })`.
 * - `response.send(body)`: sends an object or array as JSON, a string as HTML
 *   (or the type set with `type`), or a Buffer as binary.
 * - `response.json(body)`: sends JSON.
 * - `response.sendStatus(code)`: sends just a status.
 * - `response.set(name, value)`: sets a header.
 * - `response.type(type)`: sets the Content-Type, e.g. `'json'`, `'html'`, or `'text/csv'`.
 * - `response.redirect([status,] url)`: redirects (302 by default).
 */

const fs = require('fs');
const http = require('http');
const path = require('path');

/** The largest JSON body that's accepted. */
const MAX_BODY_BYTES = 1024 * 1024;

/** Content types by file extension (for static files and `response.type`). */
const MIME_TYPES = {
    html: 'text/html; charset=utf-8',
    htm: 'text/html; charset=utf-8',
    js: 'text/javascript; charset=utf-8',
    mjs: 'text/javascript; charset=utf-8',
    css: 'text/css; charset=utf-8',
    json: 'application/json; charset=utf-8',
    map: 'application/json; charset=utf-8',
    txt: 'text/plain; charset=utf-8',
    text: 'text/plain; charset=utf-8',
    md: 'text/markdown; charset=utf-8',
    csv: 'text/csv; charset=utf-8',
    xml: 'application/xml; charset=utf-8',
    svg: 'image/svg+xml',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    avif: 'image/avif',
    ico: 'image/x-icon',
    woff: 'font/woff',
    woff2: 'font/woff2',
    ttf: 'font/ttf',
    otf: 'font/otf',
    wasm: 'application/wasm',
    // 3D and map data (glTF models, GeoJSON, KML, CZML, compressed textures)
    gltf: 'model/gltf+json',
    glb: 'model/gltf-binary',
    geojson: 'application/geo+json',
    kml: 'application/vnd.google-earth.kml+xml',
    kmz: 'application/vnd.google-earth.kmz',
    czml: 'application/json; charset=utf-8',
    ktx2: 'image/ktx2',
    pdf: 'application/pdf',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    mp4: 'video/mp4',
    webm: 'video/webm',
};

/**
 * Gives the Content-Type for a type given to `response.type`, or for a served file's extension.
 *
 * @param {string} type - A file extension (`json`, `.html`) or a full type (`text/plain`).
 * @returns {string} The full type; `application/octet-stream` for an unknown extension.
 */
const contentTypeFor = (type) => {
    if (type.includes('/')) {
        return type;
    }
    return MIME_TYPES[type.replace(/^\./, '').toLowerCase()] || 'application/octet-stream';
};

/**
 * Turns a route path like `/apps/:app/api/items/:id` into a regular
 * expression and the names of its parameters.
 *
 * @param {string} route
 * @returns {{pattern: RegExp, names: string[]}}
 */
const compileRoute = (route) => {
    const names = [];
    const trimmed = route.length > 1 ? route.replace(/\/+$/, '') : route;
    const source = trimmed.split('/').map((segment) => {
        if (segment.startsWith(':')) {
            names.push(segment.slice(1));
            return '([^/]+)';
        }
        return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }).join('/');
    return { pattern: new RegExp(`^${source === '/' ? '' : source}/?$`, 'i'), names };
};

/**
 * Adds moonsault's helpers to a response.
 *
 * @param {http.ServerResponse} response
 */
const extendResponse = (response) => {
    response.status = (code) => {
        response.statusCode = code;
        return response;
    };
    response.set = (name, value) => {
        response.setHeader(name, value);
        return response;
    };
    response.type = (type) => response.set('Content-Type', contentTypeFor(type));
    response.send = (body) => {
        let payload = body;
        if (body === undefined || body === null) {
            payload = body === null ? 'null' : '';
            if (body === null) {
                response.getHeader('Content-Type') || response.type('json');
            }
        } else if (Buffer.isBuffer(body)) {
            response.getHeader('Content-Type') || response.type('application/octet-stream');
        } else if (typeof body === 'object' || typeof body === 'number' || typeof body === 'boolean') {
            return response.json(body);
        } else {
            payload = String(body);
            response.getHeader('Content-Type') || response.type('html');
        }
        if (response.statusCode === 204 || response.statusCode === 304) {
            response.end();
            return response;
        }
        response.setHeader('Content-Length', Buffer.byteLength(payload));
        response.end(payload);
        return response;
    };
    response.json = (body) => {
        response.getHeader('Content-Type') || response.type('json');
        return response.send(JSON.stringify(body === undefined ? null : body));
    };
    response.sendStatus = (code) => {
        response.statusCode = code;
        if (code === 204 || code === 304) {
            response.end();
            return response;
        }
        return response.type('txt').send(http.STATUS_CODES[code] || String(code));
    };
    response.redirect = (status, url) => {
        const [code, location] = typeof status === 'number' ? [status, url] : [302, status];
        response.statusCode = code;
        response.setHeader('Location', location);
        return response.type('txt').send(`Redirecting to ${location}`);
    };
};

/**
 * Reads and parses a JSON request body.
 *
 * @param {http.IncomingMessage} request
 * @returns {Promise.<{body: *, status: number, message: string}>} (each field only when it applies)
 */
const readJsonBody = (request) => new Promise((resolve) => {
    const type = String(request.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const isJson = type === 'application/json' || type.endsWith('+json');
    const chunks = [];
    let size = 0;
    let done = false;
    const finish = (result) => {
        if (!done) {
            done = true;
            chunks.length = 0;
            resolve(result);
        }
    };
    if (!isJson) {
        request.on('data', (chunk) => {
            size += chunk.length;
            if (size > MAX_BODY_BYTES) {
                request.pause();
                finish({ status: 413, message: 'The request body is too large.' });
            }
        });
        request.on('end', () => finish({ body: {} }));
        request.on('aborted', () => finish({ status: 400, message: 'The request was aborted.' }));
        request.on('error', () => finish({ status: 400, message: 'The request body couldn\'t be read.' }));
        return;
    }
    request.on('data', (chunk) => {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) {
            request.pause();
            finish({ status: 413, message: 'The request body is too large.' });
            return;
        }
        chunks.push(chunk);
    });
    request.on('end', () => {
        if (done) {
            return;
        }
        const text = Buffer.concat(chunks).toString('utf8');
        if (text.trim() === '') {
            finish({ body: {} });
            return;
        }
        try {
            finish({ body: JSON.parse(text) });
        } catch {
            finish({ status: 400, message: 'The request body isn\'t valid JSON.' });
        }
    });
    request.on('aborted', () => finish({ status: 400, message: 'The request was aborted.' }));
    request.on('error', () => finish({ status: 400, message: 'The request body couldn\'t be read.' }));
});

/**
 * Creates an app: register handlers on it, then call `listen`.
 *
 * @returns {object} The app.
 */
const createApp = () => {
    const handlers = [];

    const add = (method, route, handler) => {
        if (typeof route !== 'string' || typeof handler !== 'function') {
            throw new TypeError(`app.${method.toLowerCase()}(path, handler) needs a path and a function`);
        }
        handlers.push({ method, ...compileRoute(route), handler });
    };

    const app = {
        get: (route, handler) => add('GET', route, handler),
        post: (route, handler) => add('POST', route, handler),
        put: (route, handler) => add('PUT', route, handler),
        patch: (route, handler) => add('PATCH', route, handler),
        delete: (route, handler) => add('DELETE', route, handler),
        use: (prefix, handler) => {
            if (typeof prefix === 'function') {
                handlers.push({ prefix: '', handler: prefix });
                return;
            }
            if (typeof handler !== 'function') {
                throw new TypeError('app.use([path], handler) needs a function');
            }
            handlers.push({ prefix: prefix.replace(/\/+$/, '').toLowerCase(), handler });
        },
    };

    const fail = (response, err) => {
        console.error(err);
        if (!response.headersSent) {
            response.status(500).json({ message: 'Internal server error' });
        } else {
            response.end();
        }
    };

    /**
     * Handles one request: runs the matching handlers in order.
     *
     * @param {http.IncomingMessage} request
     * @param {http.ServerResponse} response
     */
    app.handle = async (request, response) => {
        extendResponse(response);
        response.setHeader('X-Content-Type-Options', 'nosniff');

        const url = request.url || '/';
        const queryAt = url.indexOf('?');
        request.path = queryAt === -1 ? url : url.slice(0, queryAt);
        request.query = Object.fromEntries(new URLSearchParams(queryAt === -1 ? '' : url.slice(queryAt + 1)));
        request.params = {};

        if (!request.path.startsWith('/')) {
            response.status(400).type('txt').send('Bad request');
            return;
        }

        const read = await readJsonBody(request);
        if (read.status) {
            if (read.status === 413) {
                response.setHeader('Connection', 'close');
            }
            response.status(read.status).json({ message: read.message });
            return;
        }
        request.body = read.body ?? {}; // null is valid JSON, and would break request.body.name

        app.route(request, response, () => {
            if (!response.headersSent) {
                response.status(404).type('txt').send('Not found');
            }
        });
    };

    /**
     * Runs the handlers that match a request, in order. With an app inside
     * another one (each app's backend service has its own), this is how the
     * outer one passes it a request that's already been read.
     *
     * @param {http.IncomingMessage} request - From `handle`.
     * @param {http.ServerResponse} response - From `handle`.
     * @param {function(): void} otherwise - Called when no handler answers.
     */
    app.route = (request, response, otherwise) => {
        const pathLower = request.path.toLowerCase();
        const method = request.method === 'HEAD' ? 'GET' : request.method;
        let index = 0;

        const next = (err) => {
            if (err) {
                fail(response, err);
                return;
            }
            while (index < handlers.length) {
                const entry = handlers[index];
                index += 1;
                let params = null;
                if (entry.prefix !== undefined) {
                    if (entry.prefix === '' || pathLower === entry.prefix || pathLower.startsWith(`${entry.prefix}/`)) {
                        params = {};
                    }
                } else if (entry.method === method) {
                    const match = entry.pattern.exec(request.path);
                    if (match) {
                        params = {};
                        try {
                            entry.names.forEach((name, i) => {
                                params[name] = decodeURIComponent(match[i + 1]);
                            });
                        } catch {
                            response.status(400).type('txt').send('Bad request');
                            return;
                        }
                    }
                }
                if (params) {
                    request.params = params;
                    try {
                        const result = entry.handler(request, response, next);
                        if (result && typeof result.catch === 'function') {
                            result.catch((error) => fail(response, error));
                        }
                    } catch (error) {
                        fail(response, error);
                    }
                    return;
                }
            }
            otherwise();
        };
        next();
    };

    /**
     * Starts listening.
     *
     * @param {number} port
     * @param {string} host
     * @param {Function} [callback]
     * @returns {http.Server}
     */
    app.listen = (port, host, callback) => {
        const server = http.createServer((request, response) => {
            app.handle(request, response).catch((err) => fail(response, err));
        });
        return server.listen(port, host, callback);
    };

    return app;
};

/**
 * Serves the files in a directory. Paths that would leave the directory
 * (`..`, encoded or not, or symbolic links to elsewhere) and hidden files
 * (names starting with `.`) aren't served. A directory is served as its
 * `index.html`; without the trailing `/`, it redirects to it.
 *
 * @param {string} root - The directory.
 * @param {object} [options]
 * @param {function(string): boolean} [options.allow] - Optional filter for resolved relative paths.
 * @returns {Function} A handler for `app.use`.
 */
const serveStatic = (root, { allow } = {}) => {
    const rootDir = path.resolve(root);
    let realRoot = null;

    const inside = (dir, file) => {
        const relative = path.relative(dir, file);
        return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
    };

    const sendFile = (request, response, file, stats) => {
        const etag = `W/"${stats.size.toString(16)}-${Math.floor(stats.mtimeMs).toString(16)}"`;
        response.setHeader('ETag', etag);
        response.setHeader('Last-Modified', stats.mtime.toUTCString());
        // the development server always checks for changes
        response.setHeader('Cache-Control', 'no-cache');
        response.setHeader('Content-Type', contentTypeFor(path.extname(file) || 'bin'));
        if (request.headers['if-none-match'] === etag) {
            response.statusCode = 304;
            response.end();
            return;
        }
        response.setHeader('Content-Length', stats.size);
        if (request.method === 'HEAD') {
            response.end();
            return;
        }
        const stream = fs.createReadStream(file);
        stream.on('error', () => response.destroy());
        response.on('close', () => stream.destroy());
        stream.pipe(response);
    };

    return async (request, response, next) => {
        if (request.method !== 'GET' && request.method !== 'HEAD') {
            next();
            return;
        }
        let decoded;
        try {
            decoded = decodeURIComponent(request.path);
        } catch {
            response.status(400).type('txt').send('Bad request');
            return;
        }
        if (decoded.includes('\0') || decoded.includes(':') || decoded.split(/[\\/]/).some((segment) => segment === '..' || segment.startsWith('.'))) {
            next();
            return;
        }
        const file = path.join(rootDir, decoded);
        if (!inside(rootDir, file)) {
            next();
            return;
        }
        try {
            realRoot = realRoot || await fs.promises.realpath(rootDir);
            let target = file;
            let stats = await fs.promises.stat(target);
            if (stats.isDirectory()) {
                if (!request.path.endsWith('/')) {
                    const queryAt = request.url.indexOf('?');
                    const safePath = request.path.replace(/\\/g, '/').replace(/^\/+/, '/');
                    response.redirect(301, `${safePath}/${queryAt === -1 ? '' : request.url.slice(queryAt)}`);
                    return;
                }
                target = path.join(file, 'index.html');
                stats = await fs.promises.stat(target);
            }
            // a symbolic link must not lead outside the directory, to a hidden file, or to a blocked path
            const realTarget = await fs.promises.realpath(target);
            const relativeTarget = path.relative(realRoot, realTarget);
            const isHiddenTarget = relativeTarget.split(path.sep).some((segment) => segment.startsWith('.'));
            if (!stats.isFile() || !inside(realRoot, realTarget) || isHiddenTarget || (allow && !allow(relativeTarget))) {
                next();
                return;
            }
            sendFile(request, response, realTarget, stats);
        } catch (err) {
            if (err.code === 'ENOENT' || err.code === 'ENOTDIR' || err.code === 'EACCES') {
                next();
                return;
            }
            throw err;
        }
    };
};

module.exports = { createApp, serveStatic, MIME_TYPES, MAX_BODY_BYTES };
