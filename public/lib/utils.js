/**
 * @module utils
 * @description Small helpers shared by the framework: where an app's folder
 * is, worked out from the address of the moonsault library.
 */

/**
 * Works out the URL of an application's directory from the URL of
 * the moonsault library. The `apps` directory is always next to the `lib`
 * directory, so `https://example.com/site/lib/moonsault.js` and the app `TestApp`
 * give `https://example.com/site/apps/TestApp/`.
 *
 * @param {string} libraryUrl - URL of lib/moonsault.js (`import.meta.url`).
 * @param {string} appName - Name of the application.
 * @returns {string} The application's URL, ending in a forward slash.
 * @throws {TypeError} If `appName` is not a valid application name.
 */
const getAppPath = (libraryUrl, appName) => {
    if (typeof appName !== 'string' || !appName || appName === '.' || appName === '..') {
        throw new TypeError('appName must be a non-empty application name');
    }
    return new URL(`../apps/${encodeURIComponent(appName)}/`, libraryUrl).href;
}

export { getAppPath };
