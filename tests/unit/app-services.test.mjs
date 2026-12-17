// Running the apps' backend services (server/app-services.js): starting,
// stopping, and restarting one while the server runs and answers requests.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createAppServices, apiRequestApp } = require('../../server/app-services.js');
const { createApp } = require('../../server/http-app.js');

/**
 * Starts a server for a temporary apps folder.
 *
 * @param {object} t - The test's context (everything is removed after it).
 * @returns {Promise<object>} `{ apps, services, warnings, write, get }`: `write(app, code)` writes an
 *          app's services.js, and `get(path)` gives a reply's `{ status, body }`.
 */
const makeServer = async (t) => {
    const apps = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-services-'));
    const warnings = [];
    const services = createAppServices({ appsDirectory: apps, patience: 300, warn: (text) => warnings.push(text) });
    const app = createApp();
    app.use(services.handle);
    app.use(services.explain);
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => {
        server.close();
        server.closeAllConnections();
        fs.rmSync(apps, { recursive: true, force: true });
    });
    const write = (name, code) => {
        fs.mkdirSync(path.join(apps, name, 'api', 'services'), { recursive: true });
        fs.writeFileSync(path.join(apps, name, 'api', 'services.js'), code);
    };
    const get = async (url) => {
        const response = await fetch(`http://127.0.0.1:${server.address().port}${url}`);
        const text = await response.text();
        return { status: response.status, body: text.startsWith('{') ? JSON.parse(text) : text };
    };
    return { apps, services, warnings, write, get };
};

/** A service that answers with a value, and notes when it's stopped. */
const service = (value, more = '') => `
    const log = globalThis.serviceLog ??= [];
    const start = (app, name) => { app.get(\`/apps/\${name}/api/value\`, (request, response) => response.json({ value: ${JSON.stringify(value)} })); ${more} };
    const stop = () => { log.push(${JSON.stringify(`stopped ${value}`)}); };
    module.exports = { start, stop };`;

test('finds the app of a request to an app\'s api/', () => {
    assert.equal(apiRequestApp('/apps/Notes/api/notes'), 'Notes');
    assert.equal(apiRequestApp('/apps/Notes/api'), 'Notes');
    // decoded first, the way the static file server reads paths
    assert.equal(apiRequestApp('/apps/Notes%2Fapi/x'), 'Notes');
    assert.equal(apiRequestApp('/apps/Notes/apiary'), null);
    assert.equal(apiRequestApp('/apps/Notes/index.html'), null);
    assert.equal(apiRequestApp('/apps/%E0%A4%A/api'), null);
});

test('an app added while the server runs starts on its first request, once', async (t) => {
    const { services, write, get } = await makeServer(t);
    await services.startAll();
    globalThis.startCount = 0;
    write('Added', service('a', 'globalThis.startCount += 1;'));
    assert.equal(services.status('Added').state, 'waiting');
    const replies = await Promise.all([1, 2, 3].map(() => get('/apps/added/api/value'))); // paths aren't case-sensitive
    assert.deepEqual(replies.map((reply) => reply.body.value), ['a', 'a', 'a']);
    assert.equal(globalThis.startCount, 1);
    assert.equal((await get('/apps/Added/api/other')).status, 404);
    assert.equal((await get('/apps/NoSuchApp/api/value')).status, 404);
});

test('a stopped service stays stopped, the others go on, and starting reads the code again', async (t) => {
    const { apps, services, warnings, write, get } = await makeServer(t);
    globalThis.serviceLog = [];
    write('One', 'module.exports = { start: (app) => app.get("/apps/One/api/value", (q, r) => r.json({ value: require("./services/value.js") })), stop: () => globalThis.serviceLog.push("stopped") };');
    fs.writeFileSync(path.join(apps, 'One', 'api', 'services', 'value.js'), 'module.exports = 1;');
    write('Two', service('two'));
    await services.startAll();
    assert.deepEqual(await services.stop('One'), { state: 'stopped', error: '' });
    assert.deepEqual(globalThis.serviceLog, ['stopped']);
    const reply = await get('/apps/One/api/value');
    assert.equal(reply.status, 503);
    assert.match(reply.body.message, /is stopped/);
    await get('/apps/One/api/value');
    assert.equal(warnings.length, 1, 'the terminal hears about it once');
    assert.equal((await get('/apps/Two/api/value')).body.value, 'two');

    // a file services.js requires changed: the new code is used
    fs.writeFileSync(path.join(apps, 'One', 'api', 'services', 'value.js'), 'module.exports = 22;');
    await services.start('One');
    assert.equal((await get('/apps/One/api/value')).body.value, 22);
    assert.equal((await get('/apps/Two/api/value')).body.value, 'two');
});

test('changed code is reported and left running; a failed service is tried again once it changed', async (t) => {
    const { services, write, get } = await makeServer(t);
    const logged = t.mock.method(console, 'error', () => {});
    write('Changing', service('old'));
    write('Broken', 'module.exports = { start: () => { throw new Error("no database"); } };');
    await services.startAll();
    write('Changing', service('newer'));
    assert.equal(services.status('Changing').state, 'changed');
    assert.equal((await get('/apps/Changing/api/value')).body.value, 'old');
    assert.match((await get('/apps/Changing/api/new-route')).body.message, /changed after it started/);

    assert.deepEqual(services.status('Broken'), { state: 'failed', error: 'no database' });
    const errors = logged.mock.callCount();
    assert.match((await get('/apps/Broken/api/value')).body.message, /couldn't start/);
    assert.equal(logged.mock.callCount(), errors, 'the same code isn\'t tried again');
    write('Broken', service('fixed'));
    assert.equal((await get('/apps/Broken/api/value')).body.value, 'fixed');
});

test('stopping lets a request finish before the service\'s own stop, but not forever', async (t) => {
    const { services, write, get } = await makeServer(t);
    globalThis.serviceLog = [];
    write('Slow', service('slow', `
        app.get('/apps/Slow/api/slow', (request, response) => setTimeout(() => { log.push('answered'); response.json({ done: true }); }, 100));
        app.get('/apps/Slow/api/never', () => { log.push('waiting'); });`));
    await services.startAll();
    const slow = get('/apps/Slow/api/slow');
    await new Promise((resolve) => setTimeout(resolve, 40));
    await services.stop('Slow');
    assert.deepEqual((await slow).body, { done: true });
    assert.deepEqual(globalThis.serviceLog, ['answered', 'stopped slow']);

    await services.start('Slow');
    const never = assert.rejects(get('/apps/Slow/api/never'));
    await new Promise((resolve) => setTimeout(resolve, 40));
    await services.stop('Slow');
    await never;
    assert.equal(globalThis.serviceLog.at(-1), 'stopped slow');
});

test('an app whose folder is gone stops, and one added later with its name starts fresh', async (t) => {
    const { apps, services, write, get } = await makeServer(t);
    write('Gone', service('first'));
    await services.startAll();
    fs.rmSync(path.join(apps, 'Gone'), { recursive: true });
    assert.equal((await get('/apps/Gone/api/value')).status, 404);
    write('Gone', service('second'));
    assert.equal((await get('/apps/Gone/api/value')).body.value, 'second');
    await services.forget('Gone');
    assert.equal((await get('/apps/Gone/api/value')).body.value, 'second', 'forgotten isn\'t stopped');
});
