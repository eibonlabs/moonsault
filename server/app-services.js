/**
 * @module server/app-services
 * @description Runs the apps' backend services (`src/apps/<app>/api/services.js`)
 * on the development server. Each app's service has its own set of routes, so
 * it can be started, stopped, and restarted while the server runs, without
 * touching the other apps'.
 *
 * Services start with the server. One that's added later starts when
 * moonsault create installs or creates the app, or on the first request to the
 * app's `api/`; so does one that failed to start, once its code has changed. A
 * running service whose code changed keeps running as it was until it's
 * restarted, since only the developer knows when that's fine.
 *
 * Stopping a service takes its routes away, lets the requests it's answering
 * finish, and calls the `stop` function its services.js may export, for what
 * only the service knows about: timers, connections, files still being written.
 */
const fs = require('fs');
const path = require('path');
const { createApp } = require('./http-app');
const { DATA_FOLDER } = require('./service-source');

/** `/apps/<app>/api` and anything under it (app names as the create tool makes them). */
const API_REQUEST = /^\/apps\/([A-Za-z][A-Za-z0-9]*)\/api(?:\/|$)/i;

/** How long to wait for requests to finish, and for a service's own start or stop (milliseconds). */
const DEFAULT_PATIENCE = 5000;

/**
 * The app a request to an app's `api/` is for.
 *
 * @param {string} requestPath - e.g. `/apps/Notes/api/notes`
 * @returns {string|null} e.g. `Notes`, or null for other requests.
 */
const apiRequestApp = (requestPath) => {
    let decoded;
    try {
        decoded = decodeURIComponent(requestPath);
    } catch {
        return null;
    }
    return API_REQUEST.exec(decoded)?.[1] ?? null;
};

/**
 * Sums up a service's code (the `.js` files in the app's `api/` folder, with
 * their sizes and times), to tell whether it changed.
 *
 * @param {string} apiDirectory - The app's `api/` folder.
 * @returns {string} The same text as long as the code is the same.
 */
const codeState = (apiDirectory) => {
    const files = [];
    const visit = (directory) => {
        let entries;
        try {
            entries = fs.readdirSync(directory, { withFileTypes: true });
        } catch {
            return;
        }
        for (const entry of entries) {
            const full = path.join(directory, entry.name);
            if (entry.isDirectory()) {
                visit(full);
            } else if (/\.(c|m)?js$|\.json$/i.test(entry.name)) {
                const stats = fs.statSync(full, { throwIfNoEntry: false });
                files.push(`${full}:${stats?.size}:${stats?.mtimeMs}`);
            }
        }
    };
    visit(apiDirectory);
    return files.sort().join('\n');
};

/**
 * Waits for a promise, but not forever.
 *
 * @param {*} promise - What to wait for (anything else counts as done).
 * @param {number} milliseconds - How long to wait.
 * @returns {Promise<boolean>} True when it finished in time. Rejects if the promise does, in that time.
 */
const waitFor = async (promise, milliseconds) => {
    let timer;
    const tooLong = new Promise((resolve) => {
        timer = setTimeout(() => resolve(false), milliseconds);
    });
    try {
        return await Promise.race([Promise.resolve(promise).then(() => true), tooLong]);
    } finally {
        clearTimeout(timer);
    }
};

const MESSAGES = {
    failed: (appName) => `${appName}'s backend service couldn't start: the error is in the server's terminal. Fix it and try again; the service starts once its code has changed.`,
    stopped: (appName) => `${appName}'s backend service is stopped. Start it in moonsault create (/create), or restart the server.`,
    changed: (appName) => `${appName}'s backend service changed after it started, and this request needs the new version. Restart the service in moonsault create (/create), or restart the server.`,
};

/**
 * @typedef {object} ServiceStatus
 * @property {('none'|'running'|'changed'|'stopped'|'failed'|'waiting')} state - `none`: the app has no
 *           services.js. `changed`: running, but its code has changed since it started. `waiting`: not
 *           started yet; it starts on the first request to it.
 * @property {string} error - Why it failed, or ''.
 */

/**
 * Creates the manager of the apps' backend services.
 *
 * @param {object} options
 * @param {string} options.appsDirectory - Where the apps are (`src/apps`).
 * @param {number} [options.patience] - How long to wait for requests to finish, and for a service's own start or stop (milliseconds).
 * @param {function(string): void} [options.warn] - Writes to the terminal; console.warn by default.
 * @returns {object} `{ startAll, stopAll, start, stop, forget, status, handle, explain }`.
 */
const createAppServices = ({ appsDirectory, patience = DEFAULT_PATIENCE, warn = console.warn }) => {
    /** The services that have been started, by app: { state, error, router, service, folder, code, warned }. */
    const entries = new Map();
    /** What's being done to an app's service: starts and stops wait for each other. */
    const working = new Map();
    /** The responses each app's service hasn't finished, by app. */
    const answering = new Map();

    const apiFolder = (appName) => path.join(appsDirectory, appName, 'api');
    const hasService = (appName) => fs.existsSync(path.join(apiFolder(appName), 'services.js'));

    /** The app's name as its folder has it: request paths aren't case-sensitive. */
    const realName = (name) => {
        if (entries.has(name) || hasService(name)) {
            return name;
        }
        const folders = fs.existsSync(appsDirectory) ? fs.readdirSync(appsDirectory) : [];
        return folders.find((folder) => folder.toLowerCase() === name.toLowerCase()) ?? name;
    };

    /** Runs something for an app after what's already being done to its service. */
    const inTurn = (appName, work) => {
        const done = (working.get(appName) ?? Promise.resolve()).then(work);
        const settled = done.then(() => {}, () => {}).then(() => {
            if (working.get(appName) === settled) {
                working.delete(appName);
            }
        });
        working.set(appName, settled);
        return done;
    };

    /** Forgets the app's loaded modules, so the next start reads its code again. */
    const unload = (folder) => {
        const prefix = process.platform === 'win32' ? (folder + path.sep).toLowerCase() : folder + path.sep;
        const matches = (file) => Boolean(file) && (process.platform === 'win32' ? file.toLowerCase().startsWith(prefix) : file.startsWith(prefix));
        for (const file of Object.keys(require.cache)) {
            if (matches(file)) {
                delete require.cache[file];
            }
        }
        module.children = module.children.filter((child) => !matches(child.filename));
    };

    const startNow = async (appName) => {
        const services = path.join(apiFolder(appName), 'services.js');
        const entry = {
            state: 'running', error: '', router: createApp(), service: null,
            folder: path.join(appsDirectory, appName), code: codeState(apiFolder(appName)), warned: false,
        };
        entries.set(appName, entry);
        try {
            entry.folder = fs.realpathSync(entry.folder);
            unload(entry.folder);
            entry.service = require(services);
            // each app keeps what its services save in its own data folder (apps/APP/data/)
            const starting = entry.service.start(entry.router, appName, { dataDir: path.join(appsDirectory, appName, DATA_FOLDER) });
            if (!await waitFor(starting, patience)) {
                warn(`${appName}'s backend service is taking long to start. Its routes are available meanwhile.`);
                Promise.resolve(starting).catch((err) => {
                    console.error(`${appName}'s backend service:`, err);
                    if (entries.get(appName) === entry && entry.state === 'running') {
                        entry.state = 'failed';
                        entry.error = err?.message || String(err);
                        unload(entry.folder);
                    }
                });
            }
        } catch (err) {
            console.error(`Unable to start the backend services for ${appName}:`);
            console.error(err);
            entry.state = 'failed';
            entry.error = err?.message || String(err);
            // it may have got as far as starting a timer or opening something
            await waitFor(Promise.resolve().then(() => entry.service?.stop?.()), patience).catch(() => {});
            unload(entry.folder);
        }
    };

    const stopNow = async (appName) => {
        const entry = entries.get(appName);
        if (!entry || entry.state !== 'running') {
            if (entry) {
                entry.state = 'stopped';
            }
            return;
        }
        // no new requests; the ones it's answering may finish
        entry.state = 'stopped';
        const tracked = answering.get(appName);
        const unfinished = [...tracked ?? []].filter((response) => !response.closed && !response.destroyed);
        const cleanups = [];
        await waitFor(Promise.all(unfinished.map((response) => new Promise((resolve) => {
            const onClose = () => {
                tracked?.delete(response);
                resolve();
            };
            cleanups.push(() => response.off('close', onClose));
            response.once('close', onClose);
        }))), patience);
        cleanups.forEach((cleanup) => cleanup());
        // what's left is a connection that stays open (a stream of events), or stuck
        unfinished.forEach((response) => {
            tracked?.delete(response);
            if (!response.closed && !response.destroyed) {
                response.destroy();
            }
        });
        try {
            const stopping = entry.service?.stop?.();
            if (!await waitFor(stopping, patience)) {
                warn(`${appName}'s backend service is taking long to stop, so it wasn't waited for.`);
                Promise.resolve(stopping).catch((err) => console.error(`${appName}'s backend service:`, err));
            }
        } catch (err) {
            console.error(`${appName}'s backend service didn't stop cleanly:`);
            console.error(err);
        }
        unload(entry.folder);
    };

    /**
     * Tells what an app's service is doing.
     *
     * @param {string} name - The app's name.
     * @returns {ServiceStatus} Its state.
     */
    const status = (name) => {
        const appName = realName(name);
        if (!hasService(appName)) {
            return { state: 'none', error: '' };
        }
        const entry = entries.get(appName);
        if (!entry) {
            return { state: 'waiting', error: '' };
        }
        const changed = entry.state === 'running' && codeState(apiFolder(appName)) !== entry.code;
        return { state: changed ? 'changed' : entry.state, error: entry.state === 'failed' ? entry.error : '' };
    };

    /**
     * Starts an app's service, reading its code again. A running one is stopped first.
     *
     * @param {string} name - The app's name.
     * @returns {Promise<ServiceStatus>} Its state afterwards.
     */
    const start = (name) => {
        const appName = realName(name);
        return inTurn(appName, async () => {
            await stopNow(appName);
            if (hasService(appName)) {
                await startNow(appName);
            }
            return status(appName);
        });
    };

    /**
     * Stops an app's service. It stays stopped until it's started, or the server restarts.
     *
     * @param {string} name - The app's name.
     * @returns {Promise<ServiceStatus>} Its state afterwards.
     */
    const stop = (name) => {
        const appName = realName(name);
        return inTurn(appName, async () => {
            if (!entries.has(appName) && hasService(appName)) {
                entries.set(appName, { state: 'stopped', error: '', warned: false });
            }
            await stopNow(appName);
            return status(appName);
        });
    };

    /**
     * Stops an app's service and forgets the app, when it's deleted: an app
     * that's added later with the same name starts like any other.
     *
     * @param {string} name - The app's name.
     * @returns {Promise<void>}
     */
    const forget = (name) => {
        const appName = realName(name);
        return inTurn(appName, async () => {
            await stopNow(appName);
            entries.delete(appName);
            answering.delete(appName);
        });
    };

    /**
     * Starts the services of every app. One that fails doesn't keep the others from starting.
     *
     * @returns {Promise<void>}
     */
    const startAll = async () => {
        const apps = fs.existsSync(appsDirectory)
            ? fs.readdirSync(appsDirectory)
            : [];
        await Promise.all(apps.filter(hasService).map(start));
    };

    /**
     * Stops every service, before the server exits.
     *
     * @returns {Promise<void>}
     */
    const stopAll = async () => {
        await Promise.all([...entries.keys()].map(stop));
    };

    /**
     * The middleware that answers with the services' routes. Add it before
     * everything else. It starts the service a request is for, if it was added
     * since the server started, or failed and has changed.
     *
     * @param {object} request - The request.
     * @param {object} response - The response.
     * @param {function(): void} next - Goes on when no service answers.
     * @returns {Promise<void>}
     */
    const handle = async (request, response, next) => {
        const requested = apiRequestApp(request.path);
        if (!requested) {
            next();
            return;
        }
        const appName = realName(requested);
        await working.get(appName);
        const entry = entries.get(appName);
        if (entry && !hasService(appName)) {
            await forget(appName); // the app was removed by hand
        } else if (hasService(appName) && (!entry || (entry.state === 'failed' && codeState(apiFolder(appName)) !== entry.code))) {
            // another request may have started it while this one waited its turn
            await inTurn(appName, () => (entries.get(appName) === entry ? startNow(appName) : undefined));
        }
        if (response.closed || response.destroyed) {
            return;
        }
        const current = entries.get(appName);
        if (current?.state === 'running') {
            let tracked = answering.get(appName);
            if (!tracked) {
                tracked = new Set();
                answering.set(appName, tracked);
            }
            tracked.add(response);
            response.once('close', () => {
                tracked.delete(response);
                if (tracked.size === 0 && answering.get(appName) === tracked) {
                    answering.delete(appName);
                }
            });
            current.router.route(request, response, next);
        } else {
            next();
        }
    };

    /**
     * The middleware that explains why a service didn't answer: it's stopped,
     * it failed to start, or its code changed since it started. It replies 503
     * with a message, and says the same once in the terminal. Add it after
     * every other route; anything else goes on to the usual 404.
     *
     * @param {object} request - The request.
     * @param {object} response - The response.
     * @param {function(): void} next - Goes on to the 404.
     */
    const explain = (request, response, next) => {
        const requested = apiRequestApp(request.path);
        const appName = requested && realName(requested);
        const state = appName && status(appName).state;
        if (!MESSAGES[state]) {
            next();
            return;
        }
        const message = MESSAGES[state](appName);
        const entry = entries.get(appName);
        if (entry.warned !== state) {
            entry.warned = state; // once, so the terminal isn't flooded
            warn(`\n${message}\n`);
        }
        response.status(503).json({ message, service: state });
    };

    return { startAll, stopAll, start, stop, forget, status, handle, explain };
};

module.exports = { createAppServices, apiRequestApp };
