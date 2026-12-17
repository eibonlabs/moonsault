/*
 * A small shared store for todos. Every component imports this module, so they
 * all share it. It talks to the app's backend service, and fires a
 * `todos-changed` event on the document whenever the todos change, so any
 * component can listen and update itself.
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
 * Rejects with an error that has the response's status if
 * the request fails.
 */
const request = async (path, options = {}) => {
    const response = await fetch(url(path), {
        headers: { 'Content-Type': 'application/json' },
        ...options
    });
    if (!response.ok) {
        const error = new Error(`Request failed: ${response.status}`);
        error.status = response.status;
        throw error;
    }
    return response.status === 204 ? null : response.json();
};

/**
 * Fires a `todos-changed` event on the document.
 *
 * @param {object} detail - What changed, e.g. { type: 'added', todo }.
 */
const changed = (detail) => {
    document.dispatchEvent(new CustomEvent('todos-changed', { detail }));
};

const todoStore = {
    /**
     * Gets all the todos.
     *
     * @returns {Promise<object[]>} The todos.
     */
    list: () => request(),

    /**
     * Gets one todo.
     *
     * @param {string|number} id - The todo's id.
     * @returns {Promise<object>} The todo. Rejects with an error whose status
     * is 404 if no todo has this id.
     */
    get: (id) => {
        if (id === undefined || id === null || String(id).trim() === '') {
            return Promise.reject(Object.assign(new Error('Todo not found'), { status: 404 }));
        }
        return request(`/${encodeURIComponent(id)}`);
    },

    /**
     * Adds a todo and fires `todos-changed` with { type: 'added', todo }.
     *
     * @param {string} title - What to do.
     * @returns {Promise<object>} The new todo.
     */
    add: async (title) => {
        const todo = await request('', { method: 'POST', body: JSON.stringify({ title }) });
        changed({ type: 'added', todo });
        return todo;
    },

    /**
     * Changes a todo and fires `todos-changed` with { type: 'updated', todo }.
     *
     * @param {string|number} id - The todo's id.
     * @param {object} changes - What to change: the title, whether it's done, or both.
     * @param {string} [changes.title] - The new title.
     * @param {boolean} [changes.done] - Whether it's done.
     * @returns {Promise<object>} The changed todo.
     */
    update: async (id, changes) => {
        const todo = await request(`/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(changes) });
        changed({ type: 'updated', todo });
        return todo;
    },

    /**
     * Deletes a todo and fires `todos-changed` with { type: 'removed', id }.
     *
     * @param {string|number} id - The todo's id.
     * @returns {Promise<void>}
     */
    remove: async (id) => {
        await request(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
        changed({ type: 'removed', id });
    },

    /**
     * Replaces all the todos with the sample todos and fires `todos-changed`
     * with { type: 'reset' }.
     *
     * @returns {Promise<object[]>} The sample todos.
     */
    reset: async () => {
        const todos = await request('/reset', { method: 'POST' });
        changed({ type: 'reset' });
        return todos;
    }
};

export { todoStore };
