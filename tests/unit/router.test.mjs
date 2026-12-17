// URL parameters and navigation (src/lib/router.js). Parameters come from
// users and links, so they must survive encoding round trips intact.
import assert from 'node:assert/strict';
import { test } from 'node:test';

globalThis.window = { location: { href: 'http://localhost/#/home', hash: '#/home' } };
globalThis.moonsault = { params: {} };

const { getRouteFromURL, buildQueryString, parseQueryString, setParamsFromUrl, navigate } =
    await import('../../src/lib/router.js');

test('the route is the part of the hash before ?', () => {
    window.location.href = 'http://localhost/#/detail?id=3';
    assert.equal(getRouteFromURL(), '#/detail');
    window.location.href = 'http://localhost/';
    assert.equal(getRouteFromURL(), '');
});

test('special characters survive a round trip through the URL', () => {
    const params = { name: 'Jane Doe', q: 'a&b=c', 'odd key': '100%', emoji: '🌙' };
    const query = buildQueryString(params);
    assert.ok(query.startsWith('?') && !query.includes(' '));
    assert.deepEqual({ ...parseQueryString(query.slice(1)) }, params);
    assert.equal(Object.getPrototypeOf(parseQueryString(query.slice(1))), null);
    assert.equal(buildQueryString({}), '');
});

test('odd query strings are read without errors', () => {
    // '=' inside a value, a missing value, and bad encoding (kept as it is)
    assert.deepEqual({ ...parseQueryString('a=1=2&b&c=%E0%A4%A') }, { a: '1=2', b: '', c: '%E0%A4%A' });
    assert.deepEqual({ ...parseQueryString('') }, {});
    assert.equal(parseQueryString('__proto__=polluted').toString, undefined);
});

test('parameters are read from the hash, not the page query string', () => {
    window.location.href = 'http://localhost/?utm=x#/search?term=moon%20sault&page=2';
    setParamsFromUrl();
    assert.deepEqual({ ...moonsault.params }, { term: 'moon sault', page: '2' });
    window.location.href = 'http://localhost/#/search';
    setParamsFromUrl();
    assert.deepEqual({ ...moonsault.params }, {});
});

test('navigate() uses exactly the parameters it is given', () => {
    navigate('#/detail', { id: 3, q: 'a b' });
    assert.equal(window.location.hash, '#/detail?id=3&q=a%20b');
    navigate('#/home');
    assert.equal(window.location.hash, '#/home');
});

test('the parameters can only be changed by navigating', () => {
    window.location.href = 'http://localhost/#/list?page=2';
    setParamsFromUrl();
    assert.ok(Object.isFrozen(moonsault.params));
    // keeping the current parameters and changing one
    navigate('#/list', { ...moonsault.params, sort: 'name' });
    assert.equal(window.location.hash, '#/list?page=2&sort=name');
});
