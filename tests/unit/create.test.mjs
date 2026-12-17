// moonsault create (create/create/api/services/helpers.js), used by both the
// GUI and the command line app. Names are the safety boundary: they become
// file paths and code in routes.js.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import helpers from '../../create/create/api/services/helpers.js';

const { normalizeName, isValidName, appExists, toKebabCase, tagName, routeFor, addRouteToSource, RoutesFileError } = helpers;

test('names are trimmed, and missing input is empty', () => {
    assert.equal(normalizeName('  My App '), 'MyApp');
    assert.equal(normalizeName(undefined), '');
    assert.equal(normalizeName(null), '');
});

test('names that could escape src/apps or inject code are rejected', () => {
    for (const name of ['TestApp', 'a', 'Page2', 'myComponent']) {
        assert.equal(isValidName(name), true, `${name} should be valid`);
    }
    // empty, path traversal, quotes (code injection into routes.js),
    // separators, leading digits, and non-strings
    for (const name of ['', '../escaped', '..', 'a/b', 'a\\b', "x'", 'x"', 'my-page', '1abc', 'a.b', undefined, null, {}]) {
        assert.equal(isValidName(name), false, `${String(name)} should be invalid`);
    }
    assert.equal(appExists('../apps'), false);
    assert.equal(appExists('DoesNotExist123'), false);
});

test('element names and routes are kebab-case', () => {
    assert.equal(toKebabCase('TodoList'), 'todo-list');
    assert.equal(toKebabCase('HTMLParser'), 'html-parser');
    assert.equal(toKebabCase('Page2'), 'page2');
    assert.equal(toKebabCase('myComponent'), 'my-component');
    assert.equal(tagName('components', 'TodoList'), 'c-todo-list');
    assert.equal(tagName('pages', 'TodoList'), 'p-todo-list');
    assert.equal(routeFor('TodoList'), '#/todo-list');
});

const templateRoutes = fs.readFileSync(new URL('../../create/Template/routes.js', import.meta.url), 'utf8');

test('routes.js: a page is added to the template\'s routes.js, which stays valid JavaScript', () => {
    const added = addRouteToSource(templateRoutes, 'TodoList');
    assert.ok(added.includes("import './pages/Home/index.js';\nimport './pages/TodoList/index.js';"), added);
    assert.ok(added.includes("    '#/home': 'p-home',\n    '#/todo-list': 'p-todo-list'\n};"), added);
    assert.ok(added.includes("const defaultRoute = '#/home';"));
    const evaluate = (source) => new Function(source.replace(/^import .*$/gm, '').replace(/^export .*$/m, 'return { routes, defaultRoute, errorRoute };'))();
    assert.equal(evaluate(added).routes['#/todo-list'], 'p-todo-list');
    assert.equal(evaluate(added).defaultRoute, '#/home');
});

test('routes.js: double quotes, a trailing comma, comments with quotes, and 2-space indents', () => {
    const custom = [
        'import "./pages/Home/index.js"; // home "page"',
        '',
        'const routes = {',
        '  "#/home": "p-home", // the home page\'s route',
        '  /* errors */ "#/error": "p-error",',
        '};',
        '',
        'export { routes };',
        '',
    ].join('\n');
    const customAdded = addRouteToSource(custom, 'Settings');
    assert.ok(customAdded.includes('import "./pages/Home/index.js"; // home "page"\nimport "./pages/Settings/index.js";'), customAdded);
    assert.ok(customAdded.includes('"#/error": "p-error",\n  "#/settings": "p-settings"\n};'), customAdded);
});

test('routes.js: last route without a comma, followed by a comment', () => {
    const noComma = "import './pages/Home/index.js';\nconst routes = {\n    '#/home': 'p-home' // last\n};\nexport { routes };\n";
    const noCommaAdded = addRouteToSource(noComma, 'About');
    assert.ok(noCommaAdded.includes("'#/home': 'p-home', // last\n    '#/about': 'p-about'\n};"), noCommaAdded);
});

test('routes.js: an empty routes object', () => {
    const empty = addRouteToSource('const routes = {};\nexport { routes };\n', 'Home');
    assert.ok(empty.startsWith("import './pages/Home/index.js';\n"), empty);
    assert.ok(empty.includes("const routes = {\n    '#/home': 'p-home'\n};"), empty);
});

test('routes.js: errors instead of a broken file', () => {
    assert.throws(() => addRouteToSource(templateRoutes, 'Home'), RoutesFileError);
    assert.throws(() => addRouteToSource('export const pages = [];', 'Home'), RoutesFileError);
    assert.throws(() => addRouteToSource("const routes = { '#/a': 'p-a'", 'Home'), RoutesFileError);
});

// Updating a desktop replaces its code, so it must never touch the
// developer's own files, and must keep a copy of what it replaces.
test('updating a desktop app replaces its code, keeps its own files, and backs it up', async (t) => {
    const os = await import('node:os');
    const path = await import('node:path');
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-update-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const appsDir = path.join(root, 'apps');
    const backupsDir = path.join(root, 'backups');
    await helpers.createApp('Desk', { desktop: true, appsDir });
    await helpers.createApp('Plain', { appsDir });
    const app = (rel) => path.join(appsDir, 'Desk', rel);

    // nothing to do for a new desktop: no backup
    const fresh = await helpers.updateDesktop('Desk', { appsDir, backupsDir });
    assert.deepEqual(fresh, { backup: null, updated: [], added: [], removed: [], keptDifferent: [] });
    assert.equal(fs.existsSync(backupsDir), false);

    // an older desktop: old code, a leftover starter page, the developer's own settings and component
    fs.writeFileSync(app('pages/Desktop/index.js'), '// old desktop code\n');
    fs.rmSync(app('layout.js'));
    fs.mkdirSync(app('pages/Error'), { recursive: true });
    fs.writeFileSync(app('pages/Error/index.js'), '// starter page\n');
    fs.writeFileSync(app('config.js'), 'const config = { remoteApps: ["mine"] };\nexport { config };\n');
    fs.mkdirSync(app('components/Weather'), { recursive: true });
    fs.writeFileSync(app('components/Weather/index.js'), '// my component\n');

    const result = await helpers.updateDesktop('Desk', { appsDir, backupsDir });
    assert.deepEqual(result.updated, ['pages/Desktop/index.js']);
    assert.deepEqual(result.added, ['layout.js']);
    assert.deepEqual(result.removed, ['pages/Error']);
    assert.deepEqual(result.keptDifferent, ['config.js']);
    assert.equal(fs.readFileSync(app('pages/Desktop/index.js'), 'utf8'), fs.readFileSync(path.join(helpers.DESKTOP_DIR, 'pages/Desktop/index.js'), 'utf8'));
    assert.match(fs.readFileSync(app('config.js'), 'utf8'), /"mine"/);
    assert.equal(fs.readFileSync(app('components/Weather/index.js'), 'utf8'), '// my component\n');
    assert.equal(fs.existsSync(app('pages/Error')), false);
    // the backup is the app as it was
    assert.equal(fs.readFileSync(path.join(result.backup, 'pages/Desktop/index.js'), 'utf8'), '// old desktop code\n');
    assert.equal(fs.existsSync(path.join(result.backup, 'pages/Error/index.js')), true);
    assert.match(helpers.describeDesktopUpdate('Desk', result), /Kept your config\.js/);

    // only desktops, and only apps that exist
    await assert.rejects(helpers.updateDesktop('Plain', { appsDir, backupsDir }), /isn't a desktop app/);
    await assert.rejects(helpers.updateDesktop('Nope', { appsDir, backupsDir }), /doesn't exist/);
    await assert.rejects(helpers.updateDesktop('../apps', { appsDir, backupsDir }), /doesn't exist/);
});

test('deleting an app moves it to backups with its data, and only its own default is cleared', async (t) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-delete-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const [appsDir, backupsDir, indexFile] = ['apps', 'backups', 'index.html'].map((name) => path.join(root, name));
    const options = { appsDir, backupsDir, indexFile, now: new Date('2026-01-02T03:04:05Z') };
    const addApp = (name) => {
        fs.mkdirSync(path.join(appsDir, name, 'data'), { recursive: true });
        fs.writeFileSync(path.join(appsDir, name, 'data', 'saved.json'), name);
    };
    ['One', 'OneMore'].forEach(addApp);
    fs.writeFileSync(indexFile, '<head></head><body class="OneMore" data-app="OneMore" lang="en">\n</body>');

    const first = await helpers.deleteApp('One', options);
    assert.equal(first.wasDefault, false);
    assert.equal(fs.readFileSync(path.join(first.backup, 'data', 'saved.json'), 'utf8'), 'One');
    assert.deepEqual(fs.readdirSync(appsDir), ['OneMore']);
    assert.match(fs.readFileSync(indexFile, 'utf8'), /data-app="OneMore"/);

    // the same name in the same second doesn't replace the first copy
    addApp('One');
    assert.notEqual((await helpers.deleteApp('One', options)).backup, first.backup);

    assert.equal((await helpers.deleteApp('OneMore', options)).wasDefault, true);
    assert.equal(fs.readFileSync(indexFile, 'utf8'), '<head></head><body lang="en">\n</body>');
    for (const name of ['../backups', '..', '', 'Gone']) {
        await assert.rejects(helpers.deleteApp(name, options));
    }
});
