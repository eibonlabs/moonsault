/**
 * @module Theme
 * @description The site's theme and its light and dark mode, for every app.
 * The colours are in CSS: the Default theme in `assets/css/theme.css`, and
 * the site's other themes in `assets/themes/` (listed in
 * `assets/themes/themes.js`, with the site's default theme). This module
 * chooses between them.
 *
 * - The **theme** is the look: `default`, or another theme's name (`forest`).
 *   It's shown with `data-theme="NAME"` on `<html>` (none for `default`).
 * - The **mode** is `system` (follow the operating system, the default),
 *   `light`, or `dark`, shown with `data-mode` on `<html>` (none for `system`).
 *
 * Both are remembered in the browser for the whole site, so every app uses
 * them, and windows that are open (in a desktop, or other tabs) change at
 * once. moonsault.js loads this module, so every app has it:
 *
 *     moonsault.setTheme('forest');               // a name from moonsault.themes
 *     moonsault.setMode('dark');                  // or 'light', 'system'
 *     moonsault.theme;                            // 'forest'
 *     moonsault.mode;                             // 'dark'
 *     moonsault.scheme;                           // 'light' or 'dark': what's shown
 *     document.addEventListener('moonsault:themechange', (event) => {
 *         event.detail;                           // { theme, mode, scheme }
 *     });
 *
 * `<m-theme-switch>` chooses both: a menu of the themes (when the site has
 * more than one) and three buttons, Light, Dark, and System, e.g. in a header
 * or the desktop's taskbar. Its labels can be translated with the
 * localization keys `themeLabel`, `modeLabel`, `modeLight`, `modeDark`, and
 * `modeSystem`; a theme's name, with its `label` in themes.js. In a desktop's
 * window, an app's switch is hidden (`data-m-in-window` on `<html>`), since
 * the taskbar's switch changes every window.
 */

import { buildStyleNodes } from './parser.js';
import { themes as siteThemes, defaultTheme as siteDefaultTheme } from '../assets/themes/themes.js';

/** Where the chosen theme is kept (localStorage, shared by the site's apps). */
const THEME_STORAGE_KEY = 'moonsault:theme';

/** Where the chosen mode is kept. */
const MODE_STORAGE_KEY = 'moonsault:mode';

/** The modes. */
const MODES = ['system', 'light', 'dark'];

/** The site's themes (may be refreshed when moonsault create adds a theme). */
let availableThemes = [...siteThemes];

/** The names of the site's themes, in the order of themes.js. */
const THEME_NAMES = siteThemes.map((theme) => theme.name);

/** The theme shown until someone chooses one (themes.js; Default if it names no theme in the list). */
const DEFAULT_THEME = THEME_NAMES.includes(siteDefaultTheme) ? siteDefaultTheme : 'default';

/**
 * A valid mode: anything else is `system`.
 *
 * @param {*} value
 * @returns {('system'|'light'|'dark')}
 */
const normalizeMode = (value) => (MODES.includes(value) ? value : 'system');

/**
 * A valid theme: one of the site's, or else the site's default theme.
 *
 * @param {*} value
 * @returns {string} A theme's name.
 */
const normalizeTheme = (value) => (THEME_NAMES.includes(value) ? value : DEFAULT_THEME);

/**
 * Reloads the site's themes from `themes.js` (e.g. after moonsault create adds
 * a new theme) and updates every `<m-theme-switch>` on the page.
 *
 * @returns {Promise<object[]>} The updated theme list.
 */
const reloadThemes = async () => {
    const fresh = await import(`../assets/themes/themes.js?t=${Date.now()}`);
    if (Array.isArray(fresh.themes)) {
        availableThemes = [...fresh.themes];
        THEME_NAMES.splice(0, THEME_NAMES.length, ...availableThemes.map((theme) => theme.name));
        if (hasDocument) {
            announce();
        }
    }
    return availableThemes;
};

const hasDocument = typeof document !== 'undefined';
// Previews and accessibility tests run apps in a hidden frame with this attribute
// so startup code can read storage without overwriting the user's remembered state.
if (hasDocument) {
    try {
        if (window.frameElement?.hasAttribute('data-moonsault-no-storage') && typeof Storage !== 'undefined') {
            for (const name of ['setItem', 'removeItem', 'clear']) {
                Storage.prototype[name] = () => {};
            }
        }
    } catch {
        // cross-origin frame: frameElement isn't accessible
    }
}
const darkQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;

/**
 * Reads a remembered choice from localStorage.
 *
 * @param {string} key - THEME_STORAGE_KEY or MODE_STORAGE_KEY.
 * @returns {string|null} What's kept, or null if there's nothing (or storage is turned off).
 */
const readStored = (key) => {
    try {
        return localStorage.getItem(key);
    } catch {
        return null; // storage turned off
    }
};

/**
 * Keeps a choice in localStorage, or removes it when it's the default.
 *
 * @param {string} key - THEME_STORAGE_KEY or MODE_STORAGE_KEY.
 * @param {string|null} value - What to keep; null removes it.
 */
const store = (key, value) => {
    try {
        if (value === null) {
            localStorage.removeItem(key);
        } else {
            localStorage.setItem(key, value);
        }
    } catch {
        // storage turned off: the choice lasts until the page is closed
    }
};

/**
 * Reads both remembered choices. Before themes had names, the mode was kept
 * under the theme's key (`moonsault:theme` = `dark`); that's moved to the
 * mode's key.
 *
 * @returns {{theme: string, mode: ('system'|'light'|'dark')}}
 */
const readChoices = () => {
    const storedTheme = readStored(THEME_STORAGE_KEY);
    if ((storedTheme === 'light' || storedTheme === 'dark') && !THEME_NAMES.includes(storedTheme)) {
        store(MODE_STORAGE_KEY, storedTheme);
        store(THEME_STORAGE_KEY, null);
        return { theme: DEFAULT_THEME, mode: storedTheme };
    }
    return { theme: normalizeTheme(storedTheme), mode: normalizeMode(readStored(MODE_STORAGE_KEY)) };
};

let { theme: themeChoice, mode: modeChoice } = hasDocument ? readChoices() : { theme: DEFAULT_THEME, mode: 'system' };

/**
 * The chosen theme.
 *
 * @returns {string} Its name, e.g. `default` or `forest`.
 */
const getTheme = () => themeChoice;

/**
 * The chosen mode.
 *
 * @returns {('system'|'light'|'dark')}
 */
const getMode = () => modeChoice;

/**
 * What's shown: `light` or `dark` (for the `system` mode, the operating system's).
 *
 * @returns {('light'|'dark')}
 */
const getScheme = () => {
    if (modeChoice !== 'system') {
        return modeChoice;
    }
    return darkQuery?.matches ? 'dark' : 'light';
};

/**
 * The site's themes, from assets/themes/themes.js, in the order they're
 * listed (a copy).
 *
 * @returns {Array<{name: string, label: (string|object)}>}
 */
const getThemes = () => availableThemes.map((theme) => ({ ...theme }));

/**
 * Shows the current choices on the page, with the `data-theme` and
 * `data-mode` attributes of the `<html>` element (none for `default` and
 * `system`).
 */
const apply = () => {
    const root = document.documentElement;
    if (themeChoice === 'default') {
        root.removeAttribute('data-theme');
    } else {
        root.setAttribute('data-theme', themeChoice);
    }
    if (modeChoice === 'system') {
        root.removeAttribute('data-mode');
    } else {
        root.setAttribute('data-mode', modeChoice);
    }
};

/**
 * Fires `moonsault:themechange` on the document, with the theme, the mode,
 * and what's shown (`scheme`: `light` or `dark`).
 */
const announce = () => {
    document.dispatchEvent(new CustomEvent('moonsault:themechange', { detail: { theme: themeChoice, mode: modeChoice, scheme: getScheme() } }));
};

/**
 * Chooses the theme for every app on the site, and remembers it. Fires
 * `moonsault:themechange` on the document.
 *
 * @param {string} theme - A theme's name, from `moonsault.themes`; any other is the site's default theme.
 * @returns {string} The theme that is now used.
 */
const setTheme = (theme) => {
    themeChoice = normalizeTheme(theme);
    store(THEME_STORAGE_KEY, themeChoice === DEFAULT_THEME ? null : themeChoice);
    if (hasDocument) {
        apply();
        announce();
    }
    return themeChoice;
};

/**
 * Chooses light, dark, or the system's mode for every app on the site, and
 * remembers it. Fires `moonsault:themechange` on the document.
 *
 * @param {('system'|'light'|'dark')} mode
 * @returns {('system'|'light'|'dark')} The mode that is now used.
 */
const setMode = (mode) => {
    modeChoice = normalizeMode(mode);
    store(MODE_STORAGE_KEY, modeChoice === 'system' ? null : modeChoice);
    if (hasDocument) {
        apply();
        announce();
    }
    return modeChoice;
};

/** The switch's texts in English, used when the app's localization.js doesn't have them. */
const LABELS = { themeLabel: 'Theme', modeLabel: 'Light or dark', modeLight: 'Light', modeDark: 'Dark', modeSystem: 'System' };

/**
 * The app's current language and texts, if the page has an app.
 *
 * @returns {{language: (string|null), texts: object}}
 */
const appTexts = () => {
    const moonsault = typeof window !== 'undefined' ? window.moonsault : null;
    return { language: moonsault?.language ?? null, texts: moonsault?.localization?.[moonsault.language] ?? {} };
};

/**
 * Gives a text for the theme switch in the app's current language, or in
 * English if the app's localization.js doesn't have it.
 *
 * @param {string} key - The text's key, e.g. `modeLight`.
 * @returns {string} The text.
 */
const label = (key) => appTexts().texts[key] ?? LABELS[key];

/**
 * A theme's name to show, in the app's current language when its label has
 * one for each language.
 *
 * @param {{name: string, label: (string|object)}} theme - From themes.js.
 * @returns {string}
 */
const themeLabel = (theme) => {
    if (typeof theme.label === 'string') {
        return theme.label;
    }
    const { language } = appTexts();
    const labels = theme.label ?? {};
    return labels[language] ?? labels[String(language).split('-')[0]] ?? labels.en ?? Object.values(labels)[0] ?? theme.name;
};

/** Line drawings for the switch (built as elements, so they work under a strict CSP). */
const ICONS = {
    light: [['circle', { cx: 9, cy: 9, r: 3.2 }], ['path', { d: 'M9 1.8v1.8M9 14.4v1.8M1.8 9h1.8M14.4 9h1.8M3.9 3.9l1.3 1.3M12.8 12.8l1.3 1.3M3.9 14.1l1.3-1.3M12.8 5.2l1.3-1.3' }]],
    dark: [['path', { d: 'M14.6 11.2A6.2 6.2 0 0 1 6.8 3.4a6.2 6.2 0 1 0 7.8 7.8z' }]],
    system: [['rect', { x: 2, y: 3, width: 14, height: 9.5, rx: 1.5 }], ['path', { d: 'M6.5 15.5h5M9 12.5v3' }]],
};

/**
 * Makes the line drawing for a mode, for the switch.
 *
 * @param {('system'|'light'|'dark')} name - The mode.
 * @returns {SVGElement} The drawing (hidden from screen readers).
 */
const icon = (name) => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 18 18');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    for (const [tag, attributes] of ICONS[name]) {
        const shape = document.createElementNS(ns, tag);
        for (const [key, value] of Object.entries(attributes)) {
            shape.setAttribute(key, String(value));
        }
        shape.setAttribute('fill', 'none');
        shape.setAttribute('stroke', 'currentColor');
        shape.setAttribute('stroke-width', '1.5');
        shape.setAttribute('stroke-linecap', 'round');
        svg.append(shape);
    }
    return svg;
};

const CSS = `
:where(m-theme-switch) {
    display: inline-flex;
    align-items: center;
    gap: var(--m-space-2, 8px);
}
:where(m-theme-switch select) {
    min-height: 0;
    width: auto;
    height: 30px;
    /* the line fills the inside of the control (30px less its borders, and
       1px of padding that moves the text to its optical middle), so Chromium
       and Firefox put the text in the same place */
    padding: 1px 26px 0 var(--m-space-2, 8px);
    line-height: 27px;
    background-color: var(--m-surface-sunken);
    background-position: calc(100% - 14px) 50%, calc(100% - 9px) 50%;
    font-size: var(--m-font-size-sm, 12.5px);
}
:where(m-theme-switch select[hidden]) {
    display: none;
}
:where(m-theme-switch .m-theme-modes) {
    display: inline-flex;
    gap: 2px;
    padding: 2px;
    border: 1px solid var(--m-border);
    border-radius: var(--m-radius);
    background: var(--m-surface-sunken);
}
:where(m-theme-switch button) {
    min-height: 0;
    width: 28px;
    height: 24px;
    padding: 0;
    border: 0;
    border-radius: calc(var(--m-radius) - 2px);
    background: transparent;
    box-shadow: none;
    color: var(--m-text-muted);
}
:where(m-theme-switch button:hover) {
    background: var(--m-hover);
    color: var(--m-text);
}
:where(m-theme-switch button[aria-pressed="true"]) {
    background: var(--m-surface-raised);
    box-shadow: var(--m-shadow-sm);
    color: var(--m-accent);
}
:where(m-theme-switch svg) {
    width: 16px;
    height: 16px;
}
/* in a desktop's window, the taskbar's switch is the one to use */
:where(:root[data-m-in-window] m-theme-switch) {
    display: none;
}
`;

/**
 * The theme switch, `<m-theme-switch>`: a menu of the site's themes (hidden
 * when there's only one) and three buttons for the mode, Light, Dark, and
 * System. Both choices are for the whole site.
 */
const MoonsaultThemeSwitch = hasDocument && class extends HTMLElement {
    #select = null;
    #buttons = [];

    connectedCallback() {
        buildStyleNodes(CSS, 'm-theme-switch');
        if (!this.#select) {
            this.#select = document.createElement('select');
            this.#select.hidden = siteThemes.length < 2;
            this.#select.append(...siteThemes.map((theme) => {
                const option = document.createElement('option');
                option.value = theme.name;
                return option;
            }));
            this.#select.addEventListener('change', () => setTheme(this.#select.value));

            const modes = document.createElement('span');
            modes.className = 'm-theme-modes';
            modes.setAttribute('role', 'group');
            this.#buttons = ['light', 'dark', 'system'].map((mode) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.dataset.mode = mode;
                button.append(icon(mode));
                button.addEventListener('click', () => setMode(mode));
                return button;
            });
            modes.append(...this.#buttons);
            this.append(this.#select, modes);
        }
        document.addEventListener('moonsault:themechange', this.#render);
        document.addEventListener('moonsault:languagechange', this.#render);
        this.#render();
    }

    disconnectedCallback() {
        document.removeEventListener('moonsault:themechange', this.#render);
        document.removeEventListener('moonsault:languagechange', this.#render);
    }

    #render = () => {
        const themeText = label('themeLabel');
        this.#select.setAttribute('aria-label', themeText);
        this.#select.title = themeText;
        this.#select.hidden = availableThemes.length < 2;
        const currentValues = [...this.#select.options].map((o) => o.value);
        if (currentValues.length !== availableThemes.length || availableThemes.some((t, i) => t.name !== currentValues[i])) {
            this.#select.replaceChildren(...availableThemes.map((theme) => {
                const option = document.createElement('option');
                option.value = theme.name;
                return option;
            }));
        }
        for (const option of this.#select.options) {
            option.textContent = themeLabel(availableThemes.find((theme) => theme.name === option.value));
        }
        this.#select.value = themeChoice;
        this.#buttons[0].parentElement.setAttribute('aria-label', label('modeLabel'));
        const names = { light: 'modeLight', dark: 'modeDark', system: 'modeSystem' };
        for (const button of this.#buttons) {
            const text = label(names[button.dataset.mode]);
            button.setAttribute('aria-label', text);
            button.title = text;
            button.setAttribute('aria-pressed', String(button.dataset.mode === modeChoice));
        }
    };
};

/**
 * Whether this page is shown in a window of a desktop (`<m-window>`) on the
 * same site.
 *
 * @returns {boolean}
 */
const inDesktopWindow = () => {
    try {
        return Boolean(window.frameElement?.closest('m-window'));
    } catch {
        return false; // a frame of another site
    }
};

if (hasDocument) {
    apply();
    if (inDesktopWindow()) {
        document.documentElement.setAttribute('data-m-in-window', '');
    }
    // another window or tab of the site chose a theme or a mode
    window.addEventListener('storage', (event) => {
        if (event.key === THEME_STORAGE_KEY || event.key === MODE_STORAGE_KEY || event.key === null) {
            ({ theme: themeChoice, mode: modeChoice } = readChoices());
            apply();
            announce();
        }
    });
    // the system's mode changed (matters when the mode is system)
    darkQuery?.addEventListener('change', () => {
        if (modeChoice === 'system') {
            announce();
        }
    });
    if (!customElements.get('m-theme-switch')) {
        customElements.define('m-theme-switch', MoonsaultThemeSwitch);
    }
}

export {
    MODES, THEME_NAMES, DEFAULT_THEME, THEME_STORAGE_KEY, MODE_STORAGE_KEY,
    normalizeMode, normalizeTheme, getTheme, getMode, getScheme, getThemes, setTheme, setMode, reloadThemes,
};
