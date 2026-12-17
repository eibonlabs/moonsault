// Translations (src/lib/localize.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';

// localize() checks `element instanceof HTMLElement`
globalThis.HTMLElement = class HTMLElement {};
globalThis.moonsault = { localization: { en: { greeting: 'Hello' } }, language: 'en' };

const { localize, resolveLanguage } = await import('../../src/lib/localize.js');

/** A stand-in element with data-localize="greeting" on it and the given children. */
const element = ({ children = [], text = '', self = true } = {}) => Object.assign(new HTMLElement(), {
    querySelectorAll: () => children,
    hasAttribute: (name) => self && name === 'data-localize',
    getAttribute: (name) => (name === 'data-localize' ? 'greeting' : null),
    textContent: text,
});

test('elements with data-localize are translated, including the element itself', () => {
    moonsault.language = 'en';
    const child = element();
    const parent = element({ children: [child], text: 'fallback' });
    assert.equal(localize(parent), parent);
    assert.equal(parent.textContent, 'Hello');
    assert.equal(child.textContent, 'Hello');
});

test('languages are matched exactly, then ignoring case, then by base language', () => {
    const data = { en: {}, es: {}, 'pt-BR': {} };
    assert.equal(resolveLanguage('en', data), 'en');
    assert.equal(resolveLanguage('en-US', data), 'en');
    assert.equal(resolveLanguage('ES', data), 'es');
    assert.equal(resolveLanguage('pt', data), 'pt-BR');
    assert.equal(resolveLanguage('fr', data), null);
    assert.equal(resolveLanguage(null, data), null);
});

test('a regional language uses its base language', () => {
    moonsault.language = 'en-GB';
    const el = element();
    localize(el);
    assert.equal(el.textContent, 'Hello');
});

test('a missing language leaves the text alone instead of failing', (t) => {
    t.mock.method(console, 'warn', () => {});
    moonsault.language = 'fr';
    const el = element({ text: 'fallback' });
    localize(el);
    assert.equal(el.textContent, 'fallback');
});

test('only elements can be localized', () => {
    assert.throws(() => localize({}), TypeError);
});
