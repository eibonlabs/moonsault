// Creating and checking the site's themes (create/create/api/services/check-themes.js
// and createTheme in helpers.js): a new theme starts complete and correct, and
// the mistakes that are easy to make in one, and hard to see, are caught.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import checker from '../../create/create/api/services/check-themes.js';
import helpers from '../../create/create/api/services/helpers.js';

const { checkThemes, parseColor, contrastRatio, readColor } = checker;
const { createTheme, updateTheme, readThemeValues, checkThemeValues, ThemesFileError } = helpers;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** A copy of the site's theme files in a temporary folder, removed after the test. */
const tempSite = (t) => {
    const site = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-themes-'));
    t.after(() => fs.rmSync(site, { recursive: true, force: true }));
    fs.mkdirSync(path.join(site, 'assets/css'), { recursive: true });
    fs.copyFileSync(path.join(root, 'src/assets/css/theme.css'), path.join(site, 'assets/css/theme.css'));
    fs.cpSync(path.join(root, 'src/assets/themes'), path.join(site, 'assets/themes'), { recursive: true });
    return site;
};

/** The rules of the problems found, with the file, e.g. `error theme-modes assets/themes/ocean.css`. */
const found = (site) => checkThemes(site).problems.map((p) => `${p.severity} ${p.rule} ${p.file}`);

test('colours: contrast is measured like WCAG, and a gradient by its middle', () => {
    assert.equal(contrastRatio(parseColor('#000'), parseColor('#ffffff')).toFixed(1), '21.0');
    assert.equal(contrastRatio(parseColor('rgb(255, 255, 255)'), parseColor('#ffffff')), 1);
    assert.deepEqual(parseColor('rgba(10, 20, 30, 0.5)'), { r: 10, g: 20, b: 30, a: 0.5 });
    assert.equal(parseColor('color-mix(in srgb, red, blue)'), null);
    assert.deepEqual(readColor('linear-gradient(180deg, #000000 0%, #ffffff 100%)'), { r: 128, g: 128, b: 128, a: 1 });
});

test('a new theme starts as a complete copy of the Default theme, listed and imported', async (t) => {
    const site = tempSite(t);
    const themesDir = path.join(site, 'assets/themes');
    const options = { themesDir, defaultCss: path.join(site, 'assets/css/theme.css') };
    const result = await createTheme('OceanBreeze', options);
    assert.equal(result.name, 'ocean-breeze');
    assert.equal(result.label, 'Ocean Breeze');
    assert.match(fs.readFileSync(path.join(themesDir, 'themes.js'), 'utf8'), /\{ name: 'ocean-breeze', label: 'Ocean Breeze' \},\n\];/);
    assert.match(fs.readFileSync(path.join(themesDir, 'themes.css'), 'utf8'), /@import 'ocean-breeze\.css';\n$/);
    assert.deepEqual(found(site), []);

    await assert.rejects(createTheme('OceanBreeze', options), /already exists/);
    await assert.rejects(createTheme('Default', options), /already exists/);
    await assert.rejects(createTheme('no-dashes', options), /valid theme name/);

    // a list it can't understand isn't changed
    fs.writeFileSync(path.join(themesDir, 'themes.js'), 'export const themes = getThemes();\n');
    await assert.rejects(createTheme('Coral', options), ThemesFileError);
    assert.equal(fs.existsSync(path.join(themesDir, 'coral.css')), false);
});

test('mistakes in a theme are caught', async (t) => {
    const site = tempSite(t);
    const themesDir = path.join(site, 'assets/themes');
    await createTheme('Ocean', { themesDir, defaultCss: path.join(site, 'assets/css/theme.css') });
    const file = path.join(themesDir, 'ocean.css');
    const original = fs.readFileSync(file, 'utf8');
    const rules = (source) => {
        fs.writeFileSync(file, source);
        return found(site).filter((problem) => problem.endsWith('ocean.css')).map((problem) => problem.split(' ').slice(0, 2).join(' '));
    };
    const darkBlock = /(:root\[data-theme="ocean"\]\[data-mode="dark"\] \{[\s\S]*?\n\})/;

    // the two dark blocks drift apart
    assert.deepEqual(rules(original.replace(darkBlock, (block) => block.replace('--m-bg: #050b14;', '--m-bg: #000000;'))), ['error theme-modes']);
    // a colour set for light mode only
    assert.deepEqual(rules(original.replaceAll(/\n\s*--m-teal: #2bb3ae;/g, '')), ['error theme-modes']);
    // styling elements, a property that isn't the theme's, and a misspelt one
    assert.deepEqual(rules(`${original}\nbutton { color: red; }\n`), ['error theme-selector', 'error theme-property']);
    assert.deepEqual(rules(original.replace('    color-scheme: light;', '    color-scheme: light;\n    color: red;\n    --m-acent: red;')), ['error theme-property', 'warning theme-property']);
    // something from another server
    assert.deepEqual(rules(original.replace('    color-scheme: light;', '    color-scheme: light;\n    --m-backdrop: url(https://example.com/a.png);')), ['error theme-property']);
    // a property that's the same in both modes, set again for dark mode
    assert.deepEqual(rules(original.replace(darkBlock, (block) => block.replace('color-scheme: dark;', 'color-scheme: dark;\n    --m-radius: 2px;'))).filter((rule) => rule !== 'error theme-modes'), ['warning theme-modes']);
    // text that's hard to read
    assert.deepEqual(rules(original.replace('--m-text: #0c1828;', '--m-text: #c0c4cc;')), ['warning theme-contrast', 'warning theme-contrast', 'warning theme-contrast', 'warning theme-contrast']);
    fs.writeFileSync(file, original);
    assert.deepEqual(found(site), []);

    // the list, the imports, and the files agree
    const list = path.join(themesDir, 'themes.js');
    const imports = path.join(themesDir, 'themes.css');
    fs.writeFileSync(imports, fs.readFileSync(imports, 'utf8').replace("@import 'ocean.css';\n", ''));
    assert.deepEqual(found(site), ['error theme-file assets/themes/themes.css']);
    fs.writeFileSync(path.join(themesDir, 'extra.css'), '');
    fs.writeFileSync(list, fs.readFileSync(list, 'utf8').replace("const defaultTheme = 'default';", "const defaultTheme = 'nope';"));
    assert.deepEqual(found(site).sort(), ['error theme-file assets/themes/themes.css', 'error theme-list assets/themes/themes.js', 'warning theme-file assets/themes/extra.css']);
});

test('themes can start from an existing theme, be updated, and built-in themes stay protected', async (t) => {
    const site = tempSite(t);
    const themesDir = path.join(site, 'assets/themes');
    const defaultCss = path.join(site, 'assets/css/theme.css');
    const options = { themesDir, defaultCss };

    const slateValues = readThemeValues('slate', options);
    await createTheme('SlateVariant', { ...options, base: 'slate' });
    const variantValues = readThemeValues('slate-variant', options);
    assert.equal(variantValues.light.get('--m-accent'), slateValues.light.get('--m-accent'));
    assert.equal(variantValues.dark.get('--m-bg'), slateValues.dark.get('--m-bg'));
    assert.deepEqual(found(site), []);

    await assert.rejects(createTheme('MissingBase', { ...options, base: 'no-such-theme' }), /doesn't exist/);

    // Built-in themes cannot be overwritten
    for (const builtIn of ['default', 'slate', 'forest', 'night-ops']) {
        await assert.rejects(updateTheme(builtIn, { light: { '--m-accent': '#123456' } }, options), /built in/);
    }

    // Custom themes can be updated and keep passing checkThemes
    await updateTheme('slate-variant', {
        shared: { '--m-radius': '12px' },
        light: { '--m-accent': '#0955a3' },
        dark: { '--m-accent': '#68b5ff' },
    }, options);
    const updated = readThemeValues('slate-variant', options);
    assert.equal(updated.shared.get('--m-radius'), '12px');
    assert.equal(updated.light.get('--m-accent'), '#0955a3');
    assert.equal(updated.dark.get('--m-accent'), '#68b5ff');
    assert.deepEqual(found(site), []);

    // Live contrast check catches low-contrast values without writing files
    const lowContrast = checkThemeValues({ light: { '--m-text': '#cccccc', '--m-bg': '#ffffff' } }, { defaultCss });
    assert.ok(lowContrast.some((msg) => msg.includes('--m-text')));
});
