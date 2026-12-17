/*
 * Helpers for text that's set from code: translations, and numbers, money,
 * and dates formatted for the current language.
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
 * Gives a message for a failed request from the store, in the current
 * language: its validation problems, or a general "request failed" message.
 *
 * @param {Error} error - The error from the store, with its problems ({ field, code }).
 * @returns {string} The message.
 */
const describeError = (error) => {
    const problems = (error && error.problems) || [];
    if (problems.length === 0) {
        return `${t('requestFailed')} ${t('tryAgain')}`;
    }
    return problems.map((problem) => t(`problem_${problem.field}_${problem.code}`, problem)).join(' ');
};

/**
 * Formats an amount of money in the config's currency, for the current language.
 *
 * @param {number} value - The amount.
 * @returns {string} The formatted amount.
 */
const money = (value) => new Intl.NumberFormat(moonsault.language, { style: 'currency', currency: moonsault.config.currency }).format(value);

/**
 * Formats a number for the current language.
 *
 * @param {number} value - The number.
 * @returns {string} The formatted number.
 */
const count = (value) => new Intl.NumberFormat(moonsault.language).format(value);

/**
 * Formats a date and time (medium date, short time) for the current language.
 *
 * @param {string} iso - The date and time as an ISO 8601 string.
 * @returns {string} The formatted date and time.
 */
const date = (iso) => new Intl.DateTimeFormat(moonsault.language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

/**
 * Gives an item's stock level: out of stock, low (at or below its reorder
 * level), or neither.
 *
 * @param {object} item - The item, with its quantity and reorderLevel.
 * @returns {string} 'out', 'low', or ''.
 */
const stockLevel = (item) => {
    if (item.quantity === 0) {
        return 'out';
    }
    return item.quantity <= item.reorderLevel ? 'low' : '';
};

export { t, describeError, money, count, date, stockLevel };
