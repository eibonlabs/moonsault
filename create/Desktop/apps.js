/*
 * The apps the desktop can open: this site's apps, from apps/apps.json (made
 * by the development server, and written by the build for deployments), and
 * the apps on other servers listed in config.js (remoteApps).
 */

/**
 * Gives the site's apps folder, e.g. https://example.internal/apps/
 *
 * @returns {URL} The folder's URL.
 */
const appsFolder = () => new URL('../', moonsault.currentAppPath);

/**
 * Loads the site's own apps from apps.json, except the desktop and the
 * hidden ones (hiddenApps in config.js).
 *
 * @returns {Promise<object[]>} The apps, in the shape the launcher uses.
 * @throws {Error} When apps.json can't be loaded.
 */
const loadSiteApps = async () => {
    const folder = appsFolder();
    const response = await fetch(new URL('apps.json', folder), { cache: 'no-store' });
    if (!response.ok) {
        throw new Error(`apps.json: ${response.status}`);
    }
    const { apps = [] } = await response.json();
    const hidden = new Set([moonsault.currentApp, ...(moonsault.config.hiddenApps || [])]);
    return apps
        .filter((app) => !hidden.has(app.name))
        .map((app) => ({
            id: app.name,
            name: app.name,
            title: app.title || app.name,
            description: app.description || '',
            icon: app.icon ? new URL(app.icon, folder).href : '',
            url: new URL(app.url, folder).href,
            single: app.instances === 'single',
        }));
};

/**
 * Gives the apps on other servers, from remoteApps in config.js.
 *
 * @returns {object[]} The ones that have a name and a url, in the shape the launcher uses.
 */
const remoteApps = () => (moonsault.config.remoteApps || [])
    .filter((app) => app && app.name && app.url)
    .map((app) => {
        let url;
        try {
            const parsed = new URL(app.url, location.href);
            if (!['http:', 'https:'].includes(parsed.protocol)) {
                console.warn(`Desktop: ignoring remote app "${app.name}" with disallowed protocol "${parsed.protocol}".`);
                return null;
            }
            url = parsed.href;
        } catch {
            console.warn(`Desktop: ignoring remote app "${app.name}" with invalid URL.`);
            return null;
        }
        return {
            id: app.url,
            name: app.name,
            title: app.title || app.name,
            description: app.description || '',
            icon: app.icon || '',
            url,
            sandbox: app.sandbox,
            allow: app.allow,
            single: app.instances === 'single',
        };
    })
    .filter(Boolean);

/**
 * Loads the apps to offer.
 *
 * @returns {Promise<{apps: object[], error: boolean}>} error is true if the
 * site's list couldn't be loaded (the apps from config.js are still there).
 */
const loadApps = async () => {
    try {
        return { apps: [...await loadSiteApps(), ...remoteApps()], error: false };
    } catch (err) {
        console.error('Desktop: the list of apps could not be loaded.', err);
        return { apps: remoteApps(), error: true };
    }
};

export { loadApps };
