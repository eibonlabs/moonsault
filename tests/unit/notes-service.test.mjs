// The Notes example's backend service writes files named after request
// parameters, so it must never let an id reach outside its folder. It must
// also keep notes across restarts and refuse to overwrite a note that changed
// since the editing started.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createApp } = require('../../server/http-app.js');
const notesService = require('../../examples/Notes/api/services/notes.js');

const startServer = async (t, dataDir) => {
    const app = createApp();
    const log = console.log;
    console.log = () => {};
    notesService.start(app, 'Notes', { dataDir });
    console.log = log;
    const server = await new Promise((resolve) => {
        const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
    });
    t.after(() => server.close());
    const base = `http://127.0.0.1:${server.address().port}/apps/Notes/api/notes`;
    return async (rel = '', options = {}) => {
        const response = await fetch(`${base}${rel}`, {
            ...options,
            headers: { 'Content-Type': 'application/json' },
            body: options.body ? JSON.stringify(options.body) : undefined,
        });
        const text = await response.text();
        // the server itself answers some paths (e.g. with ..) before the service sees them, in plain text
        return { status: response.status, body: text && response.headers.get('Content-Type')?.includes('json') ? JSON.parse(text) : text || null };
    };
};

test('notes service: files on disk, conflicts, restarts, and no way out of its folder', async (t) => {
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moonsault-notes-'));
    t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));
    // the notes are in data/notes/; this file is one folder up, beside it
    const notesDir = path.join(dataDir, 'notes');
    const outside = path.join(dataDir, 'outside.json');
    fs.writeFileSync(outside, '{"keep":true}');
    const call = await startServer(t, dataDir);

    // a note is a JSON file named after its id
    const created = await call('', { method: 'POST', body: { title: 'Shopping', body: 'Milk' } });
    assert.equal(created.status, 201);
    const note = created.body;
    assert.match(note.id, /^[a-z0-9]{8,32}$/);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(notesDir, `${note.id}.json`), 'utf8')), note);
    const before = (await call('/revision')).body.revision;

    // saving from the version it started from works; from an older one is a conflict
    const saved = await call(`/${note.id}`, { method: 'PUT', body: { body: 'Milk, eggs', baseUpdated: note.updated } });
    assert.equal(saved.status, 200);
    assert.ok(saved.body.updated > note.updated);
    assert.notEqual((await call('/revision')).body.revision, before);
    const stale = await call(`/${note.id}`, { method: 'PUT', body: { body: 'Bread', baseUpdated: note.updated } });
    assert.equal(stale.status, 409);
    assert.equal(stale.body.note.body, 'Milk, eggs');

    // bad fields are refused
    assert.equal((await call('', { method: 'POST', body: { title: 'x'.repeat(201) } })).status, 400);
    assert.equal((await call('', { method: 'POST', body: { body: 42 } })).status, 400);

    // ids that aren't note ids never reach the file system
    const name = path.basename(outside, '.json');
    for (const id of [`..%2F${name}`, `../${name}`, `%2E%2E%2F${name}`, 'UPPERCASE1', 'short']) {
        assert.equal((await call(`/${id}`)).status, 404, id);
        assert.equal((await call(`/${id}`, { method: 'DELETE' })).status, 404, id);
        assert.equal((await call(`/${id}`, { method: 'PUT', body: { body: 'x' } })).status, 404, id);
    }
    assert.equal(fs.readFileSync(outside, 'utf8'), '{"keep":true}');

    // a restarted server has the same notes; a file that isn't a note is skipped
    fs.writeFileSync(path.join(notesDir, 'broken.json'), '{ not json');
    const again = await startServer(t, dataDir);
    const listed = (await again('')).body.notes;
    assert.deepEqual(listed.map((n) => [n.id, n.body]), [[note.id, 'Milk, eggs']]);

    // deleting removes the file
    assert.equal((await again(`/${note.id}`, { method: 'DELETE' })).status, 204);
    assert.equal(fs.existsSync(path.join(notesDir, `${note.id}.json`)), false);
    assert.equal((await again(`/${note.id}`)).status, 404);
});
