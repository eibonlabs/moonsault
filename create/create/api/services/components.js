/**
 * @module create/create/api/services/components
 * @description moonsault create's routes for components: list an app's components and create one.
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
    createFromTemplate,
    tagName,
    partWithSameTag,
    sendResult
} = require('./helpers');
const { listParts } = require('./check');

/**
 * Starts the components service by registering its routes on the server's
 * application instance.
 *
 * @param {object} app - The server's app (server/http-app.js).
 */
const start = (app) => {
    console.log('attempting to start components service');

    /**
     * Lists an app's components.
     *
     * @endpoint GET /create/api/:appName/components/
     * @path {string} appName - The app's name.
     * @response 200 {object[]} The components: `{ name, tag, module, route }`, the folder's name, its element, its index.js, and null (only pages have a route).
     * @response 404 {object[]} There's no such app: an empty list.
     */
    app.get('/create/api/:appName/components/', (request, response) => {
        const appName = request.params.appName;

        if (!appExists(appName)) {
            response.status(404).send([]);
            return;
        }

        response.send(listParts(path.join(APPS_DIR, appName), 'components'));
    });

    /**
     * Creates a component in an app from the template.
     *
     * @endpoint POST /create/api/:appName/components
     * @path {string} appName - The app's name.
     * @body {string} name - The component's name (a letter, then letters and numbers).
     * @response 200 {object} `{ message, status, data }`, where `data` is `{ tag }`, the custom element name.
     * @response 400 {object} The name isn't valid, or the component already exists: `{ message, status }`.
     * @response 404 {object} There's no such app: `{ message, status }`.
     * @response 500 {object} The files couldn't be written: `{ message, status }`.
     */
    app.post('/create/api/:appName/components', async (request, response) => {
        const appName = request.params.appName;
        const name = normalizeName(request.body && request.body.name);

        if (!appExists(appName)) {
            sendResult(response, 404, 'That application does not exist.');
            return;
        }

        if (!isValidName(name)) {
            sendResult(response, 400, invalidNameMessage('component'));
            return;
        }

        if (fs.existsSync(path.join(APPS_DIR, appName, 'components', capitalizeFirstLetter(name)))) {
            sendResult(response, 400, `The ${name} component already exists.`);
            return;
        }
        const sameTag = partWithSameTag('components', appName, name);
        if (sameTag) {
            sendResult(response, 400, `The ${sameTag} component already uses <${tagName('components', name)}>.`);
            return;
        }

        try {
            await createFromTemplate('components', appName, name);
            const tag = tagName('components', name);
            sendResult(response, 200, `The ${name} component (<${tag}>) was successfully created!`, { tag });
        } catch (err) {
            console.error(err);
            sendResult(response, 500, 'An error occurred when writing the file.');
        }
    });
};

module.exports = { start };
