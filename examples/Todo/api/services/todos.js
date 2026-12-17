/**
 * A todo.
 *
 * @typedef {object} todo
 * @property {integer} id - Its number, given by the server.
 * @property {string} title - What to do (1 to 80 characters).
 * @property {boolean} done - Whether it's done.
 * @example {"id": 1, "title": "Read the moonsault wiki", "done": false}
 */

const fs = require('fs');
const path = require('path');

const MAX_TITLE_LENGTH = 80;

// sample data; the same file is also served to the browser at api/seed.json
const seedFile = path.join(__dirname, '..', 'seed.json');

/**
 * Registers the todo routes. The todos are kept in memory, starting with the
 * sample todos in api/seed.json, so they reset when the server restarts.
 *
 * @param {object} app - The server's app, for registering routes (see the Backend Services wiki page).
 * @param {string} appName - The app's name; its routes start with /apps/APP_NAME.
 */
const start = (app, appName) => {
    console.log('attempting to start todos');

    // todos are kept in memory, so they reset when the server restarts
    let todos = [];
    let nextId = 1;

    const reset = () => {
        todos = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
        nextId = Math.max(0, ...todos.map((todo) => todo.id)) + 1;
    };
    reset();

    const validTitle = (title) =>
        typeof title === 'string' && title.trim().length > 0 && title.trim().length <= MAX_TITLE_LENGTH;

    // finds the todo whose id is in request.params.id; if there's none, it
    // sends the 404 itself and returns undefined
    const find = (request, response) => {
        const todo = todos.find((item) => String(item.id) === request.params.id);
        if (!todo) {
            response.status(404).send({ message: 'Todo not found' });
        }
        return todo;
    };

    const base = `/apps/${appName}/api/todos`;

    /**
     * Lists all the todos.
     *
     * @endpoint GET /api/todos
     * @response 200 {todo[]} All the todos.
     */
    app.get(base, (request, response) => {
        response.send(todos);
    });

    /**
     * Adds a todo.
     *
     * @endpoint POST /api/todos
     * @body {string} title - What to do (1 to 80 characters).
     * @response 201 {todo} The new todo.
     * @response 400 {object} The title is missing, blank, not a string, or longer than 80 characters: { message }.
     */
    app.post(base, (request, response) => {
        const title = request.body && request.body.title;
        if (!validTitle(title)) {
            response.status(400).send({ message: `A title of 1 to ${MAX_TITLE_LENGTH} characters is required` });
            return;
        }
        const todo = { id: nextId++, title: title.trim(), done: false };
        todos.push(todo);
        response.status(201).send(todo);
    });

    /**
     * Replaces all the todos with the sample todos from api/seed.json.
     *
     * @endpoint POST /api/todos/reset
     * @response 200 {todo[]} The sample todos.
     */
    app.post(`${base}/reset`, (request, response) => {
        reset();
        response.send(todos);
    });

    /**
     * Gets one todo.
     *
     * @endpoint GET /api/todos/:id
     * @path {integer} id - The todo's id.
     * @response 200 {todo} The todo.
     * @response 404 {object} No todo has this id: { message }.
     */
    app.get(`${base}/:id`, (request, response) => {
        const todo = find(request, response);
        if (todo) {
            response.send(todo);
        }
    });

    /**
     * Changes a todo's title, whether it's done, or both.
     *
     * @endpoint PUT /api/todos/:id
     * @path {integer} id - The todo's id.
     * @body {string} [title] - The new title (1 to 80 characters).
     * @body {boolean} [done] - Whether it's done.
     * @response 200 {todo} The changed todo.
     * @response 400 {object} The changes aren't valid: { message }.
     * @response 404 {object} No todo has this id: { message }.
     */
    app.put(`${base}/:id`, (request, response) => {
        const todo = find(request, response);
        if (!todo) {
            return;
        }
        const { title, done } = request.body || {};
        if ((title !== undefined && !validTitle(title)) || (done !== undefined && typeof done !== 'boolean')) {
            response.status(400).send({ message: 'Invalid changes' });
            return;
        }
        if (title !== undefined) {
            todo.title = title.trim();
        }
        if (done !== undefined) {
            todo.done = done;
        }
        response.send(todo);
    });

    /**
     * Deletes a todo.
     *
     * @endpoint DELETE /api/todos/:id
     * @path {integer} id - The todo's id.
     * @response 204 Deleted; nothing is sent back.
     * @response 404 {object} No todo has this id: { message }.
     */
    app.delete(`${base}/:id`, (request, response) => {
        const todo = find(request, response);
        if (todo) {
            todos = todos.filter((item) => item !== todo);
            response.sendStatus(204);
        }
    });
};

module.exports = { start };
