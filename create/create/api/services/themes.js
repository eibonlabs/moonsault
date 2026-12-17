/**
 * @module create/create/api/services/themes
 * @description moonsault create's routes for the site's themes: list them
 * with the theme check's result, and create one.
 */

const fs = require('fs');
const path = require('path');
const { SRC_DIR, THEMES_DIR, normalizeName, isValidName, invalidNameMessage, createTheme, updateTheme, readThemeValues, checkThemeValues, BUILT_IN_THEMES, ThemesFileError, sendResult } = require('./helpers');
const { checkThemes, readThemeList } = require('./check-themes');

/**
 * Starts the themes service by registering its routes on the server's
 * application instance.
 *
 * @param {object} app - The server's app (server/http-app.js).
 */
const start = (app) => {
    /**
     * Lists the site's themes, and checks them (the same check as
     * `node create check`).
     *
     * @endpoint GET /create/api/themes
     * @response 200 {object} `{ themes, defaultTheme, check }`: the themes from themes.js (`{ name, label }`), the site's default theme, and the check's result (`{ problems, errors, warnings }`).
     * @response 500 {object} themes.js couldn't be read: `{ message }`.
     */
    app.get('/create/api/themes', (request, response) => {
        try {
            const { themes, defaultTheme } = readThemeList(fs.readFileSync(path.join(THEMES_DIR, 'themes.js'), 'utf8'));
            const listed = (themes || []).map((theme) => ({ ...theme, editable: !BUILT_IN_THEMES.has(theme.name) }));
            response.send({ themes: listed, defaultTheme, check: checkThemes(SRC_DIR) });
        } catch (err) {
            response.status(500).send({ message: `The themes couldn't be read: ${err.message}` });
        }
    });

    /**
     * Checks unsaved theme property values for contrast problems in light and
     * dark mode without writing any files.
     *
     * @endpoint POST /create/api/themes/check
     * @body {object} [shared] - Mode-independent `--m-*` properties.
     * @body {object} [light] - Light mode `--m-*` properties.
     * @body {object} [dark] - Dark mode `--m-*` properties.
     * @response 200 {object} `{ warnings }`: contrast warning messages.
     */
    app.post('/create/api/themes/check', (request, response) => {
        try {
            const warnings = checkThemeValues(request.body || {});
            response.send({ warnings });
        } catch (err) {
            response.status(400).send({ message: err.message });
        }
    });

    /**
     * Reads one theme's effective property values (`shared`, `light`, `dark`)
     * and the Default theme's values, for the theme editor.
     *
     * @endpoint GET /create/api/themes/:name
     * @path {string} name - Kebab-case theme name (e.g. `default`, `slate`).
     * @response 200 {object} `{ name, label, editable, shared, light, dark, defaults }`.
     * @response 404 {object} The theme doesn't exist: `{ message }`.
     */
    app.get('/create/api/themes/:name', (request, response) => {
        const themeName = request.params.name;
        try {
            const { themes } = readThemeList(fs.readFileSync(path.join(THEMES_DIR, 'themes.js'), 'utf8'));
            const entry = (themes || []).find((item) => item.name === themeName);
            const { shared, light, dark, defaults } = readThemeValues(themeName);
            const label = entry ? entry.label : themeName;
            response.send({
                name: themeName,
                label,
                editable: !BUILT_IN_THEMES.has(themeName),
                shared: Object.fromEntries(shared),
                light: Object.fromEntries(light),
                dark: Object.fromEntries(dark),
                defaults: {
                    shared: Object.fromEntries(defaults.shared),
                    light: Object.fromEntries(defaults.light),
                    dark: Object.fromEntries(defaults.dark),
                },
            });
        } catch (err) {
            response.status(/exist|valid/.test(err.message) ? 404 : 500).send({ message: err.message });
        }
    });

    /**
     * Creates a theme for the whole site, starting from the Default theme
     * (or another existing theme in `base`), optionally with edited `values`,
     * and adds it to the theme switch.
     *
     * @endpoint POST /create/api/themes
     * @body {string} name - The theme's name (a letter, then letters and numbers; `NightOps` makes `night-ops`).
     * @body {string} [base] - Existing theme name to start from (`default` by default).
     * @body {object} [values] - Optional `{ shared, light, dark }` property maps.
     * @response 200 {object} `{ message, status, data }`, where `data` is `{ name, file, check }`.
     * @response 400 {object} The name isn't valid, the base theme is missing, or the theme exists: `{ message, status }`.
     * @response 500 {object} The files couldn't be written: `{ message, status }`.
     */
    app.post('/create/api/themes', async (request, response) => {
        const name = normalizeName(request.body && request.body.name);
        if (!isValidName(name)) {
            sendResult(response, 400, invalidNameMessage('theme'));
            return;
        }
        const base = request.body && typeof request.body.base === 'string' ? request.body.base : 'default';
        const values = request.body && request.body.values && typeof request.body.values === 'object' ? request.body.values : undefined;
        try {
            const result = await createTheme(name, { base, values });
            const file = path.relative(path.dirname(SRC_DIR), result.file).split(path.sep).join('/');
            sendResult(response, 200, `The ${result.name} theme was created in ${file}, starting from the ${base} theme. It's in the theme switch already.`, { name: result.name, file, check: checkThemes(SRC_DIR) });
        } catch (err) {
            if (err instanceof ThemesFileError) {
                sendResult(response, 500, err.message);
            } else if (/already|exist|valid/.test(err.message)) {
                sendResult(response, 400, err.message);
            } else {
                console.error(err);
                sendResult(response, 500, 'An error occurred when writing the theme.');
            }
        }
    });

    /**
     * Updates a user-created theme's CSS file with new property values.
     * Built-in themes (`default`, `slate`, `forest`, `night-ops`) cannot be
     * overwritten.
     *
     * @endpoint PUT /create/api/themes/:name
     * @path {string} name - Kebab-case theme name.
     * @body {object} [shared] - Mode-independent `--m-*` properties.
     * @body {object} [light] - Light mode `--m-*` properties.
     * @body {object} [dark] - Dark mode `--m-*` properties.
     * @response 200 {object} `{ message, status, data }`, where `data` is `{ name, file, check }`.
     * @response 403 {object} Built-in themes cannot be overwritten: `{ message, status }`.
     * @response 404 {object} The theme doesn't exist: `{ message, status }`.
     */
    app.put('/create/api/themes/:name', async (request, response) => {
        const themeName = request.params.name;
        try {
            const result = await updateTheme(themeName, request.body || {});
            const file = path.relative(path.dirname(SRC_DIR), result.file).split(path.sep).join('/');
            sendResult(response, 200, `Saved ${result.name} to ${file}.`, { name: result.name, file, check: checkThemes(SRC_DIR) });
        } catch (err) {
            if (/built in/.test(err.message)) {
                sendResult(response, 403, err.message);
            } else if (/exist/.test(err.message)) {
                sendResult(response, 404, err.message);
            } else if (/valid/.test(err.message)) {
                sendResult(response, 400, err.message);
            } else {
                console.error(err);
                sendResult(response, 500, 'An error occurred when saving the theme.');
            }
        }
    });
};

module.exports = { start };
