/**
 * @module docs/wiki/viewer/viewer
 * @description Shows the wiki's Markdown pages in the browser, with the sidebar
 * from `_Sidebar.md`: each `# Heading` and the list under it becomes a group
 * that opens and closes (the group of the page being read is open), and the
 * "Find a page" box filters the links. Pages are chosen with the URL hash, e.g.
 * `index.html#Deployment`, or `index.html#api/Home` for a page in the `api`
 * folder (the API reference that `npm run docs` makes). Everything is loaded
 * from this folder, so it works offline and with a strict Content Security Policy.
 */
import { marked } from './marked.esm.js';
import { sanitize } from './sanitize.js';

const wiki = new URL('../', import.meta.url);
const sidebar = document.querySelector('#sidebar');
const content = document.querySelector('#content');
const pageFilter = document.querySelector('#page-filter');
const noPages = document.querySelector('#no-pages');

/**
 * Decodes a URI component safely, returning the original string on malformed encoding.
 *
 * @param {string} value
 * @returns {string}
 */
const safeDecode = (value) => {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
};

/**
 * The page named in the URL's hash.
 *
 * @returns {string} e.g. "Deployment" or "api/Home"; "Home" when the hash is empty.
 */
const currentPage = () => safeDecode(location.hash.slice(1)).split('#')[0].replace(/\.md$/, '') || 'Home';

/**
 * Renders Markdown, then makes links to other wiki pages open in the viewer,
 * and resolves other links and images relative to the page's own folder.
 *
 * @param {string} markdown
 * @param {string} [page='_Sidebar.md'] - The page's file, e.g. `api/Home.md` (links in it are relative to its folder).
 * @returns {DocumentFragment}
 */
const render = (markdown, page = '_Sidebar.md') => {
    const fragment = sanitize(marked(markdown));
    const base = new URL(page, wiki);
    for (const link of fragment.querySelectorAll('a[href]')) {
        const href = link.getAttribute('href');
        if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('#')) {
            continue;
        }
        const [file, anchor] = href.split('#');
        const target = new URL(file, base);
        const inWiki = target.href.startsWith(wiki.href) ? target.href.slice(wiki.href.length) : null;
        if (inWiki && inWiki.endsWith('.md')) {
            link.setAttribute('href', `#${safeDecode(inWiki).replace(/\.md$/, '')}${anchor ? `#${anchor}` : ''}`);
        } else {
            link.setAttribute('href', new URL(href, base).href);
        }
    }
    for (const image of fragment.querySelectorAll('img[src]')) {
        image.setAttribute('src', new URL(image.getAttribute('src'), base).href);
    }
    // ids for headings, so links like Page#naming work; avoid colliding with viewer chrome ids or duplicate headings
    const reservedIds = new Set(['sidebar', 'content', 'page-filter', 'no-pages']);
    const seenIds = new Set();
    for (const heading of fragment.querySelectorAll('h1, h2, h3, h4')) {
        const baseId = heading.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        if (!baseId) {
            continue;
        }
        let id = reservedIds.has(baseId) ? `section-${baseId}` : baseId;
        if (seenIds.has(id)) {
            let suffix = 2;
            while (seenIds.has(`${id}-${suffix}`)) {
                suffix += 1;
            }
            id = `${id}-${suffix}`;
        }
        seenIds.add(id);
        heading.id = id;
    }
    return fragment;
};

/**
 * Loads a file from the wiki folder as text.
 *
 * @param {string} file - The file, relative to the wiki folder, e.g. `api/Home.md`.
 * @returns {Promise<string>} The file's text.
 * @throws {Error} If the file can't be loaded.
 */
const load = async (file) => {
    const response = await fetch(new URL(file, wiki));
    if (!response.ok) {
        throw new Error(`${file}: ${response.status}`);
    }
    return response.text();
};

/**
 * Marks the page being read in the sidebar. When the sidebar links to a
 * section of the page (Page#section), only the link to that section is
 * marked; otherwise the link to the page.
 *
 * @param {string} page - e.g. `Backend-Services`.
 * @param {string} [anchor] - The section, e.g. `the-api-explorer`.
 */
const markCurrent = (page, anchor = '') => {
    const links = [...sidebar.querySelectorAll('a')].map((link) => {
        const [, linkPage, linkAnchor = ''] = safeDecode(link.getAttribute('href') || '').split('#');
        return { link, linkPage, linkAnchor };
    });
    const exact = links.filter(({ linkPage, linkAnchor }) => linkPage === page && linkAnchor === anchor);
    const current = exact.length > 0 ? exact : links.filter(({ linkPage, linkAnchor }) => linkPage === page && !linkAnchor);
    for (const { link } of links) {
        if (current.some((entry) => entry.link === link)) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    }
};

/**
 * Turns each heading of the sidebar, and what follows it up to the next
 * heading, into a group that opens and closes (`<details>`).
 *
 * @param {DocumentFragment} fragment - The rendered _Sidebar.md.
 * @returns {DocumentFragment} The same fragment, with its groups.
 */
const groupSidebar = (fragment) => {
    for (const heading of [...fragment.children].filter((element) => element.localName === 'h1')) {
        const group = document.createElement('details');
        group.className = 'group';
        const summary = document.createElement('summary');
        summary.textContent = heading.textContent;
        group.append(summary);
        let next = heading.nextElementSibling;
        while (next && next.localName !== 'h1') {
            const following = next.nextElementSibling;
            group.append(next);
            next = following;
        }
        heading.replaceWith(group);
    }
    return fragment;
};

/**
 * Opens the group that holds the page being read, so its link can be seen,
 * and closes the group it opened for the page before (one you opened
 * yourself stays open).
 */
const openCurrentGroup = () => {
    if (pageFilter.value) {
        return;
    }
    const current = sidebar.querySelector('a[aria-current="page"]');
    const group = current && current.closest('details');
    for (const other of sidebar.querySelectorAll('details[data-auto]')) {
        if (other !== group) {
            other.open = false;
            delete other.dataset.auto;
        }
    }
    if (group && !group.open) {
        group.open = true;
        group.dataset.auto = '';
    }
};

/**
 * Shows only the sidebar's links whose text has every word typed in the
 * "Find a page" box (with the pages they're under and the pages under
 * them), with their groups open.
 * An empty box shows every link again, with only the current page's group
 * open.
 */
const filterPages = () => {
    const words = pageFilter.value.toLowerCase().split(/\s+/).filter(Boolean);
    const items = [...sidebar.querySelectorAll('li')];
    for (const item of items) {
        const text = item.querySelector(':scope > a')?.textContent.toLowerCase() || '';
        item.dataset.match = String(words.every((word) => text.includes(word)));
    }
    for (const item of items) {
        // a page is shown when it, a page above it, or a page under it matches
        const above = item.parentElement.closest('li[data-match="true"]');
        item.hidden = words.length > 0 && !(item.dataset.match === 'true' || above || item.querySelector('li[data-match="true"]'));
    }
    let shown = 0;
    for (const group of sidebar.querySelectorAll('details')) {
        const matches = [...group.querySelectorAll('li')].filter((item) => !item.hidden).length;
        shown += matches;
        group.hidden = words.length > 0 && matches === 0;
        if (words.length > 0) {
            group.open = matches > 0;
        } else {
            group.open = Boolean(group.querySelector('a[aria-current="page"]'));
            if (group.open) {
                group.dataset.auto = '';
            } else {
                delete group.dataset.auto;
            }
        }
    }
    shown += [...sidebar.querySelectorAll(':scope > ul > li')].filter((item) => !item.hidden).length;
    noPages.hidden = words.length === 0 || shown > 0;
};

let currentLoadId = 0;

/**
 * Shows the page named in the URL's hash (only plain wiki page names), marks
 * it in the sidebar, opens its group, and scrolls to the section the hash
 * names, or to the top.
 *
 * @returns {Promise<void>}
 */
const showPage = async () => {
    const loadId = ++currentLoadId;
    const page = currentPage();
    // only plain wiki page names, e.g. "Application-routes.js", or "api/" and one
    if (!/^(api\/)?[\w().-]+$/.test(page) || page.includes('..')) {
        content.textContent = 'There is no such page.';
        return;
    }
    try {
        const markdown = await load(`${page}.md`);
        if (loadId !== currentLoadId) {
            return;
        }
        content.replaceChildren(render(markdown, `${page}.md`));
        const heading = content.querySelector('h1');
        if (!heading) {
            const title = document.createElement('h1');
            title.textContent = page.replace(/-/g, ' ');
            content.prepend(title);
        }
        document.title = `${heading ? heading.textContent : page.replace(/-/g, ' ')} - moonsault wiki`;
    } catch {
        if (loadId !== currentLoadId) {
            return;
        }
        content.textContent = `Couldn't load ${page}.md.`;
    }
    const anchor = safeDecode(location.hash.slice(1)).split('#')[1];
    markCurrent(page, anchor);
    openCurrentGroup();
    const target = anchor && (content.querySelector(`#${CSS.escape(anchor)}`) || content.querySelector(`#${CSS.escape(`section-${anchor}`)}`));
    if (target) {
        target.scrollIntoView();
    } else {
        window.scrollTo(0, 0);
    }
};

// without the site's theme (the wiki served on its own), viewer.css adds plain styles of its own
if (!getComputedStyle(document.documentElement).getPropertyValue('--m-accent').trim()) {
    document.documentElement.classList.add('no-theme');
}

try {
    sidebar.replaceChildren(groupSidebar(render(await load('_Sidebar.md'))));
} catch {
    sidebar.textContent = 'Couldn\'t load _Sidebar.md.';
}
// a group opened or closed by hand stays that way
sidebar.addEventListener('click', (event) => {
    delete event.target.closest('summary')?.parentElement.dataset.auto;
});
pageFilter.addEventListener('input', filterPages);
pageFilter.addEventListener('keydown', (event) => {
    // Enter opens the first page found, Escape clears the box
    if (event.key === 'Enter') {
        sidebar.querySelector('li:not([hidden]) > a')?.click();
    } else if (event.key === 'Escape' && pageFilter.value) {
        pageFilter.value = '';
        filterPages();
    }
});
window.addEventListener('hashchange', showPage);
showPage();
