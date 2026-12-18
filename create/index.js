/**
 * @module create/index
 * @description moonsault create on the command line (`node create`). With a
 * command (e.g. `node create page Todo Settings`), it runs it with
 * `create/commands.js` and exits; with none, it shows the interactive menu.
 */
(function () {
    // with a command (e.g. `node create page Todo Settings`), run it and exit;
    // see create/commands.js. Without one, show the interactive menu.
    if (process.argv.length > 2) {
        require('./commands.js').run(process.argv.slice(2)).then((code) => {
            process.exitCode = code;
        }, (err) => {
            console.error(err);
            process.exitCode = 1;
        });
        return;
    }

    const fs = require('fs'),
        path = require('path'),
        {
            APPS_DIR,
            normalizeName,
            isValidName,
            invalidNameMessage,
            capitalizeFirstLetter,
            listDirectories,
            createApp: createAppFiles,
            createFromTemplate,
            createPage: createPageFiles,
            tagName,
            partWithSameTag,
            setDefaultApp,
            THEMES_DIR
        } = require('./create/api/services/helpers.js'),
        { formatResult } = require('./create/api/services/check.js'),
        { readThemeList } = require('./create/api/services/check-themes.js'),
        { listInstallable, inspectApp, installApp, trustWarning, describeInstall } = require('./create/api/services/install.js');

    // APP_SOURCES (more folders to install apps from) can be in .env.local
    require('../server/env.js').loadEnv();

    /**
     * Clears the terminal screen and resumes stdin.
     */
    const clear = () => {
        process.stdout.write('\x1Bc');
        process.stdin.resume();
    }

    /**
     * Displays the logo, a thank‑you message, and exits the process.
     */
    const quit = () => {
        displayLogo();
        console.log('Thanks for using moonsault!');
        console.log();
        process.exit();
    }

    /**
     * Prints a message and waits for the user to press Enter before going
     * back to the main menu.
     *
     * @param {string} message - Message to display.
     */
    const showMessageAndContinue = (message) => {
        console.log('');
        console.log(message);
        console.log('');
        console.log('Press enter to continue.');
        waitAndGoToMainMenu();
    }

    /**
     * Prints an error that happened while writing files and returns to the
     * main menu.
     *
     * @param {Error} err - The error.
     */
    const showError = (err) => {
        console.log('');
        console.log('Something went wrong:');
        console.log(err instanceof Error ? err.message : err);
        console.log('');
        console.log('Press enter to continue.');
        waitAndGoToMainMenu();
    }

    /**
     * Orchestrates the creation of a new page within an application.
     * Prompts the user for a page name, copies template files,
     * updates routing, and provides console feedback.
     *
     * @param {string} appName - Name of the application where the page will be created.
     */
    const createPage = (appName) => {
        displayLogo();
        console.log(`Please enter the name of the page you would like to create in the ${appName} application, or press ENTER to cancel: `);
        process.stdin.once('data', (input) => {
            const name = normalizeName(input);
            if (name === '') {
                displayMainMenu();
            } else if (!isValidName(name)) {
                showMessageAndContinue(invalidNameMessage('page'));
            } else if (fs.existsSync(path.join(APPS_DIR, appName, 'pages', capitalizeFirstLetter(name)))) {
                showMessageAndContinue(`The ${name} page already exists!`);
            } else if (partWithSameTag('pages', appName, name)) {
                showMessageAndContinue(`The ${name} page would have the same element name (<${tagName('pages', name)}>) as ${partWithSameTag('pages', appName, name)}.`);
            } else {
                createPageFiles(appName, name)
                    .then(({ route, tag }) => showMessageAndContinue(`Page ${name} (<${tag}>) created! Its route is ${route}.`))
                    .catch(showError);
            }
        });
    }

    /**
     * Creates a new component within the specified application.
     * Prompts the user for a component name, copies template files,
     * and provides console feedback.
     *
     * @param {string} appName - Name of the application where the component will be created.
     */
    const createComponent = (appName) => {
        displayLogo();
        console.log(`Please enter the name of the component you would like to create in the ${appName} application, or press ENTER to cancel: `);
        process.stdin.once('data', (input) => {
            const name = normalizeName(input);
            if (name === '') {
                displayMainMenu();
            } else if (!isValidName(name)) {
                showMessageAndContinue(invalidNameMessage('component'));
            } else if (fs.existsSync(path.join(APPS_DIR, appName, 'components', capitalizeFirstLetter(name)))) {
                showMessageAndContinue(`The ${name} component already exists!`);
            } else if (partWithSameTag('components', appName, name)) {
                showMessageAndContinue(`The ${name} component would have the same element name (<${tagName('components', name)}>) as ${partWithSameTag('components', appName, name)}.`);
            } else {
                createFromTemplate('components', appName, name)
                    .then(() => showMessageAndContinue(`Component ${name} (<${tagName('components', name)}>) created!`))
                    .catch(showError);
            }
        });
    }

    /**
     * Asks whether the newly created application should become the default.
     *
     * @param {string} name - Name of the application.
     */
    const askToSetDefault = (name) => {
        console.log('');
        console.log(`${name} application created!`);
        console.log('');
        console.log(`Would you like to set ${name} as the default application? [y/n]`);
        process.stdin.once('data', (selection) => {
            selection = selection.toString().trim().toLowerCase();

            if (selection === 'y' || selection === 'yes') {
                defaultApp(name);
            } else {
                displayMainMenu();
            }
        });
    }

    /**
     * Initiates the creation of a new application.
     * Prompts the user for an application name, copies the template
     * files to a new directory, and handles duplicate or cancel cases.
     *
     * @returns {void}
     */
    const createApp = () => {
        displayLogo();
        console.log(`Please enter the name of the application you would like to create, or press ENTER to cancel: `);
        process.stdin.once('data', (input) => {
            const name = normalizeName(input);
            if (name === '') {
                displayMainMenu();
            } else if (!isValidName(name)) {
                showMessageAndContinue(invalidNameMessage('application'));
            } else if (fs.existsSync(path.join(APPS_DIR, name))) {
                showMessageAndContinue(`The ${name} application already exists!`);
            } else {
                askForKind(name);
            }
        });
    }

    /**
     * Asks what the new application starts as (a small app, the demo, or a
     * desktop), then creates it.
     *
     * @param {string} name - A valid, unused application name.
     */
    const askForKind = (name) => {
        console.log('');
        console.log('Start with:');
        console.log('  1. a small app');
        console.log('  2. the demo pages, components, and services');
        console.log('  3. a desktop that opens the site\'s apps in windows');
        console.log('Choose 1, 2, or 3 [1]:');
        process.stdin.once('data', (selection) => {
            selection = selection.toString().trim();
            if (selection !== '' && !['1', '2', '3'].includes(selection)) {
                console.log('Please enter 1, 2, or 3 (or press ENTER for 1).');
                askForKind(name);
                return;
            }
            const demo = selection === '2';
            const desktop = selection === '3';
            createAppFiles(name, { demo, desktop })
                .then(() => askToSetDefault(name))
                .catch(showError);
        });
    }

    /**
     * Waits for the user to press Enter and then returns to the main menu.
     * Used after actions that require a pause before showing options again.
     */
    const waitAndGoToMainMenu = () => {
        process.stdin.once('data', () => {
            displayMainMenu();
        });
    }

    /**
     * Sets the specified application as the default for the project.
     * Updates the root index.html file to reference the chosen app and
     * adjusts body class attributes accordingly.
     *
     * @param {string} appName - Name of the application to set as default.
     */
    const defaultApp = (appName) => {
        setDefaultApp(appName)
            .then(() => showMessageAndContinue(`${appName} is now the default application!`))
            .catch(showError);
    }


    /**
     * Handles user selection from a list of applications.
     * Validates the input, invokes the provided callback with the chosen
     * application name if the selection is valid, otherwise falls back to
     * prompting again or returning to the main menu.
     *
     * @param {number} selection - The number typed (NaN if it wasn't a number).
     * @param {string[]} apps - Array of available application names.
     * @param {function} callback - Function to call with the selected app name.
     * @param {string} [prompt] - A custom prompt message.
     */
    const processSelection = (selection, apps, callback, prompt) => {
        if (isNaN(selection) === false) {
            if (selection > 0 && selection <= apps.length) {
                if (typeof callback === 'function') {
                    callback(apps[selection - 1]);
                }
            } else {
                selectApp(callback, prompt);
            }
        } else {
            displayMainMenu();
        }
    };

    /**
     * Prompts the user to select an application from the list of available apps.
     * Displays a numbered menu, captures input, and forwards the chosen
     * application name to the provided callback. If no valid selection is made,
     * it either re‑prompts or returns to the main menu.
     *
     * @param {function} callback - Function invoked with the selected app name.
     * @param {string} [prompt] - A custom message shown above the list.
     */
    const selectApp = (callback, prompt) => {
        displayLogo();
        if (prompt === '' || prompt === undefined) {
            console.log('Please select an application, or press ENTER to cancel: ');
        } else {
            console.log(prompt);
        }

        const apps = listDirectories(APPS_DIR);

        for (let i = 0; i < apps.length; i += 1) {
            console.log(`${i + 1}. ${apps[i]} `);
        }

        process.stdin.once('data', (selection) => {
            selection = parseInt(selection.toString().trim(), 10);
            processSelection(selection, apps, callback, prompt);

        });
    }

    /**
     * Clears the terminal and prints the application logo.
     * This function is called at the start of most user interactions
     * to provide a consistent visual header.
     */
    const displayLogo = () => {
        clear();
        console.log(`
+================================================================================+
| ███╗   ███╗ ██████╗  ██████╗ ███╗   ██╗███████╗ █████╗ ██╗   ██╗██╗  ████████╗ |
| ████╗ ████║██╔═══██╗██╔═══██╗████╗  ██║██╔════╝██╔══██╗██║   ██║██║  ╚══██╔══╝ |
| ██╔████╔██║██║   ██║██║   ██║██╔██╗ ██║███████╗███████║██║   ██║██║     ██║    |
| ██║╚██╔╝██║██║   ██║██║   ██║██║╚██╗██║╚════██║██╔══██║██║   ██║██║     ██║    |
| ██║ ╚═╝ ██║╚██████╔╝╚██████╔╝██║ ╚████║███████║██║  ██║╚██████╔╝███████╗██║    |
| ╚═╝     ╚═╝ ╚═════╝  ╚═════╝ ╚═╝  ╚═══╝╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚═╝    | 
+==================================== CREATE ====================================+
`);
    }

    /**
     * Checks one application, or every application and the site's themes.
     *
     * @param {string} [appName] - Application name, or empty to check all apps and themes.
     */
    const checkApplication = (appName) => {
        displayLogo();
        const args = appName ? ['check', appName] : ['check'];
        require('./commands.js').run(args)
            .then(() => showMessageAndContinue(''))
            .catch(showError);
    }

    /**
     * Lets the user check every application and the site's themes, or one app.
     */
    const chooseWhatToCheck = () => {
        displayLogo();
        const apps = listDirectories(APPS_DIR);
        console.log('Please select what to check, or press ENTER to cancel:');
        console.log('1. All applications and themes');
        apps.forEach((app, i) => console.log(`${i + 2}. ${app}`));
        process.stdin.once('data', (input) => {
            const raw = input.toString().trim();
            if (raw === '') {
                displayMainMenu();
                return;
            }
            const selection = parseInt(raw, 10);
            if (selection === 1) {
                checkApplication();
            } else if (!isNaN(selection) && selection >= 2 && selection <= apps.length + 1) {
                checkApplication(apps[selection - 2]);
            } else {
                chooseWhatToCheck();
            }
        });
    }

    /**
     * Lists the apps that can be installed (the examples, and the ones in the
     * APP_SOURCES folders), and installs the chosen one.
     */
    const chooseAppToInstall = () => {
        displayLogo();
        const { sources, apps } = listInstallable();
        const available = apps.filter((app) => !app.installed);
        console.log('Please select the app to install, or press ENTER to cancel: ');
        available.forEach((app, i) => console.log(`${i + 1}. ${app.name} (${app.source})${app.description ? `: ${app.description}` : ''}`));
        if (available.length === 0) {
            console.log('(They\'re all in src/apps already.)');
        }
        for (const source of sources.filter(({ problem }) => problem)) {
            console.log(`${source.name} (${source.folder}): ${source.problem}`);
        }
        process.stdin.once('data', (input) => {
            const app = available[parseInt(input.toString().trim(), 10) - 1];
            if (app) {
                confirmInstall(app).catch(showError);
            } else {
                displayMainMenu();
            }
        });
    }

    /**
     * Installs an app, after asking whether to trust one from outside moonsault.
     *
     * @param {object} app - The app, from listInstallable.
     * @returns {Promise<void>}
     */
    const confirmInstall = async ({ name, source }) => {
        const info = await inspectApp(name, source);
        const megabytes = info.size / 1024 / 1024;
        const sizeText = megabytes < 0.1 ? `${Math.ceil(info.size / 1024)} KB` : `${megabytes.toFixed(1)} MB`;
        console.log('');
        console.log(`${info.name} (${info.source}): ${info.files} file(s), ${sizeText}. ${info.service ? 'Has a backend service.' : 'No backend service.'}`);
        if (info.csp) {
            console.log(`Content Security Policy needed: ${info.csp}`);
        }
        console.log(formatResult(info.check));
        const install = () => installApp(name, { source, trusted: true })
            .then((details) => {
                console.log('');
                console.log(describeInstall(details));
                askToSetDefault(name);
            })
            .catch(showError);
        const warning = trustWarning(info);
        if (!warning) {
            await install();
            return;
        }
        console.log('');
        console.log(warning);
        console.log('');
        console.log(`Install ${name}? [y/n]`);
        process.stdin.once('data', (input) => {
            if (['y', 'yes'].includes(input.toString().trim().toLowerCase())) {
                install();
            } else {
                displayMainMenu();
            }
        });
    }

    /**
     * Asks for a theme's name and optional base theme, then creates it for the
     * whole site (through the `theme` command).
     */
    const createTheme = () => {
        displayLogo();
        console.log('Please enter the name of the theme you would like to create (e.g. NightOps), or press ENTER to cancel: ');
        process.stdin.once('data', (input) => {
            const name = normalizeName(input);
            if (name === '') {
                displayMainMenu();
            } else if (!isValidName(name)) {
                showMessageAndContinue(invalidNameMessage('theme'));
            } else {
                let themes = [{ name: 'default', label: 'Default' }];
                try {
                    const list = readThemeList(fs.readFileSync(path.join(THEMES_DIR, 'themes.js'), 'utf8'));
                    if (list.themes?.length) {
                        themes = list.themes;
                    }
                } catch {
                    // fall back to default
                }
                console.log('');
                console.log('Start from which theme? (press ENTER for default):');
                themes.forEach((t, i) => console.log(`  ${i + 1}. ${t.name}`));
                process.stdin.once('data', (choice) => {
                    const raw = choice.toString().trim();
                    let base = 'default';
                    if (raw !== '') {
                        const idx = parseInt(raw, 10) - 1;
                        base = themes[idx]?.name || raw;
                    }
                    const args = base && base !== 'default' ? ['theme', name, '--base', base] : ['theme', name];
                    require('./commands.js').run(args)
                        .then(() => showMessageAndContinue(''))
                        .catch(showError);
                });
            }
        });
    }

    /**
     * Brings a desktop app up to date with create/Desktop, keeping its own
     * settings and look (a copy goes to backups/ first).
     *
     * @param {string} appName - The desktop app's name.
     */
    const updateDesktopApp = (appName) => {
        displayLogo();
        require('./commands.js').run(['app', appName, '--desktop', '--update'])
            .then(() => showMessageAndContinue(''))
            .catch(showError);
    }

    /**
     * Displays the main menu of the create tool.
     * Shows options such as creating an application, setting a default,
     * adding components or pages, and quitting. The menu is
     * rendered after clearing the screen and printing the logo.
     */
    const displayMainMenu = () => {
        displayLogo();
        const menu = {
            'label': 'Please choose what you would like to do:',
            'selection': [
                'Create an application.',
                'Install an app (an example, or one from your own folders).',
                'Select the default application.',
                'Create a new component.',
                'Create a new page.',
                'Check an application.',
                'Update a desktop app to the current desktop code.',
                'Create a theme for the whole site.',
                'Quit'
            ]
        };

        console.log(`${menu.label} \n`);
        for (let i = 0; i < menu.selection.length; i += 1) {
            console.log(`${i + 1}. ${menu.selection[i]} `);
        }
        process.stdin.once('data', (selection) => {
            selection = parseInt(selection.toString().trim(), 10);
            switch (selection) {
                case 1:
                    createApp();
                    break;
                case 2:
                    chooseAppToInstall();
                    break;
                case 3:
                    selectApp(defaultApp, "Please select the application that you would like to be the default for moonsault, or press ENTER to cancel: ");
                    break;
                case 4:
                    selectApp(createComponent, "");
                    break;
                case 5:
                    selectApp(createPage, "");
                    break;
                case 6:
                    chooseWhatToCheck();
                    break;
                case 7:
                    selectApp(updateDesktopApp, 'Please select the desktop app to update, or press ENTER to cancel: ');
                    break;
                case 8:
                    createTheme();
                    break;
                case 9:
                    quit();
                    break;
                default:
                    displayMainMenu();
                    break;
            }
        });
    }

    displayMainMenu();
}());