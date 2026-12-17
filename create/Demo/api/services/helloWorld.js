/**
 * What the hello world endpoints send back.
 *
 * @typedef {object} helloWorld
 * @property {string} message - The hello world message.
 * @example {"message": "Hello World!"}
 */

/**
 * Registers the hello world endpoint.
 *
 * @param {object} app - The server's app, for registering routes (see the Backend Services wiki page).
 * @param {string} appName - The app's name; its routes start with /apps/APP_NAME.
 */
const start = (app, appName) => {
    console.log('attempting to start hello world')
    // this is a super basic end point. when the client makes a request to this
    // url, the server will response
    // this example just returns a model that the client will convert to JSON,
    // but you could put ANY server side code here!

    /**
     * Sends a hello world message.
     *
     * @endpoint GET /api/helloWorld
     * @response 200 {helloWorld} The message.
     */
    app.get(`/apps/${appName}/api/helloWorld`, (request, response) => {
        let model = {
            message: 'Hello World!'
        };
        response.send(model);
    });
};

module.exports = { start };
