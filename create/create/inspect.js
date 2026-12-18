/**
 * @module create/create/inspect
 * @description Runs app previews (`previews.js`) and accessibility tests
 * (`accessibility.js`) on the site origin (`PORT`), reporting results back to
 * moonsault create on `CREATE_PORT` via origin-checked `postMessage`. Keeping
 * app execution on `PORT` ensures no app ever runs same-origin with
 * `/create/api/*`.
 */

import { goThrough } from './previews.js';
import { testApp } from './accessibility.js';

/** Active abort controllers, keyed by request id. */
const active = new Map();

/**
 * Loads the allowed moonsault create origin from the server.
 *
 * @returns {Promise<string>} The create origin URL.
 */
const loadCreateOrigin = async () => {
    const response = await fetch('./config.json', { cache: 'no-store' });
    if (!response.ok) {
        throw new Error('Could not load inspector configuration.');
    }
    const { createOrigin } = await response.json();
    return createOrigin;
};

/**
 * Handles one inspection command sent from moonsault create.
 *
 * @param {object} data - Command payload (`previews`, `accessibility`, or `abort`).
 * @param {string} createOrigin - Verified origin of moonsault create.
 * @returns {Promise<void>}
 */
const handleCommand = async (data, createOrigin) => {
    const post = (message) => window.parent.postMessage(message, createOrigin);
    if (data.type === 'abort') {
        active.get(data.id)?.abort();
        active.delete(data.id);
        return;
    }
    const controller = new AbortController();
    active.set(data.id, controller);
    try {
        if (data.type === 'previews') {
            await goThrough({
                appPath: data.appPath,
                components: data.components,
                pages: data.pages,
                signal: controller.signal,
                onPicture: (part, picture, instead) => {
                    post({ type: 'picture', id: data.id, key: `${part.kind}:${part.name}`, picture, instead });
                },
            });
            post({ type: 'done', id: data.id });
        } else if (data.type === 'accessibility') {
            const result = await testApp(data.appPath, {
                signal: controller.signal,
                onPage: (route, index, total) => {
                    post({ type: 'page', id: data.id, route, index, total });
                },
            });
            post({ type: 'result', id: data.id, result });
        }
    } catch (err) {
        if (!controller.signal.aborted) {
            post({ type: 'error', id: data.id, message: err?.message || String(err) });
        }
    } finally {
        active.delete(data.id);
    }
};

const createOrigin = await loadCreateOrigin();
window.addEventListener('message', (event) => {
    if (event.source !== window.parent || event.origin !== createOrigin || !event.data || typeof event.data !== 'object') {
        return;
    }
    handleCommand(event.data, createOrigin);
});
window.parent.postMessage({ type: 'moonsault:inspect:ready' }, createOrigin);
