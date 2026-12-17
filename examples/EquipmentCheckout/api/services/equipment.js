/**
 * A piece of equipment.
 *
 * @typedef {object} equipment
 * @property {integer} id - Its number, given by the server.
 * @property {string} name - Its name (1 to 80 characters).
 * @property {string} tag - Its asset tag or serial number (up to 40 characters).
 * @property {string} category - laptop, radio, camera, testGear, or other.
 * @property {string} location - Where it's kept (up to 60 characters).
 * @property {string} description - Details about it (up to 500 characters).
 * @property {string} condition - good, repair, or damaged: as it was when last checked in, or as edited.
 * @property {string|null} photo - The address of its photo, relative to the app, or null if it has none.
 * @property {checkout|null} checkout - Who has it now, or null if it's available.
 * @example {"name": "Laptop, 14 inch", "tag": "LT-001", "category": "laptop", "location": "Shelf A1", "description": "", "condition": "good"}
 */

/**
 * One time an item was lent to someone.
 *
 * @typedef {object} checkout
 * @property {integer} id - Its number, given by the server.
 * @property {integer} itemId - The item lent.
 * @property {string} person - Who has, or had, the item.
 * @property {string} out - When it was checked out (an ISO 8601 date and time).
 * @property {string} due - The day it's due back (YYYY-MM-DD).
 * @property {string|null} in - When it was checked in (an ISO 8601 date and time), or null if it's still out.
 * @property {string|null} condition - Its condition when checked in: good, repair, or damaged.
 * @property {string} note - The note from checking it in.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const SEED_FILE = path.join(__dirname, '..', 'seed.json');
// the same lists as in config.js, which the app uses for its menus
const CATEGORIES = ['laptop', 'radio', 'camera', 'testGear', 'other'];
const CONDITIONS = ['good', 'repair', 'damaged'];

/**
 * A reason to refuse a request, sent to the browser with its status.
 */
class Refusal extends Error {
    /**
     * Makes a refusal.
     *
     * @param {integer} status - The HTTP status, e.g. 404.
     * @param {string} code - What's wrong, for the app to show in the person's language, e.g. notFound.
     * @param {string} message - What's wrong, in English.
     */
    constructor(status, code, message) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

/**
 * Gives a text field without the spaces around it.
 *
 * @param {object} body - The request's body.
 * @param {string} name - The field's name.
 * @param {integer} min - The fewest characters.
 * @param {integer} max - The most characters.
 * @returns {string} The text ('' if the field is missing and min is 0).
 * @throws {Refusal} When it isn't text, or is too short or too long.
 */
const text = (body, name, min, max) => {
    const value = body[name] === undefined ? '' : body[name];
    if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max) {
        throw new Refusal(400, 'invalid', `${name} must be text of ${min} to ${max} characters.`);
    }
    return value.trim();
};

/**
 * Gives a field that has to be one of a list.
 *
 * @param {object} body - The request's body.
 * @param {string} name - The field's name.
 * @param {string[]} choices - What it can be.
 * @returns {string} The choice.
 * @throws {Refusal} When it isn't one of them.
 */
const choice = (body, name, choices) => {
    if (!choices.includes(body[name])) {
        throw new Refusal(400, 'invalid', `${name} must be one of: ${choices.join(', ')}.`);
    }
    return body[name];
};

/**
 * Writes a day as YYYY-MM-DD, in the server's time zone.
 *
 * @param {Date} date - The day.
 * @returns {string} The day.
 */
const dayOf = (date) => [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
].join('-');

/**
 * Gives the moment a number of days from now.
 *
 * @param {number} days - How many days (negative for the past).
 * @returns {Date} The moment.
 */
const daysFromNow = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date;
};

/**
 * Gives the due date of a checkout.
 *
 * @param {object} body - The request's body.
 * @returns {string} The day, as YYYY-MM-DD.
 * @throws {Refusal} When it isn't a real day, or it's in the past.
 */
const dueDate = (body) => {
    const { due } = body;
    const real = typeof due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(due)
        && !Number.isNaN(Date.parse(`${due}T00:00:00Z`))
        && new Date(`${due}T00:00:00Z`).toISOString().startsWith(due);
    // a day's leeway: it may still be yesterday where the person is
    if (!real || due < dayOf(daysFromNow(-1))) {
        throw new Refusal(400, 'invalid', 'due must be a day, as YYYY-MM-DD, that isn\'t in the past.');
    }
    return due;
};

/**
 * Gives an item's editable fields from a request.
 *
 * @param {object} body - The request's body.
 * @returns {object} The checked fields.
 * @throws {Refusal} When one isn't valid.
 */
const itemFields = (body) => ({
    name: text(body, 'name', 1, 80),
    tag: text(body, 'tag', 0, 40),
    category: choice(body, 'category', CATEGORIES),
    location: text(body, 'location', 0, 60),
    description: text(body, 'description', 0, 500),
    condition: choice(body, 'condition', CONDITIONS)
});

/**
 * Gives the photo sent with an item. The app always sends a JPEG, made small
 * enough for the server's 1 MB limit.
 *
 * @param {object} body - The request's body.
 * @returns {Buffer|null|undefined} The photo, null to remove it, or undefined to keep the one it has.
 * @throws {Refusal} When it isn't a JPEG in base64.
 */
const photoFrom = (body) => {
    if (body.photo === undefined || body.photo === null) {
        return body.photo;
    }
    const content = typeof body.photo === 'string' ? Buffer.from(body.photo, 'base64') : Buffer.alloc(0);
    if (content.length < 4 || content[0] !== 0xff || content[1] !== 0xd8 || content[2] !== 0xff) {
        throw new Refusal(400, 'invalid', 'photo must be a JPEG image, in base64.');
    }
    return content;
};

/**
 * Makes the sample data. Its dates count from today, so there's always
 * something available, checked out, and overdue to start with.
 *
 * @returns {object} The data: { nextId, items, checkouts }.
 */
const sampleData = () => {
    const seed = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
    let nextId = 1;
    const items = [];
    const checkouts = [];
    for (const { history, ...fields } of seed) {
        const item = { id: nextId++, ...fields, photo: null };
        items.push(item);
        for (const { outDay, dueDay, inDay, person, condition = null, note = '' } of history) {
            checkouts.push({
                id: nextId++,
                itemId: item.id,
                person,
                out: daysFromNow(outDay).toISOString(),
                due: dayOf(daysFromNow(dueDay)),
                in: inDay === undefined ? null : daysFromNow(inDay).toISOString(),
                condition,
                note
            });
        }
    }
    return { nextId, items, checkouts };
};

/** The changes to the equipment: each waits for the one before. */
let queue = Promise.resolve();

/**
 * Waits for what's still being saved, when the service is stopped.
 *
 * @returns {Promise<*>} Resolves once everything is written.
 */
const stop = () => queue;

/**
 * Registers the equipment routes. The equipment is saved in
 * data/equipment.json, and the photos in data/photos/. The first time, it
 * starts from the sample equipment in api/seed.json.
 *
 * @param {object} app - The server's app, for registering routes.
 * @param {string} appName - The app's name.
 * @param {object} options
 * @param {string} options.dataDir - The app's data folder.
 */
const start = (app, appName, { dataDir }) => {
    const file = path.join(dataDir, 'equipment.json');
    const photoDir = path.join(dataDir, 'photos');
    // if the file can't be read, this stops the service (the server says why)
    // instead of starting empty and replacing what's there
    const isNew = !fs.existsSync(file);
    let data = isNew ? sampleData() : JSON.parse(fs.readFileSync(file, 'utf8'));

    // a temporary file renamed over the old one: a crash never leaves half a file
    const write = async (next) => {
        await fs.promises.mkdir(dataDir, { recursive: true });
        await fs.promises.writeFile(`${file}.tmp`, JSON.stringify(next, null, 2));
        await fs.promises.rename(`${file}.tmp`, file);
    };

    // changes run one after another (in `queue`), each on a copy that replaces the data only
    // once it's saved: two people can't check out the same item, and a change
    // that couldn't be saved didn't happen
    const change = (edit) => {
        const result = queue.then(async () => {
            const next = structuredClone(data);
            const value = edit(next);
            await write(next);
            data = next;
            return value;
        });
        queue = result.catch(() => {});
        return result;
    };
    if (isNew) {
        change(() => {}).catch((error) => console.error(`${appName}: the sample equipment couldn't be saved: ${error.message}`));
    }

    const find = (from, id) => {
        const item = from.items.find((entry) => String(entry.id) === id);
        if (!item) {
            throw new Refusal(404, 'notFound', 'There\'s no equipment with this id.');
        }
        return item;
    };
    const currentCheckout = (from, item) => from.checkouts.find((entry) => entry.itemId === item.id && entry.in === null) || null;
    // an item as the app sees it
    const view = (item) => ({
        ...item,
        photo: item.photo && `api/equipment/${item.id}/photo?v=${item.photo}`,
        checkout: currentCheckout(data, item)
    });
    const savePhoto = async (name, content) => {
        await fs.promises.mkdir(photoDir, { recursive: true });
        await fs.promises.writeFile(path.join(photoDir, name), content);
    };
    const deletePhoto = async (name) => {
        if (name) {
            await fs.promises.rm(path.join(photoDir, name), { force: true })
                .catch((error) => console.error(`${appName}: an old photo couldn't be deleted: ${error.message}`));
        }
    };

    // answers with the error's status when a handler refuses; other errors are the server's 500
    const answer = (handler) => async (request, response) => {
        try {
            await handler(request, response);
        } catch (error) {
            if (!(error instanceof Refusal)) {
                throw error;
            }
            response.status(error.status).json({ code: error.code, message: error.message });
        }
    };

    const base = `/apps/${appName}/api/equipment`;

    /**
     * Lists all the equipment, each item with who has it now.
     *
     * @endpoint GET /api/equipment
     * @response 200 {equipment[]} The equipment.
     */
    app.get(base, (request, response) => {
        response.json(data.items.map(view));
    });

    /**
     * Gives one item with its checkout history, newest first.
     *
     * @endpoint GET /api/equipment/:id
     * @path {integer} id - The item's id.
     * @response 200 {object} { item: equipment, history: checkout[] }.
     * @response 404 {object} No item has this id: { code, message }.
     */
    app.get(`${base}/:id`, answer((request, response) => {
        const item = find(data, request.params.id);
        const history = data.checkouts.filter((entry) => entry.itemId === item.id)
            .sort((a, b) => b.out.localeCompare(a.out));
        response.json({ item: view(item), history });
    }));

    /**
     * Sends an item's photo. The address changes when the photo does, so
     * browsers can keep it.
     *
     * @endpoint GET /api/equipment/:id/photo
     * @path {integer} id - The item's id.
     * @response 200 {string} The photo (image/jpeg).
     * @response 404 {object} There's no such item, or it has no photo: { code, message }.
     */
    app.get(`${base}/:id/photo`, answer(async (request, response) => {
        const item = find(data, request.params.id);
        const content = item.photo && await fs.promises.readFile(path.join(photoDir, item.photo)).catch(() => null);
        if (!content) {
            throw new Refusal(404, 'notFound', 'This item has no photo.');
        }
        response.set('Cache-Control', 'private, max-age=31536000, immutable');
        response.set('X-Content-Type-Options', 'nosniff');
        response.type('image/jpeg');
        response.send(content);
    }));

    // adds (id is null) or changes an item, with its photo
    const saveItem = async (id, body) => {
        const fields = itemFields(body);
        const photo = photoFrom(body);
        if (id !== null) {
            find(data, id); // before saving a photo for it
        }
        // a name of its own for each photo, so nothing from the request is in it
        const photoName = photo ? `${crypto.randomBytes(16).toString('hex')}.jpg` : null;
        if (photo) {
            await savePhoto(photoName, photo);
        }
        let oldPhoto = null;
        try {
            const saved = await change((next) => {
                let item;
                if (id === null) {
                    item = { id: next.nextId++, photo: null };
                    next.items.push(item);
                } else {
                    item = find(next, id);
                }
                Object.assign(item, fields);
                if (photo !== undefined) {
                    oldPhoto = item.photo;
                    item.photo = photoName;
                }
                return item;
            });
            await deletePhoto(oldPhoto);
            return view(saved);
        } catch (error) {
            await deletePhoto(photoName);
            throw error;
        }
    };

    /**
     * Adds an item.
     *
     * @endpoint POST /api/equipment
     * @body {equipment} The item: name, tag, category, location, description, and condition.
     * @body {string} [photo] - A JPEG photo, in base64 (up to about 700 KB).
     * @response 201 {equipment} The new item.
     * @response 400 {object} A field isn't valid: { code, message }.
     */
    app.post(base, answer(async (request, response) => {
        response.status(201).json(await saveItem(null, request.body));
    }));

    /**
     * Changes an item's details.
     *
     * @endpoint PUT /api/equipment/:id
     * @path {integer} id - The item's id.
     * @body {equipment} The item: name, tag, category, location, description, and condition.
     * @body {string|null} [photo] - A new JPEG photo, in base64 (up to about 700 KB), or null to remove the photo. Left out, the photo stays.
     * @response 200 {equipment} The changed item.
     * @response 400 {object} A field isn't valid: { code, message }.
     * @response 404 {object} No item has this id: { code, message }.
     */
    app.put(`${base}/:id`, answer(async (request, response) => {
        response.json(await saveItem(request.params.id, request.body));
    }));

    /**
     * Deletes an item, with its photo and its history.
     *
     * @endpoint DELETE /api/equipment/:id
     * @path {integer} id - The item's id.
     * @response 204 {null} It's deleted.
     * @response 404 {object} No item has this id: { code, message }.
     */
    app.delete(`${base}/:id`, answer(async (request, response) => {
        const photo = await change((next) => {
            const item = find(next, request.params.id);
            next.items = next.items.filter((entry) => entry !== item);
            next.checkouts = next.checkouts.filter((entry) => entry.itemId !== item.id);
            return item.photo;
        });
        await deletePhoto(photo);
        response.sendStatus(204);
    }));

    /**
     * Checks an item out to someone.
     *
     * @endpoint POST /api/equipment/:id/checkout
     * @path {integer} id - The item's id.
     * @body {string} person - Who it's for (1 to 80 characters).
     * @body {string} due - The day it's due back (YYYY-MM-DD), today or later.
     * @response 201 {equipment} The item, with its checkout.
     * @response 400 {object} A field isn't valid: { code, message }.
     * @response 404 {object} No item has this id: { code, message }.
     * @response 409 {object} It's already checked out: { code, message }.
     */
    app.post(`${base}/:id/checkout`, answer(async (request, response) => {
        const person = text(request.body, 'person', 1, 80);
        const due = dueDate(request.body);
        const item = await change((next) => {
            const found = find(next, request.params.id);
            if (currentCheckout(next, found)) {
                throw new Refusal(409, 'alreadyOut', 'This item is already checked out.');
            }
            next.checkouts.push({
                id: next.nextId++, itemId: found.id, person, out: new Date().toISOString(), due, in: null, condition: null, note: ''
            });
            return found;
        });
        response.status(201).json(view(item));
    }));

    /**
     * Checks an item back in, and records its condition.
     *
     * @endpoint POST /api/equipment/:id/checkin
     * @path {integer} id - The item's id.
     * @body {string} condition - good, repair, or damaged.
     * @body {string} [note] - A note about it (up to 500 characters).
     * @response 200 {equipment} The item, available again.
     * @response 400 {object} A field isn't valid: { code, message }.
     * @response 404 {object} No item has this id: { code, message }.
     * @response 409 {object} It isn't checked out: { code, message }.
     */
    app.post(`${base}/:id/checkin`, answer(async (request, response) => {
        const condition = choice(request.body, 'condition', CONDITIONS);
        const note = text(request.body, 'note', 0, 500);
        const item = await change((next) => {
            const found = find(next, request.params.id);
            const checkout = currentCheckout(next, found);
            if (!checkout) {
                throw new Refusal(409, 'notOut', 'This item isn\'t checked out.');
            }
            Object.assign(checkout, { in: new Date().toISOString(), condition, note });
            found.condition = condition;
            return found;
        });
        response.json(view(item));
    }));
};

module.exports = { start, stop };
