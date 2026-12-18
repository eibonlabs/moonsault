/**
 * @module SiteBar
 * @description `<m-site-bar>`: the bar across the top of moonsault's own
 * pages on the development server (moonsault create, the list of apps, the
 * wiki, and the API explorer). It has links to each of them, marks the one
 * being shown, a "View site" button that opens the site as a visitor sees
 * it (`/`: the default app, or the welcome screen), and the theme switch, so moving between them feels like
 * one place. It stays at the top while the page scrolls.
 *
 * A page adds it with:
 *
 *     <m-site-bar></m-site-bar>
 *     <script type="module" src="/lib/site-bar.js"></script>
 *
 * Which link is marked comes from the address (`/create`, `/apps/`,
 * `/wiki/`, `/wiki/#api/...` for the API reference, `/api/docs/`). Its height
 * is `--m-site-bar-height` (56px), for pages that keep things just below it
 * on screen (`position: sticky; top: var(--m-site-bar-height)`).
 */

import { buildStyleNodes } from './parser.js';
import './theme.js';

const hasDocument = typeof document !== 'undefined';

/**
 * The links in the bar, in order: `id` (the section), `text` (the link's
 * text), `name` (shown after "moonsault" when it's the current section), and
 * `href` (the address).
 */
const SECTIONS = [
    { id: 'create', text: 'Create', name: 'create', href: '/create' },
    { id: 'apps', text: 'Apps', name: 'apps', href: '/apps/' },
    { id: 'wiki', text: 'Wiki', name: 'wiki', href: '/wiki/' },
    { id: 'reference', text: 'API reference', name: 'API reference', href: '/wiki/#api/Home' },
    { id: 'explorer', text: 'API explorer', name: 'API explorer', href: '/api/docs/' },
];

/**
 * Which section an address belongs to.
 *
 * @param {string} pathname - e.g. `/wiki/`.
 * @param {string} [hash=''] - e.g. `#api/src-lib-router.js`.
 * @returns {?string} One of the `SECTIONS` ids, or null for any other page.
 */
const sectionFor = (pathname, hash = '') => {
    if (/^\/create(\/|$)/.test(pathname)) {
        return 'create';
    }
    if (/^\/apps\/(index\.html)?$/.test(pathname)) {
        return 'apps';
    }
    if (/^\/wiki(\/|$)/.test(pathname)) {
        return /^#api(\/|$)/.test(hash) ? 'reference' : 'wiki';
    }
    if (/^\/api\/docs(\/|$)/.test(pathname)) {
        return 'explorer';
    }
    return null;
};

const CSS = `
:where(:root) {
    --m-site-bar-height: 56px;
    /* a link to a heading (#section) shows it below the bar, not under it */
    scroll-padding-top: calc(var(--m-site-bar-height) + var(--m-space-4));
}
:where(m-site-bar) {
    position: sticky;
    top: 0;
    z-index: 100;
    display: flex;
    align-items: center;
    gap: var(--m-space-5);
    box-sizing: border-box;
    min-height: var(--m-site-bar-height);
    padding: 0 var(--m-space-5);
    border-bottom: 1px solid var(--m-border);
    background: var(--m-gradient-bar, var(--m-surface));
    color: var(--m-text);
    font-family: var(--m-font);
}
:where(m-site-bar .m-site-bar-brand) {
    margin: 0;
    font-size: var(--m-font-size-lg);
    font-weight: var(--m-font-weight-strong);
    white-space: nowrap;
}
:where(m-site-bar .m-site-bar-brand span) {
    color: var(--m-text-faint);
    font-weight: normal;
}
:where(m-site-bar nav) {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    gap: var(--m-space-1);
    min-width: 0;
}
:where(m-site-bar nav a) {
    padding: 4px var(--m-space-3);
    border-radius: var(--m-radius-sm);
    color: var(--m-text-muted);
    text-decoration: none;
    white-space: nowrap;
}
:where(m-site-bar nav a:hover) {
    background: var(--m-hover);
    color: var(--m-text);
}
/* the page being shown: pressed in, like the theme's other selected things */
:where(m-site-bar nav a[aria-current="page"]) {
    background: var(--m-selected-background);
    box-shadow: var(--m-selected-shadow);
    color: var(--m-accent);
}
:where(m-site-bar .m-site-bar-site) {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px var(--m-space-3);
    border: 1px solid var(--m-border-strong, var(--m-border));
    border-radius: var(--m-radius);
    background: var(--m-surface);
    box-shadow: var(--m-shadow-sm);
    color: var(--m-text);
    font-size: var(--m-font-size-sm);
    text-decoration: none;
    white-space: nowrap;
}
:where(m-site-bar .m-site-bar-site:hover) {
    border-color: var(--m-accent);
    color: var(--m-accent);
}
@media (max-width: 720px) {
    :where(m-site-bar) {
        flex-wrap: wrap;
        gap: var(--m-space-2);
        padding: var(--m-space-2) var(--m-space-3);
    }
    :where(m-site-bar nav) {
        order: 3;
        flex-basis: 100%;
    }
    :where(m-site-bar .m-site-bar-brand) {
        flex: 1;
    }
}
`;

/**
 * `<m-site-bar>`: links to moonsault create, the apps, the wiki, the API
 * reference, and the API explorer, with the theme switch. (Only in a
 * browser: this module is also imported by tests in Node.)
 */
const MoonsaultSiteBar = hasDocument && class extends HTMLElement {
    #links = [];
    #section = null;

    connectedCallback() {
        buildStyleNodes(CSS, 'm-site-bar');
        if (this.#links.length === 0) {
            const brand = document.createElement('p');
            brand.className = 'm-site-bar-brand';
            this.#section = document.createElement('span');
            brand.append('moonsault ', this.#section);
            const nav = document.createElement('nav');
            nav.setAttribute('aria-label', 'moonsault');
            this.#links = SECTIONS.map((section) => {
                const link = document.createElement('a');
                link.href = section.href;
                link.textContent = section.text;
                link.dataset.section = section.id;
                return link;
            });
            nav.append(...this.#links);
            // the site as a visitor sees it: the default app, or the welcome screen
            const site = document.createElement('a');
            site.className = 'm-site-bar-site';
            site.href = '/';
            site.textContent = 'View site';
            site.title = 'Open the site as a visitor sees it';
            this.replaceChildren(brand, nav, site, document.createElement('m-theme-switch'));
        }
        // the wiki shows the API reference at #api/...: the marked link follows the hash
        window.addEventListener('hashchange', this.#render);
        this.#render();
    }

    disconnectedCallback() {
        window.removeEventListener('hashchange', this.#render);
    }

    #render = () => {
        const current = sectionFor(location.pathname, location.hash);
        for (const link of this.#links) {
            if (link.dataset.section === current) {
                link.setAttribute('aria-current', 'page');
            } else {
                link.removeAttribute('aria-current');
            }
        }
        this.#section.textContent = SECTIONS.find((section) => section.id === current)?.name || '';
    };
};

if (hasDocument && !customElements.get('m-site-bar')) {
    customElements.define('m-site-bar', MoonsaultSiteBar);
}

export { SECTIONS, sectionFor };
