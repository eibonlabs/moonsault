// Where an app's files are loaded from (src/lib/utils.js). This decides
// whether moonsault works from a sub directory, from file:// (Electron), and
// that an app name can't point outside the apps directory.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getAppPath } from '../../src/lib/utils.js';

test('apps are found next to the lib directory', () => {
    assert.equal(getAppPath('http://localhost:8080/lib/moonsault.js', 'TestApp'), 'http://localhost:8080/apps/TestApp/');
    assert.equal(getAppPath('https://example.com/my-site/lib/moonsault.js', 'TestApp'), 'https://example.com/my-site/apps/TestApp/');
    assert.equal(getAppPath('file:///home/me/site/lib/moonsault.js', 'TestApp'), 'file:///home/me/site/apps/TestApp/');
});

test('"apps" elsewhere in the URL is not confusing', () => {
    assert.equal(getAppPath('https://myapps.example.com/lib/moonsault.js', 'Shop'), 'https://myapps.example.com/apps/Shop/');
});

test('an app name cannot change the directory', () => {
    assert.equal(getAppPath('http://localhost/lib/moonsault.js', '../x'), 'http://localhost/apps/..%2Fx/');
});
