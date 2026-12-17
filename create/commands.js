/**
 * @module create/commands
 * @description moonsault create's commands, for scripts and AI assistants:
 *
 *     node create help
 *     node create list [APP]
 *     node create app NAME [--default] [--demo | --desktop [--update]]
 *     node create install [APP [SOURCE]] [--default] [--trust]
 *     node create component APP NAME
 *     node create page APP NAME
 *     node create default APP
 *     node create theme NAME [--base THEME]
 *     node create check [APP]
 *
 * Each command prints what it did and exits with code 0, or prints why it
 * couldn't and exits with 1. Running `node create` with no command opens the
 * interactive menu instead.
 */

const fs = require('fs');
const path = require('path');
const helpers = require('./create/api/services/helpers.js');
const { checkApp, formatResult, readLibraries } = require('./create/api/services/check.js');
const { InstallError, listInstallable, installApp, describeInstall } = require('./create/api/services/install.js');
const { loadEnv } = require('../server/env.js');
const { checkThemes } = require('./create/api/services/check-themes.js');

const { APPS_DIR, normalizeName, isValidName, invalidNameMessage, capitalizeFirstLetter, listDirectories, appExists, tagName } = helpers;

/** The commands, with their arguments and a description (shown by `help`). */
const COMMANDS = {
    help: { usage: 'help', description: 'Show this help.' },
    list: { usage: 'list [APP]', description: 'List the apps, or an app\'s components, pages, and routes.' },
    app: { usage: 'app NAME [--default] [--demo | --desktop [--update]]', description: 'Create an app from the template. --default also makes it the default app; --demo adds the example pages, components, and services; --desktop makes a desktop that opens the site\'s apps in windows. --desktop --update brings an existing desktop app up to date, keeping its config.js, localization.js, index.html, and app.css (a copy goes to backups/ first).' },
    install: { usage: 'install [APP [SOURCE]] [--default] [--trust]', description: 'Copy a finished app into src/apps: one of the examples, or one from a folder listed in APP_SOURCES (see .env.example). With no APP, list the ones there are. --trust agrees to install an app from outside moonsault; --default also makes it the default app.' },
    component: { usage: 'component APP NAME', description: 'Create a component (NAME TodoList makes <c-todo-list>).' },
    page: { usage: 'page APP NAME', description: 'Create a page and add its route (NAME ShoppingCart makes <p-shopping-cart> at #/shopping-cart).' },
    default: { usage: 'default APP', description: 'Make an app the default app (the one at the site root).' },
    theme: { usage: 'theme NAME [--base THEME]', description: 'Create a theme for the whole site (NAME NightOps makes src/assets/themes/night-ops.css, starting from Default or --base THEME, and adds it to the theme switch).' },
    check: { usage: 'check [APP]', description: 'Check that an app follows the moonsault rules; with no APP, every app and the site\'s themes.' },
};

/** Thrown for problems the user can fix; the message is shown as it is. */
class CommandError extends Error {}

/**
 * Checks a name given on the command line.
 *
 * @param {string} value - The name as given.
 * @param {string} kind - What it names, for the message, e.g. `component`.
 * @returns {string} The name, tidied by normalizeName.
 * @throws {CommandError} If there's no name or it isn't valid.
 */
const requireName = (value, kind) => {
    const name = normalizeName(value);
    if (!isValidName(name)) {
        throw new CommandError(name === '' ? `Give the ${kind}'s name.` : invalidNameMessage(kind));
    }
    return name;
};

/**
 * Checks that an app with the name given on the command line exists.
 *
 * @param {string} value - The app's name as given.
 * @returns {string} The app's name.
 * @throws {CommandError} If the name isn't valid or there's no such app (the message lists the apps).
 */
const requireApp = (value) => {
    const name = requireName(value, 'application');
    if (!appExists(name)) {
        const apps = listDirectories(APPS_DIR);
        throw new CommandError(`There's no app named ${name}. Apps: ${apps.length ? apps.join(', ') : '(none yet; create one with `node create app NAME`)'}.`);
    }
    return name;
};

/**
 * Gives the help text: how to use the tool and every command.
 *
 * @returns {string} The help text.
 */
const help = () => [
    'moonsault create',
    '',
    'Usage: node create COMMAND [ARGUMENTS]   (or just `node create` for the menu)',
    '',
    ...Object.values(COMMANDS).map(({ usage, description }) => `  ${usage.padEnd(31)} ${description}`),
    '',
    'Names start with a letter and contain only letters and numbers, e.g. TodoList.',
].join('\n');

/**
 * Lists the apps that can be installed, for the terminal.
 *
 * @param {object} installable - From listInstallable.
 * @returns {string} The apps, under the source they're in.
 */
const formatInstallable = ({ sources, apps }) => [
    ...sources.flatMap((source) => [
        `${source.name}${source.outside ? ` (${source.folder})` : ''}`,
        ...apps.filter((app) => app.source === source.name)
            .map((app) => `  ${app.name.padEnd(20)} ${app.installed ? '[already in src/apps] ' : ''}${app.description || app.title}`),
        ...(source.problem ? [`  ${source.problem}`] : []),
    ]),
    '',
    'Install one with `node create install APP`.',
].join('\n');

/**
 * Runs a command.
 *
 * @param {string[]} args - The command and its arguments.
 * @param {Function} [log] - Where output goes (console.log by default).
 * @returns {Promise<number>} The exit code.
 * @throws {Error} Errors other than ones the user can fix (which are printed,
 * with exit code 1).
 */
const run = async (args, log = console.log) => {
    const [command, ...rest] = args;
    const flags = rest.filter((arg) => arg.startsWith('--'));
    const values = rest.filter((arg) => !arg.startsWith('--'));
    try {
        switch (command) {
            case 'help':
            case '--help':
            case '-h':
                log(help());
                return 0;

            case 'list': {
                if (values[0]) {
                    const app = requireApp(values[0]);
                    const appDir = path.join(APPS_DIR, app);
                    const components = listDirectories(path.join(appDir, 'components')).filter((d) => d !== '_TEMPLATE_');
                    const pages = listDirectories(path.join(appDir, 'pages')).filter((d) => d !== '_TEMPLATE_');
                    const routes = fs.readFileSync(path.join(appDir, 'routes.js'), 'utf8');
                    log(`${app}`);
                    log(`  components: ${components.map((c) => `${c} <${tagName('components', c)}>`).join(', ') || '(none)'}`);
                    log(`  pages:      ${pages.map((p) => `${p} <${tagName('pages', p)}>`).join(', ') || '(none)'}`);
                    log(`  routes:     ${[...routes.matchAll(/(['"])(#\/[^'"]*)\1\s*:/g)].map((m) => m[2]).join(', ') || '(none)'}`);
                    const { libraries } = readLibraries(appDir);
                    const listed = Object.entries(libraries).map(([name, details]) => `${name} ${details?.version || '?'} (${details?.license || 'license?'})`);
                    log(`  libraries:  ${listed.join(', ') || '(none)'}`);
                } else {
                    const apps = listDirectories(APPS_DIR);
                    log(apps.length ? apps.join('\n') : 'No apps yet. Create one with `node create app NAME`.');
                }
                return 0;
            }

            case 'app': {
                const unknown = flags.filter((flag) => !['--default', '--demo', '--desktop', '--update'].includes(flag));
                if (unknown.length > 0) {
                    throw new CommandError(`Unknown option ${unknown.join(', ')}. \`app\` takes --default, and --demo or --desktop (with --update to update a desktop).`);
                }
                if (flags.includes('--demo') && flags.includes('--desktop')) {
                    throw new CommandError('Choose --demo or --desktop, not both.');
                }
                if (flags.includes('--update') && !flags.includes('--desktop')) {
                    throw new CommandError('--update updates a desktop app: node create app NAME --desktop --update');
                }
                const name = requireName(values[0], 'application');
                if (flags.includes('--update')) {
                    if (!appExists(name)) {
                        throw new CommandError(`The ${name} application doesn't exist. To create it, leave out --update.`);
                    }
                    if (!helpers.isDesktopApp(name)) {
                        throw new CommandError(`${name} isn't a desktop app, so it can't be updated as one.`);
                    }
                    const result = await helpers.updateDesktop(name);
                    log(helpers.describeDesktopUpdate(name, result));
                    if (flags.includes('--default')) {
                        await helpers.setDefaultApp(name);
                        log(`${name} is now the default app.`);
                    }
                    return 0;
                }
                if (appExists(name)) {
                    throw new CommandError(`The ${name} application already exists.`);
                }
                const demo = flags.includes('--demo');
                const desktop = flags.includes('--desktop');
                await helpers.createApp(name, { demo, desktop });
                const kind = demo ? ', with the demo pages, components, and services' : desktop ? ', a desktop that opens the site\'s apps in windows' : '';
                log(`Created the ${name} app in src/apps/${name}${kind}.`);
                if (flags.includes('--default')) {
                    await helpers.setDefaultApp(name);
                    log(`${name} is now the default app.`);
                }
                return 0;
            }

            case 'install': {
                loadEnv(); // APP_SOURCES can be in .env.local
                const unknown = flags.filter((flag) => !['--default', '--trust'].includes(flag));
                if (unknown.length > 0) {
                    throw new CommandError(`Unknown option ${unknown.join(', ')}. \`install\` takes --default and --trust.`);
                }
                if (values.length === 0) {
                    log(formatInstallable(listInstallable()));
                    return 0;
                }
                const name = requireName(values[0], 'application');
                const trusted = flags.includes('--trust');
                const details = await installApp(name, { source: values[1], trusted }).catch((err) => {
                    // the one thing to add when the only problem is that it's from outside
                    throw err instanceof InstallError && err.needsTrust ? new CommandError(`${err.message}\nTo install it, add --trust.`) : err;
                });
                log(describeInstall(details));
                log(formatResult(details.check));
                if (details.outside) {
                    log(`Its text in localization.js wasn't checked yet: run \`node create check ${name}\`.`);
                }
                if (flags.includes('--default')) {
                    await helpers.setDefaultApp(name);
                    log(`${name} is now the default app.`);
                }
                return 0;
            }

            case 'component':
            case 'page': {
                const app = requireApp(values[0]);
                const name = requireName(values[1], command);
                const type = command === 'page' ? 'pages' : 'components';
                if (fs.existsSync(path.join(APPS_DIR, app, type, capitalizeFirstLetter(name)))) {
                    throw new CommandError(`The ${name} ${command} already exists in ${app}.`);
                }
                const sameTag = helpers.partWithSameTag(type, app, name);
                if (sameTag) {
                    throw new CommandError(`The ${sameTag} ${command} in ${app} already uses <${tagName(type, name)}>.`);
                }
                if (command === 'page') {
                    const { route, tag } = await helpers.createPage(app, name);
                    log(`Created the ${name} page <${tag}> in src/apps/${app}/pages/${capitalizeFirstLetter(name)}, at the route ${route}.`);
                } else {
                    await helpers.createFromTemplate('components', app, name);
                    log(`Created the ${name} component <${tagName('components', name)}> in src/apps/${app}/components/${capitalizeFirstLetter(name)}.`);
                    log(`Use it by importing '../../components/${capitalizeFirstLetter(name)}/index.js' in a page's html.js and adding <${tagName('components', name)}></${tagName('components', name)}>.`);
                }
                return 0;
            }

            case 'default': {
                const app = requireApp(values[0]);
                await helpers.setDefaultApp(app);
                log(`${app} is now the default app.`);
                return 0;
            }

            case 'theme': {
                let base = 'default';
                const themeArgs = [];
                for (let i = 0; i < rest.length; i += 1) {
                    const arg = rest[i];
                    if (arg === '--base') {
                        if (!rest[i + 1] || rest[i + 1].startsWith('--')) {
                            throw new CommandError('Give the base theme name after --base (e.g. --base slate).');
                        }
                        base = rest[i + 1];
                        i += 1;
                    } else if (arg.startsWith('--base=')) {
                        base = arg.slice('--base='.length) || 'default';
                    } else if (arg.startsWith('--')) {
                        throw new CommandError(`Unknown option ${arg}. \`theme\` takes --base THEME.`);
                    } else {
                        themeArgs.push(arg);
                    }
                }
                const name = requireName(themeArgs[0], 'theme');
                const { name: theme, file } = await helpers.createTheme(name, { base }).catch((err) => {
                    throw err instanceof helpers.ThemesFileError ? err : new CommandError(err.message);
                });
                log(`Created the ${theme} theme in ${path.relative(process.cwd(), file)}, starting from the ${base} theme, and added it to the theme switch.`);
                log('Change its colours for light and dark mode, delete the ones you keep, and check it with `node create check`.');
                return 0;
            }

            case 'check': {
                const apps = values[0] ? [requireApp(values[0])] : listDirectories(APPS_DIR);
                let errors = 0;
                if (!values[0]) {
                    // checking everything includes the site's themes
                    const themes = checkThemes(helpers.SRC_DIR);
                    errors += themes.errors;
                    log(formatResult(themes));
                    if (apps.length === 0) {
                        log('No apps to check yet. Create one with `node create app NAME`.');
                    }
                }
                for (const app of apps) {
                    const result = await checkApp(path.join(APPS_DIR, app));
                    errors += result.errors;
                    log(formatResult(result));
                }
                return errors === 0 ? 0 : 1;
            }

            default:
                log(`${command ? `Unknown command "${command}".\n\n` : ''}${help()}`);
                return 1;
        }
    } catch (err) {
        if (err instanceof CommandError || err instanceof InstallError || err instanceof helpers.RoutesFileError || err instanceof helpers.ThemesFileError) {
            log(err.message);
            return 1;
        }
        throw err;
    }
};

module.exports = { run, COMMANDS };
