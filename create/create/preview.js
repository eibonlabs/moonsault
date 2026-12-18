/**
 * @module create/create/preview
 * @description Hosts an app inside `#app` on the site origin (`PORT`) for
 * moonsault create's Preview tab, relaying Back, Forward, Reload, and
 * navigation state back to `CREATE_PORT` via origin-checked `postMessage`.
 */

/**
 * Loads the allowed moonsault create origin from the server.
 *
 * @returns {Promise<string>} The create origin URL.
 */
const loadCreateOrigin = async () => {
    const response = await fetch('./config.json', { cache: 'no-store' });
    if (!response.ok) {
        throw new Error('Could not load preview configuration.');
    }
    const { createOrigin } = await response.json();
    return createOrigin;
};

/**
 * Validates that an app address stays on this origin under `/apps/`.
 *
 * @param {string|null} address - Requested app path, e.g. `/apps/Todo/#/about`.
 * @returns {string} Safe path, or an empty string if invalid.
 */
const safeAppPath = (address) => {
    if (!address || !address.startsWith('/apps/') || address.startsWith('//') || address.includes('\\')) {
        return '';
    }
    try {
        const parsed = new URL(address, window.location.origin);
        if (parsed.origin !== window.location.origin || !parsed.pathname.startsWith('/apps/')) {
            return '';
        }
        return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
        return '';
    }
};

/**
 * Returns the inner app frame's Navigation API object when accessible.
 *
 * @param {HTMLIFrameElement} frame - The inner app frame.
 * @returns {object|null}
 */
const frameNavigation = (frame) => {
    try {
        return frame.contentWindow?.navigation ?? null;
    } catch {
        return null;
    }
};

/**
 * Reads the inner app frame's current URL hash when accessible.
 *
 * @param {HTMLIFrameElement} frame - The inner app frame.
 * @returns {string}
 */
const frameHash = (frame) => {
    try {
        return frame.contentWindow?.location?.hash ?? '';
    } catch {
        return '';
    }
};

const createOrigin = await loadCreateOrigin();
const params = new URLSearchParams(window.location.search);
const appPath = safeAppPath(params.get('app'));
const frame = document.querySelector('#app');
frame.title = params.get('title') || 'App preview';

/**
 * Sends the inner frame's navigation state to moonsault create.
 */
const reportState = () => {
    const nav = frameNavigation(frame);
    window.parent.postMessage({
        type: 'moonsault:preview:state',
        canGoBack: Boolean(nav?.canGoBack),
        canGoForward: Boolean(nav?.canGoForward),
        hash: frameHash(frame),
    }, createOrigin);
};

frame.addEventListener('load', () => {
    reportState();
    frameNavigation(frame)?.addEventListener('currententrychange', reportState);
    try {
        frame.contentWindow?.addEventListener('hashchange', reportState);
    } catch {
        // navigated cross-origin
    }
});

window.addEventListener('message', (event) => {
    if (event.source !== window.parent || event.origin !== createOrigin || !event.data || typeof event.data !== 'object') {
        return;
    }
    if (event.data.type !== 'moonsault:preview:command') {
        return;
    }
    const { command } = event.data;
    if (command === 'back' || command === 'forward') {
        const going = frameNavigation(frame)?.[command]();
        going?.committed.catch(() => {});
        going?.finished.catch(() => {});
    } else if (command === 'reload') {
        try {
            frame.contentWindow.location.reload();
        } catch {
            frame.src = appPath;
        }
    }
});

if (appPath) {
    frame.src = appPath;
}
