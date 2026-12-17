// The build (build/build.js) makes public/ for deployment. Backend service
// code must never be copied there, and the module preloads must point at the
// files the app really loads.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import build from '../../build/build.js';

test('builds public/: no service code, preloads, and nothing stale', async (t) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-build-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const src = path.join(root, 'src');
    const out = path.join(root, 'public');
    const write = (rel, text) => {
        fs.mkdirSync(path.dirname(path.join(src, rel)), { recursive: true });
        fs.writeFileSync(path.join(src, rel), text);
    };
    write('index.html', '<html><head></head><body data-app="Shop"></body></html>');
    write('lib/moonsault.js', "import './router.js';");
    write('lib/router.js', '');
    write('apps/Shop/index.html', '<html><head><title>Shop</title></head><body data-app="Shop"></body></html>');
    write('apps/Shop/app.js', "import '../../lib/moonsault.js';\nimport { routes } from './routes.js';\n// import './commented.js';\nimport('./lazy.js');");
    write('apps/Shop/routes.js', 'export const routes = {};');
    write('apps/Shop/lazy.js', '');
    write('apps/Shop/api/services.js', 'module.exports = { start() {} };');
    write('apps/Shop/api/services/orders.js', 'secret();');
    write('apps/Shop/api/seed.json', '[]');
    write('apps/Shop/.DS_Store', '');
    fs.mkdirSync(path.join(out, 'apps', 'Old'), { recursive: true });
    fs.writeFileSync(path.join(out, 'apps', 'Old', 'app.js'), 'stale');

    await build.buildSite({ srcDir: src, publicDir: out });

    assert.ok(!fs.existsSync(path.join(out, 'apps/Shop/api/services.js')));
    assert.ok(!fs.existsSync(path.join(out, 'apps/Shop/api/services/orders.js')));
    assert.ok(fs.existsSync(path.join(out, 'apps/Shop/api/seed.json')), 'data files are copied');
    assert.ok(!fs.existsSync(path.join(out, 'apps/Shop/.DS_Store')), 'hidden files are not copied');
    assert.ok(!fs.existsSync(path.join(out, 'apps/Old')), 'removed apps are removed');
    assert.equal(fs.readFileSync(path.join(out, 'apps/Shop/routes.js'), 'utf8'), 'export const routes = {};', 'code is copied as it is');

    const preloads = (rel) => [...fs.readFileSync(path.join(out, rel), 'utf8').matchAll(/rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(preloads('apps/Shop/index.html'), ['app.js', '../../lib/moonsault.js', 'routes.js', '../../lib/router.js']);
    assert.deepEqual(preloads('index.html'), ['apps/Shop/app.js', 'lib/moonsault.js', 'apps/Shop/routes.js', 'lib/router.js']);

    // the list of apps, for launchers like the desktop app
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, 'apps/apps.json'), 'utf8')), {
        apps: [{ name: 'Shop', title: 'Shop', description: '', icon: '', url: 'Shop/', instances: 'multiple' }],
    });

    // a second build changes nothing
    assert.deepEqual(await build.buildSite({ srcDir: src, publicDir: out }), { copied: 0, removed: 0 });
});
