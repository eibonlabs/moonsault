/**
 * @module create/create/api/services/pages
 * @description moonsault create's routes for pages: list an app's pages and create one (adding its route to routes.js).
 */

const fs = require('fs');
const path = require('path');
const {
    APPS_DIR,
    normalizeName,
    isValidName,
    invalidNameMessage,
    capitalizeFirstLetter,
    appExists,
    createPage,
    tagName,
    partWithSameTag,
    RoutesFileError,
    sendResult
} = require('./helpers');
const { listParts } = require('./check');

/**
 * Starts the pages service by registering its routes on the server's
 * application instance.
 *
 * @param {object} app - The server's app (server/http-app.js).
 */
const start = (app) => {
    console.log('attempting to start pages service');

    /**
     * Lists an app's pages.
     *
     * @endpoint GET /create/api/:appName/pages/
     * @path {string} appName - The app's name.
     * @response 200 {object[]} The pages: `{ name, tag, module, route }`, the folder's name, its element, its index.js, and the route that shows it, or null.
     * @response 404 {object[]} There's no such app: an empty list.
     */
    app.get('/create/api/:appName/pages/', (request, response) => {
        const appName = request.params.appName;

        if (!appExists(appName)) {
            response.status(404).send([]);
            return;
        }

        response.send(listParts(path.join(APPS_DIR, appName), 'pages'));
    });

    /**
     * Creates a page in an app from the template and adds its route to routes.js.
     *
     * @endpoint POST /create/api/:appName/pages
     * @path {string} appName - The app's name.
     * @body {string} name - The page's name (a letter, then letters and numbers).
     * @response 200 {object} `{ message, status, data }`, where `data` is `{ route, tag }`.
     * @response 400 {object} The name isn't valid, the page already exists, or routes.js can't be updated (the message says how to add the page by hand): `{ message, status }`.
     * @response 404 {object} There's no such app: `{ message, status }`.
     * @response 500 {object} The files couldn't be written: `{ message, status }`.
     */
    app.post('/create/api/:appName/pages', async (request, response) => {
        const appName = request.params.appName;
        const name = normalizeName(request.body && request.body.name);

        if (!appExists(appName)) {
            sendResult(response, 404, 'That application does not exist.');
            return;
        }

        if (!isValidName(name)) {
            sendResult(response, 400, invalidNameMessage('page'));
            return;
        }

        if (fs.existsSync(path.join(APPS_DIR, appName, 'pages', capitalizeFirstLetter(name)))) {
            sendResult(response, 400, `The ${name} page already exists.`);
            return;
        }
        const sameTag = partWithSameTag('pages', appName, name);
        if (sameTag) {
            sendResult(response, 400, `The ${sameTag} page already uses <${tagName('pages', name)}>.`);
            return;
        }

        try {
            const { route, tag } = await createPage(appName, name);
            sendResult(response, 200, `The ${name} page (<${tag}>) was successfully created! Its route is ${route}.`, { route, tag });
        } catch (err) {
            if (err instanceof RoutesFileError) {
                sendResult(response, 400, err.message);
                return;
            }
            console.error(err);
            sendResult(response, 500, 'An error occurred when writing the file.');
        }
    });
};

module.exports = { start };
