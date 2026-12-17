/**
 * Starts the app's backend services. Register each route on `app` under
 * `/apps/${appName}/api/`; see the Backend Services page in the wiki.
 * After changing services, restart the app's service in moonsault create
 * (/create), or restart the server.
 *
 * If a service starts something that goes on by itself (a timer, a connection),
 * export a `stop()` that ends it: `module.exports = { start, stop }`.
 *
 * To keep data between restarts, take the third argument,
 * `start(app, appName, { dataDir })`, and save only inside `dataDir`: the
 * app's own data folder (`src/apps/APP_NAME/data/`), which is never served,
 * copied by the build, or committed. Create it when you first save
 * (`fs.mkdirSync(dataDir, { recursive: true })`).
 *
 * @param {object} app - The server's app, for registering routes (see the Backend Services wiki page).
 * @param {string} appName - The app's name; its routes start with /apps/APP_NAME.
 */
const start = (app, appName) => {
    // Register each route with a documentation comment right above it, so it
    // shows in the API explorer at /api/docs/ (see the Documenting Code page
    // in the wiki). For example:
    //
    // /**
    //  * Sends a greeting.
    //  *
    //  * @endpoint GET /api/hello
    //  * @response 200 {object} { message }: the greeting.
    //  */
    // app.get(`/apps/${appName}/api/hello`, (request, response) => {
    //     response.send({ message: 'Hello!' });
    // });
    console.log(`started services for ${appName}`);
};

module.exports = { start };
