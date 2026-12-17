const helloWorld = require('./services/helloWorld');
const helloWorldWithParams = require('./services/helloWorldWithParams');
const getContent = require('./services/getContent');
const todos = require('./services/todos');

/**
 * Starts the app's backend services: each one registers its routes.
 *
 * @param {object} app - The server's app, for registering routes (see the Backend Services wiki page).
 * @param {string} appName - The app's name; its routes start with /apps/APP_NAME.
 */
const start = (app, appName) => {
    helloWorld.start(app, appName);
    helloWorldWithParams.start(app, appName);
    getContent.start(app, appName);
    todos.start(app, appName);
    console.log(`started services for ${appName}`);
};

module.exports = { start }
