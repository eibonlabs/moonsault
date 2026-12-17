const equipment = require('./services/equipment');

/**
 * Starts the app's backend services.
 *
 * @param {object} app - The server's app, for registering routes.
 * @param {string} appName - The app's name; its routes start with /apps/APP_NAME.
 * @param {object} options
 * @param {string} options.dataDir - The app's data folder, where the equipment and its photos are saved.
 */
const start = (app, appName, { dataDir }) => {
    equipment.start(app, appName, { dataDir });
    console.log(`started services for ${appName}`);
};

/**
 * Stops the app's backend services, after they've saved what they were saving.
 *
 * @returns {Promise<*>} Resolves when they're done.
 */
const stop = () => equipment.stop();

module.exports = { start, stop };
