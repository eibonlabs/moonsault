/*
 * The equipment store: every component imports this module, so they all share
 * it. It keeps the list of equipment, talks to the backend service
 * (api/services/equipment.js), and fires `equipment-changed` on the document
 * when there's something new to show.
 */
import { isoDay } from './format.js';

/**
 * Sends a request to the backend service.
 *
 * @param {string} [path=''] - The path after the service's address, e.g. "/3".
 * @param {string} [method='GET'] - The HTTP method.
 * @param {object} [body] - What to send, as JSON.
 * @returns {Promise<*>} What the service sent, or null if nothing.
 * @throws {Error} When the request fails, with the service's `code`, if it gave one.
 */
const request = async (path = '', method = 'GET', body = undefined) => {
    const response = await fetch(`${moonsault.currentAppPath}${moonsault.config.apiPath}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body)
    });
    if (!response.ok) {
        const problem = await response.json().catch(() => ({}));
        const error = new Error(problem.message || `Request failed: ${response.status}`);
        error.code = problem.code;
        throw error;
    }
    return response.status === 204 ? null : response.json();
};

let newest = 0; // the number of the newest request for the list
let shown = ''; // what the components were last told about

const equipmentStore = {
    /** The equipment, or null until it's loaded. */
    items: null,

    /** Whether the last try to load the equipment failed. */
    failed: false,

    /**
     * Loads the equipment, and fires `equipment-changed` if anything is
     * different: an item, the day (so something may be overdue), or whether
     * loading works.
     *
     * @returns {Promise<void>}
     */
    refresh: async () => {
        const number = ++newest;
        let items = equipmentStore.items;
        let failed = false;
        try {
            items = await request();
        } catch {
            failed = true;
        }
        if (number !== newest) {
            return; // a newer request has the answer
        }
        equipmentStore.items = items;
        equipmentStore.failed = failed;
        const now = JSON.stringify([items, failed, isoDay()]);
        if (now !== shown) {
            shown = now;
            document.dispatchEvent(new CustomEvent('equipment-changed'));
        }
    },

    /**
     * Loads one item and its history.
     *
     * @param {string|number} id - The item's id.
     * @returns {Promise<object>} { item, history }.
     * @throws {Error} When the request fails; its `code` is notFound if there's no such item.
     */
    get: async (id) => {
        if (id === '') {
            // an address without an id; asking for it would give the whole list
            throw Object.assign(new Error('No id'), { code: 'notFound' });
        }
        return request(`/${encodeURIComponent(id)}`);
    },

    /**
     * Adds an item, or saves the changes to one.
     *
     * @param {string|number|null} id - The item's id, or null for a new one.
     * @param {object} fields - Its fields, and `photo` (a JPEG in base64) if there's a new one, or null to remove it.
     * @returns {Promise<object>} The saved item.
     */
    save: async (id, fields) => {
        const item = id === null
            ? await request('', 'POST', fields)
            : await request(`/${encodeURIComponent(id)}`, 'PUT', fields);
        await equipmentStore.refresh();
        return item;
    },

    /**
     * Deletes an item and its history.
     *
     * @param {string|number} id - The item's id.
     * @returns {Promise<void>}
     */
    remove: async (id) => {
        await request(`/${encodeURIComponent(id)}`, 'DELETE');
        await equipmentStore.refresh();
    },

    /**
     * Checks an item out to someone.
     *
     * @param {string|number} id - The item's id.
     * @param {object} checkout
     * @param {string} checkout.person - Who it's for.
     * @param {string} checkout.due - The day it's due back (YYYY-MM-DD).
     * @returns {Promise<void>}
     */
    checkOut: async (id, { person, due }) => {
        await request(`/${encodeURIComponent(id)}/checkout`, 'POST', { person, due });
        await equipmentStore.refresh();
    },

    /**
     * Checks an item back in.
     *
     * @param {string|number} id - The item's id.
     * @param {object} checkin
     * @param {string} checkin.condition - 'good', 'repair', or 'damaged'.
     * @param {string} checkin.note - A note about it, or ''.
     * @returns {Promise<void>}
     */
    checkIn: async (id, { condition, note }) => {
        await request(`/${encodeURIComponent(id)}/checkin`, 'POST', { condition, note });
        await equipmentStore.refresh();
    }
};

export { equipmentStore };
