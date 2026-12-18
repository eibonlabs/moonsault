/**
 * @module server/api-docs
 * @description The API explorer at `/api/docs/`: every endpoint of every
 * app's backend services, with what it takes and sends back, and a form to
 * try it on the running server. No packages are needed.
 *
 * Endpoints are described with `@endpoint` comments in the app's `api/`
 * folder (read by `server/doc-comments.js`), right above the route:
 *
 *     /**
 *      * Gets one todo.
 *      *
 *      * @endpoint GET /api/todos/:id
 *      * @path {integer} id - The todo's id.
 *      * @response 200 {todo} The todo.
 *      * @response 404 {object} No todo has this id.
 *      *\/
 *     app.get(`/apps/${appName}/api/todos/:id`, (request, response) => { ... });
 *
 * Paths are relative to the app; the explorer adds `/apps/APP_NAME`. The
 * comments are read again for every request, so a changed comment shows after
 * a reload, without restarting the server.
 *
 * - `/api/docs/` is the explorer (its files are in `server/api-docs/`; no
 *   inline scripts or styles, so it works under a strict Content Security
 *   Policy).
 * - `/api/docs/endpoints.json` is what the explorer shows, by app.
 * - `/api/docs/openapi.json` is the same as an OpenAPI 3.1 document, for
 *   other tools.
 */

const fs = require('fs');
const path = require('path');
const { serveStatic } = require('./http-app');
const { readSource, checkEndpoint, routeParameters } = require('./doc-comments');

/** The explorer's own files: its page, script, and styles. */
const PAGE_DIR = path.join(__dirname, 'api-docs');

/**
 * Lists the JavaScript files in an app's `api/` folder and the folders in it.
 *
 * @param {string} apiDir
 * @returns {string[]} Paths relative to the app, e.g. `api/services/todos.js`.
 */
const serviceFiles = (apiDir) => fs.readdirSync(apiDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(c|m)?js$/.test(entry.name))
    .map((entry) => path.relative(path.dirname(apiDir), path.join(entry.parentPath || entry.path, entry.name)).split(path.sep).join('/'))
    .sort();

/**
 * The first sentence of a description, as an endpoint's summary.
 *
 * @param {string} text
 * @returns {string}
 */
const summaryOf = (text) => {
    const paragraph = String(text || '').split(/\n\s*\n/)[0].replace(/\s*\n\s*/g, ' ').trim();
    const end = paragraph.search(/[.!?](\s|$)/);
    return end === -1 ? paragraph : paragraph.slice(0, end + 1);
};

/**
 * An example value for a type, to fill in the explorer's request body.
 *
 * @param {string} type - e.g. `string`, `integer`, `todo`, `string[]`.
 * @param {Map<string, object>} types - The app's types, by name.
 * @param {number} [depth=0] - How deep in a type this is (types inside types stop after a few).
 * @returns {*}
 */
const exampleFor = (type, types, depth = 0) => {
    const name = String(type || '').trim();
    if (/\[\]$|^Array\b/.test(name)) {
        return [];
    }
    const known = types.get(name);
    if (known && depth < 3) {
        if (known.example !== undefined) {
            return known.example;
        }
        return Object.fromEntries(known.properties.map((property) => [property.name, exampleFor(property.type, types, depth + 1)]));
    }
    switch (name.toLowerCase()) {
        case 'string': return '';
        case 'number':
        case 'integer': return 0;
        case 'boolean': return false;
        case 'object': return {};
        default: return null;
    }
};

/**
 * Reads the endpoints, types, and comment problems of one app.
 *
 * @param {string} appsDirectory - The folder that holds the apps (src/apps).
 * @param {string} appName - The app's folder name.
 * @returns {{name: string, endpoints: object[], types: object[], problems: object[]}}
 */
const readApp = (appsDirectory, appName) => {
    const apiDir = path.join(appsDirectory, appName, 'api');
    const result = { name: appName, endpoints: [], types: [], problems: [] };
    if (!fs.statSync(apiDir, { throwIfNoEntry: false })?.isDirectory()) {
        return result;
    }
    const types = new Map();
    const endpoints = [];
    for (const file of serviceFiles(apiDir)) {
        let read;
        try {
            read = readSource(fs.readFileSync(path.join(appsDirectory, appName, file), 'utf8'));
        } catch (err) {
            result.problems.push({ file, line: 0, severity: 'error', message: `Couldn't read it: ${err.message}` });
            continue;
        }
        result.problems.push(...read.problems.map((problem) => ({ ...problem, file })));
        for (const doc of read.typedefs) {
            let example;
            for (const text of doc.examples) {
                try {
                    example = JSON.parse(text);
                } catch {
                    // an example that isn't JSON is shown as written
                }
            }
            types.set(doc.typedef.name, {
                name: doc.typedef.name,
                type: doc.typedef.type,
                description: doc.description,
                properties: doc.properties.map(({ name, type, optional, description }) => ({ name, type, optional, description })),
                example,
                file,
                line: doc.line,
            });
        }
        for (const doc of read.endpoints) {
            endpoints.push({ doc, file });
            result.problems.push(...checkEndpoint(doc).map((problem) => ({ ...problem, file })));
        }
    }
    const parameter = ({ name, type, optional, description, defaultValue }) => ({ name, type, optional, description, defaultValue });
    for (const { doc, file } of endpoints) {
        const { method, path: route } = doc.endpoint;
        const pathParams = doc.path.map(parameter);
        // a :name in the path without a @path tag is still a parameter
        for (const name of routeParameters(route)) {
            if (!pathParams.some((param) => param.name === name)) {
                pathParams.push({ name, type: 'string', optional: false, description: '', defaultValue: '' });
            }
        }
        const body = doc.body.map(parameter);
        let example = null;
        if (body.length === 1 && !body[0].name) {
            example = exampleFor(body[0].type, types);
        } else if (body.length > 0) {
            example = Object.fromEntries(body.filter((field) => field.name)
                .map((field) => {
                    if (!field.defaultValue) {
                        return [field.name, exampleFor(field.type, types)];
                    }
                    const raw = field.defaultValue.trim();
                    const type = String(field.type || '').toLowerCase();
                    if ((type === 'boolean' || type === 'bool') && (raw === 'true' || raw === 'false')) {
                        return [field.name, raw === 'true'];
                    }
                    if ((type === 'number' || type === 'integer' || type === 'int') && /^-?\d+(?:\.\d+)?$/.test(raw)) {
                        return [field.name, Number(raw)];
                    }
                    return [field.name, raw.replace(/^['"]|['"]$/g, '')];
                }));
        }
        result.endpoints.push({
            method,
            path: route,
            url: `/apps/${appName}${route}`,
            summary: summaryOf(doc.description),
            description: doc.description,
            deprecated: doc.deprecated,
            params: { path: pathParams, query: doc.query.map(parameter), body },
            bodyExample: example,
            responses: doc.responses,
            file,
            line: doc.line,
        });
    }
    result.types = [...types.values()];
    return result;
};

/**
 * Reads the endpoints of every app that has an `api/` folder. Apps with no
 * endpoints and no comment problems are left out.
 *
 * @param {string} appsDirectory - The folder that holds the apps (src/apps).
 * @returns {{apps: object[]}} Each app from readApp, in order of name.
 */
const readEndpoints = (appsDirectory) => {
    if (!fs.existsSync(appsDirectory)) {
        return { apps: [] };
    }
    const apps = fs.readdirSync(appsDirectory, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && fs.statSync(path.join(appsDirectory, entry.name, 'api'), { throwIfNoEntry: false })?.isDirectory())
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((entry) => readApp(appsDirectory, entry.name))
        .filter((app) => app.endpoints.length > 0 || app.problems.length > 0);
    return { apps };
};

/**
 * A type as an OpenAPI schema.
 *
 * @param {string} type - e.g. `string`, `todo[]`, `Array<todo>`.
 * @param {string} appName - Types are named after their app, so apps' types don't clash.
 * @param {Set<string>} known - The app's type names.
 * @returns {object}
 */
const schemaFor = (type, appName, known) => {
    const name = String(type || '').trim();
    const list = /^(.*)\[\]$/.exec(name) || /^Array\.?<(.*)>$/.exec(name);
    if (list) {
        return { type: 'array', items: schemaFor(list[1], appName, known) };
    }
    if (known.has(name)) {
        return { $ref: `#/components/schemas/${appName}.${name}` };
    }
    const plain = { string: 'string', number: 'number', integer: 'integer', boolean: 'boolean', object: 'object', array: 'array' }[name.toLowerCase()];
    return plain ? { type: plain } : {};
};

/**
 * The endpoints as an OpenAPI 3.1 document, for tools that read one.
 *
 * @param {{apps: object[]}} endpoints - From readEndpoints.
 * @param {string} origin - The server's address, e.g. `http://127.0.0.1:8080`.
 * @returns {object}
 */
const toOpenApi = ({ apps }, origin) => {
    const document = {
        openapi: '3.1.0',
        info: {
            title: 'moonsault backend services',
            version: '1.0.0',
            description: 'The backend services of the apps on this server, grouped by app. Made from the @endpoint comments in each app\'s api folder.',
        },
        servers: [{ url: origin }],
        tags: [],
        paths: {},
        components: { schemas: {} },
    };
    for (const app of apps) {
        const known = new Set(app.types.map((type) => type.name));
        document.tags.push({ name: app.name, description: `Backend services of ${app.name}` });
        for (const type of app.types) {
            document.components.schemas[`${app.name}.${type.name}`] = {
                type: 'object',
                description: type.description || undefined,
                properties: Object.fromEntries(type.properties.map((property) => [property.name, {
                    ...schemaFor(property.type, app.name, known), description: property.description || undefined,
                }])),
                required: type.properties.filter((property) => !property.optional).map((property) => property.name),
                example: type.example,
            };
        }
        for (const endpoint of app.endpoints) {
            const route = endpoint.url.replace(/:([\w$]+)/g, '{$1}');
            const operation = {
                tags: [app.name],
                summary: endpoint.summary,
                description: endpoint.description,
                deprecated: endpoint.deprecated ? true : undefined,
                parameters: [
                    ...endpoint.params.path.map((param) => ({ in: 'path', name: param.name, required: true, description: param.description, schema: schemaFor(param.type, app.name, known) })),
                    ...endpoint.params.query.map((param) => ({ in: 'query', name: param.name, required: !param.optional, description: param.description, schema: schemaFor(param.type, app.name, known) })),
                ],
                responses: Object.fromEntries(endpoint.responses.map((response) => [response.status, {
                    description: response.description || response.status,
                    ...(response.type ? { content: { 'application/json': { schema: schemaFor(response.type, app.name, known) } } } : {}),
                }])),
            };
            const body = endpoint.params.body;
            if (body.length === 1 && !body[0].name) {
                operation.requestBody = { content: { 'application/json': { schema: schemaFor(body[0].type, app.name, known) } } };
            } else if (body.length > 0) {
                operation.requestBody = {
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: Object.fromEntries(body.map((field) => [field.name, { ...schemaFor(field.type, app.name, known), description: field.description || undefined }])),
                                required: body.filter((field) => !field.optional).map((field) => field.name),
                            },
                        },
                    },
                };
            }
            document.paths[route] = { ...document.paths[route], [endpoint.method.toLowerCase()]: operation };
        }
    }
    return JSON.parse(JSON.stringify(document));
};

/**
 * Serves the API explorer at `/api/docs/`.
 *
 * @param {object} app - The server's app (server/http-app.js).
 * @param {object} options
 * @param {string} options.appsDirectory - The folder that holds the apps (src/apps): their services always run from there.
 */
const start = (app, { appsDirectory }) => {
    const files = serveStatic(PAGE_DIR);
    app.get('/api/docs/endpoints.json', (request, response) => {
        response.json(readEndpoints(appsDirectory));
    });
    app.get('/api/docs/openapi.json', (request, response) => {
        const rawHost = String(request.headers.host || 'localhost').trim();
        const safeHost = /^[a-z0-9._:\-[\]]+$/i.test(rawHost) ? rawHost : 'localhost';
        response.json(toOpenApi(readEndpoints(appsDirectory), `http://${safeHost}`));
    });
    app.use('/api/docs', (request, response, next) => {
        if (request.path.toLowerCase() === '/api/docs') {
            response.redirect(301, '/api/docs/');
            return;
        }
        // the page's own files, from server/api-docs
        const original = request.path;
        request.path = request.path.slice('/api/docs'.length) || '/';
        return files(request, response, (err) => {
            request.path = original;
            next(err);
        });
    });
};

module.exports = { start, readApp, readEndpoints, toOpenApi, exampleFor };
