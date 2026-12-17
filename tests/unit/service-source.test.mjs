// Backend service code and each app's saved data must never reach the browser
// (server/service-source.js). The development server uses isServerOnlyRequest
// to refuse requests, and the build uses isServerOnlyPath to leave them out of
// public/.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import rules from '../../server/service-source.js';

const { isServiceSourceFile, isServiceSourceRequest, isServerOnlyRequest, isServerOnlyPath } = rules;

test('requests for service code are refused', () => {
    for (const path of [
        '/apps/Todo/api/services.js',
        '/apps/Todo/api/services/todos.js',
        '/apps/Todo/api/services/todos.mjs',
        '/apps/Todo/api/services/todos.cjs',
        '/apps/Todo/api/services.js.map',
    ]) {
        assert.equal(isServiceSourceRequest(path), true, path);
    }
});

test('encoding and casing tricks are refused too', () => {
    for (const path of [
        '/apps/Todo/api/services%2Ejs',   // encoded dot
        '/apps/Todo/API/Services.JS',     // casing
        '/apps/Todo/%61pi/services.js',   // encoded "a" in api
        '/apps/Todo/api%2Fservices.js',   // encoded slash
        '/apps/Todo/api\\services.js',    // backslash
        '/apps/Todo/api/%E0%A4%A',        // bad encoding
    ]) {
        assert.equal(isServiceSourceRequest(path), true, path);
    }
});

test('data files and front-end code are still served', () => {
    for (const path of ['/apps/Todo/api/seed.json', '/apps/Todo/api/data.xml', '/apps/Todo/app.js', '/lib/moonsault.js', '/apps/Todo/components/Api/index.js', '/apps/Todo/pages/Api/api.js']) {
        assert.equal(isServiceSourceRequest(path), false, path);
    }
});

test('the build leaves service code out and copies data files', () => {
    for (const file of ['services.js', 'todos.mjs', 'todos.cjs', 'services.js.map', 'SERVICES.JS']) {
        assert.equal(isServiceSourceFile(file), true, file);
    }
    for (const file of ['seed.json', 'data.csv', 'readme.md', 'services']) {
        assert.equal(isServiceSourceFile(file), false, file);
    }
});

test('each app\'s data folder is refused and left out of the build, in any encoding', () => {
    for (const path of [
        '/apps/Notes/data/notes/1a2b3c4d.json',
        '/apps/Notes/data/',
        '/apps/Notes/data',
        '/apps/Notes/DATA/inventory.json',     // casing
        '/apps/Notes/%64ata/inventory.json',   // encoded "d"
        '/apps/Notes/data%2Finventory.json',   // encoded slash
        '/apps/Notes/data\\inventory.json',    // backslash
        '/apps/Notes/api/services.js',         // service code, as before
    ]) {
        assert.equal(isServerOnlyRequest(path), true, path);
    }
    assert.equal(isServerOnlyPath('apps/Notes/data/notes/1a2b3c4d.json'), true);
    // a component or page named Data, or a file called data, is the app's own code
    for (const path of ['/apps/Notes/components/Data/index.js', '/apps/Notes/pages/Data/html.js', '/apps/Notes/data.json', '/apps/Notes/api/data.json', '/data/apps/x.json']) {
        assert.equal(isServerOnlyRequest(path), false, path);
    }
});
