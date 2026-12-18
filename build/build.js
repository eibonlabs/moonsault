/**
 * @module build/build
 * @description Builds `public/` from `src/`, for deploying to any web server.
 * No packages are needed.
 *
 * moonsault doesn't need a build to run: browsers load `src/` as it is
 * (`npm run start:nobuild`). The build makes a copy of `src/` that's ready to
 * deploy:
 *
 * - **Backend service code is left out.** JavaScript in each app's `api/`
 *   folder runs on the server, so it isn't copied (data files there, like
 *   JSON, are). Neither is each app's `data/` folder, where its services
 *   keep what they save. See `server/service-source.js`.
 * - **Modules are preloaded.** Each app's `index.html` (and the site's
 *   `index.html`, for the default app) gets `<link rel="modulepreload">` tags
 *   for every module the app imports, so the browser fetches them all at
 *   once instead of discovering them one import at a time.
 * - **The apps are listed** in `apps/apps.json` (name, title, description,
 *   icon, address, and whether it opens in one window or many), for
 *   launchers like the desktop app. The
 *   development server makes the same list at `/apps/apps.json`.
 * - **`public/` matches `src/`.** Files removed from `src/` are removed from
 *   `public/`. Hidden files (names starting with `.`) aren't copied.
 *
 * The code itself isn't changed: what runs in production is what you wrote.
 *
 * - `node build/build.js` builds, then keeps `public/` up to date as `src/`
 *   changes (used by `npm run start`).
 * - `node build/build.js --once` builds once and exits; the exit code is
 *   non-zero if the build failed. Use this for deployments and CI.
 */

const fs = require('fs');
const path = require('path');
// settings from .env.local / .env (PORT is used to reach the server)
require('../server/env.js').loadEnv();

const { debounce } = require('./build-tools.js');
const config = require('./build-config.js');
const { moduleGraph } = require('./module-graph.js');
const { isAppDataPath, isServerOnlyPath } = require('../server/service-source.js');
const { renderAppsJson } = require('../server/apps-index.js');

/** The list of apps for launchers (e.g. the desktop app), written by the build. */
const APPS_JSON = 'apps/apps.json';

/** Marks the lines the build adds to index.html files. */
const PRELOAD_COMMENT = '<!-- added by the moonsault build: load all of the app\'s modules at once -->';

/**
 * Lists the files under a directory, relative to it, with forward slashes.
 * Hidden files and folders are left out.
 *
 * @param {string} dir
 * @returns {string[]}
 */
const listFiles = (dir) => {
    if (!fs.existsSync(dir)) {
        return [];
    }
    return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => path.relative(dir, path.join(entry.parentPath || entry.path, entry.name)).split(path.sep).join('/'))
        .filter((rel) => !rel.split('/').some((segment) => segment.startsWith('.')));
};

/**
 * Adds modulepreload links for an app's modules to an index.html.
 *
 * @param {string} html - The index.html.
 * @param {string} appEntry - The app's app.js in src.
 * @param {string} htmlDir - The folder the index.html is in, in src.
 * @param {string} [srcDir] - The source root (used to filter server-only preloads).
 * @returns {string}
 */
const addPreloads = (html, appEntry, htmlDir, srcDir) => {
    const headEnd = html.search(/<\/head>/i);
    if (headEnd === -1 || !fs.existsSync(appEntry)) {
        return html;
    }
    const links = moduleGraph(appEntry)
        .filter((file) => {
            if (!srcDir) {
                return true;
            }
            const rel = path.relative(srcDir, file).split(path.sep).join('/');
            return !rel.startsWith('..') && !path.isAbsolute(rel) && !isServerOnlyPath(rel);
        })
        .map((file) => path.relative(htmlDir, file).split(path.sep).join('/'))
        .map((href) => `    <link rel="modulepreload" href="${href.replace(/"/g, '&quot;')}">`);
    return `${html.slice(0, headEnd)}    ${PRELOAD_COMMENT}\n${links.join('\n')}\n${html.slice(headEnd)}`;
};

/**
 * The index.html files that get preloads, and the app each one loads.
 *
 * @param {string} srcDir
 * @returns {Map<string, string>} index.html path (relative) → app.js path (absolute).
 */
const preloadTargets = (srcDir) => {
    const targets = new Map();
    const appsDir = path.join(srcDir, 'apps');
    if (fs.existsSync(appsDir)) {
        for (const entry of fs.readdirSync(appsDir, { withFileTypes: true })) {
            if (entry.isDirectory()) {
                targets.set(`apps/${entry.name}/index.html`, path.join(appsDir, entry.name, 'app.js'));
            }
        }
    }
    // the site's index.html loads the default app (<body data-app="...">)
    const siteIndex = path.join(srcDir, 'index.html');
    if (fs.existsSync(siteIndex)) {
        const html = fs.readFileSync(siteIndex, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
        const defaultApp = /<body[^>]*\bdata-app\s*=\s*["']([^"'/\\]+)["']/i.exec(html);
        if (defaultApp) {
            targets.set('index.html', path.join(appsDir, defaultApp[1], 'app.js'));
        }
    }
    return targets;
};

/**
 * Writes a file only if its contents changed.
 *
 * @param {string} file
 * @param {Buffer|string} contents
 * @returns {Promise<boolean>} True if it was written.
 */
const writeIfChanged = async (file, contents) => {
    const buffer = Buffer.isBuffer(contents) ? contents : Buffer.from(contents);
    try {
        if (buffer.equals(await fs.promises.readFile(file))) {
            return false;
        }
    } catch {
        // doesn't exist yet
    }
    await fs.promises.mkdir(path.dirname(file), { recursive: true });
    await fs.promises.writeFile(file, buffer);
    return true;
};

/**
 * Builds public/ from src/.
 *
 * @param {object} [options]
 * @param {string} [options.srcDir] - Defaults to src.
 * @param {string} [options.publicDir] - Defaults to public.
 * @returns {Promise<{copied: number, removed: number}>} How many files were
 * written and how many were removed.
 * @throws {Error} If the source folder doesn't exist.
 */
const buildSite = async ({ srcDir = config.SRC_DIR, publicDir = config.PUBLIC_DIR } = {}) => {
    srcDir = path.resolve(srcDir);
    publicDir = path.resolve(publicDir);
    if (!fs.existsSync(srcDir)) {
        throw new Error(`There's no ${srcDir} to build.`);
    }
    const files = listFiles(srcDir).filter((rel) => !isServerOnlyPath(rel) && rel !== APPS_JSON);
    const wanted = new Set([...files, APPS_JSON]);
    const targets = preloadTargets(srcDir);
    let copied = 0;

    // remove what's no longer in src/ first (so file <-> directory swaps don't fail)
    let removed = 0;
    for (const rel of listFiles(publicDir)) {
        if (!wanted.has(rel)) {
            await fs.promises.rm(path.join(publicDir, rel), { force: true });
            removed += 1;
        }
    }

    for (const rel of files) {
        const from = path.join(srcDir, rel);
        const to = path.join(publicDir, rel);
        if (targets.has(rel)) {
            const html = addPreloads(fs.readFileSync(from, 'utf8'), targets.get(rel), path.dirname(from), srcDir);
            copied += await writeIfChanged(to, html) ? 1 : 0;
            continue;
        }
        const source = await fs.promises.stat(from);
        const existing = await fs.promises.lstat(to).catch(() => null);
        // unchanged: same size and modification time (to the millisecond; file systems differ in precision)
        if (existing && existing.isFile() && existing.size === source.size && Math.abs(existing.mtimeMs - source.mtimeMs) < 1) {
            continue;
        }
        if (existing && !existing.isFile()) {
            await fs.promises.rm(to, { recursive: true, force: true });
        }
        await fs.promises.mkdir(path.dirname(to), { recursive: true });
        await fs.promises.copyFile(from, to);
        await fs.promises.utimes(to, source.atimeMs / 1000, source.mtimeMs / 1000);
        copied += 1;
    }

    copied += await writeIfChanged(path.join(publicDir, APPS_JSON), renderAppsJson(path.join(srcDir, 'apps'))) ? 1 : 0;

    // remove folders that are now empty, deepest first
    if (fs.existsSync(publicDir)) {
        const dirs = fs.readdirSync(publicDir, { recursive: true, withFileTypes: true })
            .filter((entry) => entry.isDirectory())
            .map((entry) => path.join(entry.parentPath || entry.path, entry.name))
            .sort((a, b) => b.length - a.length);
        for (const dir of dirs) {
            if (fs.readdirSync(dir).length === 0) {
                fs.rmdirSync(dir);
            }
        }
    }
    return { copied, removed };
};

const rawCopyingHost = process.env.HOST && !['0.0.0.0', '::'].includes(process.env.HOST) ? process.env.HOST : '127.0.0.1';
const copyingHost = rawCopyingHost.includes(':') && !rawCopyingHost.startsWith('[') ? `[${rawCopyingHost}]` : rawCopyingHost;
const sitePort = Number(process.env.PORT) || 8080;
const createPort = Number(process.env.CREATE_PORT) || (sitePort === 8080 ? 8081 : sitePort + 2);
/** URL used to ask the dev server whether moonsault create is copying an app. */
const COPYING_URL = `http://${copyingHost}:${createPort}/create/api/apps/copying`;

/**
 * Asks the dev server whether moonsault create is still copying an app, so a
 * half-copied app isn't built. If the server isn't running, nothing is being
 * copied through the GUI.
 *
 * @returns {Promise<boolean>}
 */
const isCreateCopying = async () => {
    try {
        const response = await fetch(COPYING_URL, { signal: AbortSignal.timeout(2000) });
        return (await response.json()) === true;
    } catch {
        return false;
    }
};

/**
 * Builds once, then again whenever something in src/ changes. Waits while
 * moonsault create is copying an app.
 *
 * @returns {Promise<void>} Resolves after the first build, once watching has started.
 */
const watch = async () => {
    let running = false;
    let again = false;
    const run = async () => {
        if (running) {
            again = true;
            return;
        }
        running = true;
        try {
            while (await isCreateCopying()) {
                await new Promise((resolve) => setTimeout(resolve, 500));
            }
            const { copied, removed } = await buildSite();
            if (copied + removed > 0) {
                console.log(`Updated public/: ${copied} copied, ${removed} removed.`);
            }
        } catch (err) {
            console.error(err);
        } finally {
            running = false;
            if (again) {
                again = false;
                run();
            }
        }
    };
    await run();
    const changed = debounce(run, 100);
    const watcher = fs.watch(config.SRC_DIR, { recursive: true }, (event, filename) => {
        // services saving to an app's data folder don't change the site
        if (!filename || !isAppDataPath(String(filename))) {
            changed();
        }
    });
    watcher.on('error', console.error);
    console.log('Build complete and watching for changes.');
};

if (require.main === module) {
    if (process.argv.includes('--once')) {
        buildSite().then(({ copied, removed }) => {
            console.log(`Build complete: ${copied} file(s) copied, ${removed} removed.`);
        }, (err) => {
            console.error(err);
            console.error('Build failed.');
            process.exitCode = 1;
        });
    } else {
        watch().catch((err) => {
            console.error(err);
            process.exitCode = 1;
        });
    }
}

module.exports = { buildSite, addPreloads };
