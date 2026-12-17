/**
 * @module build/build-tools
 * @description Small helpers for the build, such as `debounce` for watch mode.
 */

/**
 * Creates a debounced version of the provided function.
 * The returned wrapper delays invoking `fn` until after `ms` milliseconds have elapsed since the last call.
 *
 * @param {Function} fn - Function to debounce.
 * @param {number} ms - Delay in milliseconds.
 * @returns {Function} Debounced function.
 */
const debounce = (fn, ms) => {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), ms);
    };
};

module.exports = { debounce };
