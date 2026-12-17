/*
 * The inventory store: every component imports this module, so they all share
 * it. It talks to the app's backend service (api/services/items.js), and fires
 * an `inventory-changed` event on the document whenever the data changes, so
 * any component can listen and update itself.
 */

/**
 * Gives the URL of the app's backend service, or of a path in it.
 *
 * @param {string} [path=''] - The path after the service's URL, e.g. "/3".
 * @returns {string} The URL.
 */
const url = (path = '') => `${moonsault.currentAppPath}${moonsault.config.apiPath}${path}`;

/**
 * Sends a request to the app's backend service and gives the response's JSON.
 *
 * @param {string} path - The path after the service's URL.
 * @param {object} [options={}] - Options for fetch, e.g. method and body.
 * @returns {Promise<*>} The response's JSON, or null for a 204 response.
 * Rejects with an error that has the response's status (with the validation problems, if any, in problems) if
 * the request fails.
 */
const request = async (path, options = {}) => {
    const response = await fetch(url(path), {
        headers: { 'Content-Type': 'application/json' },
        ...options
    });
    if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        const error = new Error(body.message || `Request failed: ${response.status}`);
        error.status = response.status;
        // validation problems, as { field, code }; see describeError in format.js
        error.problems = body.problems || [];
        throw error;
    }
    return response.status === 204 ? null : response.json();
};

/**
 * Fires an `inventory-changed` event on the document.
 *
 * @param {object} detail - What changed, e.g. { type: 'added', item }.
 */
const changed = (detail) => {
    document.dispatchEvent(new CustomEvent('inventory-changed', { detail }));
};

const inventoryStore = {
    /**
     * Loads all the items.
     *
     * @returns {Promise<object[]>} The items.
     */
    list: () => request(),

    /**
     * Loads one item.
     *
     * @param {integer|string} id - The item's id.
     * @returns {Promise<object>} The item. Rejects with status 404 if there's no such item.
     */
    get: (id) => {
        if (id === undefined || id === null || String(id).trim() === '') {
            return Promise.reject(Object.assign(new Error('Item not found'), { status: 404 }));
        }
        return request(`/${encodeURIComponent(id)}`);
    },

    /**
     * Adds an item, and fires `inventory-changed` with { type: 'added', item }.
     *
     * @param {object} item - The item's fields, without its id.
     * @returns {Promise<object>} The new item.
     */
    add: async (item) => {
        const added = await request('', { method: 'POST', body: JSON.stringify(item) });
        changed({ type: 'added', item: added });
        return added;
    },

    /**
     * Changes an item's details, and fires `inventory-changed` with
     * { type: 'updated', item }.
     *
     * @param {integer|string} id - The item's id.
     * @param {object} changes - The fields to change (not the quantity, which changes only with a movement).
     * @returns {Promise<object>} The changed item.
     */
    update: async (id, changes) => {
        const item = await request(`/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(changes) });
        changed({ type: 'updated', item });
        return item;
    },

    /**
     * Deletes an item and its movements, and fires `inventory-changed` with
     * { type: 'removed', id }.
     *
     * @param {integer|string} id - The item's id.
     * @returns {Promise<void>}
     */
    remove: async (id) => {
        await request(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
        changed({ type: 'removed', id });
    },

    /**
     * Loads an item's stock movements, newest first.
     *
     * @param {integer|string} id - The item's id.
     * @returns {Promise<object[]>} The movements.
     */
    movements: (id) => request(`/${encodeURIComponent(id)}/movements`),

    /**
     * Loads the reasons for a movement, e.g. { received: 1, issued: -1, count: 0 }:
     * 1 adds the amount, -1 removes it, and 0 sets the counted quantity.
     *
     * @returns {Promise<object>} Each reason, with what it does to the quantity.
     */
    reasons: () => request('/reasons'),

    /**
     * Records a stock movement; the server works out the change. Fires
     * `inventory-changed` with { type: 'adjusted', item } when a movement
     * was recorded (not when a count matched the quantity).
     *
     * @param {integer|string} id - The item's id.
     * @param {string} reason - One of the reasons, e.g. received.
     * @param {integer} amount - How many to add or remove; for count, the quantity counted.
     * @param {string} note - A note about it (up to 120 characters).
     * @returns {Promise<{item: object, movement: ?object}>} The changed item, and the movement (null when nothing changed).
     */
    adjust: async (id, reason, amount, note) => {
        const result = await request(`/${encodeURIComponent(id)}/movements`, {
            method: 'POST',
            body: JSON.stringify({ reason, amount, note })
        });
        if (result.movement) {
            changed({ type: 'adjusted', item: result.item });
        }
        return result;
    }
};

export { inventoryStore };
