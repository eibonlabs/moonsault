/**
 * @module create/create/app-frame
 * @description Opens apps in frames for moonsault create: the accessibility
 * test (`accessibility.js`) and the previews beside components and pages
 * (`previews.js`). Runs in the browser.
 *
 * An app in one of these frames is really running, but nobody is using it, so
 * it can't change what's remembered in the browser: a desktop, for example,
 * would otherwise save its windows squeezed into a small frame over the ones
 * you left open.
 */

/** How long to wait for an app, and for a page to stop changing (milliseconds). */
const WAIT = { app: 15000, quiet: 400, settled: 4000 };

/**
 * Waits.
 *
 * @param {number} time - Milliseconds.
 * @returns {Promise<void>}
 */
const pause = (time) => new Promise((resolve) => setTimeout(resolve, time));

/**
 * Waits until something is so.
 *
 * @param {function(): *} test - Errors count as not yet.
 * @param {number} time - The longest to wait, in milliseconds.
 * @param {AbortSignal} [signal] - Stops waiting, with its reason as an error.
 * @returns {Promise<boolean>} False if it took too long.
 */
const waitUntil = async (test, time, signal) => {
    for (const end = Date.now() + time; ;) {
        signal?.throwIfAborted();
        try {
            if (test()) {
                return true;
            }
        } catch {
            // the page isn't there yet
        }
        if (Date.now() > end) {
            return false;
        }
        await pause(50);
    }
};

/**
 * Waits until a page is finished: it stopped changing for a moment (what it
 * asked a service for has arrived), its fonts are there, and what moves has
 * reached its end.
 *
 * @param {Window} win - The frame's window.
 * @param {AbortSignal} [signal]
 * @param {number} [quiet] - How long it has to stay the same, in milliseconds.
 * @returns {Promise<void>}
 */
const settle = async (win, signal, quiet = WAIT.quiet) => {
    let changed = Date.now();
    const observer = new MutationObserver(() => {
        changed = Date.now();
    });
    observer.observe(win.document, { childList: true, subtree: true, characterData: true });
    try {
        await waitUntil(() => Date.now() - changed >= quiet, WAIT.settled, signal);
    } finally {
        observer.disconnect();
    }
    await Promise.race([win.document.fonts.ready, pause(WAIT.settled)]);
    for (const animation of win.document.getAnimations()) {
        try {
            animation.finish();
        } catch {
            // it never ends: left as it is
        }
    }
};

/**
 * The route whose page an app is showing.
 *
 * @param {HTMLIFrameElement} frame
 * @returns {string|null}
 */
const shownRoute = (frame) => frame.contentDocument.querySelector('#page').getAttribute('data-current-route');

/**
 * Makes a frame for an app. It's skipped by the keyboard and by screen readers.
 *
 * @param {object} options
 * @param {string} options.title - The frame's name.
 * @param {number} options.width - In pixels.
 * @param {number} options.height - In pixels.
 * @returns {HTMLIFrameElement} Not in the page yet.
 */
const makeFrame = ({ title, width, height }) => {
    const frame = document.createElement('iframe');
    frame.title = title;
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    frame.setAttribute('data-moonsault-no-storage', '');
    Object.assign(frame.style, { width: `${width}px`, height: `${height}px`, border: '0', pointerEvents: 'none' });
    return frame;
};

/**
 * Opens an app in a frame that's in the page, and waits until it shows a page.
 *
 * @param {HTMLIFrameElement} frame - From makeFrame.
 * @param {string} address - The app's address, with a route or without, e.g. `/apps/Todo/#/about`.
 * @param {AbortSignal} [signal] - Stops waiting, with its reason as an error.
 * @returns {Promise<boolean>} False if it didn't show a page in time.
 */
const openApp = async (frame, address, signal) => {
    frame.setAttribute('data-moonsault-no-storage', '');
    const { pathname } = new URL(address, window.location.href);
    const disableStorage = () => {
        try {
            if (frame.contentWindow?.location.pathname === pathname) {
                const storage = frame.contentWindow.Storage.prototype;
                for (const name of ['setItem', 'removeItem', 'clear']) {
                    storage[name] = () => {};
                }
                return true;
            }
        } catch {
            // frame not yet navigated to same-origin document
        }
        return false;
    };
    frame.src = address;
    const until = Date.now() + WAIT.app;
    let stubbed = false;
    while (!stubbed && Date.now() < until) {
        signal?.throwIfAborted();
        if (disableStorage()) {
            stubbed = true;
            break;
        }
        await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    if (!stubbed) {
        return false;
    }
    return waitUntil(() => frame.contentWindow.moonsault?.routes && shownRoute(frame), WAIT.app, signal);
};

export { pause, waitUntil, settle, shownRoute, makeFrame, openApp };
