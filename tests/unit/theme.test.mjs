// The site's themes (src/assets/css/theme.css, the themes in src/assets/themes,
// base.css, and src/lib/theme.js): rules that are easy to break and hard to
// notice by eye.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
/** A CSS file of the site, without its comments. */
const css = (name) => fs.readFileSync(path.join(root, 'src/assets/css', name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** The selectors of a selector list, split only at its own commas (not those in :where(...)). */
const splitSelectors = (list) => {
    const parts = [''];
    let depth = 0;
    for (const character of list) {
        depth += character === '(' ? 1 : character === ')' ? -1 : 0;
        if (character === ',' && depth === 0) {
            parts.push('');
        } else {
            parts[parts.length - 1] += character;
        }
    }
    return parts.map((part) => part.trim());
};

const { MODES, THEME_NAMES, DEFAULT_THEME, normalizeMode, normalizeTheme, getTheme, getMode, getScheme } = await import('../../src/lib/theme.js');
const { checkThemes, parseCss, readThemeList } = (await import('../../create/create/api/services/check-themes.js')).default;

/** The declarations inside the block that starts at `opening`, one per line, trimmed. */
const declarations = (text, opening) => {
    const start = text.indexOf(opening);
    assert.notEqual(start, -1, `${opening} is missing`);
    const body = text.slice(start + opening.length, text.indexOf('}', start));
    return body.split('\n').map((line) => line.trim()).filter(Boolean);
};

test('dark mode is the same whether it was chosen or comes from the system', () => {
    // plain CSS can't share one block between a selector and a media query, so
    // theme.css has two copies, which must not drift apart
    const theme = css('theme.css');
    const chosen = declarations(theme, ':root[data-mode="dark"] {');
    const system = declarations(theme, ':root:not([data-mode="light"]) {');
    assert.ok(chosen.length > 20);
    assert.deepEqual(system, chosen);
});

test('light and dark mode set the same colours', () => {
    const theme = css('theme.css');
    const names = (lines) => lines.filter((line) => line.startsWith('--')).map((line) => line.slice(0, line.indexOf(':'))).sort();
    // the first :root block is the same in both modes; the second is light mode
    const light = names(declarations(theme.slice(theme.indexOf(':root {') + 1), ':root {'));
    const dark = names(declarations(theme, ':root[data-mode="dark"] {'));
    assert.deepEqual(dark, light);
});

test('every app element style in base.css is in :where(), so an app or library style wins over it', () => {
    const base = css('base.css');
    const selectors = [...base.matchAll(/([^{}]+)\{/g)]
        .map((match) => match[1].trim())
        .filter((selector) => !selector.startsWith('@'));
    assert.ok(selectors.length > 20);
    for (const list of selectors) {
        for (const selector of splitSelectors(list)) {
            // a pseudo-element (::selection, ::backdrop) can't go in :where(), and counts like one element
            const rest = selector.replace(/::[a-z-]+$/, '');
            assert.ok(rest === '' || rest.startsWith(':where('), `"${selector}" in base.css has a specificity above zero`);
        }
    }
});

test('framework.css loads the theme before the rest, and every file it imports exists', () => {
    const imports = [...css('framework.css').matchAll(/@import\s+'([^']+)'/g)].map((match) => match[1]);
    assert.deepEqual(imports.slice(0, 2), ['theme.css', 'base.css']);
    for (const file of imports) {
        assert.ok(fs.existsSync(path.join(root, 'src/assets/css', file)), `${file} is missing`);
    }
});

test('a mode is system, light, or dark; a theme is one of the site\'s; anything else is the default', () => {
    assert.deepEqual(MODES, ['system', 'light', 'dark']);
    for (const mode of MODES) {
        assert.equal(normalizeMode(mode), mode);
    }
    for (const value of [null, undefined, '', 'Dark', 'blue', 1, {}]) {
        assert.equal(normalizeMode(value), 'system');
        assert.equal(normalizeTheme(value), DEFAULT_THEME);
    }
    // the themes are the ones in themes.js, Default first
    const list = readThemeList(fs.readFileSync(path.join(root, 'src/assets/themes/themes.js'), 'utf8'));
    assert.deepEqual(THEME_NAMES, [...list.themes].map((theme) => theme.name));
    assert.equal(THEME_NAMES[0], 'default');
    for (const name of THEME_NAMES) {
        assert.equal(normalizeTheme(name), name);
    }
    // without a browser (and its storage): the site's default theme, following the system
    assert.equal(getTheme(), DEFAULT_THEME);
    assert.equal(getMode(), 'system');
    assert.equal(getScheme(), 'light');
});

test('every theme is in the layer, and an app\'s own styles win over any of them', () => {
    // theme.css loads the themes into its layer, before its own rules
    const source = fs.readFileSync(path.join(root, 'src/assets/css/theme.css'), 'utf8');
    assert.match(source, /@import '\.\.\/themes\/themes\.css' layer\(moonsault-theme\);/);
    assert.ok(source.indexOf('@import') < source.indexOf('@layer moonsault-theme {'));
    const { rules } = parseCss(css('theme.css'));
    assert.ok(rules.length > 3);
    // reduced motion applies in every theme
    const reduced = rules.find((rule) => rule.media?.includes('prefers-reduced-motion'));
    assert.match(reduced.selector, /:root\[data-theme\]/);
});

test('the site\'s themes follow the rules: complete in both modes, same dark blocks, readable', () => {
    const result = checkThemes(path.join(root, 'src'));
    assert.deepEqual(result.problems, []);
});

test('the site bar marks the page it is on', async () => {
    const { sectionFor, SECTIONS } = await import('../../src/lib/site-bar.js');
    assert.equal(sectionFor('/create'), 'create');
    assert.equal(sectionFor('/create/'), 'create');
    assert.equal(sectionFor('/apps/'), 'apps');
    assert.equal(sectionFor('/apps/Todo/'), null); // an app, not the list
    assert.equal(sectionFor('/wiki/', '#Backend-Services'), 'wiki');
    assert.equal(sectionFor('/wiki/', '#api/src-lib-router.js'), 'reference');
    assert.equal(sectionFor('/wiki/', '#api-something'), 'wiki');
    assert.equal(sectionFor('/api/docs/', '#Todo/GET/api/todos'), 'explorer');
    assert.equal(sectionFor('/'), null);
    // every section has a link
    assert.deepEqual(SECTIONS.map(({ id }) => id), ['create', 'apps', 'wiki', 'reference', 'explorer']);
});
