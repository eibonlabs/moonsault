/**
 * @module server/env
 * @description Loads settings for the development tools from `.env.local`
 * and `.env` in the project root, using Node.js's built-in loader.
 *
 * Precedence: variables already set in the shell win, then `.env.local`
 * (your own machine's settings; don't commit it), then `.env` (shared
 * defaults). See `.env.example` for the available settings. Backend services
 * can read their own settings from `process.env` too.
 */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

/**
 * Loads `.env.local`, then `.env`, if they exist. Safe to call more than once.
 *
 * @returns {string[]} The files that were loaded.
 */
const loadEnv = () => {
    const loaded = [];
    // a variable that is already set is never replaced, so the first file wins
    for (const name of ['.env.local', '.env']) {
        const file = path.join(root, name);
        if (fs.existsSync(file)) {
            process.loadEnvFile(file);
            loaded.push(name);
        }
    }
    return loaded;
};

module.exports = { loadEnv };
