/**
 * Registers the endpoint that sends back the message it was sent.
 *
 * @param {object} app - The server's app, for registering routes (see the Backend Services wiki page).
 * @param {string} appName - The app's name; its routes start with /apps/APP_NAME.
 */
const start = (app, appName) => {
    console.log('attempting to start hello world with params')
    // for the post, we want to take the request, look for a property called
    // new message in the body of the request, and store that in our model, then
    // send the model back to the UI.
    // in reality, we would be probably be storing the data by writing the model
    // to a file, or a DB.

    /**
     * Sends back the message it was sent.
     *
     * @endpoint POST /api/helloWorldWithParams
     * @body {string} [newMessage] - The message to send back, e.g. "Hi there!". Without it, the response has no message.
     * @response 200 {helloWorld} The message that was sent.
     */
    app.post(`/apps/${appName}/api/helloWorldWithParams`, (request, response) => {
        console.log(request.body);

        let model = {
            message: request.body.newMessage
        };
        response.send(model);
    });
};

module.exports = { start };
