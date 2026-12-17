// The /apps/ page lists apps using text from each app's index.html, which
// anyone can edit, so it must be escaped. Only folders with an index.html are
// apps.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import appsIndex from '../../server/apps-index.js';

const { listApps, readDefaultApp, readIcon, readInstances, renderAppsPage } = appsIndex;

test('lists apps from their index.html, escaped, and marks the default', (t) => {
    const site = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-apps-'));
    t.after(() => fs.rmSync(site, { recursive: true, force: true }));
    const write = (rel, text) => {
        fs.mkdirSync(path.dirname(path.join(site, rel)), { recursive: true });
        fs.writeFileSync(path.join(site, rel), text);
    };
    write('index.html', '<body class="Shop" data-app="Shop"></body>');
    write('apps/Shop/index.html', '<title>Shop</title><meta name="description" content="Buy &amp; sell">');
    write('apps/Evil/index.html', '<title><img src=x onerror=alert(1)></title><meta name="description" content="&quot;><script>alert(1)</script>">');
    write('apps/Desk/index.html', '<title>Desk</title><meta name="description" content="Opens the site\'s apps.">');
    write('apps/NotAnApp/readme.txt', 'no index.html');
    write('apps/apps.txt', 'a file, not an app');

    const apps = listApps(path.join(site, 'apps'), readDefaultApp(site));
    assert.deepEqual(apps.map((app) => app.name), ['Desk', 'Evil', 'Shop']);
    assert.equal(apps.find((app) => app.name === 'Desk').description, 'Opens the site\'s apps.');
    assert.equal(apps.find((app) => app.name === 'Shop').isDefault, true);

    const page = renderAppsPage(apps);
    assert.ok(!page.includes('<img'), 'title is escaped');
    assert.ok(!page.includes('<script>'), 'description is escaped');
    // scripts load from files (the site bar, with the theme switch), never inline
    assert.ok(!/style=|<style|<script(?![^>]*\ssrc=)/.test(page), 'no inline styles or scripts (strict CSP)');
    assert.ok(page.includes('<script type="module" src="/lib/site-bar.js"></script>') && page.includes('<m-site-bar></m-site-bar>'));
    assert.ok(page.includes('href="/apps/Shop/"'));
});

test('apps.json lists icons only from inside each app', () => {
    assert.equal(readIcon('<link rel="icon" href="favicon.png">', 'Shop'), 'Shop/favicon.png');
    assert.equal(readIcon('<link href="./icon.svg" rel="shortcut icon">', 'Shop'), 'Shop/icon.svg');
    for (const href of ['https://example.com/x.png', '//example.com/x.png', '/favicon.png', '../Other/x.png', 'data:image/png;base64,AA']) {
        assert.equal(readIcon(`<link rel="icon" href="${href}">`, 'Shop'), '', href);
    }
    assert.equal(readIcon('<link rel="stylesheet" href="app.css">', 'Shop'), '');
});

test('no apps folder is an empty list, with a way to create one', () => {
    assert.deepEqual(listApps(path.join(os.tmpdir(), 'moonsault-no-such-folder')), []);
    assert.match(renderAppsPage([]), /node create app NAME/);
});

test('apps open in as many windows as asked for, unless index.html says single', () => {
    assert.equal(readInstances('<title>Notes</title>'), 'multiple');
    assert.equal(readInstances('<meta name="moonsault-instances" content="multiple">'), 'multiple');
    assert.equal(readInstances('<meta name="moonsault-instances" content="single">'), 'single');
    assert.equal(readInstances("<meta content=' Single ' name='moonsault-instances'>"), 'single');
    assert.equal(readInstances('<meta name="moonsault-instances" content="one">'), 'multiple');
    assert.equal(readInstances('<meta name="description" content="single">'), 'multiple');
});
