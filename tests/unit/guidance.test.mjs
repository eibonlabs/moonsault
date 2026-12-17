// The AI guidance (.claude/skills, .claude/agents, AGENTS.md) and the docs are
// how people and assistants learn the framework. These tests keep them in step
// with the code: no retired API names, no files or commands that don't exist,
// and every part of the moonsault API documented for assistants.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import commands from '../../create/commands.js';

const root = new URL('../..', import.meta.url).pathname;
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const walk = (rel, filter) => fs.readdirSync(path.join(root, rel), { recursive: true })
    .map((file) => path.join(rel, String(file)).split(path.sep).join('/'))
    .filter((file) => fs.statSync(path.join(root, file)).isFile() && filter(file));

const guidance = [
    ...walk('.claude', (f) => f.endsWith('.md')),
    ...walk('.agents', (f) => f.endsWith('.md')),
    'AGENTS.md',
];
const docs = [...guidance, 'README.md', ...walk('docs/wiki', (f) => f.endsWith('.md'))];
const code = [
    ...walk('src/lib', (f) => f.endsWith('.js')),
    ...walk('create/Template', (f) => f.endsWith('.js') && !f.includes('.esm.')),
    ...walk('create/Demo', (f) => f.endsWith('.js') && !f.includes('.esm.')),
    ...walk('examples', (f) => f.endsWith('.js') && !f.includes('.esm.')),
];

// APIs that were removed. Add names here when an API is removed.
const RETIRED = ['buildRoute', 'urlParams', 'pageComponents', 'staticComponents', 'cspSafeStyles',
    'data-defaultPage', 'setComponentNameSpace', 'generateRandomValue', 'setURLParam', 'deleteURLParam',
    // replaced by moonsault's own server and build
    'esbuild', 'swagger-ui-express', 'externalMoonsaultLibrary', 'express.json', 'express.static',
    // the demo's Window component, replaced by moonsault's windows (src/lib/windows.js)
    'c-window', 'Examples-Window-Component',
    // replaced by moonsault's own API reference (build/docs.js) and API explorer (server/api-docs.js)
    'swagger-jsdoc', 'swagger-ui-dist', '@swagger', 'jsdoc.json', 'docs/docs',
    // replaced by each app's own data folder (dataDir, apps/APP/data/)
    'notes-data', 'NOTES_DATA_DIR', 'INVENTORY_DATA_FILE', 'inventory-data', 'items/reset',
    // light and dark became the mode (setMode, data-mode) when themes got names
    'getThemeMode', 'themeLight', 'themeDark', 'themeSystem', 'data-theme="dark"', 'data-theme="light"',
    "setTheme('dark')", "setTheme('light')", "setTheme('system')"];

test('skills have a name and a description', () => {
    const skillFiles = [
        ...walk('.claude', (f) => /SKILL\.md$|agents\/.*\.md$/.test(f)),
        ...walk('.agents', (f) => /SKILL\.md$/.test(f)),
    ];
    for (const file of skillFiles) {
        const frontMatter = /^---\n([\s\S]*?)\n---\n/.exec(read(file));
        assert.ok(frontMatter, `${file} has no front matter`);
        assert.match(frontMatter[1], /^name: [a-z0-9-]+$/m, `${file} needs a name`);
        assert.match(frontMatter[1], /^description: .{40,}$/m, `${file} needs a description`);
    }
});

test('docs, guidance, and code don\'t use retired APIs', () => {
    for (const file of [...docs, ...code]) {
        const text = read(file);
        for (const name of RETIRED) {
            assert.ok(!text.includes(name), `${file} mentions ${name}, which was removed`);
        }
    }
});

test('files and commands in the guidance exist', () => {
    const known = new Set(Object.keys(commands.COMMANDS));
    for (const file of guidance) {
        const text = read(file);
        for (const [, rel] of text.matchAll(/`((?:src|create|docs|tests|server|build|\.claude|\.agents)\/[\w./-]*[\w/])`/g)) {
            if (!/[A-Z]{3,}|MyApp|Name\b|APP/.test(rel)) {
                assert.ok(fs.existsSync(path.join(root, rel)), `${file} refers to ${rel}, which doesn't exist`);
            }
        }
        for (const [, target] of text.matchAll(/\]\(((?!https?:)[^)#]+)\)/g)) {
            assert.ok(fs.existsSync(path.join(root, path.dirname(file), target)), `${file} links to ${target}, which doesn't exist`);
        }
        for (const [, command] of text.matchAll(/node create ([a-z]+)/g)) {
            assert.ok(known.has(command), `${file} mentions "node create ${command}", which isn't a command`);
        }
    }
});

test('the API reference covers all of window.moonsault', () => {
    const source = read('src/lib/moonsault.js');
    const members = /const createMoonsault = \(\) => \(\{([\s\S]*?)\n\}\);/.exec(source)[1]
        .match(/^\s{4}(?:get\s+)?(\w+)/gm).map((m) => m.trim().replace(/^get\s+/, ''));
    const api = read('.claude/skills/moonsault-app/reference/api.md');
    for (const member of members.filter((m) => m !== 'electron')) {
        assert.ok(api.includes(member), `reference/api.md doesn't describe moonsault.${member}`);
    }
    for (const [, member] of api.matchAll(/(?<![\w/])moonsault\.(?!js\b)(\w+)/g)) {
        assert.ok(members.includes(member), `reference/api.md describes moonsault.${member}, which doesn't exist`);
    }
    const exported = /export \{([^}]+)\}/.exec(source)[1].split(',').map((n) => n.trim());
    for (const name of exported) {
        assert.ok(api.includes(`${name}(`), `reference/api.md doesn't describe ${name}()`);
    }
});

// File-syncing tools leave copies such as "index 2.html". In create/Template,
// create/Demo, or create/Desktop they would be copied into every new app, and
// elsewhere they end up in a release without anyone noticing.
test('no file-sync copies ("name 2.ext") in the repository', () => {
    const copy = /(^|\/)[^/]* [0-9]+(\.[^/]*)?$/;
    const folders = ['create', 'src', 'server', 'build', 'tests', 'examples', 'docs', '.claude', '.agents'];
    const copies = folders.flatMap((folder) => walk(folder, (f) => copy.test(f)
        && !f.startsWith('src/apps/') && !f.includes('node_modules/') && !f.includes('test-results/')));
    assert.deepEqual(copies, []);
});
