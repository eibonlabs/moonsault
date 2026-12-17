/**
 * A note. Each one is kept as a JSON file named after its id.
 *
 * @typedef {object} note
 * @property {string} id - Its id, given by the server (8 to 32 lowercase letters and digits).
 * @property {string} title - Its title (up to 200 characters).
 * @property {string} body - Its text (up to 200,000 characters).
 * @property {integer} created - When it was added, in milliseconds since 1970.
 * @property {integer} updated - When it last changed, in milliseconds since 1970.
 * @example {"id": "mxnljly6hddx5y", "title": "Shopping list", "body": "Milk, eggs, bread", "created": 1797264000000, "updated": 1797264060000}
 */

const fs = require('fs');
const path = require('path');

// a note's id is also its file name, so only these characters are allowed
// (no dots or slashes: a request can never reach a file outside the folder)
const ID = /^[a-z0-9]{8,32}$/;
const MAX_TITLE = 200;
const MAX_BODY = 200000;

/**
 * Makes a new note id from the time and some random letters and digits.
 *
 * @returns {string}
 */
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`.slice(0, 32);

/**
 * Finds what isn't valid in a note sent by the app.
 *
 * @param {object} body - The request body: { title, body }.
 * @returns {object[]} A problem for each field that isn't valid, as { field, code, max }; empty if both are.
 */
const problemsIn = (body) => {
    const problems = [];
    if (body.title !== undefined && (typeof body.title !== 'string' || body.title.length > MAX_TITLE)) {
        problems.push({ field: 'title', code: typeof body.title === 'string' ? 'tooLong' : 'invalid', max: MAX_TITLE });
    }
    if (body.body !== undefined && (typeof body.body !== 'string' || body.body.length > MAX_BODY)) {
        problems.push({ field: 'body', code: typeof body.body === 'string' ? 'tooLong' : 'invalid', max: MAX_BODY });
    }
    return problems;
};

/**
 * Whether data read from a file is a whole note.
 *
 * @param {*} note
 * @returns {boolean}
 */
const isNote = (note) => note && ID.test(note.id) && typeof note.title === 'string' && typeof note.body === 'string'
    && Number.isFinite(note.created) && Number.isFinite(note.updated);

/** The writes to the notes' files: each waits for the one before. */
let queue = Promise.resolve();

/**
 * Waits for what's still being saved, when the service is stopped.
 *
 * @returns {Promise<*>} Resolves once everything is written.
 */
const stop = () => queue;

/**
 * Registers the notes routes. Each note is a JSON file in `notes/`, in the
 * app's data folder (`src/apps/Notes/data/notes/`).
 *
 * @param {object} app - The server's app, for registering routes (see the Backend Services wiki page).
 * @param {string} appName - The app's name; its routes start with /apps/APP_NAME.
 * @param {object} options
 * @param {string} options.dataDir - The app's data folder, from the server.
 */
const start = (app, appName, { dataDir }) => {
    const folder = path.join(dataDir, 'notes');
    fs.mkdirSync(folder, { recursive: true });
    const fileOf = (id) => path.join(folder, `${id}.json`);

    // every note, in memory; the files are read once, at start
    const notes = new Map();
    for (const name of fs.readdirSync(folder).filter((file) => file.endsWith('.json'))) {
        try {
            const note = JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8'));
            if (isNote(note) && name === `${note.id}.json`) {
                notes.set(note.id, note);
            } else {
                console.error(`Notes: skipped ${name}: it isn't a note.`);
            }
        } catch (err) {
            console.error(`Notes: skipped ${name}: ${err.message}`);
        }
    }
    console.log(`Notes: ${notes.size} note(s) in ${folder}`);

    // changes whenever a note does, so windows can check cheaply for changes.
    // Starting from the time means a restarted server never repeats an old one
    let revision = Date.now();

    // writes are queued (in `queue`), and each runs its state checks against the latest
    // committed notes before writing to a temporary file that replaces the note's file.
    // Memory is updated only after the disk write succeeds.
    const commitAndSend = async (response, mutate) => {
        const job = queue.then(async () => {
            const outcome = mutate();
            if (!outcome.save) {
                return outcome;
            }
            try {
                if (outcome.nextNote !== null) {
                    const temporary = `${fileOf(outcome.id)}.tmp`;
                    await fs.promises.writeFile(temporary, `${JSON.stringify(outcome.nextNote, null, 2)}\n`);
                    await fs.promises.rename(temporary, fileOf(outcome.id));
                    notes.set(outcome.id, outcome.nextNote);
                } else {
                    await fs.promises.rm(fileOf(outcome.id), { force: true });
                    notes.delete(outcome.id);
                }
                revision += 1;
                return { status: outcome.status, body: outcome.body };
            } catch (err) {
                console.error(`Notes: couldn't save ${fileOf(outcome.id)}: ${err.message}`);
                return { status: 500, body: { message: 'The note couldn\'t be saved on the server.' } };
            }
        });
        queue = job.then(() => {});
        const result = await job;
        response.status(result.status).send(result.body);
    };

    const base = `/apps/${appName}/api/notes`;

    const find = (request, response) => {
        const note = ID.test(request.params.id) ? notes.get(request.params.id) : null;
        if (!note) {
            response.status(404).send({ message: 'Note not found' });
        }
        return note;
    };

    const invalid = (response, problems) => response.status(400).send({
        message: `Invalid note: ${problems.map((p) => `${p.field} ${p.code}`).join(', ')}`,
        problems,
    });

    /**
     * Lists the notes, newest first, with the revision, which changes
     * whenever a note does.
     *
     * @endpoint GET /api/notes
     * @response 200 {object} { revision, notes }: the revision (a number) and the notes.
     */
    app.get(base, (request, response) => {
        response.send({ revision, notes: [...notes.values()].sort((a, b) => b.updated - a.updated) });
    });

    /**
     * Gets only the revision, to check cheaply whether anything changed.
     *
     * @endpoint GET /api/notes/revision
     * @response 200 {object} { revision }.
     */
    app.get(`${base}/revision`, (request, response) => {
        response.send({ revision });
    });

    /**
     * Gets one note.
     *
     * @endpoint GET /api/notes/:id
     * @path {string} id - The note's id.
     * @response 200 {note} The note.
     * @response 404 {object} No note has this id: { message }.
     */
    app.get(`${base}/:id`, (request, response) => {
        const note = find(request, response);
        if (note) {
            response.send(note);
        }
    });

    /**
     * Adds a note.
     *
     * @endpoint POST /api/notes
     * @body {string} [title] - Its title (up to 200 characters).
     * @body {string} [body] - Its text (up to 200,000 characters).
     * @response 201 {note} The new note.
     * @response 400 {object} Fields that aren't valid: { message, problems }, with { field, code, max } for each.
     * @response 500 {object} The note couldn't be saved on the server: { message }.
     */
    app.post(base, async (request, response) => {
        const problems = problemsIn(request.body);
        if (problems.length > 0) {
            invalid(response, problems);
            return;
        }
        await commitAndSend(response, () => {
            const now = Date.now();
            const note = { id: newId(), title: request.body.title || '', body: request.body.body || '', created: now, updated: now };
            return { save: true, id: note.id, nextNote: note, status: 201, body: note };
        });
    });

    /**
     * Changes a note's title, text, or both. With baseUpdated (the note's
     * updated time when the editing started), a note that changed since then
     * isn't overwritten.
     *
     * @endpoint PUT /api/notes/:id
     * @path {string} id - The note's id.
     * @body {string} [title] - The new title.
     * @body {string} [body] - The new text.
     * @body {integer} [baseUpdated] - The note's updated time when the editing started.
     * @response 200 {note} The saved note.
     * @response 400 {object} Fields that aren't valid: { message, problems }.
     * @response 404 {object} No note has this id: { message }.
     * @response 409 {object} The note changed since baseUpdated: { message, note }, with the saved version.
     * @response 500 {object} The note couldn't be saved on the server: { message }.
     */
    app.put(`${base}/:id`, async (request, response) => {
        const problems = problemsIn(request.body);
        if (problems.length > 0) {
            invalid(response, problems);
            return;
        }
        await commitAndSend(response, () => {
            const note = ID.test(request.params.id) ? notes.get(request.params.id) : null;
            if (!note) {
                return { save: false, status: 404, body: { message: 'Note not found' } };
            }
            const { title = note.title, body = note.body, baseUpdated } = request.body;
            if (baseUpdated !== undefined && baseUpdated !== note.updated) {
                return { save: false, status: 409, body: { message: 'The note was changed since you started editing it.', note } };
            }
            if (title === note.title && body === note.body) {
                return { save: false, status: 200, body: note };
            }
            // never the same time twice, so baseUpdated always tells versions apart
            const updated = { ...note, title, body, updated: Math.max(Date.now(), note.updated + 1) };
            return { save: true, id: note.id, nextNote: updated, status: 200, body: updated };
        });
    });

    /**
     * Deletes a note.
     *
     * @endpoint DELETE /api/notes/:id
     * @path {string} id - The note's id.
     * @response 204 Deleted; nothing is sent back.
     * @response 404 {object} No note has this id: { message }.
     * @response 500 {object} The note's file couldn't be removed on the server: { message }.
     */
    app.delete(`${base}/:id`, async (request, response) => {
        await commitAndSend(response, () => {
            const note = ID.test(request.params.id) ? notes.get(request.params.id) : null;
            if (!note) {
                return { save: false, status: 404, body: { message: 'Note not found' } };
            }
            return { save: true, id: note.id, nextNote: null, status: 204 };
        });
    });
};

module.exports = { start, stop };
