/**
 * @module create/create/api/services/check-themes
 * @description Checks the site's themes (`src/assets/themes/`) against the
 * rules on the Making a Theme wiki page, without running them: the list in
 * `themes.js`, the imports in `themes.css`, and each theme's CSS file. A
 * theme only sets the Default theme's custom properties (from
 * `src/assets/css/theme.css`), for light mode and for dark mode, with its two
 * dark blocks the same; its colours are checked for contrast in both modes,
 * filled in from the Default theme where it doesn't set them. Used by
 * `node create check`, `node create theme`, the create GUI, and the tests.
 */

const fs = require('fs');
const path = require('path');
const { parseJsDataModule } = require('./js-data');

/** A theme's name: lower case, words joined by `-` (`night-ops`). */
const THEME_NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

/**
 * The colour pairs checked for contrast in each mode: text (or something read
 * like text) on a background, and the smallest ratio it needs (WCAG 2: 4.5
 * for text, also hints and placeholders, and 3 for the focus outline). A
 * background that's a list is a see-through fill on another colour: the soft
 * colours, which badges, alerts, and the current page's link have behind them. For a gradient, the colour in
 * its middle is measured, where a button's label is.
 */
const CONTRAST_PAIRS = [
    ['--m-text', '--m-bg', 4.5],
    ['--m-text', '--m-surface', 4.5],
    ['--m-text', '--m-surface-raised', 4.5],
    ['--m-text', '--m-surface-sunken', 4.5],
    ['--m-text-muted', '--m-bg', 4.5],
    ['--m-text-muted', '--m-surface', 4.5],
    ['--m-text-muted', '--m-surface-raised', 4.5],
    ['--m-text-muted', '--m-surface-sunken', 4.5],
    ['--m-text-faint', '--m-bg', 4.5],
    ['--m-text-faint', '--m-surface', 4.5],
    ['--m-text-faint', '--m-surface-raised', 4.5],
    ['--m-text-faint', '--m-surface-sunken', 4.5],
    ['--m-accent', '--m-bg', 4.5],
    ['--m-accent', '--m-surface', 4.5],
    ['--m-on-accent', '--m-accent', 4.5],
    ['--m-on-accent', '--m-gradient-accent', 4.5],
    ['--m-on-accent', '--m-gradient-accent-hover', 4.5],
    ['--m-teal', '--m-bg', 4.5],
    ['--m-teal', '--m-surface', 4.5],
    ['--m-violet', '--m-bg', 4.5],
    ['--m-violet', '--m-surface', 4.5],
    ['--m-danger', '--m-bg', 4.5],
    ['--m-danger', '--m-surface', 4.5],
    ['--m-on-danger', '--m-danger', 4.5],
    ['--m-success', '--m-bg', 4.5],
    ['--m-success', '--m-surface', 4.5],
    ['--m-warning', '--m-bg', 4.5],
    ['--m-warning', '--m-surface', 4.5],
    ['--m-focus', '--m-bg', 3],
    ['--m-focus', '--m-surface', 3],
    ...['--m-accent', '--m-teal', '--m-violet', '--m-danger', '--m-success', '--m-warning'].flatMap((color) => (
        ['--m-bg', '--m-surface', '--m-surface-raised'].map((surface) => [color, [`${color}-soft`, surface], 4.5])
    )),
];

/**
 * Replaces the comments in CSS with spaces, keeping line breaks, so positions
 * still give the right line.
 *
 * @param {string} text - CSS.
 * @returns {string}
 */
const blankComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));

/**
 * Reads the rules of a CSS file of custom properties: each rule's selector,
 * the `@media` it's in, if any, and its declarations. Nested at-rules other
 * than `@media` and `@layer`, and statements like `@import`, are listed as
 * `atRules`, for the caller to report.
 *
 * @param {string} source - The CSS.
 * @returns {{rules: Array<{selector: string, media: string|null, declarations: Array<{name: string, value: string, line: number}>, line: number}>, atRules: Array<{text: string, line: number}>}}
 */
const parseCss = (source) => {
    const text = blankComments(source);
    const lineAt = (index) => text.slice(0, index).split('\n').length;
    const rules = [];
    const atRules = [];

    // the index just after the } that closes the block opened at `open`
    const closeOf = (open) => {
        let depth = 0;
        for (let i = open; i < text.length; i += 1) {
            if (text[i] === '{') {
                depth += 1;
            } else if (text[i] === '}') {
                depth -= 1;
                if (depth === 0) {
                    return i + 1;
                }
            }
        }
        return text.length;
    };

    const parseBlock = (start, end, media) => {
        let i = start;
        while (i < end) {
            while (i < end && /\s/.test(text[i])) {
                i += 1;
            }
            if (i >= end) {
                break;
            }
            const brace = text.indexOf('{', i);
            const semicolon = text.indexOf(';', i);
            if (text[i] === '@' && semicolon !== -1 && (brace === -1 || semicolon < brace) && semicolon < end) {
                atRules.push({ text: text.slice(i, semicolon).trim(), line: lineAt(i) });
                i = semicolon + 1;
                continue;
            }
            if (brace === -1 || brace >= end) {
                break;
            }
            const prelude = text.slice(i, brace).trim();
            const close = closeOf(brace);
            if (prelude.startsWith('@media')) {
                parseBlock(brace + 1, close - 1, prelude.slice('@media'.length).trim());
            } else if (prelude.startsWith('@layer')) {
                parseBlock(brace + 1, close - 1, media);
            } else if (prelude.startsWith('@')) {
                atRules.push({ text: prelude, line: lineAt(i) });
            } else {
                const body = text.slice(brace + 1, close - 1);
                const declarations = [];
                let offset = brace + 1;
                for (const part of body.split(';')) {
                    const colon = part.indexOf(':');
                    if (colon !== -1 && part.trim() !== '') {
                        const at = offset + part.search(/\S/);
                        declarations.push({ name: part.slice(0, colon).trim(), value: part.slice(colon + 1).trim().replace(/\s+/g, ' '), line: lineAt(at) });
                    }
                    offset += part.length + 1;
                }
                rules.push({ selector: prelude.replace(/\s+/g, ' '), media, declarations, line: lineAt(i) });
            }
            i = close;
        }
    };

    parseBlock(0, text.length, null);
    return { rules, atRules };
};

/**
 * A selector without spaces, with double quotes, to compare.
 *
 * @param {string} selector
 * @returns {string}
 */
const normalizeSelector = (selector) => selector.replace(/\s+/g, '').replace(/'/g, '"');

/**
 * Turns a list of declarations into a map of name to value (the last wins).
 *
 * @param {Array<{name: string, value: string}>} declarations
 * @returns {Map<string, string>}
 */
const toMap = (declarations) => new Map(declarations.map(({ name, value }) => [name, value]));

/**
 * Reads the Default theme from `theme.css`: the properties that are the same
 * in both modes, and those of light and dark mode.
 *
 * @param {string} source - The CSS of theme.css.
 * @returns {{shared: Map<string, string>, light: Map<string, string>, dark: Map<string, string>, darkSystem: Map<string, string>}}
 */
const readDefaultTheme = (source) => {
    const { rules } = parseCss(source);
    const roots = rules.filter((rule) => !rule.media && normalizeSelector(rule.selector) === ':root');
    const find = (selector, media) => rules.find((rule) => normalizeSelector(rule.selector) === selector && (media ? rule.media?.includes(media) : !rule.media));
    return {
        // the first :root block is the same in both modes, the second is light mode
        shared: toMap(roots[0]?.declarations ?? []),
        light: toMap(roots[1]?.declarations ?? []),
        dark: toMap(find(':root[data-mode="dark"]')?.declarations ?? []),
        darkSystem: toMap(find(':root:not([data-mode="light"])', 'prefers-color-scheme: dark')?.declarations ?? []),
    };
};

/**
 * Reads a colour: `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb()`, or `rgba()`.
 *
 * @param {string} value - A CSS value.
 * @returns {{r: number, g: number, b: number, a: number}|null} Null for anything else (gradients, `color-mix()`, names).
 */
const parseColor = (value) => {
    const trimmed = value.trim().toLowerCase();
    if (trimmed === 'white') {
        return { r: 255, g: 255, b: 255, a: 1 };
    }
    if (trimmed === 'black') {
        return { r: 0, g: 0, b: 0, a: 1 };
    }
    if (trimmed === 'transparent') {
        return { r: 0, g: 0, b: 0, a: 0 };
    }
    const hex = /^#([0-9a-f]{3,8})$/i.exec(trimmed);
    if (hex) {
        let digits = hex[1];
        if (digits.length === 3 || digits.length === 4) {
            digits = [...digits].map((digit) => digit + digit).join('');
        }
        if (digits.length !== 6 && digits.length !== 8) {
            return null;
        }
        const channel = (index) => parseInt(digits.slice(index, index + 2), 16);
        return { r: channel(0), g: channel(2), b: channel(4), a: digits.length === 8 ? channel(6) / 255 : 1 };
    }
    const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(trimmed);
    if (rgb) {
        const alpha = rgb[4] === undefined ? 1 : rgb[4].endsWith('%') ? parseFloat(rgb[4]) / 100 : parseFloat(rgb[4]);
        return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]), a: alpha };
    }
    const hsl = /^hsla?\(\s*(-?[\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(trimmed);
    if (hsl) {
        const h = ((Number(hsl[1]) % 360) + 360) % 360;
        const s = Math.min(100, Math.max(0, Number(hsl[2]))) / 100;
        const l = Math.min(100, Math.max(0, Number(hsl[3]))) / 100;
        const alpha = hsl[4] === undefined ? 1 : hsl[4].endsWith('%') ? parseFloat(hsl[4]) / 100 : parseFloat(hsl[4]);
        const c = (1 - Math.abs(2 * l - 1)) * s;
        const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
        const m = l - c / 2;
        const [r1, g1, b1] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
        return { r: Math.round((r1 + m) * 255), g: Math.round((g1 + m) * 255), b: Math.round((b1 + m) * 255), a: alpha };
    }
    return null;
};

/**
 * The colour in the middle of a gradient: the average of its colour stops.
 *
 * @param {string} value - e.g. `linear-gradient(180deg, #1777cc 0%, #0b5eae 100%)`.
 * @returns {{r: number, g: number, b: number, a: number}|null} Null when it has no colour stops that can be read.
 */
const gradientMiddle = (value) => {
    const stops = (value.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi) ?? []).map(parseColor).filter(Boolean);
    if (stops.length === 0) {
        return null;
    }
    const average = (key) => stops.reduce((sum, stop) => sum + stop[key], 0) / stops.length;
    return { r: Math.round(average('r')), g: Math.round(average('g')), b: Math.round(average('b')), a: Math.min(...stops.map((stop) => stop.a)) };
};

/**
 * Reads a colour, or the middle of a gradient.
 *
 * @param {string} value - A CSS value.
 * @returns {{r: number, g: number, b: number, a: number}|null}
 */
const readColor = (value) => (/gradient\(/.test(value) ? gradientMiddle(value) : parseColor(value));

/**
 * The contrast ratio of two opaque colours (WCAG 2), from 1 to 21.
 *
 * @param {{r: number, g: number, b: number}} first
 * @param {{r: number, g: number, b: number}} second
 * @returns {number}
 */
const contrastRatio = (first, second) => {
    const luminance = ({ r, g, b }) => {
        const linear = (channel) => {
            const c = channel / 255;
            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
    };
    const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
    return (light + 0.05) / (dark + 0.05);
};

/**
 * A property's value with `var(--m-...)` replaced by the value it names.
 *
 * @param {Map<string, string>} values - Every property in one mode.
 * @param {string} name - e.g. `--m-accent`.
 * @returns {string|undefined}
 */
const resolveValue = (values, name) => {
    let value = values.get(name);
    for (let depth = 0; value && depth < 10; depth += 1) {
        const reference = /^var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)$/.exec(value);
        if (!reference) {
            break;
        }
        value = values.get(reference[1]);
    }
    return value;
};

/**
 * Checks the contrast of the colour pairs in one mode.
 *
 * @param {Map<string, string>} values - Every property in the mode.
 * @param {string} mode - `light` or `dark`, for the messages.
 * @returns {string[]} A message for each pair that's too low.
 */
const contrastProblems = (values, mode) => {
    const messages = [];
    for (const [foreground, background, minimum] of CONTRAST_PAIRS) {
        const front = resolveValue(values, foreground);
        const [fill, surface] = Array.isArray(background) ? background : [null, background];
        const back = resolveValue(values, surface);
        const a = front && readColor(front);
        let b = back && readColor(back);
        if (fill && b) {
            const top = readColor(resolveValue(values, fill) ?? '');
            const mix = (channel) => top[channel] * top.a + b[channel] * (1 - top.a);
            b = top && { r: mix('r'), g: mix('g'), b: mix('b'), a: b.a };
        }
        if (!a || !b || a.a < 1 || b.a < 1) {
            continue; // only solid colours can be measured
        }
        const ratio = contrastRatio(a, b);
        if (ratio < minimum) {
            const shownBack = /gradient\(/.test(back) ? `the middle of ${back}` : back;
            messages.push(`In ${mode} mode, ${foreground} (${front}) on ${fill ? `${fill} over ${surface}` : surface} (${shownBack}) has a contrast of ${ratio.toFixed(2)}:1; it needs at least ${minimum}:1 to be easy to read.`);
        }
    }
    return messages;
};

/**
 * Reads the theme list (`themes.js`) without running it in the page: it's
 * evaluated as data, without its `export` line.
 *
 * @param {string} source - The text of themes.js.
 * @returns {{themes: Array<{name: string, label: (string|object)}>, defaultTheme: string}}
 * @throws {Error} If it can't be read.
 */
const readThemeList = (source) => {
    const data = parseJsDataModule(source);
    return {
        themes: 'themes' in data ? data.themes : null,
        defaultTheme: 'defaultTheme' in data ? data.defaultTheme : null,
    };
};

/**
 * Checks the site's themes: the list, the imports, and each theme's CSS.
 *
 * @param {string} [siteDir] - The site's source folder (`src/` by default).
 * @returns {{app: string, problems: Array<{severity: string, rule: string, file: string, line: number, message: string}>, errors: number, warnings: number}}
 *          The same shape as checkApp's result, with `app` set to `Themes`.
 */
const checkThemes = (siteDir = path.resolve('src')) => {
    const problems = [];
    const report = (severity, rule, file, line, message) => problems.push({ severity, rule, file, line, message });
    const error = (...args) => report('error', ...args);
    const warning = (...args) => report('warning', ...args);
    const summary = () => ({
        app: 'Themes',
        problems,
        errors: problems.filter((p) => p.severity === 'error').length,
        warnings: problems.filter((p) => p.severity === 'warning').length,
    });

    const themesDir = path.join(siteDir, 'assets', 'themes');
    const themeCss = path.join(siteDir, 'assets', 'css', 'theme.css');
    const rel = (file) => path.relative(siteDir, file).split(path.sep).join('/');
    if (!fs.existsSync(themeCss)) {
        error('theme-list', rel(themeCss), 0, 'The Default theme, assets/css/theme.css, is missing.');
        return summary();
    }
    const defaults = readDefaultTheme(fs.readFileSync(themeCss, 'utf8'));
    const modeNames = new Set(defaults.light.keys());
    const sharedNames = new Set(defaults.shared.keys());
    const known = new Set([...modeNames, ...sharedNames, ...defaults.dark.keys()]);

    // the Default theme is checked for contrast too
    for (const [mode, values] of [['light', new Map([...defaults.shared, ...defaults.light])], ['dark', new Map([...defaults.shared, ...defaults.dark])]]) {
        for (const message of contrastProblems(values, mode)) {
            warning('theme-contrast', rel(themeCss), 0, `Default: ${message}`);
        }
    }

    // ---- the list ----
    const listFile = path.join(themesDir, 'themes.js');
    if (!fs.existsSync(listFile)) {
        error('theme-list', rel(listFile), 0, 'assets/themes/themes.js is missing. It lists the themes: `const themes = [{ name: \'default\', label: \'Default\' }, ...]; const defaultTheme = \'default\'; export { themes, defaultTheme };`');
        return summary();
    }
    let list;
    try {
        list = readThemeList(fs.readFileSync(listFile, 'utf8'));
    } catch (err) {
        error('theme-list', rel(listFile), 0, `themes.js couldn't be read: ${err.message}`);
        return summary();
    }
    if (!Array.isArray(list.themes)) {
        error('theme-list', rel(listFile), 0, 'themes.js must define and export `themes`, a list like [{ name: \'default\', label: \'Default\' }, { name: \'forest\', label: \'Forest\' }].');
        return summary();
    }
    const names = [];
    for (const entry of list.themes) {
        const name = entry?.name;
        const labelOk = typeof entry?.label === 'string' || (entry?.label && typeof entry.label === 'object' && Object.values(entry.label).every((text) => typeof text === 'string'));
        if (typeof name !== 'string' || !THEME_NAME.test(name)) {
            error('theme-list', rel(listFile), 0, `${JSON.stringify(name)} isn't a theme name: use lower-case letters and numbers, with words joined by "-" (night-ops).`);
            continue;
        }
        if (!labelOk) {
            error('theme-list', rel(listFile), 0, `The theme ${name} needs a label: a string ('Night ops'), or one for each language ({ en: 'Night ops', es: '...' }).`);
        }
        if (names.includes(name)) {
            error('theme-list', rel(listFile), 0, `The theme ${name} is listed twice.`);
        }
        names.push(name);
    }
    if (!names.includes('default')) {
        error('theme-list', rel(listFile), 0, 'The list must include the Default theme, { name: \'default\', label: \'Default\' } (its CSS is assets/css/theme.css).');
    }
    if (!names.includes(list.defaultTheme)) {
        error('theme-list', rel(listFile), 0, `defaultTheme is ${JSON.stringify(list.defaultTheme)}, which isn't in the list. It names the theme used until someone chooses one.`);
    }

    // ---- the imports ----
    const importsFile = path.join(themesDir, 'themes.css');
    const imported = fs.existsSync(importsFile)
        ? [...blankComments(fs.readFileSync(importsFile, 'utf8')).matchAll(/@import\s+(?:url\()?\s*['"]?([^'")\s;]+)['"]?\s*\)?\s*;/g)].map((match) => match[1])
        : null;
    if (imported === null) {
        error('theme-file', rel(importsFile), 0, 'assets/themes/themes.css is missing. It imports each theme: `@import \'forest.css\';`.');
    }
    const files = fs.readdirSync(themesDir).filter((file) => file.endsWith('.css') && file !== 'themes.css');
    for (const name of names.filter((entry) => entry !== 'default')) {
        if (!files.includes(`${name}.css`)) {
            error('theme-file', rel(listFile), 0, `The theme ${name} has no CSS file: assets/themes/${name}.css. Create themes with \`node create theme NAME\`.`);
        } else if (imported && !imported.includes(`${name}.css`)) {
            error('theme-file', rel(importsFile), 0, `themes.css doesn't import ${name}.css, so the ${name} theme looks like Default. Add \`@import '${name}.css';\`.`);
        }
    }
    for (const file of imported ?? []) {
        if (!files.includes(file)) {
            error('theme-file', rel(importsFile), 0, `themes.css imports ${file}, which doesn't exist.`);
        }
    }
    for (const file of files) {
        if (!names.includes(file.slice(0, -'.css'.length))) {
            warning('theme-file', `assets/themes/${file}`, 0, `${file} isn't in the list in themes.js, so it can't be chosen.`);
        }
    }

    // ---- each theme ----
    for (const name of names.filter((entry) => entry !== 'default' && files.includes(`${entry}.css`))) {
        const file = `assets/themes/${name}.css`;
        const { rules, atRules } = parseCss(fs.readFileSync(path.join(themesDir, `${name}.css`), 'utf8'));
        for (const atRule of atRules) {
            error('theme-selector', file, atRule.line, `A theme only sets the theme's custom properties; ${atRule.text.split(/\s/)[0]} isn't allowed here.`);
        }
        const light = `:root[data-theme="${name}"]`;
        const dark = `:root[data-theme="${name}"][data-mode="dark"]`;
        const darkSystem = `:root[data-theme="${name}"]:not([data-mode="light"])`;
        const blocks = { light: [], dark: [], darkSystem: [] };
        for (const rule of rules) {
            const selector = normalizeSelector(rule.selector);
            if (!rule.media && selector === light) {
                blocks.light.push(rule);
            } else if (!rule.media && selector === dark) {
                blocks.dark.push(rule);
            } else if (rule.media && /prefers-color-scheme:\s*dark/.test(rule.media) && selector === darkSystem) {
                blocks.darkSystem.push(rule);
            } else {
                error('theme-selector', file, rule.line, `"${rule.selector}"${rule.media ? ` (in @media ${rule.media})` : ''} isn't one of a theme's three blocks: ${light} (light mode, and what's the same in both), ${dark} (dark mode, chosen), and the same in @media (prefers-color-scheme: dark) { ${darkSystem} } (the system's dark mode). Style elements in base.css or an app, not in a theme.`);
            }
        }

        for (const rule of rules) {
            for (const { name: property, value, line } of rule.declarations) {
                if (!property.startsWith('--m-') && property !== 'color-scheme') {
                    error('theme-property', file, line, `${property} isn't one of the theme's custom properties. A theme only sets --m-* properties (and color-scheme).`);
                } else if (property.startsWith('--m-') && !known.has(property)) {
                    warning('theme-property', file, line, `${property} isn't a property of the Default theme (assets/css/theme.css), so nothing uses it. Check the spelling.`);
                }
                if (/url\(\s*['"]?\s*(?:[a-z][a-z0-9+.-]*:|\/\/|\/|\.\.(?:\/|\\|$))/i.test(value)) {
                    error('theme-property', file, line, `${property} loads something from outside assets/themes/. Copy the file into assets/themes/ and use a relative url().`);
                }
            }
        }

        if (blocks.light.length === 0) {
            error('theme-modes', file, 0, `The theme has no ${light} { } block, for light mode and what's the same in both modes.`);
        }
        if (blocks.dark.length !== 1 || blocks.darkSystem.length !== 1) {
            error('theme-modes', file, 0, `A theme has one ${dark} { } block, for dark mode when it's chosen, and the same declarations in @media (prefers-color-scheme: dark) { ${darkSystem} { } }, for the system's dark mode.`);
        }
        const lightValues = toMap(blocks.light.flatMap((rule) => rule.declarations));
        const darkValues = toMap(blocks.dark[0]?.declarations ?? []);
        const darkSystemValues = toMap(blocks.darkSystem[0]?.declarations ?? []);
        if (blocks.dark.length === 1 && blocks.darkSystem.length === 1
            && JSON.stringify([...darkValues]) !== JSON.stringify([...darkSystemValues])) {
            error('theme-modes', file, blocks.darkSystem[0].line, 'The two dark blocks must be the same, so dark mode looks the same whether it was chosen or comes from the system. Copy the first into the second.');
        }
        for (const property of lightValues.keys()) {
            if (modeNames.has(property) && !darkValues.has(property) && blocks.dark.length === 1) {
                error('theme-modes', file, blocks.dark[0].line, `${property} is set for light mode but not for dark mode. A colour is set in both, so the theme is complete in each mode.`);
            }
        }
        for (const [property] of darkValues) {
            if (modeNames.has(property) && !lightValues.has(property)) {
                error('theme-modes', file, blocks.light[0]?.line ?? 0, `${property} is set for dark mode but not for light mode. A colour is set in both, so the theme is complete in each mode.`);
            } else if (sharedNames.has(property)) {
                warning('theme-modes', file, blocks.dark[0].line, `${property} is the same in both modes in the Default theme; set it once, in the ${light} block.`);
            }
        }

        // what's shown in each mode: the Default theme's values, with this theme's on top
        const pick = (values, keep) => new Map([...values].filter(([property]) => keep.has(property)));
        const shown = {
            light: new Map([...defaults.shared, ...defaults.light, ...lightValues]),
            dark: new Map([...defaults.shared, ...defaults.dark, ...pick(lightValues, sharedNames), ...darkValues]),
        };
        for (const [mode, values] of Object.entries(shown)) {
            for (const message of contrastProblems(values, mode)) {
                warning('theme-contrast', file, 0, message);
            }
        }
    }
    return summary();
};

module.exports = { checkThemes, parseCss, parseColor, readColor, contrastRatio, contrastProblems, readDefaultTheme, readThemeList, normalizeSelector, toMap, THEME_NAME, CONTRAST_PAIRS };
