/*
 * Remembers which apps are open and where their windows are, in this browser
 * (localStorage), so the desktop looks the same after a reload.
 */

/**
 * Gives the localStorage key for this desktop's layout.
 *
 * @returns {string} The key.
 */
const key = () => `moonsault:desktop:${moonsault.currentApp}`;

/**
 * Reads the remembered windows: each app's id, where its window was, its
 * state, and which one was active. Empty when nothing was saved, or what was
 * saved can't be read.
 *
 * @returns {Array.<{id: string, geometry: object, state: string, active: boolean}>}
 */
const readLayout = () => {
    try {
        const layout = JSON.parse(localStorage.getItem(key()));
        return Array.isArray(layout) ? layout.filter((entry) => entry && typeof entry.id === 'string') : [];
    } catch {
        return [];
    }
};

/**
 * Remembers the open windows (see readLayout). Does nothing when the browser
 * can't store it (private browsing, full storage).
 *
 * @param {Array.<{id: string, geometry: object, state: string, active: boolean}>} layout - The windows, in order.
 */
const saveLayout = (layout) => {
    try {
        localStorage.setItem(key(), JSON.stringify(layout));
    } catch {
        // storage is full or turned off: the desktop works, it just won't remember
    }
};

export { readLayout, saveLayout };
