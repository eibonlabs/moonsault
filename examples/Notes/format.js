/*
 * Helpers for text that's set from code: translations, dates, and a note's
 * title and preview.
 */

/**
 * Gives the text for a localization key in the current language. {name} in
 * the text is replaced with values.name.
 *
 * @param {string} key - The key in localization.js (shown as it is if there's no text for it).
 * @param {object} [values={}] - Values for the {name} placeholders.
 * @returns {string} The text.
 */
const t = (key, values = {}) => {
    const strings = moonsault.localization[moonsault.language] || {};
    const text = strings[key] !== undefined ? strings[key] : key;
    return text.replace(/\{(\w+)\}/g, (match, name) => (name in values ? String(values[name]) : match));
};

/**
 * Formats when a note was last edited, for the list: the time for today's
 * notes, the date for older ones.
 *
 * @param {number} time - Milliseconds since 1970.
 * @returns {string} The formatted time or date.
 */
const shortDate = (time) => {
    const date = new Date(time);
    const today = new Date().toDateString() === date.toDateString();
    const options = today ? { timeStyle: 'short' } : { dateStyle: 'medium' };
    return new Intl.DateTimeFormat(moonsault.language, options).format(date);
};

/**
 * Formats a date and time (medium date, short time) for the current language.
 *
 * @param {number} time - Milliseconds since 1970.
 * @returns {string} The formatted date and time.
 */
const longDate = (time) => new Intl.DateTimeFormat(moonsault.language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(time));

/**
 * Gives a note's title, or "Untitled" (in the current language) if it has none.
 *
 * @param {object} note - The note, with its title.
 * @returns {string} The title.
 */
const noteTitle = (note) => note.title.trim() || t('untitled');

/**
 * Gives the start of a note's text, on one line, for the list (or "empty
 * note" in the current language).
 *
 * @param {object} note - The note, with its body.
 * @returns {string} Up to 120 characters of the text.
 */
const notePreview = (note) => note.body.replace(/\s+/g, ' ').trim().slice(0, 120) || t('emptyNote');

export { t, shortDate, longDate, noteTitle, notePreview };
