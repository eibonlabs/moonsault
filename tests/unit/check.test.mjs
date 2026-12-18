// The app checker (create/create/api/services/check.js), used by
// `node create check`, the create GUI, and AI assistants to keep apps within
// the moonsault rules. These tests make sure the template and the example
// apps (examples/) pass, and that typical mistakes (another framework, npm packages,
// build-only files, inline code, outside connections) are caught.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import checker from '../../create/create/api/services/check.js';

import helpers from '../../create/create/api/services/helpers.js';

const { checkApp } = checker;
const { createApp } = helpers;
const root = new URL('../..', import.meta.url).pathname;

// what a new app is told until it has its own icon
const STARTER_ICON_WARNING = ['warning app-icon index.html'];
const problemList = (result) => result.problems.map((p) => `${p.severity} ${p.rule} ${p.file}`);

test('the template and the example apps follow the rules', async () => {
    // the starter has the generic icon that new apps are asked to replace
    assert.deepEqual(problemList(await checkApp(path.join(root, 'create/Template'), { appName: 'TemplateApplication' })), STARTER_ICON_WARNING);
    for (const [dir, appName] of [['examples/Todo', 'Todo'], ['examples/Inventory', 'Inventory'], ['examples/Notes', 'Notes'], ['examples/EquipmentCheckout', 'EquipmentCheckout'], ['examples/ThemeGallery', 'ThemeGallery'], ['examples/CesiumC2Example', 'CesiumC2Example']]) {
        const result = await checkApp(path.join(root, dir), { appName });
        assert.deepEqual(result.problems, [], `${dir} has problems`);
    }
});

// new apps are made by helpers.createApp, in a temporary folder here
const createTempApp = async (t, name, options) => {
    const appsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-create-'));
    t.after(() => fs.rmSync(appsDir, { recursive: true, force: true }));
    await createApp(name, { ...options, appsDir });
    return path.join(appsDir, name);
};
const filesIn = (dir) => fs.readdirSync(dir, { recursive: true })
    .map((file) => String(file).split(path.sep).join('/'))
    .filter((file) => fs.statSync(path.join(dir, file)).isFile())
    .sort();

test('new apps follow the rules: starter, with the demo, and desktop', async (t) => {
    for (const [kind, options] of [['starter', {}], ['demo', { demo: true }], ['desktop', { desktop: true }]]) {
        const appDir = await createTempApp(t, 'NewApp', options);
        const result = await checkApp(appDir);
        // a desktop comes with its own icon; other new apps are asked for one
        assert.deepEqual(problemList(result), kind === 'desktop' ? [] : STARTER_ICON_WARNING, `a new ${kind} app has problems`);
        assert.match(fs.readFileSync(path.join(appDir, 'index.html'), 'utf8'), /<title>NewApp<\/title>/, `a new ${kind} app is titled with its name`);
    }
});

test('a desktop app has no starter pages it doesn\'t use, and can\'t also have the demo', async (t) => {
    const appDir = await createTempApp(t, 'Desk', { desktop: true });
    for (const unused of ['components/Header', 'components/Footer', 'pages/Home', 'pages/Error']) {
        assert.ok(!fs.existsSync(path.join(appDir, unused)), `${unused} is left in a desktop app`);
    }
    await assert.rejects(createTempApp(t, 'Both', { demo: true, desktop: true }), /not both/);
});

test('a new app without the demo has none of the demo files', async (t) => {
    const appDir = await createTempApp(t, 'NewApp', { demo: false });
    const files = new Set(filesIn(appDir));
    const replaced = [];
    for (const file of filesIn(path.join(root, 'create/Demo'))) {
        if (files.has(file)) {
            replaced.push(file);
        }
    }
    // the demo only adds files, apart from the few starter files it replaces
    assert.deepEqual(replaced, ['api/services.js', 'assets/lib/libraries.json', 'components/Header/html.js', 'localization.js', 'pages/Home/html.js', 'routes.js']);
    for (const file of replaced) {
        assert.notEqual(fs.readFileSync(path.join(appDir, file), 'utf8'), fs.readFileSync(path.join(root, 'create/Demo', file), 'utf8'), `${file} is the demo version`);
    }
});

test('windows need lib/windows.js imported somewhere in the app', async (t) => {
    const appDir = await createTempApp(t, 'Desk', { demo: false });
    const page = path.join(appDir, 'pages/Home');
    fs.writeFileSync(path.join(page, 'html.js'), 'const html = `<m-desktop><m-window data-title="A"><p>a</p></m-window></m-desktop>`;\nexport default html;\n');
    const windowsRules = async () => (await checkApp(appDir)).problems.filter((p) => p.rule === 'windows-import').map((p) => p.file);
    assert.deepEqual(await windowsRules(), ['pages/Home/html.js']);
    const index = path.join(page, 'index.js');
    fs.writeFileSync(index, fs.readFileSync(index, 'utf8').replace("import html from './html.js';", "import '../../../../lib/windows.js';\nimport html from './html.js';"));
    assert.deepEqual(await windowsRules(), []);
});

test('buildComponent\'s result is used, unless disconnectedCallback undoes work that is redone on every connect', async (t) => {
    const appDir = await createTempApp(t, 'Guard', { demo: false });
    const index = path.join(appDir, 'pages/Home/index.js');
    const original = fs.readFileSync(index, 'utf8');
    const callback = (body) => original.replace(/connectedCallback\(\) \{[\s\S]*?\n {4}\}/, `connectedCallback() {\n${body}\n    }`);
    const guardWarnings = async (source) => {
        fs.writeFileSync(index, source);
        return (await checkApp(appDir)).problems.filter((p) => p.rule === 'build-guard').map((p) => p.file);
    };
    // the result ignored, with nothing undone on disconnect: a move would set it up again
    assert.deepEqual(await guardWarnings(callback('        buildComponent(html, css, this);\n        this.classList.add(\'ready\');')), ['pages/Home/index.js']);
    // the usual guard
    assert.deepEqual(await guardWarnings(callback('        if (!buildComponent(html, css, this)) {\n            return;\n        }')), []);
    // one-time setup inside the if, and work redone on every connect that disconnectedCallback undoes
    const everyConnect = callback([
        '        if (buildComponent(html, css, this)) {',
        "            this.classList.add('ready');",
        '        }',
        "        document.addEventListener('keydown', this.onKey);",
    ].join('\n')).replace(/\n\}\);\s*$/, "\n    disconnectedCallback() {\n        document.removeEventListener('keydown', this.onKey);\n    }\n});\n");
    assert.deepEqual(await guardWarnings(everyConnect), []);
    // with nothing to set up once, the result doesn't matter
    assert.deepEqual(await guardWarnings(everyConnect.replace(/if \(buildComponent\(html, css, this\)\) \{\n.*\n {8}\}/, 'buildComponent(html, css, this);')), []);
});

test('paths relative to the page, and data-localize on elements with content, get a warning', async (t) => {
    const appDir = await createTempApp(t, 'NewApp');
    const home = path.join(appDir, 'pages/Home');
    const warnings = async (html, css = '', code = '') => {
        fs.writeFileSync(path.join(home, 'html.js'), `const html = \`\n${html}\n\`;\nexport default html;\n`);
        fs.writeFileSync(path.join(home, 'css.js'), `const css = \`\n${css}\n\`;\nexport default css;\n`);
        fs.writeFileSync(path.join(appDir, 'extra.js'), code);
        return (await checkApp(appDir)).problems.filter((p) => ['asset-path', 'localize-text'].includes(p.rule)).map((p) => `${p.rule} ${path.basename(p.file)}`);
    };
    const asset = (file) => `asset-path ${file}`;

    // not found when the app is the site's default app
    assert.deepEqual(await warnings('<img src="assets/a.png" alt="">'), [asset('html.js')]);
    assert.deepEqual(await warnings('<video poster="./a.jpg"></video><img srcset="a.png 1x, b.png 2x" alt="">'), [asset('html.js'), asset('html.js')]);
    assert.deepEqual(await warnings('<p>a</p>', 'p-home { background: url("../../assets/a.png"); } p-home p { background: url(assets/b.png) }'), [asset('css.js'), asset('css.js')]);
    assert.deepEqual(await warnings('<p>a</p>', '', "fetch('api/orders'); image.src = 'assets/a.png';"), [asset('extra.js'), asset('extra.js')]);
    // fine: the app's path, data: and other addresses, fragments, and names that only look alike
    assert.deepEqual(await warnings(
        '<img src="${moonsault.currentAppPath}assets/a.png" alt=""><img src="data:image/png;base64,AA.png" alt=""><c-markdown data-src="Help.md"></c-markdown>',
        'p-home { background: url("${moonsault.currentAppPath}assets/a.png"); fill: url(#shade); }',
        'const url = (id) => `${moonsault.currentAppPath}api/${id}`; fetch(url(item.id)); fetch(`${moonsault.currentAppPath}api/a`); document.querySelector(\'img[src="a.png"]\');',
    ), []);

    // data-localize replaces everything in its element
    assert.deepEqual(await warnings('<label class="a > b" data-localize="homeTitle">Name <input name="name"></label>'), ['localize-text html.js']);
    assert.deepEqual(await warnings('<label><input data-localize="homeTitle" name="name"></label>'), ['localize-text html.js']);
    assert.deepEqual(await warnings('<label><span data-localize="homeTitle">Name</span> <input name="name"></label><h2 data-localize="homeTitle"></h2><p>a</p>'), []);
});

test('services save in the app\'s data folder, and what\'s in it isn\'t checked', async (t) => {
    const appDir = await createTempApp(t, 'Saver', { demo: false });
    const service = path.join(appDir, 'api/services.js');
    const dataWarnings = async () => (await checkApp(appDir)).problems.filter((p) => p.rule === 'data-dir').map((p) => `${p.file}:${p.line}`);
    assert.deepEqual(await dataWarnings(), []);
    // saving somewhere of its own choosing (here, the folder the server runs in)
    fs.writeFileSync(service, [
        "const fs = require('fs');",
        '',
        '/**',
        ' * Starts the services.',
        ' *',
        ' * @param {object} app - The server\'s app.',
        ' * @param {string} appName - The app\'s name.',
        ' */',
        'const start = (app, appName) => {',
        "    fs.writeFileSync('saved.json', '{}');",
        '};',
        '',
        'module.exports = { start };',
        '',
    ].join('\n'));
    assert.deepEqual(await dataWarnings(), ['api/services.js:10']);
    // saving in the data folder the server passes
    fs.writeFileSync(service, fs.readFileSync(service, 'utf8')
        .replace("const fs = require('fs');", "const fs = require('fs');\nconst path = require('path');")
        .replace(" * @param {string} appName - The app's name.\n", " * @param {string} appName - The app's name.\n * @param {object} options\n * @param {string} options.dataDir - The app's data folder.\n")
        .replace('(app, appName) =>', '(app, appName, { dataDir }) =>')
        .replace("fs.writeFileSync('saved.json', '{}');", "fs.mkdirSync(dataDir, { recursive: true });\n    fs.writeFileSync(path.join(dataDir, 'saved.json'), '{}');"));
    assert.deepEqual(await dataWarnings(), []);
    // saved data, even data that looks like code, is left alone
    fs.mkdirSync(path.join(appDir, 'data'));
    fs.writeFileSync(path.join(appDir, 'data/export.js'), "import React from 'react';\n");
    assert.deepEqual((await checkApp(appDir)).problems.filter((p) => p.file.startsWith('data/')), []);
});

test('third-party libraries: their own files are allowed, their imports and the list are checked', async (t) => {
    const appDir = await createTempApp(t, 'Geo', { demo: false });
    const write = (rel, text) => {
        fs.mkdirSync(path.dirname(path.join(appDir, rel)), { recursive: true });
        fs.writeFileSync(path.join(appDir, rel), text);
    };
    // a library as it comes from npm: package.json, type definitions, its own modules
    write('assets/lib/globe/package.json', '{ "name": "globe" }');
    write('assets/lib/globe/globe.d.ts', 'export declare const globe: number;');
    write('assets/lib/globe/globe.js', "import { util } from './util.js';\nimport { Vector3 } from 'three';\nexport const globe = util;");
    write('assets/lib/globe/util.js', 'export const util = 1; const template = `import "${name}"`;');
    write('assets/lib/widgets/widgets.css', '.logo { background: url("https://example.com/logo.png"); }');
    write('assets/lib/libraries.json', JSON.stringify({ globe: { version: '2.0.0', source: 'npm package globe' }, removed: { version: '1', license: 'MIT', source: 'x' } }));
    // the app loads the library when it's needed
    write('pages/Home/index.js', `${fs.readFileSync(path.join(appDir, 'pages/Home/index.js'), 'utf8')}\n/** Loads the globe library. @returns {Promise<object>} */\nconst loadGlobe = () => import('../../assets/lib/globe/globe.js');\nexport { loadGlobe };\n`);

    // (the starter's icon is another matter)
    const found = (await checkApp(appDir)).problems.filter((p) => p.rule !== 'app-icon').map((p) => `${p.severity} ${p.rule} ${p.file}`);
    assert.deepEqual(found.sort(), [
        'error library-bare-import assets/lib/globe/globe.js', // 'three' can't load in a browser
        'error library-list assets/lib/libraries.json', // globe has no license
        'warning library-list assets/lib/libraries.json', // "removed" isn't there
        'warning library-remote-url assets/lib/widgets/widgets.css',
        'warning library-unlisted assets/lib/widgets',
    ].sort());

    write('assets/lib/libraries.json', '{ not json');
    assert.ok((await checkApp(appDir)).problems.some((p) => p.rule === 'library-list' && p.severity === 'error'));
});

test('a hodgepodge app is caught', async (t) => {
    // start from the (clean) template, then add the kinds of mistakes to catch
    const appDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-check-'));
    t.after(() => fs.rmSync(appDir, { recursive: true, force: true }));
    fs.cpSync(path.join(root, 'create/Template'), appDir, { recursive: true });
    const write = (rel, text) => {
        fs.mkdirSync(path.dirname(path.join(appDir, rel)), { recursive: true });
        fs.writeFileSync(path.join(appDir, rel), text);
    };

    write('components/Cart/index.js', `
        import React, { useState } from 'react';
        import { format } from 'https://cdn.example.com/format.js';
        import html from './html';
        import data from '../../api/services/getContent.js';
        const fs = require('fs');
        customElements.define('shopping-cart', class extends HTMLElement {
            connectedCallback() {
                buildComponent('c-cart', html, '', this);
                this.attachShadow({ mode: 'open' });
                this.innerHTML = \`<p>\${this.dataset.name}</p>\`;
                eval('1');
                fetch('https://api.example.com/cart');
            }
        });
    `);
    write('components/Cart/html.js', 'export default `<div style="color:red" onclick="go()" className="cart"><script>x()</script><span data-localize="noSuchKey"></span></div>`;');
    write('components/Cart/css.js', 'export default `@import url(https://fonts.example.com/font.css);`;');
    write('components/Cart/Widget.tsx', 'export const Widget = () => <div />;');
    write('package.json', '{}');
    fs.appendFileSync(path.join(appDir, 'routes.js'), '\n// a route to a page that does not exist\n');
    fs.writeFileSync(path.join(appDir, 'routes.js'), fs.readFileSync(path.join(appDir, 'routes.js'), 'utf8').replace("'#/home': 'p-home'", "'#/home': 'p-home',\n    '#/Cart': 'p-cart'"));
    write('api/services.js', 'export const start = () => {};');
    write('api/services/orders.js', "const express = require('express');\nconst fs = require('node:fs');\nconst db = require('some-db-client');");

    const result = await checkApp(appDir, { appName: 'TemplateApplication' });
    const rules = new Set(result.problems.map((p) => p.rule));
    for (const rule of [
        'bare-import', 'remote-import', 'import-extension', 'import-service', 'require-in-browser',
        'foreign-framework', 'build-component', 'element-name', 'shadow-dom', 'innerhtml-interpolation', 'eval',
        'absolute-url', 'inline-style-attribute', 'inline-event-handler', 'inline-script', 'localization-key',
        'remote-css', 'build-only-file', 'npm-package', 'route-format', 'route-page-missing', 'service-entry',
        'service-express', 'service-package',
    ]) {
        assert.ok(rules.has(rule), `expected a "${rule}" problem; got ${[...rules].join(', ')}`);
    }
    assert.ok(result.errors > 0);
    // every problem explains itself
    assert.ok(result.problems.every((p) => p.message.length > 20 && p.file !== undefined));
});

test('moonsault-instances in index.html must be single or multiple', async (t) => {
    const appDir = await createTempApp(t, 'Notes', { demo: false });
    const index = path.join(appDir, 'index.html');
    const instancesRule = async () => (await checkApp(appDir)).problems.filter((p) => p.rule === 'instances').length;
    assert.equal(await instancesRule(), 0, 'the starter says multiple');
    fs.writeFileSync(index, fs.readFileSync(index, 'utf8').replace('content="multiple"', 'content="single"'));
    assert.equal(await instancesRule(), 0);
    fs.writeFileSync(index, fs.readFileSync(index, 'utf8').replace('content="single"', 'content="one"'));
    assert.equal(await instancesRule(), 1);
});

test('apps are asked for their own icon: none, or the starter\'s, gets a warning', async (t) => {
    const appDir = await createTempApp(t, 'IconApp', {});
    const iconRule = async () => (await checkApp(appDir)).problems.filter((p) => p.rule === 'app-icon').map((p) => p.severity);
    const index = path.join(appDir, 'index.html');
    const html = fs.readFileSync(index, 'utf8');
    assert.deepEqual(await iconRule(), ['warning']);

    // its own icon
    fs.writeFileSync(path.join(appDir, 'favicon.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#2b95f0"/></svg>');
    fs.writeFileSync(index, html.replace(/<link rel="shortcut icon" href="favicon.png">/, '<link rel="icon" href="favicon.svg">'));
    assert.deepEqual(await iconRule(), []);

    // a different PNG of its own is fine too
    fs.writeFileSync(path.join(appDir, 'favicon.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]));
    fs.writeFileSync(index, html);
    assert.deepEqual(await iconRule(), []);

    // no icon at all
    fs.writeFileSync(index, html.replace(/<link rel="(shortcut icon|apple-touch-icon)"[^>]*>\n?/g, ''));
    assert.deepEqual(await iconRule(), ['warning']);
});

test('a service that keeps something going needs a stop()', async (t) => {
    const appDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-check-stop-'));
    t.after(() => fs.rmSync(appDir, { recursive: true, force: true }));
    fs.mkdirSync(path.join(appDir, 'api', 'services'), { recursive: true });
    const warnings = async (exported, code) => {
        fs.writeFileSync(path.join(appDir, 'api', 'services.js'), `const start = () => {}; const stop = () => {}; module.exports = ${exported};`);
        fs.writeFileSync(path.join(appDir, 'api', 'services', 'prices.js'), code);
        return (await checkApp(appDir)).problems.filter((p) => p.rule === 'service-stop').length;
    };
    assert.equal(await warnings('{ start }', 'setInterval(() => {}, 1000);'), 1);
    assert.equal(await warnings('{ start, stop }', 'setInterval(() => {}, 1000);'), 0);
    assert.equal(await warnings('{ start }', 'setTimeout(() => {}, 10); // setInterval(x)'), 0);
});
