// Documentation comments (server/doc-comments.js): read by `npm run docs`
// (build/docs.js), the API explorer (server/api-docs.js), and the checker.
// These tests protect the reader from code that looks like comments (strings,
// regular expressions, template literals), the rules the checker and the docs
// rely on, and that the API reference in docs/wiki/api matches the source.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import docComments from '../../server/doc-comments.js';
import apiDocs from '../../server/api-docs.js';
import checker from '../../create/create/api/services/check.js';

const { readSource, checkDeclaration, undocumented, parseComment, readTags } = docComments;
const root = new URL('../..', import.meta.url).pathname;

test('comment-like text in strings, regular expressions, and templates is not a comment', () => {
    const source = [
        "const a = '/** not a comment */';",
        'const b = /\\/\\*[^*]*\\*\\//g;',
        'const c = `${ { x: "/**" }.x } and ${`/** nested */`}`;',
        '',
        '/**',
        ' * Adds two numbers.',
        ' *',
        ' * @param {number} x - The first.',
        ' * @param {number} y - The second.',
        ' * @returns {number}',
        ' */',
        'export const add = (x, y) => x + y;',
    ].join('\n');
    const result = readSource(source);
    const add = result.declarations.find((d) => d.name === 'add');
    assert.equal(add.kind, 'function');
    assert.equal(add.exported, true);
    assert.deepEqual(add.params, ['x', 'y']);
    assert.equal(add.doc.description, 'Adds two numbers.');
    assert.equal(add.line, 12);
    assert.deepEqual(result.problems, []);
    assert.deepEqual(result.declarations.map((d) => d.name), ['a', 'b', 'c', 'add']);
});

test('class members belong to their class, and lifecycle callbacks need no comment', () => {
    const source = [
        "const componentName = 'c-todo-list';",
        'customElements.define(componentName, class extends HTMLElement {',
        '    connectedCallback() {',
        '        if (true) { this.refresh(); }',
        '    }',
        '',
        '    /** Shows the todos again. */',
        '    refresh() {}',
        '',
        '    /** The number of todos. */',
        '    get count() { return 1; }',
        '',
        '    set count(value) {}',
        '',
        '    clear(all) {}',
        '',
        '    #hidden() {}',
        '});',
        '',
        'function helper(a) { return a; }',
    ].join('\n');
    const { declarations } = readSource(source);
    const members = declarations.filter((d) => d.owner === 'c-todo-list').map((d) => d.name);
    assert.deepEqual(members, ['connectedCallback', 'refresh', 'count', 'count', 'clear', '#hidden']);
    // the setter shares the getter's comment; clear and helper have none
    assert.deepEqual(undocumented(declarations).map((d) => d.name), ['clear', 'helper']);
});

test('function fields and the methods of exported objects need a comment; values and private objects don\'t', () => {
    const source = [
        'const store = {',
        "    list: () => fetch('/x'),",
        '    async add(item) { return item; },',
        '    get count() { return 1; },',
        '    size: 3,',
        '};',
        "const MESSAGES = { added: (name) => name + ' was added' };",
        '/** A panel. */',
        'class Panel extends HTMLElement {',
        "    render = () => { this.textContent = 'x'; };",
        '    onPick = event => event;',
        '    load = async (id) => id;',
        '    #hidden = () => 1;',
        '    total = (1 + 2) * 3;',
        "    label = 'Panel';",
        '    connectedCallback() {}',
        '}',
        'export { store, Panel };',
    ].join('\n');
    const missing = undocumented(readSource(source).declarations).map((d) => `${d.owner}.${d.name}(${(d.params || []).join(',')})`);
    assert.deepEqual(missing, ['store.list()', 'store.add(item)', 'store.count()', 'Panel.render()', 'Panel.onPick(event)', 'Panel.load(id)']);
});

test('tags are read with their types, names, optional parts, and defaults', () => {
    const problems = [];
    const doc = readTags(parseComment([
        '/**',
        ' * Opens a window.',
        ' *',
        ' * ```',
        ' * @notATag inside a code block',
        ' * ```',
        ' * @param {{title: string, width: number}} options - What to open.',
        " * @param {string} [options.title='Untitled'] - The title.",
        ' * @returns {Promise<HTMLElement>} The window.',
        ' * @example',
        ' *     open({ title: "x" });',
        ' * @madeUp something',
        ' */',
    ].join('\n')), (message) => problems.push(message));
    readTags(parseComment('/** @madeUp x */'), (message) => problems.push(message));
    assert.match(doc.description, /@notATag inside a code block/);
    assert.equal(doc.params[0].type, '{title: string, width: number}');
    assert.deepEqual(doc.params[1], { type: 'string', name: 'options.title', optional: true, defaultValue: "'Untitled'", description: 'The title.' });
    assert.deepEqual(doc.returns, { type: 'Promise<HTMLElement>', description: 'The window.' });
    assert.equal(doc.examples[0], '    open({ title: "x" });');
    assert.equal(problems.length, 2);
    assert.match(problems[1], /@madeUp isn't a tag/);
});

test('a @param must name a real parameter, and every parameter needs one', () => {
    const { declarations } = readSource([
        '/**',
        ' * Moves a window.',
        ' *',
        ' * @param {number} x',
        ' * @param {number} why',
        ' */',
        'const move = (x, y) => {};',
        '',
        '/**',
        ' * Opens things.',
        ' *',
        ' * @param {object} options',
        ' * @param {string} options.name',
        ' */',
        'const open = ({ name }) => {};',
    ].join('\n'));
    const move = checkDeclaration(declarations[0]).map((p) => `${p.severity}: ${p.message}`);
    assert.deepEqual(move, [
        'error: move: @param why isn\'t one of its parameters (x, y).',
        'warning: move: the parameter y has no @param.',
    ]);
    assert.deepEqual(checkDeclaration(declarations[1]), []);
});

test('endpoints are read with their parameters, body, responses, and types', () => {
    const appsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-api-docs-'));
    try {
        fs.mkdirSync(path.join(appsDir, 'Shop', 'api', 'services'), { recursive: true });
        fs.writeFileSync(path.join(appsDir, 'Shop', 'api', 'services', 'orders.js'), [
            '/**',
            ' * An order.',
            ' *',
            ' * @typedef {object} order',
            ' * @property {integer} id - Its number.',
            ' * @property {string} item - What was ordered.',
            ' * @example {"id": 7, "item": "Tea"}',
            ' */',
            '',
            '/**',
            ' * Registers the order routes.',
            ' *',
            ' * @param {object} app',
            ' * @param {string} appName',
            ' */',
            'const start = (app, appName) => {',
            '    /**',
            '     * Changes an order.',
            '     *',
            '     * @endpoint PUT /api/orders/:id/items/:line',
            '     * @path {integer} id - The order.',
            '     * @query {boolean} [notify] - Sends an email.',
            '     * @body {order} The new order.',
            '     * @response 200 {order} The order.',
            '     * @response 404 Not found.',
            '     */',
            '    app.put(`/apps/${appName}/api/orders/:id/items/:line`, () => {});',
            '};',
            'module.exports = { start };',
        ].join('\n'));
        const { apps } = apiDocs.readEndpoints(appsDir);
        assert.equal(apps.length, 1);
        const [endpoint] = apps[0].endpoints;
        assert.equal(endpoint.url, '/apps/Shop/api/orders/:id/items/:line');
        assert.equal(endpoint.summary, 'Changes an order.');
        // :line has no @path, but is a parameter all the same
        assert.deepEqual(endpoint.params.path.map((p) => p.name), ['id', 'line']);
        assert.deepEqual(endpoint.bodyExample, { id: 7, item: 'Tea' });
        assert.deepEqual(endpoint.responses.map((r) => `${r.status} ${r.type}`), ['200 order', '404 ']);
        assert.deepEqual(apps[0].problems, []);

        const openApi = apiDocs.toOpenApi({ apps }, 'http://127.0.0.1:8080');
        const operation = openApi.paths['/apps/Shop/api/orders/{id}/items/{line}'].put;
        assert.deepEqual(operation.parameters.map((p) => `${p.in} ${p.name} ${p.required}`), ['path id true', 'path line true', 'query notify false']);
        assert.equal(operation.requestBody.content['application/json'].schema.$ref, '#/components/schemas/Shop.order');
        assert.deepEqual(openApi.components.schemas['Shop.order'].required, ['id', 'item']);
    } finally {
        fs.rmSync(appsDir, { recursive: true, force: true });
    }
});

test('the checker finds routes without an @endpoint comment, and retired @swagger comments', async () => {
    assert.deepEqual(checker.routesIn([
        "const base = `/apps/${appName}/api/todos`;",
        'app.get(base, handler);',
        'app.delete(`${base}/:id`, handler);',
        "app.post('/apps/' + appName + '/api/x', handler);",
    ].join('\n')).map((r) => `${r.method} ${r.path}`), ['GET /api/todos', 'DELETE /api/todos/:id']);

    const appDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-doc-check-'));
    try {
        fs.cpSync(path.join(root, 'create', 'Template'), appDir, { recursive: true });
        fs.mkdirSync(path.join(appDir, 'api', 'services'));
        fs.writeFileSync(path.join(appDir, 'api', 'services', 'things.js'), [
            '/**',
            ' * @swagger',
            ' * /api/things:',
            ' */',
            '',
            'const helper = (a) => a;',
            '',
            '/**',
            ' * Registers the routes.',
            ' *',
            ' * @param {object} app',
            ' * @param {string} appName',
            ' */',
            'const start = (app, appName) => {',
            '    /**',
            '     * Lists the things.',
            '     *',
            '     * @endpoint GET /api/things',
            '     * @response 200 {object[]} The things.',
            '     */',
            '    app.get(`/apps/${appName}/api/things`, () => {});',
            '    app.delete(`/apps/${appName}/api/things/:id`, () => {});',
            '};',
            'module.exports = { start, helper };',
        ].join('\n'));
        const result = await checker.checkApp(appDir, { appName: 'Things' });
        const docs = result.problems.filter((p) => p.rule.startsWith('doc-') || p.rule === 'endpoint-missing')
            .map((p) => `${p.severity} ${p.rule} ${p.file}:${p.line}`);
        assert.deepEqual(docs, [
            'error doc-swagger api/services/things.js:2',
            'warning doc-missing api/services/things.js:6',
            'warning endpoint-missing api/services/things.js:22',
        ]);
    } finally {
        fs.rmSync(appDir, { recursive: true, force: true });
    }
});

test('the API reference in docs/wiki/api matches the source, and its comments have no problems', () => {
    const run = spawnSync(process.execPath, [path.join(root, 'build', 'docs.js'), '--check'], { cwd: root, encoding: 'utf8' });
    assert.equal(run.status, 0, `Run npm run docs, and fix what it reports:\n${run.stdout}${run.stderr}`);
});
