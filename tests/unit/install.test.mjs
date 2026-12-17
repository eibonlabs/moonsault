// Installing apps (create/create/api/services/install.js). The apps can come
// from other people's folders, so what's protected here is what they can't do:
// run code while they're only looked at, bring in files from elsewhere on the
// computer, replace an app, or be installed without being trusted.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import install from '../../create/create/api/services/install.js';

const { appSources, listInstallable, inspectApp, installApp, InstallError } = install;

/**
 * Makes a temporary site: an apps folder, an empty examples folder, and a
 * source folder `team` with an app `Orders`.
 *
 * @param {object} t - The test's context (the folder is removed after it).
 * @returns {{root: string, appsDir: string, team: string, app: string, sources: object[]}} The folders, and the sources.
 */
const makeSite = (t) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-install-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const [appsDir, examples, team] = ['apps', 'examples', 'team'].map((name) => path.join(root, name));
    const app = path.join(team, 'Orders');
    for (const dir of [appsDir, examples, path.join(app, 'api')]) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(path.join(app, 'index.html'), '<title>Team orders</title><link rel="icon" href="favicon.svg"><body data-app="Orders">');
    fs.writeFileSync(path.join(app, 'app.js'), '');
    fs.writeFileSync(path.join(app, 'favicon.svg'), '<svg/>');
    fs.writeFileSync(path.join(app, 'api', 'services.js'), 'module.exports = { start: () => {} };');
    return { root, appsDir, team, app, sources: appSources(team, examples) };
};

test('sources are examples/ and the APP_SOURCES folders, each with its own name', () => {
    const sources = appSources(' /a/apps, /b/apps,, ~/mine ,/a/apps', '/x/examples');
    assert.deepEqual(sources.map(({ name, outside }) => [name, outside]), [['examples', false], ['apps', true], ['apps-2', true], ['mine', true]]);
    assert.equal(sources[3].folder, path.join(os.homedir(), 'mine'));
});

test('an app is copied without saved data, hidden files, or node_modules, and can be changed', async (t) => {
    const { appsDir, app, sources } = makeSite(t);
    for (const file of ['data/orders.json', '.git/config', 'node_modules/x/index.js', 'components/Data/index.js', '.env']) {
        fs.mkdirSync(path.dirname(path.join(app, file)), { recursive: true });
        fs.writeFileSync(path.join(app, file), '');
    }
    fs.chmodSync(path.join(app, 'app.js'), 0o444);
    const details = await installApp('Orders', { sources, appsDir, trusted: true });
    assert.equal(details.service, true);
    const copied = fs.readdirSync(path.join(appsDir, 'Orders'), { recursive: true }).map((file) => file.split(path.sep).join('/'));
    assert.ok(copied.includes('components/Data/index.js'), 'a component named Data is not the data folder');
    for (const left of ['data', '.git', 'node_modules', '.env']) {
        assert.ok(!copied.includes(left), `${left} is left out`);
    }
    fs.writeFileSync(path.join(appsDir, 'Orders', 'app.js'), 'changed');
});

test('an app from outside has to be trusted, and never replaces another', async (t) => {
    const { appsDir, sources } = makeSite(t);
    await assert.rejects(installApp('Orders', { sources, appsDir }), (err) => err instanceof InstallError && err.needsTrust);
    assert.deepEqual(fs.readdirSync(appsDir), []);
    fs.mkdirSync(path.join(appsDir, 'Orders'));
    await assert.rejects(installApp('Orders', { sources, appsDir, trusted: true }), /already an app/);
    assert.deepEqual(fs.readdirSync(path.join(appsDir, 'Orders')), []);
});

test('looking at an app from outside runs none of its code', async (t) => {
    const { app, sources } = makeSite(t);
    // the way out of node:vm, which the check uses for localization.js
    fs.writeFileSync(path.join(app, 'localization.js'), 'this.constructor.constructor("return globalThis")().installTestRan = true; const localization = { en: { a: "A" } }; export { localization };');
    listInstallable({ sources });
    await inspectApp('Orders', 'team', sources);
    assert.equal(globalThis.installTestRan, undefined);
});

test('links in an app are refused, and its icon can only be its own file', async (t) => {
    const { root, appsDir, app, sources } = makeSite(t);
    assert.match(listInstallable({ sources, appsDir }).apps[0].icon, /^data:image\/svg\+xml;base64,/);
    fs.writeFileSync(path.join(root, 'secret.svg'), 'secret');
    fs.rmSync(path.join(app, 'favicon.svg'));
    try {
        fs.symlinkSync(path.join(root, 'secret.svg'), path.join(app, 'favicon.svg'));
    } catch {
        t.skip('links can\'t be made here (Windows needs a permission for it)');
        return;
    }
    assert.equal(listInstallable({ sources, appsDir }).apps[0].icon, '');
    await assert.rejects(installApp('Orders', { sources, appsDir, trusted: true }), /favicon\.svg is a link/);
    assert.deepEqual(fs.readdirSync(appsDir), []);
});

test('only apps in the sources can be named, and one in two sources needs its source', async (t) => {
    const { root, appsDir, team, app } = makeSite(t);
    const other = path.join(root, 'other');
    fs.cpSync(team, other, { recursive: true });
    const sources = appSources(`${team},${other}`, path.join(root, 'examples'));
    await assert.rejects(inspectApp('../team/Orders', 'team', sources), InstallError);
    await assert.rejects(inspectApp('Orders', app, sources), /no source named/);
    await assert.rejects(installApp('Orders', { sources, appsDir, trusted: true }), /more than one source: team, other/);
});

test('a source can be one app, named by its index.html, and a missing folder is explained', (t) => {
    const { root, app } = makeSite(t);
    const repository = path.join(root, 'orders-app');
    fs.renameSync(app, repository);
    const { sources, apps } = listInstallable({ sources: appSources(`${repository},${root}/gone`, path.join(root, 'examples')), appsDir: root });
    assert.deepEqual(apps.map(({ name, source, title }) => [name, source, title]), [['Orders', 'orders-app', 'Team orders']]);
    assert.match(sources[2].problem, /doesn't exist/);
});
