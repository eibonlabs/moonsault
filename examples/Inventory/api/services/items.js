/**
 * An item in stock.
 *
 * @typedef {object} item
 * @property {integer} id - Its number, given by the server.
 * @property {string} sku - Its stock code: letters, digits, and dashes (2 to 24), kept in capitals. No two items share one.
 * @property {string} name - Its name (1 to 80 characters).
 * @property {string} category - Its category (1 to 40 characters).
 * @property {integer} quantity - How many are in stock. Set when the item is added; after that it changes only with stock movements.
 * @property {integer} reorderLevel - Below this quantity, it's time to order more.
 * @property {number} unitPrice - The price of one, rounded to cents.
 * @property {string} location - Where it's kept (up to 40 characters).
 * @example {"id": 1, "sku": "CBL-USBC-2M", "name": "USB-C cable, 2 m", "category": "Cables", "quantity": 140, "reorderLevel": 50, "unitPrice": 6.5, "location": "A1"}
 */

/**
 * A change to an item's quantity, kept as its history.
 *
 * @typedef {object} movement
 * @property {integer} id - Its number, given by the server.
 * @property {integer} itemId - The item it changed.
 * @property {integer} change - How much the quantity changed (negative for less).
 * @property {integer} quantityAfter - The item's quantity after this movement.
 * @property {string} reason - initial, received, returned, issued, damaged, or count.
 * @property {string} note - A note about it (up to 120 characters).
 * @property {string} at - When it was recorded (an ISO 8601 date and time).
 */

/**
 * A field that isn't valid, so the app can show it in the user's language.
 *
 * @typedef {object} problem
 * @property {string} field - The field's name, e.g. sku.
 * @property {string} code - What's wrong: invalid, taken (the SKU is used by another item), useMovement (the quantity changes only with stock movements), or notEnoughStock.
 * @property {integer} [available] - For notEnoughStock: how many are in stock.
 */

const fs = require('fs');
const path = require('path');

const seedFile = path.join(__dirname, '..', 'seed.json');

// the reasons for a stock movement: 1 adds the amount, -1 removes it, and 0
// (a count correction) sets the quantity to the amount counted. The app's
// stock form gets this list from GET api/items/reasons.
const REASONS = { received: 1, returned: 1, issued: -1, damaged: -1, count: 0 };
const MAX_QUANTITY = 1000000;
const MAX_PRICE = 10000000;

/**
 * Whether a value is text of a length within the limits, without the spaces around it.
 *
 * @param {*} value
 * @param {number} min - The fewest characters.
 * @param {number} max - The most characters.
 * @returns {boolean}
 */
const isText = (value, min, max) => typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;
/**
 * Whether a value is a whole number of things in stock (0 to MAX_QUANTITY).
 *
 * @param {*} value
 * @returns {boolean}
 */
const isCount = (value) => Number.isInteger(value) && value >= 0 && value <= MAX_QUANTITY;

/**
 * Checks an item's fields and returns the cleaned values, or a list of
 * problems. Each problem is { field, code }, so the app can show it in the
 * user's language.
 *
 * @param {object} body - The request body.
 * @param {boolean} partial - True for updates, where fields can be left out.
 * @returns {{values: object, problems: object[]}}
 */
const validateItem = (body, partial) => {
    const values = {};
    const problems = [];
    const field = (name, valid, clean) => {
        if (body[name] === undefined && partial) {
            return;
        }
        if (body[name] !== undefined && valid(body[name])) {
            values[name] = clean(body[name]);
        } else {
            problems.push({ field: name, code: 'invalid' });
        }
    };
    const trim = (value) => value.trim();
    field('sku', (v) => typeof v === 'string' && /^[A-Z0-9][A-Z0-9-]{1,23}$/i.test(v.trim()), (v) => v.trim().toUpperCase());
    field('name', (v) => isText(v, 1, 80), trim);
    field('category', (v) => isText(v, 1, 40), trim);
    field('reorderLevel', isCount, (v) => v);
    field('unitPrice', (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= MAX_PRICE, (v) => Math.round(v * 100) / 100);
    if (body.location === undefined && !partial) {
        values.location = '';
    } else {
        field('location', (v) => typeof v === 'string' && v.trim().length <= 40, trim);
    }
    if (!partial) {
        field('quantity', isCount, (v) => v);
    } else if (body.quantity !== undefined) {
        // the quantity only changes through stock movements, so it has a history
        problems.push({ field: 'quantity', code: 'useMovement' });
    }
    return { values, problems };
};

/**
 * Answers 400 Bad Request, with a message and the problems.
 *
 * @param {object} response - The response to send.
 * @param {string} message - What was wrong, e.g. "Invalid item".
 * @param {problem[]} problems - What's wrong, each { field, code } (and available for notEnoughStock).
 */
const invalid = (response, message, problems) => {
    response.status(400).send({
        message: `${message}: ${problems.map((p) => `${p.field} ${p.code}`).join(', ')}`,
        problems
    });
};

/**
 * Whether data read from a file has the shape the service keeps: { items, movements }.
 *
 * @param {*} data
 * @returns {boolean}
 */
const isData = (data) => data && Array.isArray(data.items) && Array.isArray(data.movements);

/** The writes to the data file: each waits for the one before. */
let saving = Promise.resolve(true);

/**
 * Waits for what's still being saved, when the service is stopped.
 *
 * @returns {Promise<boolean>} Resolves once everything is written.
 */
const stop = () => saving;

/**
 * Registers the item routes. The data is kept in memory and saved to
 * `inventory.json` in the app's data folder (`src/apps/Inventory/data/`),
 * which starts as a copy of the sample data in api/seed.json. Stop
 * the service, delete that file, and start it to begin again from the sample data.
 *
 * @param {object} app - The server's app, for registering routes (see the Backend Services wiki page).
 * @param {string} appName - The app's name; its routes start with /apps/APP_NAME.
 * @param {object} options
 * @param {string} options.dataDir - The app's data folder, from the server.
 */
const start = (app, appName, { dataDir }) => {
    const dataFile = path.join(dataDir, 'inventory.json');
    let data;

    const read = (file) => {
        const loaded = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (!isData(loaded)) {
            throw new Error('expected { "items": [...], "movements": [...] }');
        }
        return loaded;
    };
    const nextId = (list) => list.reduce((max, entry) => Math.max(max, entry.id), 0) + 1;

    const writeSnapshot = async (candidate) => {
        const snapshot = JSON.stringify(candidate, null, 2);
        await fs.promises.mkdir(dataDir, { recursive: true });
        const temporary = `${dataFile}.tmp`;
        await fs.promises.writeFile(temporary, snapshot);
        await fs.promises.rename(temporary, dataFile);
    };

    // writes are queued (in `saving`), and each goes to a temporary file that replaces the
    // data file, so a crash never leaves a half-written file. Memory is committed only
    // after the disk write succeeds.
    const commitAndSend = async (response, mutate) => {
        const job = saving.then(async () => {
            const candidate = structuredClone(data);
            const outcome = mutate(candidate);
            if (!outcome.save) {
                return { ok: true, outcome };
            }
            await writeSnapshot(candidate);
            data = candidate;
            return { ok: true, outcome };
        }).catch((err) => {
            console.error(`Inventory: couldn't save ${dataFile}: ${err.message}`);
            return { ok: false };
        });
        saving = job.then(() => {});
        const result = await job;
        if (result.ok) {
            response.status(result.outcome.status).send(result.outcome.body);
        } else {
            response.status(500).send({ message: 'The change couldn\'t be saved to the data file.' });
        }
    };

    if (fs.existsSync(dataFile)) {
        try {
            data = read(dataFile);
            console.log(`Inventory: data from ${dataFile}`);
        } catch (err) {
            // don't overwrite a file we couldn't read; start without saving to it
            console.error(`Inventory: couldn't read ${dataFile} (${err.message}). Using the sample data, and not saving.`);
            data = read(seedFile);
            app.use(`/apps/${appName}/api/items`, (request, response, next) => {
                if (request.method !== 'GET') {
                    response.status(503).send({ message: `The data file ${path.basename(dataFile)} couldn't be read, so changes are turned off.` });
                    return;
                }
                next();
            });
        }
    } else {
        data = read(seedFile);
        saving = saving.then(() => writeSnapshot(data)).catch((err) => {
            console.error(`Inventory: couldn't save ${dataFile}: ${err.message}`);
        });
    }

    const find = (request, response) => {
        const item = data.items.find((entry) => String(entry.id) === request.params.id);
        if (!item) {
            response.status(404).send({ message: 'Item not found' });
        }
        return item;
    };
    const skuTaken = (list, sku, exceptId) => list.some((entry) => entry.sku === sku && entry.id !== exceptId);
    const invalidBody = (message, problems) => ({
        message: `${message}: ${problems.map((p) => `${p.field} ${p.code}`).join(', ')}`,
        problems,
    });

    const base = `/apps/${appName}/api/items`;

    /**
     * Lists the reasons for a stock movement, each with what it does to the
     * quantity: 1 adds the amount, -1 removes it, and 0 sets the quantity to
     * the amount counted.
     *
     * @endpoint GET /api/items/reasons
     * @response 200 {object} For example { "received": 1, "issued": -1, "count": 0 }.
     */
    app.get(`${base}/reasons`, (request, response) => {
        response.send(REASONS);
    });

    /**
     * Lists all the items.
     *
     * @endpoint GET /api/items
     * @response 200 {item[]} All the items.
     */
    app.get(base, (request, response) => {
        response.send(data.items);
    });

    /**
     * Adds an item. Its quantity is its starting stock, recorded as an
     * initial movement.
     *
     * @endpoint POST /api/items
     * @body {item} The item, without its id.
     * @response 201 {item} The new item.
     * @response 400 {object} Fields that aren't valid, or the SKU is taken: { message, problems }, with a problem for each field.
     * @response 500 {object} The item couldn't be saved to the data file (no changes were kept): { message }.
     * @response 503 {object} The data file couldn't be read at start, so changes are turned off: { message }.
     */
    app.post(base, async (request, response) => {
        const { values, problems } = validateItem(request.body || {}, false);
        if (problems.length > 0) {
            invalid(response, 'Invalid item', problems);
            return;
        }
        await commitAndSend(response, (candidate) => {
            if (values.sku && skuTaken(candidate.items, values.sku)) {
                return { save: false, status: 400, body: invalidBody('Invalid item', [{ field: 'sku', code: 'taken' }]) };
            }
            const item = { id: nextId(candidate.items), ...values };
            candidate.items.push(item);
            if (item.quantity > 0) {
                candidate.movements.push({
                    id: nextId(candidate.movements),
                    itemId: item.id,
                    change: item.quantity,
                    quantityAfter: item.quantity,
                    reason: 'initial',
                    note: '',
                    at: new Date().toISOString(),
                });
            }
            return { save: true, status: 201, body: item };
        });
    });

    /**
     * Gets one item.
     *
     * @endpoint GET /api/items/:id
     * @path {integer} id - The item's id.
     * @response 200 {item} The item.
     * @response 404 {object} No item has this id: { message }.
     */
    app.get(`${base}/:id`, (request, response) => {
        const item = find(request, response);
        if (item) {
            response.send(item);
        }
    });

    /**
     * Changes an item's details. Send only the fields to change. The quantity
     * changes only with a stock movement, so it can't be changed here.
     *
     * @endpoint PUT /api/items/:id
     * @path {integer} id - The item's id.
     * @body {string} [sku] - A new stock code.
     * @body {string} [name] - A new name.
     * @body {string} [category] - A new category.
     * @body {integer} [reorderLevel] - A new reorder level.
     * @body {number} [unitPrice] - A new price.
     * @body {string} [location] - A new location.
     * @response 200 {item} The changed item.
     * @response 400 {object} Fields that aren't valid, the SKU is taken, or a quantity was sent (it changes only with a movement): { message, problems }.
     * @response 404 {object} No item has this id: { message }.
     * @response 500 {object} The change couldn't be saved to the data file (no changes were kept): { message }.
     * @response 503 {object} The data file couldn't be read at start, so changes are turned off: { message }.
     */
    app.put(`${base}/:id`, async (request, response) => {
        const { values, problems } = validateItem(request.body || {}, true);
        if (problems.length > 0) {
            invalid(response, 'Invalid changes', problems);
            return;
        }
        await commitAndSend(response, (candidate) => {
            const target = candidate.items.find((entry) => String(entry.id) === request.params.id);
            if (!target) {
                return { save: false, status: 404, body: { message: 'Item not found' } };
            }
            if (values.sku && skuTaken(candidate.items, values.sku, target.id)) {
                return { save: false, status: 400, body: invalidBody('Invalid changes', [{ field: 'sku', code: 'taken' }]) };
            }
            Object.assign(target, values);
            return { save: true, status: 200, body: target };
        });
    });

    /**
     * Deletes an item and its movements.
     *
     * @endpoint DELETE /api/items/:id
     * @path {integer} id - The item's id.
     * @response 204 Deleted; nothing is sent back.
     * @response 404 {object} No item has this id: { message }.
     * @response 500 {object} The deletion couldn't be saved to the data file (no changes were kept): { message }.
     * @response 503 {object} The data file couldn't be read at start, so changes are turned off: { message }.
     */
    app.delete(`${base}/:id`, async (request, response) => {
        await commitAndSend(response, (candidate) => {
            const target = candidate.items.find((entry) => String(entry.id) === request.params.id);
            if (!target) {
                return { save: false, status: 404, body: { message: 'Item not found' } };
            }
            candidate.items = candidate.items.filter((entry) => entry.id !== target.id);
            candidate.movements = candidate.movements.filter((movement) => movement.itemId !== target.id);
            return { save: true, status: 204 };
        });
    });

    /**
     * Lists an item's stock movements, newest first.
     *
     * @endpoint GET /api/items/:id/movements
     * @path {integer} id - The item's id.
     * @response 200 {movement[]} The movements.
     * @response 404 {object} No item has this id: { message }.
     */
    app.get(`${base}/:id/movements`, (request, response) => {
        const item = find(request, response);
        if (item) {
            response.send(data.movements.filter((movement) => movement.itemId === item.id).sort((a, b) => b.at.localeCompare(a.at) || b.id - a.id));
        }
    });

    /**
     * Records a stock movement, and changes the item's quantity with it.
     *
     * @endpoint POST /api/items/:id/movements
     * @path {integer} id - The item's id.
     * @body {string} reason - One of the reasons from GET /api/items/reasons, e.g. received.
     * @body {integer} amount - How many to add or remove; for count, the quantity counted.
     * @body {string} [note] - A note about it (up to 120 characters).
     * @response 201 {object} { item, movement }: the changed item, and the movement (null when a count matched the quantity).
     * @response 400 {object} The movement isn't valid, or there isn't enough in stock: { message, problems }.
     * @response 404 {object} No item has this id: { message }.
     * @response 500 {object} The movement couldn't be saved to the data file (no changes were kept): { message }.
     * @response 503 {object} The data file couldn't be read at start, so changes are turned off: { message }.
     */
    app.post(`${base}/:id/movements`, async (request, response) => {
        const { reason, amount, note = '' } = request.body || {};
        const direction = Object.hasOwn(REASONS, reason) ? REASONS[reason] : undefined;
        const problems = [];
        if (direction === undefined) {
            problems.push({ field: 'reason', code: 'invalid' });
        }
        // a count can be 0 (none left); other movements move at least 1
        if (!Number.isInteger(amount) || amount < (direction === 0 ? 0 : 1) || amount > MAX_QUANTITY) {
            problems.push({ field: 'amount', code: 'invalid' });
        }
        if (typeof note !== 'string' || note.length > 120) {
            problems.push({ field: 'note', code: 'invalid' });
        }
        if (problems.length > 0) {
            invalid(response, 'Invalid movement', problems);
            return;
        }
        await commitAndSend(response, (candidate) => {
            const target = candidate.items.find((entry) => String(entry.id) === request.params.id);
            if (!target) {
                return { save: false, status: 404, body: { message: 'Item not found' } };
            }
            // the change is worked out inside the queue from the latest quantity,
            // so concurrent movements can't drive stock negative or above MAX_QUANTITY
            const change = direction === 0 ? amount - target.quantity : direction * amount;
            if (target.quantity + change < 0 || target.quantity + change > MAX_QUANTITY) {
                return {
                    save: false,
                    status: 400,
                    body: invalidBody('Invalid movement', [{ field: 'amount', code: target.quantity + change < 0 ? 'notEnoughStock' : 'invalid', available: target.quantity }]),
                };
            }
            if (change === 0) {
                // a count that matches the quantity: nothing to record
                return { save: false, status: 201, body: { item: target, movement: null } };
            }
            target.quantity += change;
            const movement = {
                id: nextId(candidate.movements),
                itemId: target.id,
                change,
                quantityAfter: target.quantity,
                reason,
                note: note.trim(),
                at: new Date().toISOString(),
            };
            candidate.movements.push(movement);
            return { save: true, status: 201, body: { item: target, movement } };
        });
    });
};

module.exports = { start, stop };
