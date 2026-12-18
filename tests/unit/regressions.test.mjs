// Regression tests covering code review fixes and edge cases across
// static data parsing, server security, build/module-graph, bind(), helpers, and check.js.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { parseJsDataModule } = require('../../create/create/api/services/js-data.js');
const { isServerOnlyRequest, isServiceSourceRequest } = require('../../server/service-source.js');
const { createApp, serveStatic } = require('../../server/http-app.js');
const { addPreloads } = require('../../build/build.js');
const { stripComments, findImports } = require('../../build/module-graph.js');
const { listDirectories, createTheme, partWithSameTag, addRouteToSource } = require('../../create/create/api/services/helpers.js');
const { checkApp } = require('../../create/create/api/services/check.js');
const { readSource } = require('../../server/doc-comments.js');

const startServer = (app) => new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        resolve({ server, base: `http://127.0.0.1:${port}` });
    });
});

test('js-data parses plain data modules (shorthand, bindings, spread, string +, comma decls, export comments) and rejects executable expressions', () => {
    const parsed = parseJsDataModule(`
        // comment
        const a = 'hello ', b = 'world';
        const en = { greeting: a + b, count: 2, ok: true, empty: null };
        const es = { ...en, greeting: 'hola' };
        const localization = { en, es };
        export { /* } */ localization };
    `);
    assert.deepEqual(parsed.localization, {
        en: { greeting: 'hello world', count: 2, ok: true, empty: null },
        es: { greeting: 'hola', count: 2, ok: true, empty: null },
    });
    assert.throws(() => parseJsDataModule('const x = 1 + 2;'), SyntaxError);
    assert.throws(() => parseJsDataModule('const x = ({}).constructor.constructor("return process")();'), SyntaxError);
    assert.throws(() => parseJsDataModule('const x = `${process.env.HOME}`;'), SyntaxError);
});

test('service-source blocks non-normalized paths, trailing slashes, and Windows streams', () => {
    assert.equal(isServerOnlyRequest('/apps/Todo/api/services.js/'), true);
    assert.equal(isServerOnlyRequest('/apps/./Todo/api/services.js'), true);
    assert.equal(isServerOnlyRequest('/apps/Todo/x/../api/services.js'), true);
    assert.equal(isServerOnlyRequest('/apps/Todo/x/../data/secret.json'), true);
    assert.equal(isServerOnlyRequest('/apps/Todo/api/services.js::$DATA'), true);
    assert.equal(isServiceSourceRequest('/apps/Todo/api/services.js::$DATA'), true);
});

test('serveStatic collapses protocol-relative redirects and enforces allow on encoded paths', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-static-reg-'));
    fs.mkdirSync(path.join(dir, 'create', 'api'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'create', 'index.html'), '<h1>Create</h1>');
    fs.writeFileSync(path.join(dir, 'create', 'api', 'secret.js'), 'secret');

    const app = createApp();
    app.use(serveStatic(dir, {
        allow: (rel) => {
            const norm = rel.split(path.sep).join('/').toLowerCase();
            return norm.startsWith('create/') && !norm.startsWith('create/api/');
        },
    }));
    const { server, base } = await startServer(app);
    try {
        const redir = await fetch(`${base}//create`, { redirect: 'manual' });
        assert.equal(redir.status, 301);
        assert.equal(redir.headers.get('location'), '/create/');

        const encoded = await fetch(`${base}/create/%61pi/secret.js`);
        assert.equal(encoded.status, 404);

        const doubled = await fetch(`${base}/create//api/secret.js`);
        assert.equal(doubled.status, 404);

        const ok = await fetch(`${base}/create/index.html`);
        assert.equal(ok.status, 200);

        // Overlong filename (ENAMETOOLONG) must return 500 instead of crashing the server
        const tooLong = await fetch(`${base}/create/${'a'.repeat(400)}`);
        assert.equal(tooLong.status, 500);
    } finally {
        await new Promise((resolve) => server.close(resolve));
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('module-graph parses minified imports, ignores string imports, and survives regex literals', () => {
    const source = `
        const re = /[/*]/;
        const fake = 'import x from "not-real"';
        import{a}from"three";export*from"./b.js";import*as $c from"./c.js";
    `;
    const found = findImports(stripComments(source)).map((item) => item.specifier);
    assert.deepEqual(found, ['three', './c.js', './b.js']);
});

test('addPreloads works both with and without srcDir', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-preloads-reg-'));
    try {
        const entry = path.join(dir, 'app.js');
        fs.writeFileSync(entry, 'export const ok = true;\n');
        const html = '<html><head></head><body></body></html>';
        const threeArg = addPreloads(html, entry, dir);
        assert.match(threeArg, /modulepreload" href="app\.js"/);
        const fourArg = addPreloads(html, entry, dir, dir);
        assert.match(fourArg, /modulepreload" href="app\.js"/);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('bind() preserves number type after clearing input and supports unbind()', async () => {
    class FakeInput {
        constructor() {
            this.type = 'number';
            this.value = '';
            this.listeners = new Map();
        }
        addEventListener(type, fn) {
            this.listeners.set(type, fn);
        }
        removeEventListener(type, fn) {
            if (this.listeners.get(type) === fn) {
                this.listeners.delete(type);
            }
        }
        fire(type) {
            this.listeners.get(type)?.();
        }
    }
    const prev = globalThis.HTMLInputElement;
    globalThis.HTMLInputElement = FakeInput;
    try {
        const { bind } = await import('../../src/lib/bind.js');
        const model = {};
        const input = new FakeInput();
        const unbind = bind(model, 'qty', 5, input);

        input.value = '';
        input.fire('input');
        assert.equal(model.qty, '');

        input.value = '12';
        input.fire('input');
        assert.strictEqual(model.qty, 12);

        unbind();
        input.value = '99';
        input.fire('input');
        assert.strictEqual(model.qty, 12);
    } finally {
        globalThis.HTMLInputElement = prev;
    }
});

test('helpers handle broken symlinks, tag collisions, trailing-comma-less themes.js, and semicolon-less routes.js', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-helpers-reg-'));
    try {
        // broken symlink does not crash listDirectories
        fs.symlinkSync(path.join(dir, 'nonexistent'), path.join(dir, 'broken-link'));
        fs.mkdirSync(path.join(dir, 'RealDir'));
        assert.deepEqual(listDirectories(dir), ['RealDir']);

        // tag collision detection
        const appDir = path.join(dir, 'MyApp', 'components', 'HTMLParser');
        fs.mkdirSync(appDir, { recursive: true });
        assert.equal(partWithSameTag('components', 'MyApp', 'HtmlParser', dir), 'HTMLParser');

        // semicolon-less import in routes.js
        const routesSrc = "import './pages/Home/index.js'\nconst routes = { '#/home': 'p-home' };\n";
        const updatedRoutes = addRouteToSource(routesSrc, 'About');
        assert.match(updatedRoutes, /import '\.\/pages\/About\/index\.js';/);
        assert.match(updatedRoutes, /'#\/about': 'p-about'/);

        // createTheme without trailing comma in themes.js and acronym splitting
        const themesDir = path.join(dir, 'themes');
        fs.mkdirSync(themesDir);
        fs.writeFileSync(path.join(themesDir, 'themes.js'), "const themes = [\n    { name: 'default', label: 'Default' }\n];\nconst defaultTheme = 'default';\nexport { themes, defaultTheme };\n");
        const defaultCss = path.resolve('src/assets/css/theme.css');
        const created = await createTheme('HTMLTheme', { themesDir, defaultCss });
        assert.equal(created.label, 'HTML Theme');
        const parsed = parseJsDataModule(fs.readFileSync(path.join(themesDir, 'themes.js'), 'utf8'));
        assert.equal(parsed.themes.length, 2);
        assert.equal(parsed.themes[1].name, 'html-theme');
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('checkApp allows node:sqlite, avoids JS one=/style= false positives, and flags ESM services', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-check-reg-'));
    try {
        fs.cpSync(path.resolve('create/Template'), dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replaceAll('TemplateApplication', 'RegApp'));
        fs.writeFileSync(path.join(dir, 'assets/css/app.css'), fs.readFileSync(path.join(dir, 'assets/css/app.css'), 'utf8').replaceAll('_TEMPLATE_', 'RegApp'));
        // JS variables named `one` and `style` should NOT trigger inline-event-handler / inline-style-attribute
        fs.writeFileSync(path.join(dir, 'helper.js'), "/** Helper. */\nconst demo = () => {\n    const one = '1';\n    const style = { color: 'red' };\n    return one + style.color;\n};\nexport { demo };\n");
        // node:sqlite built-in should not warn; ESM export in api/services.js should warn service-esm
        fs.writeFileSync(path.join(dir, 'api/services.js'), "const sqlite = require('node:sqlite');\n/** Starts service. @param {object} app */\nexport const start = (app) => ({ app, sqlite });\n");
        const result = await checkApp(dir, { appName: 'RegApp' });
        const rules = result.problems.map((p) => p.rule);
        assert.ok(!rules.includes('inline-event-handler'), `unexpected inline-event-handler: ${JSON.stringify(result.problems)}`);
        assert.ok(!rules.includes('inline-style-attribute'), `unexpected inline-style-attribute: ${JSON.stringify(result.problems)}`);
        assert.ok(!rules.includes('service-package'), `node:sqlite flagged as package: ${JSON.stringify(result.problems)}`);
        assert.ok(rules.includes('service-esm'), 'expected service-esm warning for ESM service');
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('Notes service rejects concurrent PUTs for the same baseUpdated with 409', async () => {
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-notes-race-'));
    const notesService = require('../../examples/Notes/api/services/notes.js');
    const app = createApp();
    notesService.start(app, 'Notes', { dataDir });
    const { server, base } = await startServer(app);
    try {
        const created = await (await fetch(`${base}/apps/Notes/api/notes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: 'A', body: 'initial' }),
        })).json();

        const [r1, r2] = await Promise.all([
            fetch(`${base}/apps/Notes/api/notes/${created.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: 'A', body: 'edit 1', baseUpdated: created.updated }),
            }),
            fetch(`${base}/apps/Notes/api/notes/${created.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: 'A', body: 'edit 2', baseUpdated: created.updated }),
            }),
        ]);
        const statuses = [r1.status, r2.status].sort();
        assert.deepEqual(statuses, [200, 409]);
    } finally {
        await notesService.stop();
        await new Promise((resolve) => server.close(resolve));
        fs.rmSync(dataDir, { recursive: true, force: true });
    }
});

test('Inventory service serializes concurrent stock issues and duplicate SKU creates', async () => {
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-inv-race-'));
    const itemsService = require('../../examples/Inventory/api/services/items.js');
    const app = createApp();
    itemsService.start(app, 'Inventory', { dataDir });
    const { server, base } = await startServer(app);
    try {
        // Two simultaneous creates with the same SKU: one 201, one 400
        const newItem = { sku: 'RACE-001', name: 'Widget', category: 'Parts', quantity: 10, reorderLevel: 2, unitPrice: 5, location: 'A1' };
        const [c1, c2] = await Promise.all([
            fetch(`${base}/apps/Inventory/api/items`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newItem) }),
            fetch(`${base}/apps/Inventory/api/items`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newItem) }),
        ]);
        assert.deepEqual([c1.status, c2.status].sort(), [201, 400]);
        const created = await (c1.status === 201 ? c1 : c2).json();

        // Two simultaneous issues of all 10 units: one 201, one 400, final quantity = 0
        const [m1, m2] = await Promise.all([
            fetch(`${base}/apps/Inventory/api/items/${created.id}/movements`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reason: 'issued', amount: 10 }),
            }),
            fetch(`${base}/apps/Inventory/api/items/${created.id}/movements`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reason: 'issued', amount: 10 }),
            }),
        ]);
        assert.deepEqual([m1.status, m2.status].sort(), [201, 400]);
        const finalItem = await (await fetch(`${base}/apps/Inventory/api/items/${created.id}`)).json();
        assert.equal(finalItem.quantity, 0);
    } finally {
        await itemsService.stop();
        await new Promise((resolve) => server.close(resolve));
        fs.rmSync(dataDir, { recursive: true, force: true });
    }
});

test('doc-comments skips comments and regexes inside parameter lists', () => {
    const result = readSource(`
        /**
         * Demo.
         * @param {string} a - first
         * @param {RegExp} b - second
         */
        const fn = (
            a, // don't break on ), comma, or apostrophe
            b = /[,)]/
        ) => [a, b];
    `);
    assert.equal(result.declarations.length, 1);
    assert.deepEqual(result.declarations[0].params, ['a', 'b']);
});

test('checkApp accepts routes.js with no semicolons', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-routes-nosemi-'));
    try {
        fs.cpSync(path.resolve('create/Template'), dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replaceAll('TemplateApplication', 'NoSemiApp'));
        fs.writeFileSync(path.join(dir, 'assets/css/app.css'), fs.readFileSync(path.join(dir, 'assets/css/app.css'), 'utf8').replaceAll('_TEMPLATE_', 'NoSemiApp'));
        fs.writeFileSync(path.join(dir, 'routes.js'), [
            "import './pages/Error/index.js'",
            "import './pages/Home/index.js'",
            "const routes = {",
            "    '#/error': 'p-error',",
            "    '#/home': 'p-home'",
            "}",
            "const defaultRoute = '#/home'",
            "const errorRoute = '#/error'",
            "export { routes, defaultRoute, errorRoute }",
        ].join('\n'));
        const result = await checkApp(dir, { appName: 'NoSemiApp' });
        assert.deepEqual(result.problems.filter((p) => p.rule === 'routes'), []);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

const waitForHttp = async (url) => {
    for (let i = 0; i < 40; i += 1) {
        try {
            return await fetch(url, { redirect: 'manual' });
        } catch {
            await new Promise((r) => setTimeout(r, 100));
        }
    }
    throw new Error(`Timed out waiting for ${url}`);
};

test('server --prod serves public/ and app services without /create or /api/docs', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-prod-'));
    fs.cpSync(path.resolve('public'), path.join(dir, 'public'), { recursive: true });
    fs.cpSync(path.resolve('server'), path.join(dir, 'server'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'src', 'apps'), { recursive: true });
    fs.cpSync(path.resolve('examples', 'Todo'), path.join(dir, 'src', 'apps', 'Todo'), { recursive: true });
    fs.copyFileSync(path.resolve('package.json'), path.join(dir, 'package.json'));

    const port = 18290;
    const createPort = 18291;
    const proc = spawn(process.execPath, ['server/server.js', '--prod'], {
        cwd: dir,
        env: { ...process.env, PORT: String(port), CREATE_PORT: String(createPort), HOST: '127.0.0.1', CSP: 'strict' },
        stdio: 'ignore',
    });
    try {
        const root = await waitForHttp(`http://127.0.0.1:${port}/`);
        assert.equal(root.status, 200);
        assert.equal(root.headers.get('content-security-policy'), "default-src 'self'");

        const todos = await fetch(`http://127.0.0.1:${port}/apps/Todo/api/todos`);
        assert.equal(todos.status, 200);
        assert.ok(Array.isArray(await todos.json()));

        assert.equal((await fetch(`http://127.0.0.1:${port}/create`, { redirect: 'manual' })).status, 404);
        assert.equal((await fetch(`http://127.0.0.1:${port}/create/`, { redirect: 'manual' })).status, 404);
        assert.equal((await fetch(`http://127.0.0.1:${port}/apps/`, { redirect: 'manual' })).status, 404);
        assert.equal((await fetch(`http://127.0.0.1:${port}/api/docs/`)).status, 404);
        await assert.rejects(() => fetch(`http://127.0.0.1:${createPort}/create/`));
    } finally {
        proc.kill();
        await new Promise((resolve) => proc.once('exit', resolve));
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('server dev mode isolates /create on CREATE_PORT and preserves query strings on redirects', async () => {
    const port = 18292;
    const createPort = 18293;
    const proc = spawn(process.execPath, ['server/server.js', '--src'], {
        cwd: path.resolve('.'),
        env: { ...process.env, PORT: String(port), CREATE_PORT: String(createPort), HOST: '127.0.0.1' },
        stdio: 'ignore',
    });
    try {
        const redir = await waitForHttp(`http://127.0.0.1:${port}/create?tab=install`);
        assert.equal(redir.status, 302);
        assert.equal(redir.headers.get('location'), `http://127.0.0.1:${createPort}/create/?tab=install`);

        const indexRedir = await fetch(`http://127.0.0.1:${port}/create/index.html`, { redirect: 'manual' });
        assert.equal(indexRedir.status, 302);
        assert.equal(indexRedir.headers.get('location'), `http://127.0.0.1:${createPort}/create/`);

        assert.equal((await fetch(`http://127.0.0.1:${port}/create/api/apps`)).status, 404);

        const siteInfo = await fetch(`http://127.0.0.1:${createPort}/create/api/site`);
        assert.equal(siteInfo.status, 200);
        assert.deepEqual(await siteInfo.json(), { origin: `http://127.0.0.1:${port}`, port });

        const crossOriginPost = await fetch(`http://127.0.0.1:${createPort}/create/api/apps`, {
            method: 'POST',
            headers: {
                'Origin': `http://127.0.0.1:${port}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name: 'EvilApp' }),
        });
        assert.equal(crossOriginPost.status, 403);
        // Apps and app services are never served on CREATE_PORT
        assert.equal((await fetch(`http://127.0.0.1:${createPort}/apps/Todo/index.html`)).status, 404);
        assert.equal((await fetch(`http://127.0.0.1:${createPort}/apps/Todo/api/todos`)).status, 404);
    } finally {
        proc.kill();
        await new Promise((resolve) => proc.once('exit', resolve));
    }
});

test('audit regressions: colons in API routes, NTFS trailing dots, theme CSS injection, HTML checks, template braces, and unbind release', async () => {
    // 1. Valid API routes with colons are allowed; NTFS trailing dots/spaces & ADS are blocked
    assert.equal(isServerOnlyRequest('/apps/MyApp/api/events/2026-12-18T12:00:00Z'), false);
    assert.equal(isServerOnlyRequest('/apps/Todo/api/services.js.'), true);
    assert.equal(isServerOnlyRequest('/apps/Todo/api/services.js%20'), true);
    assert.equal(isServerOnlyRequest('/apps/Todo/api./services.js'), true);
    assert.equal(isServerOnlyRequest('/apps/Todo/data./secret.json'), true);
    assert.equal(isServerOnlyRequest('/apps/Todo/api/services.js::$DATA'), true);

    // 2. Theme CSS injection / remote url() is rejected before writing
    const themesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-theme-sec-'));
    try {
        fs.writeFileSync(path.join(themesDir, 'themes.js'), "const themes = [\n    { name: 'default', label: 'Default' },\n];\nconst defaultTheme = 'default';\nexport { themes, defaultTheme };\n");
        const defaultCss = path.resolve('src/assets/css/theme.css');
        await assert.rejects(
            () => createTheme('BadTheme', {
                themesDir,
                defaultCss,
                values: { light: { '--m-bg': '#fff; } body { background: red; } :root { --x: 0' }, dark: { '--m-bg': '#000' } },
            }),
            /valid CSS/,
        );
        await assert.rejects(
            () => createTheme('RemoteTheme', {
                themesDir,
                defaultCss,
                values: { light: { '--m-backdrop': 'url(https://evil.example/bg.png)' }, dark: { '--m-backdrop': '#000' } },
            }),
            /valid CSS/,
        );
        assert.equal(fs.existsSync(path.join(themesDir, 'bad-theme.css')), false);
        assert.equal(fs.existsSync(path.join(themesDir, 'remote-theme.css')), false);
    } finally {
        fs.rmSync(themesDir, { recursive: true, force: true });
    }

    // 3. checkApp catches component index.html CSP violations, root index.html remote scripts/on*, and missing localization binding
    const appDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-html-check-'));
    try {
        fs.cpSync(path.resolve('create/Template'), appDir, { recursive: true });
        fs.writeFileSync(path.join(appDir, 'index.html'), fs.readFileSync(path.join(appDir, 'index.html'), 'utf8')
            .replaceAll('TemplateApplication', 'HtmlCheck')
            .replace('</head>', '<script src="https://evil.example/a.js"></script></head>')
            .replace('<body ', '<body onload="bad()" '));
        fs.writeFileSync(path.join(appDir, 'localization.js'), 'const other = { en: {} }; export { other };');
        fs.mkdirSync(path.join(appDir, 'components/Widget'), { recursive: true });
        fs.writeFileSync(path.join(appDir, 'components/Widget/index.js'), "import { buildComponent } from '../../../../lib/moonsault.js';\ncustomElements.define('c-widget', class extends HTMLElement { connectedCallback() { if (!buildComponent('', '', this)) { return; } } });\n");
        fs.writeFileSync(path.join(appDir, 'components/Widget/index.html'), '<button onclick="hack()">x</button>');
        fs.writeFileSync(path.join(appDir, 'components/Widget/index.css'), 'c-widget { display: block; }');
        const result = await checkApp(appDir, { appName: 'HtmlCheck' });
        const keys = result.problems.map((p) => `${p.rule}:${p.file}`);
        assert.ok(keys.includes('inline-event-handler:components/Widget/index.html'));
        assert.ok(keys.includes('inline-event-handler:index.html'));
        assert.ok(keys.includes('remote-import:index.html'));
        assert.ok(keys.includes('localization:localization.js'));
    } finally {
        fs.rmSync(appDir, { recursive: true, force: true });
    }

    // 4. module-graph handles quoted braces inside template interpolations
    const code = stripComments("const s = `${obj['}']}`;\nimport './real.js';\n");
    assert.deepEqual(findImports(code).map((i) => i.specifier), ['./real.js']);

    // 5. bind() cleanup stops calling detached callbacks on future updates
    const { bind } = await import('../../src/lib/bind.js');
    const model = {};
    const seen = [];
    const unbind = bind(model, 'count', 1, (v) => seen.push(v));
    model.count = 2;
    unbind();
    model.count = 3;
    assert.deepEqual(seen, [1, 2]);
});
