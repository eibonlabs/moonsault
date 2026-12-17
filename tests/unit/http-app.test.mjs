// moonsault's own web server (server/http-app.js) replaces Express. These
// tests cover what would be easy to break and hard to notice: files outside
// the served folder must never be served (however the path is written), and
// the request and response helpers that backend services rely on.
import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import httpApp from '../../server/http-app.js';

const { createApp, serveStatic, MAX_BODY_BYTES } = httpApp;

let server;
let base;
let root;

before(async () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-http-'));
    const site = path.join(root, 'site');
    fs.mkdirSync(path.join(site, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(site, 'hello.js'), 'export default 1;');
    fs.writeFileSync(path.join(site, 'docs', 'index.html'), '<h1>docs</h1>');
    fs.writeFileSync(path.join(site, '.env'), 'SECRET=1');
    fs.writeFileSync(path.join(root, 'secret.txt'), 'outside');
    fs.symlinkSync(path.join(root, 'secret.txt'), path.join(site, 'link.txt'));

    const app = createApp();
    app.get('/api/items/:id', (request, response) => {
        response.send({ id: request.params.id, query: request.query });
    });
    app.post('/api/items', (request, response) => {
        response.status(201).send({ received: request.body });
    });
    app.get('/api/fail', () => {
        throw new Error('expected test error');
    });
    app.get('/api/fail-async', async () => {
        throw new Error('expected test error');
    });
    app.use('/api/blocked', (request, response, next) => {
        if (request.method !== 'GET') {
            response.sendStatus(403);
            return;
        }
        next();
    });
    app.use(serveStatic(site));
    server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
    server.close();
    fs.rmSync(root, { recursive: true, force: true });
});

// fetch() would normalize "..", so raw paths are sent with node:http
const rawGet = (rawPath) => new Promise((resolve, reject) => {
    import('node:http').then(({ default: http }) => {
        const request = http.request(`${base}/`, { path: rawPath }, (response) => {
            let body = '';
            response.on('data', (chunk) => { body += chunk; });
            response.on('end', () => resolve({ status: response.statusCode, body, headers: response.headers }));
        });
        request.on('error', reject);
        request.end();
    });
});

test('files outside the folder, hidden files, and symbolic links out are never served', async (t) => {
    t.mock.method(console, 'error', () => {});
    for (const attempt of ['/../secret.txt', '/..%2fsecret.txt', '/%2e%2e/secret.txt', '/%2e%2e%2fsecret.txt',
        '/..%5csecret.txt', '/docs/..%2f..%2fsecret.txt', '/.env', '/%2eenv', '/link.txt', '/hello.js%00.txt']) {
        const response = await rawGet(attempt);
        assert.ok(response.status >= 400, `${attempt} was served (${response.status})`);
        assert.ok(!response.body.includes('outside') && !response.body.includes('SECRET'), `${attempt} leaked content`);
    }
    assert.equal((await rawGet('/%E0%A4%A')).status, 400);
});

test('static files: types, folders, and caching', async () => {
    const file = await fetch(`${base}/hello.js`);
    assert.equal(file.status, 200);
    assert.match(file.headers.get('content-type'), /^text\/javascript/);
    assert.equal(file.headers.get('x-content-type-options'), 'nosniff');

    const folder = await fetch(`${base}/docs`, { redirect: 'manual' });
    assert.equal(folder.status, 301);
    assert.equal(folder.headers.get('location'), '/docs/');
    assert.equal(await (await fetch(`${base}/docs/`)).text(), '<h1>docs</h1>');

    const again = await fetch(`${base}/hello.js`, { headers: { 'If-None-Match': file.headers.get('etag') } });
    assert.equal(again.status, 304);
    assert.equal((await fetch(`${base}/nope.js`)).status, 404);
});

test('routes: parameters, query, JSON bodies, and errors', async (t) => {
    t.mock.method(console, 'error', () => {});
    assert.deepEqual(await (await fetch(`${base}/api/items/a%20b?page=2`)).json(), { id: 'a b', query: { page: '2' } });
    assert.equal((await fetch(`${base}/API/Items/3/`)).status, 200, 'paths are not case-sensitive, and the trailing / is optional');

    const post = (body, type = 'application/json') => fetch(`${base}/api/items`, { method: 'POST', headers: { 'Content-Type': type }, body });
    const created = await post('{"name":"x"}');
    assert.equal(created.status, 201);
    assert.deepEqual(await created.json(), { received: { name: 'x' } });
    assert.deepEqual(await (await post('null')).json(), { received: {} }, 'a null body is empty, so reading a field of it works');
    assert.equal((await post('{bad')).status, 400);
    assert.equal((await post(JSON.stringify({ big: 'x'.repeat(MAX_BODY_BYTES) }))).status, 413);
    assert.deepEqual(await (await post('name=x', 'application/x-www-form-urlencoded')).json(), { received: {} });

    assert.equal((await fetch(`${base}/api/fail`)).status, 500);
    assert.equal((await fetch(`${base}/api/fail-async`)).status, 500);
    assert.equal((await fetch(`${base}/api/blocked/x`, { method: 'DELETE' })).status, 403);
    assert.equal((await fetch(`${base}/api/items/1`, { method: 'HEAD' })).status, 200);
});
