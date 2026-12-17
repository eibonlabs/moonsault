/*
 * Helpers for what's shown from code: text in the current language, dates,
 * an item's status, and its photo.
 */

/**
 * Gives the text for a localization key in the current language.
 *
 * @param {string} key - The key in localization.js.
 * @param {object} [values={}] - What to put in the text's {name} placeholders.
 * @returns {string} The text.
 */
const t = (key, values = {}) => {
    const text = moonsault.localization[moonsault.language]?.[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (match, name) => (name in values ? String(values[name]) : match));
};

/**
 * Writes a day as YYYY-MM-DD in the person's own time zone, as date fields do.
 *
 * @param {Date} [date] - The day (today, if left out).
 * @returns {string} The day.
 */
const isoDay = (date = new Date()) => [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
].join('-');

/**
 * Formats a day for the current language.
 *
 * @param {string} value - A day (YYYY-MM-DD), or a date and time (ISO 8601).
 * @returns {string} The day, e.g. "Mar 4, 2026".
 */
const formatDay = (value) => {
    // new Date('2026-03-04') is midnight in UTC, which is the day before in
    // some time zones, so a day on its own is put together from its parts
    const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    const date = day ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])) : new Date(value);
    return new Intl.DateTimeFormat(moonsault.language, { dateStyle: 'medium' }).format(date);
};

/**
 * Gives an item's status: an item is overdue from the day after it's due.
 *
 * @param {object} item - The item.
 * @returns {string} 'available', 'out', or 'overdue'.
 */
const statusOf = (item) => {
    if (!item.checkout) {
        return 'available';
    }
    return item.checkout.due < isoDay() ? 'overdue' : 'out';
};

// the theme's badge for each status and condition
const BADGES = { available: 'success', out: 'accent', overdue: 'danger', good: 'success', repair: 'warning', damaged: 'danger' };

/**
 * Shows a status or a condition in a badge.
 *
 * @param {HTMLElement} element - The element to make a badge.
 * @param {string} kind - 'status' or 'condition'.
 * @param {string} value - Which one, e.g. 'overdue' or 'repair'.
 * @returns {HTMLElement} The same element.
 */
const showBadge = (element, kind, value) => {
    element.className = `badge ${BADGES[value]}`;
    element.textContent = t(`${kind}_${value}`);
    return element;
};

/**
 * Gives the address of an item's photo, or of a drawing for its category if it has none.
 *
 * @param {object} item - The item, or just its { photo, category }.
 * @returns {string} The address.
 */
const photoUrl = ({ photo, category }) => `${moonsault.currentAppPath}${photo || `assets/images/${category}.svg`}`;

/**
 * Gives a message for a request that failed.
 *
 * @param {Error} error - The error from the store.
 * @returns {string} The message, in the current language.
 */
const describeError = (error) => t(['notFound', 'alreadyOut', 'notOut', 'invalid'].includes(error.code) ? `error_${error.code}` : 'error_request');

/**
 * Fills a menu with choices, and keeps the one chosen. Call it again when the
 * language changes.
 *
 * @param {HTMLSelectElement} select - The menu. Options without a data-choice are kept.
 * @param {string} prefix - The start of the choices' localization keys, e.g. 'category'.
 * @param {string[]} choices - The choices.
 */
const fillChoices = (select, prefix, choices) => {
    const chosen = select.value;
    select.querySelectorAll('[data-choice]').forEach((option) => option.remove());
    select.append(...choices.map((choice) => {
        const option = document.createElement('option');
        option.dataset.choice = '';
        option.value = choice;
        option.textContent = t(`${prefix}_${choice}`);
        return option;
    }));
    if (chosen !== '') {
        select.value = chosen;
    }
};

export { t, isoDay, formatDay, statusOf, showBadge, photoUrl, describeError, fillChoices };
