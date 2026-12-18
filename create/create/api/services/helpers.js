/**
 * @module create/create/api/services/helpers
 * @description Shared helpers for the moonsault create GUI services and the
 * moonsault create command line app. All file system writes made by the create
 * tools go through these functions so that names are validated in one place.
 */

const fs = require('fs');
const path = require('path');

const SRC_DIR = path.resolve('src');
const APPS_DIR = path.join(SRC_DIR, 'apps');
const TEMPLATE_DIR = path.resolve('create', 'Template');
// the demo pages, components, and services, copied over the template when an
// app is created with the demo
const DEMO_DIR = path.resolve('create', 'Demo');
// the desktop (a full-screen desktop that opens the site's apps in windows),
// copied over the template when an app is created with desktop
const DESKTOP_DIR = path.resolve('create', 'Desktop');
// starter files a desktop app doesn't use
const DESKTOP_REMOVES = ['components/Header', 'components/Footer', 'pages/Home', 'pages/Error'];
// a desktop app's files that are the developer's own (settings, text, look,
// title and icon): updating a desktop keeps them
const DESKTOP_KEEPS = ['config.js', 'localization.js', 'index.html', 'assets/css/app.css'];
// how updateDesktop tells a desktop from other apps (an update restores any
// other desktop file that's missing)
const DESKTOP_MARKERS = ['pages/Desktop/index.js', 'components/Launcher/index.js'];
// where updateDesktop puts a copy of an app before changing it, and
// deleteApp moves an app
const BACKUPS_DIR = path.resolve('backups');
// the site's themes (one CSS file each, listed in themes.js and imported by
// themes.css), and the Default theme a new one starts from
const THEMES_DIR = path.join(SRC_DIR, 'assets', 'themes');
const DEFAULT_THEME_CSS = path.join(SRC_DIR, 'assets', 'css', 'theme.css');

/**
 * Names of apps, components and pages must start with a letter and contain
 * only letters and digits. This keeps names safe to use as directory names,
 * custom element names, CSS class names and inside generated JavaScript.
 */
const NAME_PATTERN = /^[A-Za-z][A-Za-z0-9]*$/;

/**
 * Turns user input into a candidate name: converts to a string, trims it and
 * removes spaces.
 *
 * @param {*} value - Raw user input.
 * @returns {string}
 */
const normalizeName = (value) => {
    if (value === undefined || value === null) {
        return '';
    }
    return String(value).trim().replaceAll(' ', '');
};

/**
 * Whether a name can be used for an app, page, or component: a letter, then
 * letters and numbers.
 *
 * @param {string} name - Name to check.
 * @returns {boolean} True when the name is safe to use.
 */
const isValidName = (name) => typeof name === 'string' && NAME_PATTERN.test(name);

/**
 * The message shown when a name breaks the naming rules.
 *
 * @param {string} kind - What is being named, e.g. 'application'.
 * @returns {string} A user facing explanation of the naming rules.
 */
const invalidNameMessage = (kind) =>
    `Please enter a valid ${kind} name. Names must start with a letter and can only contain letters and numbers.`;

/**
 * Returns the string with its first character capitalised.
 *
 * @param {string} string - The input string.
 * @returns {string}
 */
const capitalizeFirstLetter = (string) => {
    if (string) {
        return string[0].toUpperCase() + string.slice(1);
    }
    return string;
};

/**
 * Lists the sub directories of a directory. Returns an empty array when the
 * directory does not exist.
 *
 * @param {string} dir - Directory to read.
 * @returns {string[]}
 */
const listDirectories = (dir) => {
    if (!fs.existsSync(dir)) {
        return [];
    }
    return fs.readdirSync(dir).filter((file) => fs.statSync(path.join(dir, file), { throwIfNoEntry: false })?.isDirectory());
};

/**
 * Whether an app with this name exists.
 *
 * @param {string} appName - Application name.
 * @returns {boolean} True when the name is valid and the app exists in src/apps.
 */
const appExists = (appName) => isValidName(appName) && listDirectories(APPS_DIR).includes(appName);

/**
 * Reads a file, replaces every occurrence of a string, and writes it back.
 *
 * @param {string} file - File to update.
 * @param {string} search - Text to replace.
 * @param {string} replacement - Replacement text.
 * @returns {Promise<void>}
 */
const replaceInFile = async (file, search, replacement) => {
    const data = await fs.promises.readFile(file, 'utf8');
    await fs.promises.writeFile(file, data.replaceAll(search, replacement));
};

/** Number of apps being copied into src/apps right now. */
let appsCopying = 0;

/**
 * Whether an app is being copied into src/apps. The build asks the server
 * this (`/create/api/apps/copying`), so it doesn't build a half-copied app.
 *
 * @returns {boolean} True while whileCopying is running something.
 */
const isCopying = () => appsCopying > 0;

/**
 * Runs something that copies an app into src/apps, with isCopying true meanwhile.
 *
 * @param {function(): Promise<*>} copy - Does the copying.
 * @returns {Promise<*>} What `copy` gives.
 */
const whileCopying = async (copy) => {
    appsCopying += 1;
    try {
        return await copy();
    } finally {
        appsCopying -= 1;
    }
};

/**
 * Creates a new application by copying the template into src/apps. With
 * `demo`, the demo pages, components, and services in create/Demo are copied
 * over it (some of them replace template files, such as routes.js). With
 * `desktop`, create/Desktop is copied over it instead: a desktop that opens
 * the site's apps in windows. A desktop doesn't use the starter's Header,
 * Footer, Home, Error, or favicon.png, so they're removed.
 *
 * @param {string} name - A valid application name.
 * @param {object} [options]
 * @param {boolean} [options.demo=false] - Include the demo.
 * @param {boolean} [options.desktop=false] - Make a desktop app (not with demo).
 * @param {string} [options.appsDir] - Where to create the app (src/apps by default; tests use a temporary folder).
 * @returns {Promise<void>}
 * @throws {Error} If the name isn't valid, or both `demo` and `desktop` are
 * given. Copying fails if the app's folder already exists.
 */
const createApp = async (name, { demo = false, desktop = false, appsDir = APPS_DIR } = {}) => {
    if (!isValidName(name)) {
        throw new Error(invalidNameMessage('application'));
    }
    if (demo && desktop) {
        throw new Error('An app can have the demo or be a desktop, not both.');
    }
    const dest = path.join(appsDir, name);
    // skip .DS_Store files, and the _TEMPLATE_ component and page, which
    // moonsault create reads from create/Template rather than from the app
    const filter = (file) => file.indexOf('.DS') === -1 && path.basename(file) !== '_TEMPLATE_';
    await fs.promises.cp(TEMPLATE_DIR, dest, { recursive: true, errorOnExist: true, force: false, filter });
    if (demo) {
        await fs.promises.cp(DEMO_DIR, dest, { recursive: true, force: true, filter });
    }
    if (desktop) {
        await fs.promises.cp(DESKTOP_DIR, dest, { recursive: true, force: true, filter });
        for (const rel of DESKTOP_REMOVES) {
            await fs.promises.rm(path.join(dest, rel), { recursive: true, force: true });
        }
        // a desktop has its own icon (favicon.svg). Only a new one loses the
        // starter's: an update keeps index.html, which may still link it
        await fs.promises.rm(path.join(dest, 'favicon.png'), { force: true });
    }
    await replaceInFile(path.join(dest, 'index.html'), 'TemplateApplication', name);
    await replaceInFile(path.join(dest, 'assets', 'css', 'app.css'), '_TEMPLATE_', name);
};

/**
 * Lists the files in a folder and its subfolders.
 *
 * @param {string} dir - The folder.
 * @returns {string[]} The files, as paths relative to it with / (no .DS_Store files).
 */
const filesIn = (dir) => fs.readdirSync(dir, { recursive: true })
    .map((file) => String(file).split(path.sep).join('/'))
    .filter((file) => !file.includes('.DS') && fs.statSync(path.join(dir, file)).isFile());

/**
 * True if the app is a desktop (made with `desktop`).
 *
 * @param {string} name - The app's name.
 * @param {object} [options]
 * @param {string} [options.appsDir] - src/apps by default.
 * @returns {boolean}
 */
const isDesktopApp = (name, { appsDir = APPS_DIR } = {}) => isValidName(name)
    && DESKTOP_MARKERS.every((file) => fs.existsSync(path.join(appsDir, name, file)));

/**
 * Gives an unused folder for a copy of an app: its name, the date, and the time.
 *
 * @param {string} name - The app's name.
 * @param {string} backupsDir - The folder it goes in.
 * @param {Date} now - The time in its name.
 * @returns {string} e.g. `backups/Todo-20260102-030405`.
 */
const backupPath = (name, backupsDir, now) => {
    const stamp = now.toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-');
    let backup = path.join(backupsDir, `${name}-${stamp}`);
    for (let count = 2; fs.existsSync(backup); count += 1) {
        backup = path.join(backupsDir, `${name}-${stamp}-${count}`);
    }
    return backup;
};

/**
 * Takes an app out of src/apps, with everything its services saved, by moving
 * it to backups/. If it's the default app, the site has none afterwards (it
 * shows the welcome page). Stop its backend service first.
 *
 * @param {string} name - The app's name.
 * @param {object} [options]
 * @param {string} [options.appsDir] - Where the app is (src/apps by default; tests use a temporary folder).
 * @param {string} [options.backupsDir] - Where it goes (backups by default).
 * @param {string} [options.indexFile] - The site's index.html (src/index.html by default).
 * @param {Date} [options.now] - The time in the backup's name.
 * @returns {Promise<{backup: string, wasDefault: boolean}>} Where the app is now, and whether it was the default app.
 * @throws {Error} If the app doesn't exist or couldn't be moved (it's still in src/apps then).
 */
const deleteApp = async (name, { appsDir = APPS_DIR, backupsDir = BACKUPS_DIR, indexFile = path.join(SRC_DIR, 'index.html'), now = new Date() } = {}) => {
    const source = path.join(appsDir, name);
    if (!isValidName(name) || !fs.existsSync(source)) {
        throw new Error(`The ${name} application doesn't exist.`);
    }
    const html = await fs.promises.readFile(indexFile, 'utf8').catch(() => '');
    const body = /<body\b[^>]*>/i.exec(html);
    const wasDefault = body !== null && new RegExp(`\\bdata-app\\s*=\\s*["']${name}["']`, 'i').test(body[0]);
    const backup = backupPath(name, backupsDir, now);
    await fs.promises.mkdir(backupsDir, { recursive: true });
    try {
        await fs.promises.rename(source, backup);
    } catch (err) {
        if (err.code !== 'EXDEV') {
            throw err;
        }
        // backups/ is on another drive: copy the app, then remove it
        await fs.promises.cp(source, backup, { recursive: true, errorOnExist: true, force: false, verbatimSymlinks: true });
        await fs.promises.rm(source, { recursive: true });
    }
    if (wasDefault) {
        const emptied = body[0].replace(/\s(class|data-app)=(?:"[^"]*"|'[^']*')/gi, '');
        await fs.promises.writeFile(indexFile, html.slice(0, body.index) + emptied + html.slice(body.index + body[0].length));
    }
    return { backup, wasDefault };
};

/**
 * Brings a desktop app up to date with create/Desktop: its code (app.js,
 * routes.js, apps.js, layout.js, the Desktop page, the launcher, the clock)
 * is replaced with the current version, and the starter files a desktop
 * doesn't use are removed. The developer's own files are kept: config.js,
 * localization.js, index.html, and assets/css/app.css (the result lists the
 * ones that differ from the current version, to compare by hand), and any
 * other file in the app. If anything is going to change, a copy of the whole
 * app is made in backups/ first.
 *
 * @param {string} name - The desktop app's name.
 * @param {object} [options]
 * @param {string} [options.appsDir] - src/apps by default.
 * @param {string} [options.backupsDir] - backups/ by default.
 * @param {Date} [options.now] - For the backup's name.
 * @returns {Promise<{backup: string|null, updated: string[], added: string[], removed: string[], keptDifferent: string[]}>}
 *          Paths are relative to the app; `backup` is the backup's folder (null if nothing changed).
 * @throws {Error} If the app doesn't exist or isn't a desktop app.
 */
const updateDesktop = async (name, { appsDir = APPS_DIR, backupsDir = BACKUPS_DIR, now = new Date() } = {}) => {
    if (!isValidName(name) || !fs.existsSync(path.join(appsDir, name))) {
        throw new Error(`The ${name} application doesn't exist.`);
    }
    if (!isDesktopApp(name, { appsDir })) {
        throw new Error(`${name} isn't a desktop app, so it can't be updated as one.`);
    }
    const dest = path.join(appsDir, name);

    const isTextFile = (rel) => /\.(c|m)?js$|\.(html|css|svg|json|txt|md)$/i.test(rel);
    const named = (text) => text.replaceAll('TemplateApplication', name).replaceAll('_TEMPLATE_', name);
    const result = { backup: null, updated: [], added: [], removed: [], keptDifferent: [] };
    const writes = [];
    for (const rel of filesIn(DESKTOP_DIR)) {
        const current = path.join(dest, rel);
        const rawLatest = await fs.promises.readFile(path.join(DESKTOP_DIR, rel));
        const latest = isTextFile(rel) ? Buffer.from(named(rawLatest.toString('utf8')), 'utf8') : rawLatest;
        const existing = fs.existsSync(current) ? await fs.promises.readFile(current) : null;
        if (existing && latest.equals(existing)) {
            continue;
        }
        if (DESKTOP_KEEPS.includes(rel) && existing !== null) {
            result.keptDifferent.push(rel);
            continue;
        }
        writes.push({ current, latest });
        result[existing === null ? 'added' : 'updated'].push(rel);
    }
    result.removed = DESKTOP_REMOVES.filter((rel) => fs.existsSync(path.join(dest, rel)));
    if (writes.length === 0 && result.removed.length === 0) {
        return result;
    }

    return whileCopying(async () => {
        // then copy the app as it is, and change it
        const backup = backupPath(name, backupsDir, now);
        await fs.promises.cp(dest, backup, { recursive: true, errorOnExist: true, force: false });
        result.backup = backup;
        for (const { current, latest } of writes) {
            await fs.promises.mkdir(path.dirname(current), { recursive: true });
            await fs.promises.writeFile(current, latest);
        }
        for (const rel of result.removed) {
            await fs.promises.rm(path.join(dest, rel), { recursive: true, force: true });
        }
        return result;
    });
};

/**
 * What updating a desktop changed, for people to read.
 *
 * @param {string} name - The app's name.
 * @param {object} result - From helpers.updateDesktop.
 * @returns {string}
 */
const describeDesktopUpdate = (name, result) => {
    const lines = [];
    const changed = [...result.updated, ...result.added];
    if (!result.backup) {
        lines.push(`${name} already has the current desktop code.`);
    } else {
        lines.push(`Updated the desktop app ${name}.`);
        if (changed.length > 0) {
            lines.push(`  Replaced: ${changed.join(', ')}`);
        }
        if (result.removed.length > 0) {
            lines.push(`  Removed (unused by a desktop): ${result.removed.join(', ')}`);
        }
    }
    if (result.keptDifferent.length > 0) {
        lines.push(`  Kept your ${result.keptDifferent.join(', ')}. They differ from the current version in create/Desktop;`);
        lines.push('  compare them to bring over anything new (e.g. new settings, text, or styles).');
    }
    if (result.backup) {
        lines.push(`  The app as it was is in ${path.relative(process.cwd(), result.backup) || result.backup}.`);
    }
    return lines.join('\n');
};

/**
 * Converts a name to the form used in custom element names and routes:
 * `TodoList` becomes `todo-list`, `HTMLParser` becomes `html-parser`, and
 * `Page2` becomes `page2`.
 *
 * @param {string} name - A valid name.
 * @returns {string}
 */
const toKebabCase = (name) => name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();

/**
 * The custom element name for a component or page.
 *
 * @param {'components'|'pages'} type - Component or page.
 * @param {string} name - A valid name.
 * @returns {string} The custom element name, e.g. `c-todo-list` or `p-about`.
 */
const tagName = (type, name) => `${type === 'pages' ? 'p' : 'c'}-${toKebabCase(name)}`;

/**
 * Finds an existing component or page in an app that would produce the same
 * custom element tag name (e.g. `HTMLParser` and `HtmlParser` both produce
 * `<c-html-parser>`).
 *
 * @param {'components'|'pages'} type - Component or page.
 * @param {string} appName - Existing application name.
 * @param {string} name - Candidate component or page name.
 * @param {string} [appsDir] - src/apps by default.
 * @returns {string|null} The existing folder name, or null if none collides.
 */
const partWithSameTag = (type, appName, name, appsDir = APPS_DIR) => {
    const wanted = tagName(type, name);
    return listDirectories(path.join(appsDir, appName, type))
        .find((existing) => existing !== '_TEMPLATE_' && tagName(type, existing) === wanted) || null;
};

/**
 * The route for a page.
 *
 * @param {string} name - A valid page name.
 * @returns {string} The page's route, e.g. `#/todo-list`.
 */
const routeFor = (name) => `#/${toKebabCase(name)}`;

/**
 * Copies the component or page template files into place and replaces the
 * template placeholders with the new name.
 *
 * @param {'components'|'pages'} type - What to create.
 * @param {string} appName - Existing application name.
 * @param {string} name - A valid component or page name.
 * @returns {Promise<void>}
 */
const createFromTemplate = async (type, appName, name) => {
    if (!isValidName(appName)) {
        throw new Error(invalidNameMessage('application'));
    }
    if (!isValidName(name)) {
        throw new Error(invalidNameMessage(type === 'pages' ? 'page' : 'component'));
    }
    const prefix = type === 'pages' ? 'p' : 'c';
    const src = path.join(TEMPLATE_DIR, type, '_TEMPLATE_');
    const dest = path.join(APPS_DIR, appName, type, capitalizeFirstLetter(name));

    await fs.promises.mkdir(dest, { recursive: true });
    for (const asset of ['index.js', 'html.js', 'css.js']) {
        let data = await fs.promises.readFile(path.join(src, asset), 'utf8');
        data = data.replaceAll(`${prefix}-_TEMPLATE_`, tagName(type, name));
        data = data.replaceAll('_TEMPLATE_', capitalizeFirstLetter(name));
        await fs.promises.writeFile(path.join(dest, asset), data);
    }
};

/**
 * Finds the `}` that closes the `{` at `open`, skipping strings and comments.
 * Also returns the position of the last character inside the braces that
 * isn't whitespace or part of a comment.
 *
 * @param {string} source - JavaScript source.
 * @param {number} open - Position of a `{`.
 * @returns {{close: number, lastCode: number}|null}
 */
const findClosingBrace = (source, open) => {
    let depth = 0;
    let lastCode = open;
    for (let i = open; i < source.length; i += 1) {
        const char = source[i];
        const next = source[i + 1];
        if (char === '/' && next === '/') {
            i = source.indexOf('\n', i);
            if (i === -1) {
                return null;
            }
            continue;
        }
        if (char === '/' && next === '*') {
            i = source.indexOf('*/', i + 2) + 1;
            if (i === 0) {
                return null;
            }
            continue;
        }
        if (char === '\'' || char === '"' || char === '`') {
            let j = i + 1;
            while (j < source.length && source[j] !== char) {
                j += source[j] === '\\' ? 2 : 1;
            }
            if (j >= source.length) {
                return null;
            }
            i = j;
            lastCode = j;
            continue;
        }
        if (char === '{') {
            depth += 1;
        } else if (char === '}') {
            depth -= 1;
            if (depth === 0) {
                return { close: i, lastCode };
            }
        }
        if (!/\s/.test(char)) {
            lastCode = i;
        }
    }
    return null;
};

/**
 * Error thrown when routes.js can't be updated automatically.
 */
class RoutesFileError extends Error {}

/**
 * Returns the source of a routes.js file with an import and a route added for
 * a new page. The file isn't changed if it can't be understood; a
 * RoutesFileError explains what to add by hand instead.
 *
 * Works with single or double quotes, with or without a trailing comma, and
 * with comments and other exports in the file.
 *
 * @param {string} source - Current routes.js source.
 * @param {string} name - A valid page name.
 * @returns {string} The updated source.
 * @throws {RoutesFileError} If `const routes = { ... }` can't be found, or the
 * page's route is already there.
 */
const addRouteToSource = (source, name) => {
    const { stripComments } = require('../../../../build/module-graph.js');
    const dir = capitalizeFirstLetter(name);
    const route = routeFor(name);
    const tag = tagName('pages', name);

    // the routes object: const routes = { ... } (ignoring comments)
    const stripped = stripComments(source);
    const match = /\bconst\s+routes\s*=\s*\{/.exec(stripped);
    const braces = match && findClosingBrace(source, match.index + match[0].length - 1);
    if (!braces) {
        throw new RoutesFileError(`Couldn't find "const routes = { ... }" in routes.js.`);
    }
    const body = stripped.slice(match.index + match[0].length, braces.close);
    const escapedRoute = route.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    if (new RegExp(`['"]${escapedRoute}['"]\\s*:`).test(body)) {
        throw new RoutesFileError(`routes.js already has a ${route} route.`);
    }

    // match the file's style: quotes and indentation of the existing routes
    const quote = (/['"]/.exec(body) || ['\''])[0];
    const indent = (/\n([ \t]+)\S/.exec(body) || [null, '    '])[1];

    // add the route on a new line before the closing brace, adding a comma
    // after the last route if it doesn't have one
    const lastChar = source[braces.lastCode];
    const comma = lastChar === ',' || lastChar === '{' ? '' : ',';
    const routeLine = `${indent}${quote}${route}${quote}: ${quote}${tag}${quote}`;
    let updated = source.slice(0, braces.lastCode + 1) + comma
        + source.slice(braces.lastCode + 1, braces.close).replace(/\s*$/, '')
        + `\n${routeLine}\n`
        + source.slice(braces.close);

    // add the import after the last import, or at the top
    const importLine = `import ${quote}./pages/${dir}/index.js${quote};`;
    // import lines, with or without a trailing semicolon, which may end with a // comment
    const imports = [...updated.matchAll(/^import\s[^\n]*?['"][^'"]+['"];?[ \t]*(\/\/[^\n]*)?$/gm)];
    if (imports.length > 0) {
        const last = imports[imports.length - 1];
        const position = last.index + last[0].length;
        updated = updated.slice(0, position) + `\n${importLine}` + updated.slice(position);
    } else {
        updated = `${importLine}\n${updated}`;
    }
    return updated;
};

/**
 * Creates a page from the template and adds it to the app's routes.js.
 * routes.js is checked first, so nothing is created if it can't be updated.
 *
 * @param {string} appName - Existing application name.
 * @param {string} name - A valid page name.
 * @returns {Promise<{route: string, tag: string}>} The page's route and
 * custom element name.
 * @throws {RoutesFileError} If routes.js can't be updated; the message says
 * how to add the page by hand.
 */
const createPage = async (appName, name) => {
    if (!isValidName(appName)) {
        throw new Error(invalidNameMessage('application'));
    }
    if (!isValidName(name)) {
        throw new Error(invalidNameMessage('page'));
    }
    const routesFile = path.join(APPS_DIR, appName, 'routes.js');
    const source = await fs.promises.readFile(routesFile, 'utf8');

    let updated;
    try {
        updated = addRouteToSource(source, name);
    } catch (err) {
        if (err instanceof RoutesFileError) {
            const quote = '\'';
            err.message += ` To add the page by hand, create it and add ${quote}${routeFor(name)}${quote}: ${quote}${tagName('pages', name)}${quote} to the routes, and import ./pages/${capitalizeFirstLetter(name)}/index.js.`;
        }
        throw err;
    }

    await createFromTemplate('pages', appName, name);
    await fs.promises.writeFile(routesFile, updated);
    return { route: routeFor(name), tag: tagName('pages', name) };
};

/**
 * Sets the default application in src/index.html. Only the <body> tag is
 * changed: its `class` and `data-app` become the app's name.
 *
 * @param {string} appName - Existing application name.
 * @returns {Promise<void>}
 * @throws {Error} If the app doesn't exist, or src/index.html has no `<body>` tag.
 */
const setDefaultApp = async (appName) => {
    if (!appExists(appName)) {
        throw new Error(`The ${appName} application does not exist.`);
    }
    const indexFile = path.join(SRC_DIR, 'index.html');
    const data = await fs.promises.readFile(indexFile, 'utf8');

    const bodyTag = /<body\b[^>]*>/i.exec(data);
    if (!bodyTag) {
        throw new Error('Couldn\'t find the <body> tag in src/index.html.');
    }
    // the body's class is the app name, which app.css uses to style the app
    const attributes = bodyTag[0]
        .replace(/^<body\b/i, '')
        .replace(/>$/, '')
        .replace(/\s(class|data-app)=(?:"[^"]*"|'[^']*')/gi, '');
    const newBodyTag = `<body class="${appName}" data-app="${appName}"${attributes}>`;

    await fs.promises.writeFile(indexFile, data.slice(0, bodyTag.index) + newBodyTag + data.slice(bodyTag.index + bodyTag[0].length));
};

/**
 * Sends a JSON result. The status is set both as the HTTP status and in the
 * body, because the create GUI reads it from the body.
 *
 * @param {object} response - The response (server/http-app.js).
 * @param {number} status - HTTP status code.
 * @param {string} message - Message for the user.
 * @param {*} [data] - Optional data.
 */
const sendResult = (response, status, message, data) => {
    const model = { message, status };
    if (data !== undefined) {
        model.data = data;
    }
    response.status(status).send(model);
};

/** Thrown when themes.js or themes.css can't be changed safely; the message says what to add by hand. */
class ThemesFileError extends Error {}

/**
 * Splits a CSS value at its own commas, not those inside parentheses.
 *
 * @param {string} value - e.g. a background with several layers.
 * @returns {string[]} The parts, trimmed.
 */
const splitTopLevel = (value) => {
    const parts = [''];
    let depth = 0;
    for (const character of value) {
        depth += character === '(' ? 1 : character === ')' ? -1 : 0;
        if (character === ',' && depth === 0) {
            parts.push('');
        } else {
            parts[parts.length - 1] += character;
        }
    }
    return parts.map((part) => part.trim());
};

/**
 * Writes declarations as CSS lines, with each layer of a value that has
 * several gradients (like --m-backdrop) on a line of its own.
 *
 * @param {Map<string, string>} values - Property names and values.
 * @param {string} indent - The declarations' indent.
 * @returns {string}
 */
const declarationLines = (values, indent) => [...values].map(([name, value]) => {
    const layers = splitTopLevel(value);
    if (layers.length > 1 && /gradient\(/.test(value)) {
        return `${indent}${name}:\n${layers.map((layer) => `${indent}    ${layer}`).join(',\n')};`;
    }
    return `${indent}${name}: ${value};`;
}).join('\n');

/** Built-in themes shipped with moonsault; the GUI editor protects them from being overwritten. */
const BUILT_IN_THEMES = new Set(['default', 'slate', 'forest', 'night-ops']);

/** Characters or sequences that must never appear in a theme custom property value. */
const UNSAFE_CSS_VALUE = /[;{}\r\n\0]|\/\*|\*\/|@import\b/i;

/** URLs in theme values may only point to relative files inside `assets/themes/`. */
const UNSAFE_THEME_URL = /url\(\s*['"]?\s*(?:[a-z][a-z0-9+.-]*:|\/\/|\/|\.\.(?:\/|\\|$))/i;

/**
 * Turns a plain object or Map into a Map of known `--m-*` properties, rejecting
 * values that contain CSS injection tokens or non-local URLs.
 *
 * @param {Map<string, string>|Record<string, string>|undefined} input - Values to normalize.
 * @param {Set<string>} allowed - Allowed property names.
 * @returns {Map<string, string>}
 * @throws {Error} If any property value isn't valid theme CSS.
 */
const filterThemeValues = (input, allowed) => {
    const entries = input instanceof Map ? [...input] : Object.entries(input || {});
    const result = new Map();
    for (const [key, value] of entries) {
        if (allowed.has(key) && typeof value === 'string' && value.trim() !== '') {
            const normalized = value.trim().replace(/\s+/g, ' ');
            if (UNSAFE_CSS_VALUE.test(value) || UNSAFE_THEME_URL.test(normalized)) {
                throw new Error(`The value for ${key} isn't valid CSS for a theme.`);
            }
            result.set(key, normalized);
        }
    }
    return result;
};

/**
 * Reads a theme's effective custom property values (Default merged with the
 * theme's own overrides) for `shared`, `light`, and `dark`.
 *
 * @param {string} themeName - Kebab-case theme name (e.g. `default`, `slate`).
 * @param {object} [options]
 * @param {string} [options.themesDir] - src/assets/themes by default.
 * @param {string} [options.defaultCss] - src/assets/css/theme.css by default.
 * @returns {{shared: Map<string, string>, light: Map<string, string>, dark: Map<string, string>, defaults: {shared: Map<string, string>, light: Map<string, string>, dark: Map<string, string>}}}
 * @throws {Error} If the theme name isn't valid or its CSS file is missing.
 */
const readThemeValues = (themeName, { themesDir = THEMES_DIR, defaultCss = DEFAULT_THEME_CSS } = {}) => {
    const { readDefaultTheme, parseCss, normalizeSelector, toMap, THEME_NAME } = require('./check-themes.js');
    if (typeof themeName !== 'string' || !THEME_NAME.test(themeName)) {
        throw new Error(`'${themeName}' isn't a valid theme name.`);
    }
    const defaults = readDefaultTheme(fs.readFileSync(defaultCss, 'utf8'));
    const shared = new Map(defaults.shared);
    const light = new Map(defaults.light);
    const dark = new Map(defaults.dark);
    if (themeName === 'default') {
        return { shared, light, dark, defaults };
    }
    const file = path.join(themesDir, `${themeName}.css`);
    if (!fs.existsSync(file)) {
        throw new Error(`The ${themeName} theme doesn't exist.`);
    }
    const { rules } = parseCss(fs.readFileSync(file, 'utf8'));
    const lightSelector = `:root[data-theme="${themeName}"]`;
    const darkSelector = `:root[data-theme="${themeName}"][data-mode="dark"]`;
    const lightRules = rules.filter((rule) => !rule.media && normalizeSelector(rule.selector) === lightSelector);
    const darkRule = rules.find((rule) => !rule.media && normalizeSelector(rule.selector) === darkSelector);
    for (const [key, value] of toMap(lightRules.flatMap((rule) => rule.declarations))) {
        if (defaults.shared.has(key)) {
            shared.set(key, value);
        } else if (defaults.light.has(key) || key === 'color-scheme') {
            light.set(key, value);
        }
    }
    for (const [key, value] of toMap(darkRule?.declarations ?? [])) {
        if (defaults.dark.has(key) || key === 'color-scheme') {
            dark.set(key, value);
        }
    }
    return { shared, light, dark, defaults };
};

/**
 * Checks unsaved theme property values for WCAG contrast problems in light
 * and dark mode, filling in missing properties from the Default theme.
 *
 * @param {object} values - `{ shared, light, dark }` property maps or objects.
 * @param {object} [options]
 * @param {string} [options.defaultCss] - src/assets/css/theme.css by default.
 * @returns {string[]} Contrast warning messages.
 */
const checkThemeValues = (values = {}, { defaultCss = DEFAULT_THEME_CSS } = {}) => {
    const { readDefaultTheme, contrastProblems } = require('./check-themes.js');
    const defaults = readDefaultTheme(fs.readFileSync(defaultCss, 'utf8'));
    const shared = new Map([...defaults.shared, ...filterThemeValues(values.shared, new Set(defaults.shared.keys()))]);
    const light = new Map([...defaults.light, ...filterThemeValues(values.light, new Set(defaults.light.keys()))]);
    const dark = new Map([...defaults.dark, ...filterThemeValues(values.dark, new Set(defaults.dark.keys()))]);
    return [
        ...contrastProblems(new Map([...shared, ...light]), 'light'),
        ...contrastProblems(new Map([...shared, ...dark]), 'dark'),
    ];
};

/**
 * The CSS of a theme: either a complete copy of a base theme's colours (when
 * `values` isn't passed), or only the properties that differ from the Default
 * theme (when `values` is passed from the editor).
 *
 * @param {string} name - The theme's name, e.g. `night-ops`.
 * @param {string} label - Its name to show, e.g. `Night Ops`.
 * @param {string} defaultCss - The text of the Default theme, assets/css/theme.css.
 * @param {object} [options]
 * @param {{shared?: Map<string, string>|object, light?: Map<string, string>|object, dark?: Map<string, string>|object}} [options.values] - Explicit values to write (only differences from Default are emitted).
 * @returns {string}
 */
const themeSource = (name, label, defaultCss, { values } = {}) => {
    const { readDefaultTheme } = require('./check-themes.js');
    const defaults = readDefaultTheme(defaultCss);
    const lightSelector = `:root[data-theme="${name}"]`;

    let sharedOverrides = new Map();
    let sharedComment = defaults.shared;
    let lightOut = defaults.light;
    let darkOut = defaults.dark;

    if (values) {
        const sharedIn = filterThemeValues(values.shared, new Set(defaults.shared.keys()));
        const lightIn = filterThemeValues(values.light, new Set(defaults.light.keys()));
        const darkIn = filterThemeValues(values.dark, new Set(defaults.dark.keys()));

        sharedComment = new Map();
        for (const [key, defVal] of defaults.shared) {
            const val = sharedIn.get(key);
            if (val !== undefined && val !== defVal) {
                sharedOverrides.set(key, val);
            } else {
                sharedComment.set(key, defVal);
            }
        }

        lightOut = new Map();
        darkOut = new Map();
        const modeKeys = new Set([...defaults.light.keys(), ...defaults.dark.keys()]);
        for (const key of modeKeys) {
            if (key === 'color-scheme') {
                continue;
            }
            const lDef = defaults.light.get(key);
            const dDef = defaults.dark.get(key);
            const lVal = lightIn.get(key) ?? lDef;
            const dVal = darkIn.get(key) ?? dDef;
            if (lVal !== lDef || dVal !== dDef) {
                if (lVal !== undefined) {
                    lightOut.set(key, lVal);
                }
                if (dVal !== undefined) {
                    darkOut.set(key, dVal);
                }
            }
        }
        if (lightOut.size > 0) {
            lightOut = new Map([['color-scheme', 'light'], ...lightOut]);
        }
        if (darkOut.size > 0) {
            darkOut = new Map([['color-scheme', 'dark'], ...darkOut]);
        }
    }

    const sharedBlock = sharedOverrides.size > 0 ? `${declarationLines(sharedOverrides, '    ')}\n\n` : '';
    const commentBlock = sharedComment.size > 0
        ? `    /* the same in both modes: copy in any you change\n${declarationLines(sharedComment, '    ')}\n    */\n\n`
        : '';
    const lightBlock = lightOut.size > 0 ? `${declarationLines(lightOut, '    ')}\n` : '';
    const darkBlock = darkOut.size > 0 ? `${declarationLines(darkOut, '    ')}\n` : '';
    const darkSystemBlock = darkOut.size > 0 ? `${declarationLines(darkOut, '        ')}\n` : '';

    return `/*
 * ${label}: (say what it's for and how it looks, e.g. "quiet and
 * professional: neutral greys, a muted indigo accent, flat surfaces").
 *
 * A theme sets only the Default theme's custom properties (assets/css/theme.css).
 * Colours are set for light mode in the first block and for dark mode in the
 * other two, which must stay the same. See the Making a Theme page in the
 * wiki, and check it with \`node create check\`.
 */

/* ---- light, and what's the same in both modes ---- */
${lightSelector} {
${sharedBlock}${commentBlock}${lightBlock}}

/* ---- dark: chosen, or the system's when nothing is chosen (keep the two blocks the same) ---- */
${lightSelector}[data-mode="dark"] {
${darkBlock}}

@media (prefers-color-scheme: dark) {
    ${lightSelector}:not([data-mode="light"]) {
${darkSystemBlock}    }
}
`;
};

/**
 * Creates a theme: `assets/themes/NAME.css`, starting from the Default
 * theme (or another existing theme via `options.base`), added to the list
 * in themes.js and the imports in themes.css.
 *
 * @param {string} name - A valid name, e.g. `NightOps` (the theme is `night-ops`).
 * @param {object} [options]
 * @param {string} [options.themesDir] - src/assets/themes by default.
 * @param {string} [options.defaultCss] - src/assets/css/theme.css by default.
 * @param {string} [options.base] - Existing theme name to start from (`default` by default).
 * @param {{shared?: Map<string, string>|object, light?: Map<string, string>|object, dark?: Map<string, string>|object}} [options.values] - Explicit token values to write.
 * @returns {Promise<{name: string, label: string, file: string}>} The theme's name, label, and CSS file.
 * @throws {Error} If the name isn't valid, the base theme is missing, or the theme exists.
 * @throws {ThemesFileError} If themes.js or themes.css can't be changed safely (nothing is written).
 */
const createTheme = async (name, { themesDir = THEMES_DIR, defaultCss = DEFAULT_THEME_CSS, base = 'default', values } = {}) => {
    if (!isValidName(name)) {
        throw new Error(invalidNameMessage('theme'));
    }
    const { stripComments } = require('../../../../build/module-graph.js');
    const themeName = toKebabCase(name);
    const label = name
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
    const file = path.join(themesDir, `${themeName}.css`);
    const listFile = path.join(themesDir, 'themes.js');
    const importsFile = path.join(themesDir, 'themes.css');
    if (themeName === 'default' || fs.existsSync(file)) {
        throw new Error(`The ${themeName} theme already exists.`);
    }
    const list = await fs.promises.readFile(listFile, 'utf8');
    const strippedList = stripComments(list);
    if (new RegExp(`name:\\s*['"]${themeName}['"]`).test(strippedList)) {
        throw new Error(`The ${themeName} theme is already in themes.js.`);
    }
    const listStart = /\bconst\s+themes\s*=\s*\[/.exec(strippedList);
    const arrayStart = listStart ? listStart.index + listStart[0].length - 1 : -1;
    let closeBracket = -1;
    let lastCode = arrayStart;
    if (arrayStart !== -1) {
        let depth = 0;
        for (let i = arrayStart; i < strippedList.length; i += 1) {
            const ch = strippedList[i];
            if (ch === '\'' || ch === '"' || ch === '`') {
                let j = i + 1;
                while (j < strippedList.length && strippedList[j] !== ch) {
                    j += strippedList[j] === '\\' ? 2 : 1;
                }
                i = j;
                lastCode = j;
                continue;
            }
            if (ch === '[') {
                depth += 1;
            } else if (ch === ']') {
                depth -= 1;
                if (depth === 0) {
                    closeBracket = i;
                    break;
                }
            }
            if (!/\s/.test(ch)) {
                lastCode = i;
            }
        }
    }
    if (closeBracket === -1) {
        throw new ThemesFileError(`themes.js doesn't have the list moonsault expects (const themes = [ ... ];). Add { name: '${themeName}', label: '${label}' } to it by hand.`);
    }
    const lastChar = strippedList[lastCode];
    const comma = lastChar === ',' || lastChar === '[' ? '' : ',';
    const newList = `${list.slice(0, lastCode + 1)}${comma}${list.slice(lastCode + 1, closeBracket).replace(/\s*$/, '')}\n    { name: '${themeName}', label: '${label}' },\n${list.slice(closeBracket)}`;
    const imports = fs.existsSync(importsFile) ? await fs.promises.readFile(importsFile, 'utf8') : '';
    const newImports = `${imports}${imports === '' || imports.endsWith('\n') ? '' : '\n'}@import '${themeName}.css';\n`;

    const baseName = typeof base === 'string' && base.trim() !== '' ? toKebabCase(base.trim()) : 'default';
    let sourceValues = values;
    if (!sourceValues && baseName !== 'default') {
        const baseValues = readThemeValues(baseName, { themesDir, defaultCss });
        sourceValues = { shared: baseValues.shared, light: baseValues.light, dark: baseValues.dark };
    }
    const cssText = themeSource(themeName, label, await fs.promises.readFile(defaultCss, 'utf8'), { values: sourceValues });
    await fs.promises.writeFile(file, cssText);
    try {
        await fs.promises.writeFile(listFile, newList);
        await fs.promises.writeFile(importsFile, newImports);
    } catch (err) {
        await fs.promises.rm(file, { force: true }).catch(() => {});
        await fs.promises.writeFile(listFile, list).catch(() => {});
        throw err;
    }
    return { name: themeName, label, file };
};

/**
 * Updates an existing user-created theme's CSS file with new property values.
 * Built-in themes (`default`, `slate`, `forest`, `night-ops`) cannot be
 * overwritten.
 *
 * @param {string} themeName - Kebab-case theme name (e.g. `ocean-breeze`).
 * @param {object} values - `{ shared, light, dark }` property maps or objects.
 * @param {object} [options]
 * @param {string} [options.themesDir] - src/assets/themes by default.
 * @param {string} [options.defaultCss] - src/assets/css/theme.css by default.
 * @returns {Promise<{name: string, label: string, file: string}>}
 * @throws {Error} If the theme is built in, invalid, or doesn't exist.
 */
const updateTheme = async (themeName, values, { themesDir = THEMES_DIR, defaultCss = DEFAULT_THEME_CSS } = {}) => {
    const { readThemeList, THEME_NAME } = require('./check-themes.js');
    if (typeof themeName !== 'string' || !THEME_NAME.test(themeName)) {
        throw new Error(`'${themeName}' isn't a valid theme name.`);
    }
    if (BUILT_IN_THEMES.has(themeName)) {
        throw new Error(`The ${themeName} theme is built in and cannot be overwritten. Save as a new theme instead.`);
    }
    const file = path.join(themesDir, `${themeName}.css`);
    if (!fs.existsSync(file)) {
        throw new Error(`The ${themeName} theme doesn't exist.`);
    }
    let label = themeName;
    const listFile = path.join(themesDir, 'themes.js');
    if (fs.existsSync(listFile)) {
        try {
            const { themes } = readThemeList(fs.readFileSync(listFile, 'utf8'));
            const entry = (themes || []).find((item) => item.name === themeName);
            if (entry) {
                label = typeof entry.label === 'string' ? entry.label : Object.values(entry.label)[0] || themeName;
            }
        } catch {
            // fall back to themeName when themes.js can't be read
        }
    }
    const cssText = themeSource(themeName, label, await fs.promises.readFile(defaultCss, 'utf8'), { values });
    await fs.promises.writeFile(file, cssText);
    return { name: themeName, label, file };
};

module.exports = {
    SRC_DIR,
    APPS_DIR,
    TEMPLATE_DIR,
    DEMO_DIR,
    DESKTOP_DIR,
    BACKUPS_DIR,
    THEMES_DIR,
    normalizeName,
    isValidName,
    invalidNameMessage,
    capitalizeFirstLetter,
    listDirectories,
    appExists,
    isCopying,
    whileCopying,
    createApp,
    deleteApp,
    isDesktopApp,
    updateDesktop,
    describeDesktopUpdate,
    toKebabCase,
    tagName,
    partWithSameTag,
    routeFor,
    createFromTemplate,
    findClosingBrace,
    addRouteToSource,
    RoutesFileError,
    createPage,
    setDefaultApp,
    sendResult,
    createTheme,
    updateTheme,
    readThemeValues,
    checkThemeValues,
    BUILT_IN_THEMES,
    themeSource,
    ThemesFileError
};
