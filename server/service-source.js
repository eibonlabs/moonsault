/**
 * @module server/service-source
 * @description The rule for which files of an app stay on the server: its
 * backend service code (the `.js` files in `apps/<app>/api/`) and its data
 * (everything in `apps/<app>/data/`, where its services keep what they save).
 * Neither may reach the browser: the build doesn't copy them to `public/`, and
 * the development server refuses to serve them. Both use this module, so they
 * always agree.
 */

const path = require('path');

/** File names that are service source code (or its source maps). */
const SOURCE_FILE = /\.(c|m)?js(\.map)?$/i;

/**
 * Normalizes a single path segment for server-only checks: lowercases it,
 * strips Windows NTFS alternate data stream suffixes (`:stream`), and removes
 * trailing dots/spaces that NTFS silently ignores.
 *
 * @param {string} segment
 * @returns {string}
 */
const normalizeSegment = (segment) => segment.toLowerCase().split(':')[0].replace(/[. ]+$/, '');

/**
 * Normalizes slashes, `.`/`..` segments, and trailing slashes in a path so
 * non-canonical forms cannot bypass segment checks.
 *
 * @param {string} filePath
 * @returns {string}
 */
const normalizeCheckPath = (filePath) => path.posix.normalize(String(filePath).replace(/\\+/g, '/')).replace(/\/+$/, '');

/**
 * Whether a file in an app's `api` folder is service code (never served or
 * copied) rather than data.
 *
 * @param {string} fileName - A file name, e.g. `services.js` or `seed.json`.
 * @returns {boolean} True if it is service source code.
 */
const isServiceSourceFile = (fileName) => SOURCE_FILE.test(fileName);

/**
 * Returns true for requests for JavaScript files inside an app's `api`
 * directory (`apps/<app>/api/`).
 * The path is decoded and lower-cased first, the same way the static file
 * server sees it, so encoded characters (`services%2Ejs`) or different
 * casing can't get around the check. JSON, XML, and CSV files in api
 * directories are not service source.
 *
 * @param {string} requestPath - The request path (without the query string).
 * @returns {boolean}
 */
const isServiceSourceRequest = (requestPath) => {
    let decoded;
    try {
        decoded = decodeURIComponent(requestPath);
    } catch {
        // the static file server rejects badly encoded paths too
        return true;
    }
    return isServiceSourcePath(decoded);
};

/**
 * Returns true for JavaScript files inside an app's `api` directory
 * (`apps/<app>/api/`), for a file path relative to `src/` or `public/` (not
 * URL-encoded). Used by the build.
 *
 * @param {string} filePath - e.g. `apps/Todo/api/services.js`.
 * @returns {boolean}
 */
const isServiceSourcePath = (filePath) => {
    const segments = normalizeCheckPath(filePath).split('/').map(normalizeSegment);
    // services live in apps/<app>/api/ (a component named "Api" is not a service)
    const inServiceDirectory = segments.some((segment, i) => segment === 'api' && segments[i - 2] === 'apps');
    return inServiceDirectory && isServiceSourceFile(segments[segments.length - 1]);
};

/** The folder, in each app, where its backend services keep their data. */
const DATA_FOLDER = 'data';

/**
 * Returns true for anything inside an app's data folder (`apps/<app>/data/`),
 * for a path relative to `src/` or `public/`, or a request path (not
 * URL-encoded). A component or page named `Data` is not the data folder.
 *
 * @param {string} filePath - e.g. `apps/Notes/data/1a2b.json`.
 * @returns {boolean}
 */
const isAppDataPath = (filePath) => {
    const segments = normalizeCheckPath(filePath).split('/').map(normalizeSegment);
    return segments.some((segment, i) => segment === DATA_FOLDER && segments[i - 2] === 'apps');
};

/**
 * Returns true for files that stay on the server: service code and app data.
 * Used by the build, which doesn't copy them.
 *
 * @param {string} filePath - A path relative to `src/` or `public/`.
 * @returns {boolean}
 */
const isServerOnlyPath = (filePath) => isServiceSourcePath(filePath) || isAppDataPath(filePath);

/**
 * Returns true for requests the server refuses: service code and app data.
 * The path is decoded and lower-cased first, so encoded characters or
 * different casing can't get around the check; badly encoded paths are
 * refused too.
 *
 * @param {string} requestPath - The request path (without the query string).
 * @returns {boolean}
 */
const isServerOnlyRequest = (requestPath) => {
    let decoded;
    try {
        decoded = decodeURIComponent(requestPath);
    } catch {
        return true;
    }
    return isServerOnlyPath(decoded);
};

module.exports = {
    DATA_FOLDER, isServiceSourceFile, isServiceSourceRequest, isServiceSourcePath,
    isAppDataPath, isServerOnlyPath, isServerOnlyRequest,
};
