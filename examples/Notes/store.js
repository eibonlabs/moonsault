/*
 * The notes store: every component imports this module, so they all share it.
 * The notes are kept by the app's backend service (api/services/notes.js),
 * one JSON file each on the server; the store keeps a copy of them so the
 * list and the search can read them at once.
 *
 * It fires a `notes-changed` event on the document whenever the notes change,
 * so any component can listen and update itself. Changes made elsewhere have
 * `external: true`:
 * - in another window of the app in this browser (in a desktop, each choice
 *   of the app opens a new one): they tell each other at once, with a
 *   BroadcastChannel
 * - anywhere else (another browser or computer): the store asks the server
 *   every config.refreshInterval, and when the window comes back into focus.
 */

/**
 * Gives the URL of the app's backend service, or of a path in it.
 *
 * @param {string} [path=''] - The path after the service's URL, e.g. "/revision".
 * @returns {string} The URL.
 */
const url = (path = '') => `${moonsault.currentAppPath}${moonsault.config.apiPath}${path}`;

/**
 * Sends a request to the app's backend service (never from the browser's
 * cache) and gives the response's JSON.
 *
 * @param {string} path - The path after the service's URL.
 * @param {object} [options={}] - Options for fetch, e.g. method and body.
 * @returns {Promise<*>} The response's JSON, or null for a 204 response.
 * Rejects with an error that has the response's status, and for a conflict
 * (409) the saved version of the note in error.note.
 */
const request = async (path, options = {}) => {
    const response = await fetch(url(path), {
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        ...options
    });
    const body = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) {
        const error = new Error(body?.message || `Request failed: ${response.status}`);
        error.status = response.status;
        error.note = body?.note || null; // the saved version, for a conflict (409)
        throw error;
    }
    return body;
};

let notes = [];
let revision = null;
let loaded = false;

/**
 * Fires a `notes-changed` event on the document.
 *
 * @param {object} detail - What changed, e.g. { type: 'added', id }.
 */
const changed = (detail) => {
    document.dispatchEvent(new CustomEvent('notes-changed', { detail }));
};

// the other windows of this app in this browser
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(`moonsault-notes:${location.pathname}`) : null;
/**
 * Tells the app's other windows in this browser that the notes changed, so
 * they refresh their copies.
 */
const tellOtherWindows = () => channel?.postMessage({ revision });

/**
 * Replaces the copy of the notes with the server's, if anything changed
 * there, and fires `notes-changed` with external: true.
 *
 * @returns {Promise<void>}
 */
const refresh = async () => {
    const latest = await request();
    if (latest.revision !== revision) {
        notes = latest.notes;
        revision = latest.revision;
        changed({ type: 'external', external: true });
    }
};

/**
 * Refreshes the notes, only logging a warning if that fails.
 *
 * @returns {Promise<void>}
 */
const refreshQuietly = () => refresh().catch((err) => console.warn('Notes: the notes could not be refreshed.', err.message));

channel?.addEventListener('message', refreshQuietly);
window.addEventListener('focus', refreshQuietly);
let timer = 0;

/**
 * Puts a note in the copy, in place of any older version of it, keeping the
 * newest first.
 *
 * @param {object} note - The note.
 */
const keep = (note) => {
    notes = [note, ...notes.filter((other) => other.id !== note.id)].sort((a, b) => b.updated - a.updated);
};

const notesStore = {
    /**
     * Whether the notes have been loaded from the server.
     *
     * @returns {boolean} True once load has finished.
     */
    get loaded() {
        return loaded;
    },

    /**
     * Loads the notes from the server, starts checking it for changes every
     * config.refreshInterval (while the window is visible), and fires
     * `notes-changed` with { type: 'loaded' }.
     *
     * @returns {Promise<void>}
     */
    load: async () => {
        const latest = await request();
        notes = latest.notes;
        revision = latest.revision;
        loaded = true;
        clearInterval(timer);
        timer = setInterval(async () => {
            if (document.visibilityState !== 'visible') {
                return;
            }
            const latestRevision = await request('/revision').catch(() => null);
            if (latestRevision && latestRevision.revision !== revision) {
                refreshQuietly();
            }
        }, moonsault.config.refreshInterval);
        changed({ type: 'loaded' });
    },

    /**
     * Gives the notes, newest first, that have every word of the search in
     * their title or text (ignoring case).
     *
     * @param {string} [search=''] - The words to look for; empty gives every note.
     * @returns {object[]} The notes.
     */
    list: (search = '') => {
        const words = search.toLowerCase().split(/\s+/).filter(Boolean);
        return notes.filter((note) => words.every((word) => `${note.title}\n${note.body}`.toLowerCase().includes(word)));
    },

    /**
     * Gives a note from the store's copy.
     *
     * @param {string} id - The note's id.
     * @returns {?object} The note, or null if there's none with this id.
     */
    get: (id) => notes.find((note) => note.id === id) || null,

    /**
     * Makes a new, empty note on the server, tells the app's other windows,
     * and fires `notes-changed` with { type: 'added', id }.
     *
     * @returns {Promise<object>} The new note.
     */
    create: async () => {
        const note = await request('', { method: 'POST', body: JSON.stringify({ title: '', body: '' }) });
        keep(note);
        revision = null; // the server's revision moved on; the next check catches up
        tellOtherWindows();
        changed({ type: 'added', id: note.id });
        return note;
    },

    /**
     * Saves changes to a note, tells the app's other windows, and fires
     * `notes-changed` with { type: 'updated', id }. If the note was deleted
     * on the server, it's taken out of the copy and `notes-changed` fires
     * with { type: 'removed', id } instead.
     *
     * @param {string} id - The note's id.
     * @param {{title: string, body: string}} changes - The note's title and text.
     * @param {number} baseUpdated - The note's `updated` time when the editing started.
     * @param {object} [options]
     * @param {boolean} [options.keepalive=false] - Use fetch keepalive when under 60 KiB (for pagehide).
     * @returns {Promise<?object>} The saved note, or null if it was deleted.
     * @throws {Error} With status 409 and the saved version in error.note if the note changed on the server since baseUpdated, or with the status of any other failed request.
     */
    update: async (id, changes, baseUpdated, { keepalive = false } = {}) => {
        try {
            const body = JSON.stringify({ ...changes, baseUpdated });
            const useKeepalive = keepalive && new TextEncoder().encode(body).length <= 60 * 1024;
            const note = await request(`/${encodeURIComponent(id)}`, {
                method: 'PUT',
                body,
                // finishes even if the window is closing (when under browser keepalive limit)
                ...(useKeepalive ? { keepalive: true } : {}),
            });
            keep(note);
            revision = null;
            tellOtherWindows();
            changed({ type: 'updated', id });
            return note;
        } catch (err) {
            if (err.status === 404) {
                notes = notes.filter((note) => note.id !== id);
                changed({ type: 'removed', id });
                return null;
            }
            if (err.status === 409 && err.note) {
                keep(err.note);
            }
            throw err;
        }
    },

    /**
     * Deletes a note (one already deleted on the server counts as done),
     * tells the app's other windows, and fires `notes-changed` with
     * { type: 'removed', id }.
     *
     * @param {string} id - The note's id.
     * @returns {Promise<void>}
     */
    remove: async (id) => {
        await request(`/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch((err) => {
            if (err.status !== 404) {
                throw err;
            }
        });
        notes = notes.filter((note) => note.id !== id);
        revision = null;
        tellOtherWindows();
        changed({ type: 'removed', id });
    }
};

export { notesStore };
