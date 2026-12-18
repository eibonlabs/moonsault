/**
 * @module moonsault
 * @description The framework's entry point, which every app loads.
 * `setupApp(settings)` starts an app with its config, localization, routes,
 * and layout, and `buildComponent(html, css, this)` builds a component or
 * page. It also makes the global `moonsault` object, with the app's
 * settings, the current route and parameters, `navigate`, `setLanguage`,
 * `getComponent`, `getComponents`, `setTheme`, and `setMode`.
 */

import { navigate, startRouter } from './router.js';
import { loadScript, buildStyleNodes, buildTemplateNodes } from './parser.js';
import { localize, resolveLanguage } from './localize.js';
import { getAppPath } from './utils.js';
// light or dark mode, chosen for the whole site (applied as soon as this loads)
import { getTheme, setTheme, getThemes, getMode, setMode, getScheme } from './theme.js';

/**
 * Changes the language and translates everything on the page
 * that has a `data-localize` attribute, without reloading. Fires a
 * `moonsault:languagechange` event on the document, so components with other
 * text can update too. `en-US` uses `en` if there is no `en-US`.
 *
 * @param {string} languageCode - The language to use, e.g. `es`.
 * @returns {string} The language that is now used.
 */
const setLanguage = (languageCode) => {
    const language = resolveLanguage(languageCode, moonsault.localization) || languageCode;
    moonsault.language = language;
    document.documentElement.setAttribute('lang', language);

    if (moonsault.localization) {
        localize(document.body);
        document.dispatchEvent(new CustomEvent('moonsault:languagechange', { detail: { language } }));
    }
    return language;
};

/**
 * Finds a component (or any element) in the page, e.g.
 * `moonsault.getComponent('c-todo-list')`, so you can call its methods.
 *
 * @param {string} selector - A tag name or any CSS selector.
 * @returns {HTMLElement|null}
 */
const getComponent = (selector) => document.querySelector(selector);

/**
 * Finds every matching component in the page, e.g. all
 * `c-todo-item` components.
 *
 * @param {string} selector - A tag name or any CSS selector.
 * @returns {HTMLElement[]}
 */
const getComponents = (selector) => [...document.querySelectorAll(selector)];

/**
 * The moonsault object (`window.moonsault`): the current app's
 * settings and the framework's API.
 *
 * @property {object} config - The app's config.js.
 * @property {string} currentApp - The app's name.
 * @property {string} currentAppPath - The URL of the app's directory, ending in `/`.
 * @property {string} language - The current language code: a key of `localization` when one matches
 *   (`en-US` uses `en`), or else the code as given (by the page's `lang` attribute or `setLanguage`).
 * @property {object} localization - The app's localization.js.
 * @property {object} routes - The app's routes.
 * @property {string} defaultRoute - Shown when the URL has no route.
 * @property {string} errorRoute - Shown when the URL's route doesn't exist.
 * @property {string} currentRoute - The route being shown, e.g. `#/home`.
 * @property {string} previousRoute - The route shown before it.
 * @property {object} params - The current URL parameters (read-only). Change them with `navigate`.
 * @property {boolean} electron - True when running in Electron.
 * @property {string} theme - The site's theme, by name (`default`, `forest`, ...). Change it with `setTheme`.
 * @property {Array<{name: string, label: (string|object)}>} themes - The site's themes, from `assets/themes/themes.js`.
 * @property {string} mode - Light or dark mode: `system`, `light`, or `dark`. Change it with `setMode`.
 * @property {string} scheme - What's shown: `light` or `dark` (for the `system` mode, the operating system's).
 * @property {function} navigate - Goes to a route with URL parameters: `navigate(route, params, { replace })`.
 * @property {function} setLanguage - Changes the language: `setLanguage(languageCode)`.
 * @property {function} getComponent - Finds the first element that matches a selector.
 * @property {function} getComponents - Finds every element that matches a selector.
 * @property {function} setTheme - Chooses the site's theme: `setTheme('forest')`, a name from `themes`.
 * @property {function} setMode - Chooses light or dark mode for the site: `setMode('dark')`, `'light'`, or `'system'`.
 */
const createMoonsault = () => ({
    config: null,
    currentApp: null,
    currentAppPath: null,
    language: null,
    localization: null,
    routes: null,
    defaultRoute: null,
    errorRoute: null,
    currentRoute: null,
    previousRoute: null,
    params: Object.freeze(Object.create(null)),
    electron: false,
    navigate,
    setLanguage,
    getComponent,
    getComponents,
    setTheme,
    setMode,
    // the site's theme and mode (see lib/theme.js)
    get theme() {
        return getTheme();
    },
    get themes() {
        return getThemes();
    },
    get mode() {
        return getMode();
    },
    get scheme() {
        return getScheme();
    },
});

/** Components whose template has already been built. */
const builtComponents = new WeakSet();

/**
 * Builds a component: adds its template (translated with
 * `data-localize`) and its CSS (once for each kind of component). Call it
 * from `connectedCallback()`:
 *
 *     connectedCallback() {
 *         if (!buildComponent(html, css, this)) {
 *             return;
 *         }
 *         // one-time setup: event listeners, loading data, ...
 *     }
 *
 * The template is only added the first time. `connectedCallback()` also runs
 * when a component is moved to a different place in the page, and the
 * template must not be added again then.
 *
 * @param {string} html - The component's HTML (from html.js).
 * @param {string} css - The component's CSS (from css.js).
 * @param {HTMLElement} component - The component (`this`).
 * @returns {boolean} True the first time the component is built, false when it
 * was already built.
 * @throws {TypeError} If html or css isn't a string, or component isn't an HTMLElement.
 */
const buildComponent = (html, css, component) => {
    if (typeof html !== 'string' || typeof css !== 'string' || !(component instanceof HTMLElement)) {
        throw new TypeError('moonsault: call buildComponent(html, css, this) from connectedCallback(), with the strings from html.js and css.js.');
    }
    if (builtComponents.has(component)) {
        return false;
    }
    builtComponents.add(component);
    buildStyleNodes(css, component.localName);
    buildTemplateNodes(html, component);
    return true;
};

/**
 * Checks setupApp's settings, so mistakes are explained instead of failing
 * later in a confusing way.
 *
 * @param {object} settings - setupApp's settings.
 * @throws {TypeError} If settings isn't an object, or has problems (each one is listed in the message).
 */
const checkSettings = (settings) => {
    const problems = [];
    if (!settings || typeof settings !== 'object') {
        throw new TypeError('moonsault: setupApp needs a settings object. See app.js in a new app.');
    }
    const { routes, layout, defaultRoute, errorRoute } = settings;
    if (!routes || typeof routes !== 'object' || Object.keys(routes).length === 0) {
        problems.push('routes must be the routes object from routes.js, with at least one route');
    } else {
        for (const [route, page] of Object.entries(routes)) {
            if (!route.startsWith('#/')) {
                problems.push(`the route "${route}" must start with "#/"`);
            }
            if (typeof page !== 'string' || !/^p-[a-z0-9-]+$/.test(page)) {
                problems.push(`the route "${route}" must show a page component whose name starts with "p-"`);
            }
        }
        for (const [name, route] of [['defaultRoute', defaultRoute], ['errorRoute', errorRoute]]) {
            if (route !== undefined && !(route in routes)) {
                problems.push(`${name} "${route}" isn't one of the routes`);
            }
        }
    }
    if (typeof layout !== 'string' || !/\bid=["']page["']/.test(layout)) {
        problems.push('layout must be HTML that contains <div id="page"></div>, where pages are shown');
    }
    if (settings.localization !== undefined && (typeof settings.localization !== 'object' || settings.localization === null)) {
        problems.push('localization must be the object from localization.js');
    }
    if (problems.length > 0) {
        throw new TypeError(`moonsault: problems in setupApp's settings:\n- ${problems.join('\n- ')}`);
    }
};

/**
 * Sets up the application. Called once, from the app's `app.js`.
 *
 * @param {object} settings
 * @param {object} [settings.config={}] - The app's config.js.
 * @param {object} [settings.localization={}] - The app's localization.js.
 * @param {object} settings.routes - The routes from routes.js.
 * @param {string} [settings.defaultRoute] - Route shown when the URL has none. Defaults to the first route that isn't `errorRoute`.
 * @param {string} [settings.errorRoute] - Route shown for unknown routes. Defaults to `#/error`.
 * @param {string} settings.layout - HTML for the app's layout. Must contain `<div id="page"></div>`.
 * @throws {TypeError} If the settings have problems (each one is listed in the message).
 */
const setupApp = (settings) => {
    checkSettings(settings);
    moonsault.config = settings.config || {};
    window.dispatchEvent(new CustomEvent('moonsault:config'));
    moonsault.localization = settings.localization || {};
    moonsault.routes = settings.routes;
    moonsault.defaultRoute = settings.defaultRoute || null;
    moonsault.errorRoute = settings.errorRoute || '#/error';

    // e.g. use "en" when the page says lang="en-US"
    const language = resolveLanguage(moonsault.language, moonsault.localization);
    if (language) {
        moonsault.language = language;
        document.documentElement.setAttribute('lang', language);
    }

    buildTemplateNodes(settings.layout, document.body);
    startRouter();
};

/**
 * Adds the app's `assets/css/app.css`, unless the page already links to it.
 */
const setAppStyle = () => {
    const href = `${moonsault.currentAppPath}assets/css/app.css`;
    const linked = [...document.querySelectorAll('link[rel="stylesheet"]')].some((link) => link.href === href);
    if (linked) {
        return;
    }
    const style = document.createElement('link');
    style.setAttribute('rel', 'stylesheet');
    style.setAttribute('href', href);
    document.head.appendChild(style);
};

/**
 * Gives the browser tab the app's own title and icon when the app is the
 * site's default app: the page is then the site's index.html, with the site's
 * title and icon. They're read from the app's index.html. A title the app has
 * set itself by then is kept. Does nothing at the app's own address.
 *
 * @returns {Promise<void>}
 */
const showAppIdentity = async () => {
    if (new URL('.', window.location.href).href === moonsault.currentAppPath) {
        return;
    }
    const siteTitle = document.title;
    try {
        const response = await fetch(`${moonsault.currentAppPath}index.html`);
        if (!response.ok) {
            return;
        }
        const appPage = new DOMParser().parseFromString(await response.text(), 'text/html');
        if (appPage.title && document.title === siteTitle) {
            document.title = appPage.title;
        }
        const iconLinks = 'link[rel~="icon"], link[rel="apple-touch-icon"]';
        const icons = [...appPage.querySelectorAll(iconLinks)]
            .filter((link) => link.getAttribute('href')?.trim())
            .map((link) => {
                const icon = document.createElement('link');
                for (const name of ['rel', 'type', 'sizes', 'media']) {
                    if (link.hasAttribute(name)) {
                        icon.setAttribute(name, link.getAttribute(name));
                    }
                }
                icon.href = new URL(link.getAttribute('href'), moonsault.currentAppPath).href;
                return icon;
            });
        if (icons.length > 0) {
            document.querySelectorAll(iconLinks).forEach((link) => link.remove());
            document.head.append(...icons);
        }
    } catch {
        // opened from a file, or offline: the site's title and icon stay
    }
};

/**
 * Starts moonsault: works out which app to load (the body's
 * data-app attribute), where it is, and its language, then loads its app.js.
 */
const start = () => {
    moonsault.electron = typeof navigator === 'object' && typeof navigator.userAgent === 'string' && navigator.userAgent.includes('Electron');

    const appName = document.body.getAttribute('data-app');
    if (appName !== null) {
        moonsault.currentApp = appName;
        // the apps directory is next to the lib directory this file was loaded from
        moonsault.currentAppPath = getAppPath(import.meta.url, appName);
        moonsault.language = document.documentElement.getAttribute('lang');
        setAppStyle();
        showAppIdentity();
        loadScript(`${moonsault.currentAppPath}app.js`, 'module');
    } else {
        // no app to show yet (a new copy of moonsault): say how to make one
        import('./welcome.js').then(({ showWelcome }) => showWelcome(new URL('../assets/css/noAppError.css', import.meta.url).href));
    }
};

// Start once. If moonsault has already been started (for example, a second
// copy of this file was loaded), keep the existing moonsault object and app.
if (!window.moonsault) {
    window.moonsault = createMoonsault();
    start();
}

export { setupApp, buildComponent };
