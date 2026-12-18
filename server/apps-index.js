/**
 * @module server/apps-index
 * @description The page at `/apps/`: a list of the apps the development server
 * is serving (in `public/apps`, or `src/apps` with `--src`), with links to
 * each one. Only folders with an `index.html` are listed.
 *
 * The page has no inline scripts or styles (its CSS is
 * `assets/css/apps-index.css`), so it works under a strict Content Security
 * Policy.
 */

const fs = require('fs');
const path = require('path');

/**
 * Escapes text for use in HTML (element content and quoted attributes).
 *
 * @param {string} text
 * @returns {string}
 */
const escapeHtml = (text) => String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Reads the text of the first match of a pattern, with whitespace tidied.
 *
 * @param {string} html
 * @param {RegExp} pattern - The text is in the first group.
 * @returns {string}
 */
const readText = (html, pattern) => {
    const match = pattern.exec(html);
    return match ? match[1].replace(/\s+/g, ' ').trim() : '';
};

/**
 * Reads the default app's name from the site's `index.html`
 * (`<body data-app="...">`).
 *
 * @param {string} siteDir - The folder being served (public or src).
 * @returns {string|null}
 */
const readDefaultApp = (siteDir) => {
    try {
        const html = fs.readFileSync(path.join(siteDir, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
        return readText(html, /<body[^>]*\bdata-app\s*=\s*["']([^"']+)["']/i) || null;
    } catch {
        return null;
    }
};

/** The description every new app had before v.2.2.0, which says nothing about the app. */
const OLD_STARTER_DESCRIPTION = 'A lightweight, native web component framework.';

/**
 * Converts a numeric code point to a character if valid, or returns the original entity.
 *
 * @param {number} value - Numeric code point.
 * @param {string} fallback - Original entity text when out of range.
 * @returns {string}
 */
const decodeCodePoint = (value, fallback) => (value >= 0 && value <= 0x10FFFF ? String.fromCodePoint(value) : fallback);

/**
 * Decodes common HTML entities read from index.html so escaping them again
 * when rendering `/apps/` does not double-escape them.
 *
 * @param {string} text
 * @returns {string}
 */
const decodeHtml = (text) => String(text)
    .replace(/&#(\d+);/g, (match, code) => decodeCodePoint(Number(code), match))
    .replace(/&#x([0-9a-f]+);/gi, (match, hex) => decodeCodePoint(parseInt(hex, 16), match))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, '\'')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

/**
 * Reads the icon from an app's index.html (`<link rel="icon">`), as a path
 * relative to the apps folder. Only icons inside the app are used.
 *
 * @param {string} html
 * @param {string} name - The app's folder name.
 * @returns {string} e.g. `Todo/favicon.png`, or '' if there's none.
 */
const readIcon = (html, name) => {
    const uncommented = String(html).replace(/<!--[\s\S]*?-->/g, '');
    for (const [tag] of uncommented.matchAll(/<link\b[^>]*>/gi)) {
        if (!/\brel\s*=\s*["'](?:shortcut )?icon["']/i.test(tag)) {
            continue;
        }
        const href = readText(tag, /\bhref\s*=\s*["']([^"']+)["']/i);
        let decoded;
        try {
            decoded = decodeURIComponent(href);
        } catch {
            continue;
        }
        if (href && !/^[a-z][a-z0-9+.-]*:|^\/|\.\.|\\/i.test(decoded)) {
            return `${name}/${href.replace(/^\.\//, '')}`;
        }
    }
    return '';
};

/**
 * Whether a desktop opens the app in one window or in as many as the user
 * asks for, from `<meta name="moonsault-instances" content="single">` in its
 * index.html. Anything but "single" is "multiple" (the default).
 *
 * @param {string} html
 * @returns {('single'|'multiple')}
 */
const readInstances = (html) => {
    const meta = /<meta\b[^>]*\bname\s*=\s*["']moonsault-instances["'][^>]*>/i.exec(html);
    const content = meta && /\bcontent\s*=\s*["']\s*([^"']*?)\s*["']/i.exec(meta[0]);
    return content && content[1].toLowerCase() === 'single' ? 'single' : 'multiple';
};

/**
 * Reads what an app says about itself in its index.html.
 *
 * @param {string} html - The index.html's content.
 * @param {string} name - The app's folder name.
 * @returns {{title: string, description: string, icon: string, instances: string}}
 *          `icon` is relative to the apps folder, or ''.
 */
const describeApp = (html, name) => {
    const uncommented = String(html).replace(/<!--[\s\S]*?-->/g, '');
    const title = decodeHtml(readText(uncommented, /<title[^>]*>([\s\S]*?)<\/title>/i));
    let description = '';
    for (const [tag] of uncommented.matchAll(/<meta\b[^>]*>/gi)) {
        if (/\bname\s*=\s*["']description["']/i.test(tag)) {
            description = decodeHtml(readText(tag, /\bcontent\s*=\s*"([^"]*)"/i) || readText(tag, /\bcontent\s*=\s*'([^']*)'/i));
            break;
        }
    }
    return {
        // every new app had this title and description before v.2.2.0
        title: title && title !== 'moonsault' ? title : name,
        description: description === OLD_STARTER_DESCRIPTION ? '' : description,
        icon: readIcon(uncommented, name),
        instances: readInstances(uncommented),
    };
};

/**
 * Lists the apps in an apps folder.
 *
 * @param {string} appsDir - e.g. public/apps.
 * @param {string|null} [defaultApp] - The default app's name, to mark it.
 * @returns {Array.<{name: string, title: string, description: string, icon: string, url: string, instances: string, isDefault: boolean}>}
 *          `icon` and `url` are relative to the apps folder.
 */
const listApps = (appsDir, defaultApp = null) => {
    if (!fs.existsSync(appsDir)) {
        return [];
    }
    return fs.readdirSync(appsDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && fs.statSync(path.join(appsDir, entry.name, 'index.html'), { throwIfNoEntry: false })?.isFile())
        .map((entry) => {
            let html = '';
            try {
                html = fs.readFileSync(path.join(appsDir, entry.name, 'index.html'), 'utf8');
            } catch {
                // unreadable index.html falls back to folder name
            }
            const { title, description, icon, instances } = describeApp(html, entry.name);
            return {
                name: entry.name,
                title,
                description,
                icon,
                url: `${encodeURIComponent(entry.name)}/`,
                instances,
                isDefault: entry.name === defaultApp,
            };
        })
        .sort((a, b) => a.name.localeCompare(b.name));
};

/**
 * Makes the `/apps/` page.
 *
 * @param {object[]} apps - From listApps.
 * @returns {string} The HTML document.
 */
const renderAppsPage = (apps) => {
    const items = apps.map((app) => {
        const title = app.title && app.title !== app.name ? ` <span class="title">${escapeHtml(app.title)}</span>` : '';
        const badge = app.isDefault ? ' <span class="default">default</span>' : '';
        const description = app.description ? `\n            <p>${escapeHtml(app.description)}</p>` : '';
        return `
        <li>
            <a href="/apps/${encodeURIComponent(app.name)}/">${escapeHtml(app.name)}</a>${title}${badge}${description}
        </li>`;
    }).join('');

    const body = apps.length > 0
        ? `<ul class="apps">${items}
    </ul>`
        : '<p class="empty">There are no apps yet. Create one at <a href="/create">/create</a> or with <code>node create app NAME</code>.</p>';

    return `<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width">
    <title>Apps</title>
    <link rel="icon" href="/favicon.png">
    <link rel="stylesheet" href="/assets/css/theme.css">
    <link rel="stylesheet" href="/assets/css/base.css">
    <link rel="stylesheet" href="/assets/css/apps-index.css">
    <script type="module" src="/lib/site-bar.js"></script>
</head>
<body>
<m-site-bar></m-site-bar>
<main>
    <header class="top">
        <h1>Apps</h1>
        <a href="/create">Create an app</a>
    </header>
    ${body}
</main>
</body>
</html>
`;
};

/**
 * The list of apps as JSON, for launchers such as the desktop app
 * (`apps/apps.json`). The build writes the same file into public/apps.
 *
 * @param {string} appsDir - e.g. public/apps.
 * @returns {string}
 */
const renderAppsJson = (appsDir) => `${JSON.stringify({
    apps: listApps(appsDir).map(({ name, title, description, icon, url, instances }) => ({ name, title, description, icon, url, instances })),
}, null, 2)}\n`;

/**
 * Registers `/apps/apps.json` and, unless `html` is false, `/apps/` on the
 * server (`/apps` redirects to `/apps/`).
 *
 * @param {object} app - The server's app (server/http-app.js).
 * @param {string} siteDir - The folder being served (public or src).
 * @param {object} [options]
 * @param {boolean} [options.html=true] - Serve the `/apps/` HTML index page.
 */
const start = (app, siteDir, { html = true } = {}) => {
    app.get('/apps/apps.json', (request, response) => {
        response.set('Cache-Control', 'no-store');
        response.type('json').send(renderAppsJson(path.join(siteDir, 'apps')));
    });
    if (!html) {
        return;
    }
    app.get('/apps/', (request, response) => {
        if (request.path.toLowerCase() === '/apps') {
            response.redirect(301, '/apps/');
            return;
        }
        const apps = listApps(path.join(siteDir, 'apps'), readDefaultApp(siteDir));
        response.set('Cache-Control', 'no-store');
        response.type('html').send(renderAppsPage(apps));
    });
};

module.exports = { describeApp, escapeHtml, listApps, readDefaultApp, readIcon, readInstances, renderAppsJson, renderAppsPage, start };
