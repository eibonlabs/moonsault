/**
 * @module create/create/api/services/install
 * @description Installs finished apps into `src/apps`: the ones in `examples/`,
 * and the ones in the folders listed in `APP_SOURCES` (a cloned repository, a
 * shared drive). Used by `node create install`, the menu, and the page at
 * `/create`.
 *
 * A source is a folder of apps, or one app on its own. Nothing is downloaded:
 * the folders are already on the computer or its network. An app from
 * `APP_SOURCES` is someone else's code, so looking at it never runs any of it,
 * and installing it has to be confirmed (`trusted`).
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const {
    APPS_DIR, isValidName, listDirectories, setDefaultApp, sendResult, whileCopying,
} = require('./helpers');
const { checkApp } = require('./check');
const { describeApp } = require('../../../../server/apps-index.js');
const { DATA_FOLDER } = require('../../../../server/service-source.js');

/** The built-in source: moonsault's own example apps. */
const EXAMPLES_DIR = path.resolve('examples');

/** The icon types shown in the list of apps. */
const ICON_TYPES = {
    '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.webp': 'image/webp',
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
};

/** The largest icon sent with the list of apps (bytes). */
const MAX_ICON_SIZE = 256 * 1024;

/** Thrown for problems the user can fix; the message is shown as it is. */
class InstallError extends Error {
    /** True when the only problem is that the app is from outside moonsault, and the user hasn't agreed to install it. */
    needsTrust = false;
}

/**
 * @typedef {object} AppSource
 * @property {string} name - What it's called in the tools, e.g. `examples` or `team-apps`.
 * @property {string} folder - Its full path.
 * @property {boolean} outside - True for a folder from `APP_SOURCES`; false for moonsault's own examples.
 */

/**
 * Gives the sources apps can be installed from: `examples/`, then each folder
 * in `APP_SOURCES` (separated by commas; relative ones start in the moonsault
 * folder, and `~/` is the home folder). Each is named after its folder, with a
 * number added when two have the same name.
 *
 * @param {string} [setting] - The folders (`APP_SOURCES` by default).
 * @param {string} [examplesDir] - The examples folder (tests use a temporary one).
 * @returns {AppSource[]} The sources.
 */
const appSources = (setting = process.env.APP_SOURCES || '', examplesDir = EXAMPLES_DIR) => {
    const sources = [{ name: 'examples', folder: examplesDir, outside: false }];
    for (const entry of setting.split(',').map((part) => part.trim()).filter(Boolean)) {
        const folder = path.resolve(entry.replace(/^~(?=$|[/\\])/, os.homedir()));
        if (sources.some((source) => source.folder === folder)) {
            continue;
        }
        const base = path.basename(folder) || folder;
        let name = base;
        for (let number = 2; sources.some((source) => source.name === name); number += 1) {
            name = `${base}-${number}`;
        }
        sources.push({ name, folder, outside: true });
    }
    return sources;
};

/**
 * Whether a path is a regular file (not a symbolic link, directory, or device).
 *
 * @param {string} file - The file path.
 * @returns {boolean}
 */
const isRegularFile = (file) => {
    try {
        const stats = fs.lstatSync(file);
        return !stats.isSymbolicLink() && stats.isFile();
    } catch {
        return false;
    }
};

/**
 * Reads an app's index.html safely (regular non-symlink file, up to 1 MB).
 *
 * @param {string} dir - The app's folder.
 * @returns {string} The HTML contents, or '' if unreadable/unsafe.
 */
const readIndexHtml = (dir) => {
    const file = path.join(dir, 'index.html');
    const stats = fs.lstatSync(file);
    if (stats.isSymbolicLink() || !stats.isFile() || stats.size > 1024 * 1024) {
        throw new InstallError('index.html must be a regular file under 1 MB.');
    }
    return fs.readFileSync(file, 'utf8');
};

/**
 * Whether a folder is an app: it has an `index.html` and an `app.js` (regular files).
 *
 * @param {string} dir - The folder.
 * @returns {boolean} True for an app.
 */
const isAppFolder = (dir) => ['index.html', 'app.js'].every((file) => isRegularFile(path.join(dir, file)));

/**
 * Reads an app's icon for showing in the page at `/create`, as a `data:` URL:
 * the server doesn't serve the files of an app that isn't installed, or isn't built yet.
 *
 * @param {string} dir - The app's folder.
 * @param {string} icon - The icon's path in the app, or ''.
 * @returns {string} The URL, or '' when there's no icon to show.
 */
const readIconUrl = (dir, icon) => {
    const type = ICON_TYPES[path.extname(icon).toLowerCase()];
    if (!type) {
        return '';
    }
    try {
        // a link could lead to any file on the computer: only one really in the app
        const file = fs.realpathSync(path.join(dir, icon));
        const stats = fs.statSync(file);
        if (!file.startsWith(fs.realpathSync(dir) + path.sep) || !stats.isFile() || stats.size > MAX_ICON_SIZE) {
            return '';
        }
        return `data:${type};base64,${fs.readFileSync(file).toString('base64')}`;
    } catch {
        return '';
    }
};

/**
 * Finds the apps in a source: each folder in it that's an app, or the source
 * itself when it's one app on its own (named by `data-app` in its index.html,
 * since a repository's folder often has another name).
 *
 * @param {AppSource} source - The source.
 * @returns {{apps: Array<{name: string, dir: string}>, problem: string}} The apps, and
 *          what's wrong with the source or some of its folders ('' when nothing is).
 */
const findApps = (source) => {
    try {
        if (isAppFolder(source.folder)) {
            const html = readIndexHtml(source.folder);
            const name = /<body\b[^>]*\bdata-app\s*=\s*["']([^"']+)["']/i.exec(html)?.[1] ?? '';
            return isValidName(name)
                ? { apps: [{ name, dir: source.folder }], problem: '' }
                : { apps: [], problem: 'The app\'s index.html has no data-app with a valid name (a letter, then letters and numbers).' };
        }
        const folders = fs.readdirSync(source.folder, { withFileTypes: true })
            .filter((entry) => entry.isDirectory() && isAppFolder(path.join(source.folder, entry.name)))
            .map((entry) => entry.name);
        const invalid = folders.filter((name) => !isValidName(name));
        const apps = folders.filter(isValidName).map((name) => ({ name, dir: path.join(source.folder, name) }));
        if (invalid.length > 0) {
            return { apps, problem: `Left out, since app names are a letter, then letters and numbers: ${invalid.join(', ')}.` };
        }
        return { apps, problem: apps.length === 0 ? 'There are no apps in this folder.' : '' };
    } catch (err) {
        return { apps: [], problem: err.code === 'ENOENT' ? 'This folder doesn\'t exist.' : `This folder couldn't be read: ${err.message}` };
    }
};

/**
 * Lists the apps that can be installed.
 *
 * @param {object} [options]
 * @param {AppSource[]} [options.sources] - Where to look (appSources() by default).
 * @param {string} [options.appsDir] - Where apps are installed (src/apps by default; tests use a temporary folder).
 * @returns {{sources: object[], apps: object[]}} `sources` has each source's `name`, `folder`,
 *          `outside`, and `problem`; `apps` has each app's `source`, `outside`, `name`, `title`,
 *          `description`, `icon` (a `data:` URL or ''), and `installed` (there's already an app with its name).
 */
const listInstallable = ({ sources = appSources(), appsDir = APPS_DIR } = {}) => {
    const result = { sources: [], apps: [] };
    for (const source of sources) {
        const { apps, problem } = findApps(source);
        result.sources.push({ ...source, problem });
        for (const { name, dir } of apps) {
            try {
                const { title, description, icon } = describeApp(readIndexHtml(dir), name);
                result.apps.push({
                    source: source.name,
                    outside: source.outside,
                    name,
                    title,
                    description,
                    icon: readIconUrl(dir, icon.slice(name.length + 1)),
                    installed: fs.existsSync(path.join(appsDir, name)),
                });
            } catch {
                // skip apps whose index.html cannot be read safely
            }
        }
    }
    return result;
};

/**
 * Lists the files to install from an app's folder. What its services saved
 * (`data/`), hidden files and folders (such as `.git`), and `node_modules`
 * are left out.
 *
 * @param {string} dir - The app's folder.
 * @returns {string[]} The files, relative to the folder, with forward slashes.
 * @throws {InstallError} If there's a link (it could lead out of the app, to
 * any file on the computer) or another special file.
 */
const filesToInstall = (dir) => {
    const files = [];
    const visit = (folder) => {
        for (const entry of fs.readdirSync(path.join(dir, folder), { withFileTypes: true })) {
            const rel = folder ? `${folder}/${entry.name}` : entry.name;
            if (entry.name.startsWith('.') || entry.name === 'node_modules' || rel.toLowerCase() === DATA_FOLDER) {
                continue;
            }
            if (entry.isDirectory()) {
                visit(rel);
            } else if (entry.isFile()) {
                files.push(rel);
            } else {
                throw new InstallError(`This app can't be installed: ${rel} is a link or a special file, which could lead outside the app. Ask its author to replace it with a copy of the file.`);
            }
        }
    };
    visit('');
    return files.sort();
};

/**
 * Finds an app in a source.
 *
 * @param {string} name - The app's name.
 * @param {string} [sourceName] - The source's name. It can be left out when only one source has the app.
 * @param {AppSource[]} [sources] - Where to look (appSources() by default).
 * @returns {{name: string, dir: string, source: AppSource}} The app.
 * @throws {InstallError} If there's no such source or app, or more than one source has it.
 */
const findApp = (name, sourceName, sources = appSources()) => {
    const from = sourceName ? sources.filter((source) => source.name === sourceName) : sources;
    if (from.length === 0) {
        throw new InstallError(`There's no source named ${sourceName}. Sources: ${sources.map((source) => source.name).join(', ')}.`);
    }
    const found = from.flatMap((source) => findApps(source).apps.filter((app) => app.name === name).map((app) => ({ ...app, source })));
    if (found.length === 0) {
        const hint = !sourceName && name.toLowerCase() === 'desktop'
            ? ' To create a desktop app, run: node create app Desktop --desktop --default'
            : '';
        throw new InstallError(`There's no app named ${name} to install${sourceName ? ` in ${sourceName}` : ''}.${hint}`);
    }
    if (found.length > 1) {
        throw new InstallError(`${name} is in more than one source: ${found.map((app) => app.source.name).join(', ')}. Say which one to install it from.`);
    }
    return found[0];
};

/**
 * Looks at an app before it's installed, without executing any of its code
 * (`localization.js` is parsed statically).
 *
 * @param {string} name - The app's name.
 * @param {string} [sourceName] - The source's name.
 * @param {AppSource[]} [sources] - Where to look (appSources() by default).
 * @returns {Promise<object>} `{ name, source, outside, files, size, service, csp, check }`:
 *          the number of files and their size in bytes, whether it has a backend service, the
 *          Content Security Policy it asks for (`moonsault-csp` in its index.html, or ''), and the
 *          check's result (as from checkApp).
 * @throws {InstallError} If there's no such app, or it can't be installed.
 */
const inspectApp = async (name, sourceName, sources) => {
    const { dir, source } = findApp(name, sourceName, sources);
    const files = filesToInstall(dir);
    const html = readIndexHtml(dir).replace(/<!--[\s\S]*?-->/g, '');
    const meta = /<meta\b[^>]*\bname\s*=\s*["']moonsault-csp["'][^>]*>/i.exec(html);
    return {
        name,
        source: source.name,
        outside: source.outside,
        files: files.length,
        size: files.reduce((total, rel) => total + fs.statSync(path.join(dir, rel)).size, 0),
        service: files.includes('api/services.js'),
        csp: (meta && (/\bcontent\s*=\s*"([^"]*)"/i.exec(meta[0])?.[1] ?? /\bcontent\s*=\s*'([^']*)'/i.exec(meta[0])?.[1])?.trim()) || '',
        check: await checkApp(dir, { appName: name, files }),
    };
};

/**
 * What to know before installing an app from outside moonsault.
 *
 * @param {object} details - From inspectApp.
 * @returns {string} The warning, or '' for one of moonsault's own examples.
 */
const trustWarning = ({ name, source, outside, service }) => {
    if (!outside) {
        return '';
    }
    return service
        ? `${name} comes from ${source}, not from moonsault, and has a backend service: once it's installed, its code runs on this computer with your permissions, and can read and change your files. The check looks for moonsault's rules, not for harmful code. Only install it if you trust the people who made it.`
        : `${name} comes from ${source}, not from moonsault. Its code will run in the browser as part of this site. The check looks for moonsault's rules, not for harmful code. Only install it if you trust the people who made it.`;
};

/**
 * Installs an app: copies it into src/apps, under its own name. An app that's
 * already there is never changed. If copying fails, what was copied is removed.
 *
 * @param {string} name - The app's name.
 * @param {object} [options]
 * @param {string} [options.source] - The source's name. It can be left out when only one source has the app.
 * @param {boolean} [options.trusted=false] - The user has agreed to install an app from outside moonsault.
 * @param {AppSource[]} [options.sources] - Where to look (appSources() by default).
 * @param {string} [options.appsDir] - Where to install it (src/apps by default; tests use a temporary folder).
 * @returns {Promise<object>} The app's details, from inspectApp.
 * @throws {InstallError} If there's no such app, it can't be installed, there's
 * already an app with its name, or it's from outside and not `trusted`.
 */
const installApp = async (name, { source, trusted = false, sources = appSources(), appsDir = APPS_DIR } = {}) => {
    const details = await inspectApp(name, source, sources);
    const exists = () => new InstallError(`There's already an app named ${name} in src/apps, and installing never replaces one. Rename or move that app first.`);
    const dest = path.join(appsDir, name);
    if (fs.existsSync(dest)) {
        throw exists();
    }
    if (details.outside && !trusted) {
        throw Object.assign(new InstallError(trustWarning(details)), { needsTrust: true });
    }
    const { dir } = findApp(name, source, sources);
    await whileCopying(async () => {
        try {
            await fs.promises.mkdir(dest);
        } catch (err) {
            throw err.code === 'EEXIST' ? exists() : err;
        }
        try {
            const flags = fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0);
            for (const rel of filesToInstall(dir)) {
                const srcFile = path.join(dir, rel);
                const file = path.join(dest, rel);
                await fs.promises.mkdir(path.dirname(file), { recursive: true });
                const handle = await fs.promises.open(srcFile, flags);
                try {
                    const stats = await handle.stat();
                    if (!stats.isFile()) {
                        throw new InstallError(`This app can't be installed: ${rel} is not a regular file.`);
                    }
                    const content = await handle.readFile();
                    await fs.promises.writeFile(file, content, { mode: stats.mode | 0o200 });
                } finally {
                    await handle.close();
                }
            }
        } catch (err) {
            await fs.promises.rm(dest, { recursive: true, force: true });
            throw err;
        }
    });
    return details;
};

/**
 * Says what an app's backend service does after installing the app.
 *
 * @param {object} [running] - Its state, when the server installed it.
 * @returns {string} The message.
 */
const describeService = (running) => {
    if (!running) {
        return 'If the server is running, its backend service starts when the app first uses it. There\'s no need to restart.';
    }
    return running.state === 'failed'
        ? `Its backend service couldn't start: ${running.error}. The server's terminal says more.`
        : 'Its backend service is running.';
};

/**
 * Says what was installed, and what's left to do.
 *
 * @param {object} details - From installApp.
 * @param {object} [running] - The state of its backend service (from server/app-services.js), when the server installed it.
 * @returns {string} The message.
 */
const describeInstall = ({ name, source, service, csp }, running) => [
    `Installed ${name} from ${source} in src/apps/${name}.`,
    service ? describeService(running) : '',
    csp ? `If your site sends a Content Security Policy, this app needs: ${csp}` : '',
].filter(Boolean).join('\n');

/**
 * Registers the routes for installing apps on the development server.
 *
 * @param {object} app - The server's app (server/http-app.js).
 * @param {object} options
 * @param {object} options.services - Runs the apps' backend services (server/app-services.js).
 */
const start = (app, { services }) => {
    /**
     * Sends what went wrong: the message of a problem the user can fix, or a general one.
     *
     * @param {object} response - The response.
     * @param {Error} err - What was thrown.
     */
    const sendError = (response, err) => {
        if (err instanceof InstallError) {
            sendResult(response, 400, err.message);
            return;
        }
        console.error(err);
        sendResult(response, 500, 'The app couldn\'t be read or copied. The server\'s terminal says why.');
    };

    /**
     * Lists the apps that can be installed, from `examples/` and the folders in `APP_SOURCES`.
     *
     * @endpoint GET /create/api/install
     * @response 200 {object} `{ message, status, data }`, where `data` is `{ sources, apps }`.
     * @response 500 {object} The apps couldn't be listed: `{ message, status }`.
     */
    app.get('/create/api/install', (request, response) => {
        try {
            sendResult(response, 200, '', listInstallable());
        } catch (err) {
            sendError(response, err);
        }
    });

    /**
     * Looks at an app before it's installed: its size, whether it has a backend
     * service, the Content Security Policy it asks for, and the check's result.
     *
     * @endpoint GET /create/api/install/:source/:appName
     * @path {string} source - The source's name, e.g. `examples`.
     * @path {string} appName - The app's name.
     * @response 200 {object} `{ message, status, data }`, where `message` is a warning about an app from outside moonsault ('' otherwise).
     * @response 400 {object} There's no such app, or it can't be installed: `{ message, status }`.
     * @response 500 {object} The app couldn't be read: `{ message, status }`.
     */
    app.get('/create/api/install/:source/:appName', async (request, response) => {
        try {
            const details = await inspectApp(request.params.appName, request.params.source);
            sendResult(response, 200, trustWarning(details), details);
        } catch (err) {
            sendError(response, err);
        }
    });

    /**
     * Installs an app into src/apps, and starts its backend service. If it's the only app, it also becomes the default app.
     *
     * @endpoint POST /create/api/install
     * @body {string} source - The source's name, e.g. `examples`.
     * @body {string} name - The app's name.
     * @body {boolean} [trusted] - Needed for an app from outside moonsault: the user has agreed to install it (only `true` counts).
     * @response 200 {object} `{ message, status, data }`, where `data` is the app's name.
     * @response 400 {object} There's no such app, it can't be installed, or there's already one with its name: `{ message, status }`.
     * @response 500 {object} The files couldn't be copied: `{ message, status }`.
     */
    app.post('/create/api/install', async (request, response) => {
        const { source, name, trusted } = request.body ?? {};
        if (typeof source !== 'string' || source === '' || typeof name !== 'string') {
            sendResult(response, 400, 'Choose an app to install.');
            return;
        }
        try {
            const details = await installApp(name, { source, trusted: trusted === true });
            if (listDirectories(APPS_DIR).length === 1) {
                await setDefaultApp(name);
            }
            sendResult(response, 200, describeInstall(details, await services.start(name)), name);
        } catch (err) {
            sendError(response, err);
        }
    });
};

module.exports = {
    InstallError, readIconUrl, appSources, listInstallable, inspectApp, installApp, trustWarning, describeInstall, start,
};
