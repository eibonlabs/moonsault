const items = require('./services/items');

/**
 * Starts the Inventory app's backend services.
 *
 * @param {object} app - the server's app, for registering routes (see the Backend Services wiki page)
 * @param {string} appName - name of the application
 * @param {object} options
 * @param {string} options.dataDir - the app's data folder (src/apps/Inventory/data), where the inventory is saved
 */
const start = (app, appName, { dataDir }) => {
    items.start(app, appName, { dataDir });
    console.log(`started services for ${appName}`);
};

/**
 * Stops the app's backend services, after they've saved what they were saving.
 *
 * @returns {Promise<*>} Resolves when they're done.
 */
const stop = () => items.stop();

module.exports = { start, stop };
