/**
 * @module create/create/api/services/apps
 * @description moonsault create's routes for apps: list them, create one, delete one, make one the default, update a desktop app, and start and stop their backend services.
 */

const fs = require('fs');
const path = require('path');
const {
    SRC_DIR,
    APPS_DIR,
    normalizeName,
    isValidName,
    invalidNameMessage,
    listDirectories,
    appExists,
    isCopying,
    whileCopying,
    createApp,
    deleteApp,
    isDesktopApp,
    updateDesktop,
    describeDesktopUpdate,
    setDefaultApp,
    sendResult
} = require('./helpers');
const { readIconUrl } = require('./install');
const { describeApp, readDefaultApp } = require('../../../../server/apps-index.js');

/**
 * Starts the app service by registering all required routes on the server's
 * application instance.
 *
 * @param {object} app - The server's app (server/http-app.js).
 * @param {object} options
 * @param {object} options.services - Runs the apps' backend services (server/app-services.js).
 * @param {string} [options.siteDir] - Served site directory (`public/` or `src/`), for readiness checks.
 */
const start = (app, { services, siteDir = SRC_DIR } = {}) => {
    console.log('attempting to start apps service');

    /**
     * Lists the apps in src/apps.
     *
     * @endpoint GET /create/api/apps
     * @response 200 {string[]} The apps' names.
     */
    app.get('/create/api/apps', (request, response) => {
        response.send(listDirectories(APPS_DIR));
    });

    /**
     * Lists the apps in src/apps with what each says about itself in its
     * index.html, for choosing one.
     *
     * @endpoint GET /create/api/apps/details
     * @response 200 {object[]} Each app's `name`, `title`, `icon` (a `data:` URL, or ''), and `isDefault`.
     */
    app.get('/create/api/apps/details', (request, response) => {
        const defaultApp = readDefaultApp(SRC_DIR);
        response.send(listDirectories(APPS_DIR).map((name) => {
            const index = path.join(APPS_DIR, name, 'index.html');
            // an app without one is broken, but it's still there to check or delete
            const { title, icon } = fs.existsSync(index) ? describeApp(fs.readFileSync(index, 'utf8'), name) : { title: name, icon: '' };
            return { name, title, icon: readIconUrl(path.join(APPS_DIR, name), icon.slice(name.length + 1)), isDefault: name === defaultApp };
        }));
    });

    /**
     * Whether moonsault create is still copying an app. The build asks this, so it
     * doesn't build a half-copied app.
     *
     * @endpoint GET /create/api/apps/copying/
     * @response 200 {boolean} True while an app is being created or installed.
     */
    app.get('/create/api/apps/copying/', (request, response) => {
        response.send(isCopying());
    });

    /**
     * Checks whether an app's `app.js` is available in the served site folder
     * (`public/` or `src/`), so the preview knows when a background build has finished.
     *
     * @endpoint GET /create/api/:app/ready
     * @path {string} app - Application name.
     * @response 200 {object} `{ ready: boolean }`.
     * @response 400 {object} Invalid application name: `{ message, status }`.
     */
    app.get('/create/api/:app/ready', (request, response) => {
        const appName = normalizeName(request.params.app);
        if (!isValidName(appName)) {
            sendResult(response, 400, invalidNameMessage('application'));
            return;
        }
        response.set('Cache-Control', 'no-store');
        response.json({ ready: fs.existsSync(path.join(siteDir, 'apps', appName, 'app.js')) });
    });

    /**
     * Creates an app from the template, with the demo or as a desktop if asked,
     * and starts its backend service.
     * If it's the only app, it also becomes the default app.
     *
     * @endpoint POST /create/api/apps
     * @body {string} name - The app's name (a letter, then letters and numbers).
     * @body {boolean} [demo] - Add the demo pages, components, and services (only `true` counts).
     * @body {boolean} [desktop] - Make a desktop that opens the site's apps in windows (only `true` counts; wins over `demo`).
     * @response 200 {object} `{ message, status, data }`, where `data` is the app's name.
     * @response 400 {object} The name isn't valid, or the app already exists: `{ message, status }`.
     * @response 500 {object} The files couldn't be written: `{ message, status }`.
     */
    app.post('/create/api/apps', async (request, response) => {
        const name = normalizeName(request.body && request.body.name);

        if (!isValidName(name)) {
            sendResult(response, 400, invalidNameMessage('application'));
            return;
        }

        if (fs.existsSync(path.join(APPS_DIR, name))) {
            sendResult(response, 400, `The ${name} application already exists.`);
            return;
        }

        try {
            // only an explicit true adds the demo or makes a desktop
            await whileCopying(() => createApp(name, { demo: request.body.demo === true && request.body.desktop !== true, desktop: request.body.desktop === true }));

            // if this is the only app, make it the default
            const apps = listDirectories(APPS_DIR);
            console.log('Created Apps:');
            console.log(apps);
            if (apps.length === 1) {
                await setDefaultApp(name);
            }

            await services.start(name);
            sendResult(response, 200, `${name} application created!`, name);
        } catch (err) {
            console.error(err);
            sendResult(response, 500, `An error occurred when creating the ${name} application.`);
        }
    });

    /**
     * Whether an app is a desktop app.
     *
     * @endpoint GET /create/api/:appName/desktop
     * @path {string} appName - The app's name.
     * @response 200 {object} `{ message, status, data }`, where `data` is true for a desktop app.
     * @response 404 {object} There's no such app: `{ message, status }`.
     */
    app.get('/create/api/:appName/desktop', (request, response) => {
        const appName = request.params.appName;
        if (!appExists(appName)) {
            sendResult(response, 404, 'That application does not exist.');
            return;
        }
        sendResult(response, 200, '', isDesktopApp(appName));
    });

    /**
     * Brings a desktop app up to date with create/Desktop, like
     * `node create app NAME --desktop --update`. A copy of the app goes to backups/ first.
     *
     * @endpoint PUT /create/api/:appName/updateDesktop
     * @path {string} appName - The desktop app's name.
     * @response 200 {object} `{ message, status, data }`, where `data` is `{ backup, updated, added, removed, keptDifferent }`.
     * @response 400 {object} The app isn't a desktop app: `{ message, status }`.
     * @response 404 {object} There's no such app: `{ message, status }`.
     * @response 500 {object} The update failed: `{ message, status }`.
     */
    app.put('/create/api/:appName/updateDesktop', async (request, response) => {
        const appName = request.params.appName;
        if (!appExists(appName)) {
            sendResult(response, 404, 'That application does not exist.');
            return;
        }
        if (!isDesktopApp(appName)) {
            sendResult(response, 400, `${appName} isn't a desktop app, so it can't be updated as one.`);
            return;
        }
        try {
            const result = await updateDesktop(appName);
            sendResult(response, 200, describeDesktopUpdate(appName, result), result);
        } catch (err) {
            console.error(err);
            sendResult(response, 500, `An error occurred when updating ${appName}.`);
        }
    });

    /**
     * Deletes an app: stops its backend service, and moves the app, with the
     * data it saved, from src/apps to backups/. If it was the default app, the
     * site has none afterwards.
     *
     * @endpoint DELETE /create/api/:appName
     * @path {string} appName - The app's name.
     * @response 200 {object} `{ message, status, data }`, where `data` is `{ backup, wasDefault }` (`backup` is the folder it's in now).
     * @response 404 {object} There's no such app: `{ message, status }`.
     * @response 500 {object} The app couldn't be moved, so it's still there: `{ message, status }`.
     */
    app.delete('/create/api/:appName', async (request, response) => {
        const { appName } = request.params;
        if (!appExists(appName)) {
            sendResult(response, 404, 'That application does not exist.');
            return;
        }
        const wasRunning = ['running', 'changed'].includes(services.status(appName).state);
        await services.stop(appName);
        try {
            const { backup, wasDefault } = await deleteApp(appName);
            await services.forget(appName);
            const folder = path.relative(process.cwd(), backup).split(path.sep).join('/');
            sendResult(response, 200, [
                `${appName} is deleted. A copy, with its data, is in ${folder}: delete that folder too once you're sure you don't need it.`,
                wasDefault ? 'It was the default app, so the site has none now. Choose another app, and "Set as Default" in its menu.' : '',
            ].filter(Boolean).join('\n'), { backup: folder, wasDefault });
        } catch (err) {
            console.error(err);
            if (wasRunning && appExists(appName)) {
                await services.start(appName);
            }
            sendResult(response, 500, `${appName} couldn't be deleted: ${err.message}`);
        }
    });

    /**
     * What an app's backend service is doing.
     *
     * @endpoint GET /create/api/:appName/service
     * @path {string} appName - The app's name.
     * @response 200 {object} `{ message, status, data }`, where `data` is `{ state, error }`: `none`, `running`, `changed` (running, but its code changed since it started), `stopped`, `failed`, or `waiting` (starts on the first request to it).
     * @response 404 {object} There's no such app: `{ message, status }`.
     */
    app.get('/create/api/:appName/service', (request, response) => {
        const { appName } = request.params;
        if (!appExists(appName)) {
            sendResult(response, 404, 'That application does not exist.');
            return;
        }
        sendResult(response, 200, '', services.status(appName));
    });

    /**
     * Starts an app's backend service with its current code. A running one is stopped first.
     *
     * @endpoint PUT /create/api/:appName/startService
     * @path {string} appName - The app's name.
     * @response 200 {object} `{ message, status, data }`, where `data` is `{ state, error }`.
     * @response 400 {object} The app has no backend service: `{ message, status }`.
     * @response 404 {object} There's no such app: `{ message, status }`.
     * @response 500 {object} The service couldn't start: `{ message, status, data }`.
     */
    app.put('/create/api/:appName/startService', async (request, response) => {
        const { appName } = request.params;
        if (!appExists(appName)) {
            sendResult(response, 404, 'That application does not exist.');
            return;
        }
        const result = await services.start(appName);
        if (result.state === 'none') {
            sendResult(response, 400, `${appName} has no backend service (api/services.js).`);
        } else if (result.state === 'failed') {
            sendResult(response, 500, `${appName}'s backend service couldn't start: ${result.error}. The server's terminal says more.`, result);
        } else {
            sendResult(response, 200, `${appName}'s backend service is running.`, result);
        }
    });

    /**
     * Stops an app's backend service. It stays stopped until it's started, or the server restarts.
     *
     * @endpoint PUT /create/api/:appName/stopService
     * @path {string} appName - The app's name.
     * @response 200 {object} `{ message, status, data }`, where `data` is `{ state, error }`.
     * @response 400 {object} The app has no backend service: `{ message, status }`.
     * @response 404 {object} There's no such app: `{ message, status }`.
     */
    app.put('/create/api/:appName/stopService', async (request, response) => {
        const { appName } = request.params;
        if (!appExists(appName)) {
            sendResult(response, 404, 'That application does not exist.');
            return;
        }
        const result = await services.stop(appName);
        if (result.state === 'none') {
            sendResult(response, 400, `${appName} has no backend service (api/services.js).`);
            return;
        }
        sendResult(response, 200, `${appName}'s backend service is stopped.`, result);
    });

    /**
     * Makes an app the default app, the one at the site root (in src/index.html).
     *
     * @endpoint PUT /create/api/:appName/setDefault
     * @path {string} appName - The app's name.
     * @response 200 {object} `{ message, status }`.
     * @response 404 {object} There's no such app: `{ message, status }`.
     * @response 500 {object} src/index.html couldn't be changed: `{ message, status }`.
     */
    app.put('/create/api/:appName/setDefault', async (request, response) => {
        const appName = request.params.appName;

        if (!appExists(appName)) {
            sendResult(response, 404, 'That application does not exist.');
            return;
        }

        try {
            await setDefaultApp(appName);
            console.log(`${appName} is now the default application!`);
            sendResult(response, 200, `${appName} is now the default application!`);
        } catch (err) {
            console.error(err);
            sendResult(response, 500, 'An error occurred when writing');
        }
    });
};

module.exports = { start };
