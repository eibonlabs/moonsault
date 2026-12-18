/**
 * @module localize
 * @description Text in the app's language: `localize(element)` fills in the
 * elements with `data-localize="key"` from `localization.js`, for the
 * current language, and `resolveLanguage` finds the best language for a
 * language code (`en-US` uses `en` when there's no `en-US`). An element
 * whose key has no translation keeps its text; a missing language is
 * reported once in the console.
 */

/** Warnings that have been shown, so each is only shown once. */
const warned = new Set();
/**
 * Shows a warning in the console, unless the same warning was shown before.
 *
 * @param {string} message - The warning.
 */
const warnOnce = (message) => {
    if (!warned.has(message)) {
        warned.add(message);
        console.warn(message);
    }
};

/**
 * Finds the language in the localization data that best matches a language
 * code: an exact match first, then a match ignoring case, then the base
 * language. For example, `en-US` uses `en` when there is no `en-US`.
 *
 * @param {string} language - Language code, e.g. `en-US`.
 * @param {object} localization - Localization data, keyed by language.
 * @returns {string|null} A key of `localization`, or null if none matches.
 */
const resolveLanguage = (language, localization) => {
    if (!language || !localization) {
        return null;
    }
    if (Object.hasOwn(localization, language)) {
        return language;
    }
    const keys = Object.keys(localization);
    const lower = language.toLowerCase();
    const base = lower.split('-')[0];
    return keys.find((key) => key.toLowerCase() === lower)
        || keys.find((key) => key.toLowerCase() === base)
        || keys.find((key) => key.toLowerCase().split('-')[0] === base)
        || null;
};

/**
 * Localizes text by evaluating `data-localize` attributes and retrieving
 * corresponding translations from `moonsault.localization` based on the
 * current `moonsault.language` (or the best match for it, found with
 * `resolveLanguage`, so `en-US` uses `en`). Elements whose key has no
 * translation keep their text.
 *
 * @param {Element} element - The root element to search for localized strings.
 * @returns {Element} The same element, after replacing the text of it and
 *          of each descendant whose `data-localize` key has a translation (any
 *          child elements of those are replaced too).
 * @throws {TypeError} If element isn't an Element.
 */
const localize = (element) => {
    const ElementClass = typeof Element !== 'undefined' ? Element : HTMLElement;
    if (!(element instanceof ElementClass)) {
        throw new TypeError('element must be an Element');
    }

    // the element itself can have data-localize too, e.g. a top-level
    // <h1 data-localize="title"> in a component's template
    const nodes = [...element.querySelectorAll('[data-localize]')];
    if (element.hasAttribute('data-localize')) {
        nodes.unshift(element);
    }
    if (nodes.length === 0) {
        return element;
    }

    const localization = moonsault.localization;
    const language = moonsault.language;

    if (!localization || !language) {
        warnOnce('moonsault: localization or language not set; skipping translation.');
        return element;
    }

    const resolved = Object.hasOwn(localization, language) ? language : resolveLanguage(language, localization);
    const strings = resolved && Object.hasOwn(localization, resolved) ? localization[resolved] : null;
    if (!strings) {
        warnOnce(`moonsault: there is no "${language}" in localization.js; skipping translation.`);
        return element;
    }

    for (const el of nodes) {
        const key = el.getAttribute('data-localize');
        if (!key || !Object.hasOwn(strings, key)) continue;
        const translation = strings[key];
        if (translation !== undefined) {
            el.textContent = translation;
        }
    }

    return element;
};

export { localize, resolveLanguage };
