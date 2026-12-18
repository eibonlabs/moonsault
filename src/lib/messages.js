/**
 * @module Messages
 * @description Messages between apps shown in a desktop's windows, and
 * between those apps and the desktop. Apps can be on different servers.
 *
 * **In an app** (shown in a window), use `desktop`:
 *
 *     import { desktop } from '../../../../lib/messages.js';
 *
 *     if (await desktop.ready) { ... }                       // in a desktop?
 *     desktop.publish('sensors:selected', { id: 'S-12' });    // to every app that subscribes
 *     const stop = desktop.subscribe('sensors:*', (data, from) => { ... });
 *     desktop.handle('sensors:status', async (data, from) => ({ ok: true }));
 *     const status = await desktop.request('sensors:status', { id: 'S-12' });
 *     desktop.setTitle('Sensor S-12');
 *     desktop.open('NetworkManager');
 *
 * **In the desktop**, a `MessageHub` passes messages between the windows of
 * an `<m-desktop>` (the desktop app does this):
 *
 *     const hub = new MessageHub(desktopElement, { openApp: (name) => ... });
 *     hub.start();
 *
 * Messages are sent with `postMessage`. The desktop only accepts messages
 * from iframes in its windows, from the origin each iframe was opened with,
 * and an app only accepts messages from the desktop that welcomed it.
 */
import { PROTOCOL, isValidMessage, isValidTopic, topicMatches } from './message-protocol.js';

/** How long an app waits for a desktop to welcome it before deciding it isn't in one (ms). */
const CONNECT_TIMEOUT = 2000;

/** How long a request waits for an answer by default (ms). */
const REQUEST_TIMEOUT = 5000;

let lastId = 0;
/**
 * Makes an id that's different from every other one made on this page.
 *
 * @param {string} prefix - Put in front of the id, e.g. to tell requests from windows.
 * @returns {string} The id.
 */
const nextId = (prefix) => `${prefix}${Date.now().toString(36)}-${(lastId += 1)}`;

/**
 * Gives the text of an error, or of anything else thrown.
 *
 * @param {*} err - What was thrown.
 * @returns {string} The error's message, or the value as text.
 */
const errorMessage = (err) => (err instanceof Error ? err.message : String(err));

// ---------------------------------------------------------------------------
// In an app

const inFrame = typeof window !== 'undefined' && window.parent !== window;
let hostOrigin = null;
let windowId = null;
let pendingWelcome = null;
let resolveReady;
const ready = new Promise((resolve) => {
    resolveReady = resolve;
});
/** topic pattern -> Set of callbacks */
const subscriptions = new Map();
/** topic -> handler */
const handlers = new Map();
/** request id -> { resolve, reject, timer } */
const pending = new Map();

/**
 * Sends a message to the desktop that welcomed this app (adding the protocol marker).
 *
 * @param {object} message - The message, with its type and fields.
 */
const sendToHost = (message) => {
    window.parent.postMessage({ moonsault: PROTOCOL, ...message }, hostOrigin);
};

/**
 * Sends when connected; waits for the desktop if it may still come.
 *
 * @param {object} message - The message, with its type and fields.
 * @returns {Promise<boolean>} True if it was sent, false if the app isn't in a desktop.
 */
const whenConnected = async (message) => {
    if (hostOrigin || await ready) {
        sendToHost(message);
        return true;
    }
    return false;
};

/**
 * Tells whether the app may talk to a desktop at this origin: any desktop,
 * unless the app's config.js lists the allowed ones in `desktopOrigins`.
 *
 * @param {string} origin - The desktop's origin.
 * @returns {boolean} True if it's allowed.
 */
const allowedDesktop = (origin) => {
    const allowed = window.moonsault?.config?.desktopOrigins;
    return !Array.isArray(allowed) || allowed.includes(origin);
};

/**
 * Handles a desktop's welcome: the first allowed desktop to welcome the app
 * becomes the one it talks to, and is told what the app subscribes to and
 * answers.
 *
 * @param {MessageEvent} event - The welcome message's event.
 */
const onWelcome = (event) => {
    // Wait for setupApp() to load config (if moonsault is present) before trusting any desktop
    if (window.moonsault && window.moonsault.config === null) {
        pendingWelcome = event;
        return;
    }
    pendingWelcome = null;
    // the first desktop to welcome the app is the one it talks to (reject opaque 'null' origins)
    if (!event.origin || event.origin === 'null' || (hostOrigin && event.origin !== hostOrigin) || !allowedDesktop(event.origin)) {
        return;
    }
    hostOrigin = event.origin;
    windowId = event.data.windowId ?? null;
    // (again, after a welcome that came later) tell the desktop what this app listens for
    for (const topic of subscriptions.keys()) {
        sendToHost({ type: 'subscribe', topic });
    }
    for (const topic of handlers.keys()) {
        sendToHost({ type: 'handle', topic });
    }
    resolveReady(true);
};

/**
 * Answers a request with the handler for its topic, sending back the result
 * or the error.
 *
 * @param {object} message - The request.
 * @param {string} message.id - The request's id, sent back with the answer.
 * @param {string} message.topic - The topic.
 * @param {*} message.data - The request's data, passed to the handler.
 * @param {object} message.from - The app that sent it, passed to the handler.
 * @returns {Promise<void>}
 */
const onRequest = async ({ id, topic, data, from }) => {
    const handler = handlers.get(topic);
    try {
        if (!handler) {
            throw new Error(`This app doesn't answer "${topic}".`);
        }
        sendToHost({ type: 'response', id, result: await handler(data, from) });
    } catch (err) {
        sendToHost({ type: 'response', id, error: errorMessage(err) });
    }
};

/**
 * Settles the pending request that an answer is for (ignored if there's none,
 * e.g. it timed out).
 *
 * @param {object} message - The answer.
 * @param {string} message.id - The request's id.
 * @param {*} [message.result] - The result, when it succeeded.
 * @param {string} [message.error] - The error message, when it failed.
 */
const onResponse = ({ id, result, error }) => {
    const request = pending.get(id);
    if (!request) {
        return;
    }
    pending.delete(id);
    clearTimeout(request.timer);
    if (error !== undefined) {
        request.reject(new Error(error));
    } else {
        request.resolve(result);
    }
};

/**
 * Handles a message from the parent window in an app: a welcome, or (from the
 * desktop that welcomed it) a message for its subscribers, a request, or an
 * answer.
 *
 * @param {MessageEvent} event - The message's event.
 */
const onAppMessage = (event) => {
    if (event.source !== window.parent || !isValidMessage(event.data)) {
        return;
    }
    const message = event.data;
    if (message.type === 'welcome') {
        onWelcome(event);
        return;
    }
    if (event.origin !== hostOrigin || !allowedDesktop(event.origin)) {
        return;
    }
    if (message.type === 'message') {
        for (const [pattern, callbacks] of subscriptions) {
            if (topicMatches(pattern, message.topic)) {
                for (const callback of [...callbacks]) {
                    try {
                        callback(message.data, message.from, message.topic);
                    } catch (err) {
                        console.error(`moonsault: a subscriber to "${pattern}" failed.`, err);
                    }
                }
            }
        }
    } else if (message.type === 'request') {
        onRequest(message);
    } else if (message.type === 'response') {
        onResponse(message);
    }
};

if (inFrame) {
    window.addEventListener('message', onAppMessage);
    window.addEventListener('moonsault:config', () => {
        if (pendingWelcome) {
            const event = pendingWelcome;
            pendingWelcome = null;
            onWelcome(event);
        }
    });
    // the desktop's origin isn't known yet; "hello" carries nothing else
    window.parent.postMessage({ moonsault: PROTOCOL, type: 'hello' }, '*');
    setTimeout(() => {
        pendingWelcome = null;
        resolveReady(false);
    }, CONNECT_TIMEOUT);
} else {
    resolveReady(false);
}

/**
 * Throws an explanatory error if a topic isn't valid.
 *
 * @param {*} topic - The topic.
 * @param {object} [options]
 * @param {boolean} [options.pattern=false] - Allows a `*` at the end.
 * @throws {TypeError} If the topic isn't valid.
 */
const checkTopic = (topic, options) => {
    if (!isValidTopic(topic, options)) {
        throw new TypeError(`moonsault: "${topic}" isn't a valid topic. Use letters, numbers, and . : _ - /, e.g. "sensors:selected"${options?.pattern ? ', with an optional * at the end' : ''}.`);
    }
};

/**
 * The desktop, as seen from an app in one of its windows.
 */
const desktop = {
    /** Resolves to true once a desktop has welcomed this app, or false if it isn't in one. */
    ready,

    /** True when this app is in a desktop's window (after `ready`). */
    get inWindow() {
        return hostOrigin !== null;
    },

    /** The desktop's origin, e.g. `https://desktop.example.internal`, or null. */
    get origin() {
        return hostOrigin;
    },

    /** This window's id in the desktop, or null. */
    get windowId() {
        return windowId;
    },

    /**
     * Sends data to every other app that subscribes to the topic. The data
     * can be anything `postMessage` can copy (no functions or elements).
     *
     * @param {string} topic - e.g. `sensors:selected`.
     * @param {*} [data]
     * @returns {Promise<boolean>} False if the app isn't in a desktop.
     * @throws {TypeError} If the topic isn't valid.
     */
    publish(topic, data) {
        checkTopic(topic);
        return whenConnected({ type: 'publish', topic, data });
    },

    /**
     * Calls back with the data of every message on a topic from other apps.
     *
     * @param {string} topic - A topic, or a pattern ending in `*`, e.g. `sensors:*`.
     * @param {function(*, {app: string, title: string, origin: string, windowId: string}, string)} callback
     *        Gets the data, who sent it, and the topic.
     * @returns {function} Call it to stop.
     * @throws {TypeError} If the topic isn't a valid topic or pattern.
     */
    subscribe(topic, callback) {
        checkTopic(topic, { pattern: true });
        if (!subscriptions.has(topic)) {
            subscriptions.set(topic, new Set());
            if (hostOrigin) {
                sendToHost({ type: 'subscribe', topic });
            }
        }
        subscriptions.get(topic).add(callback);
        return () => {
            const callbacks = subscriptions.get(topic);
            if (callbacks?.delete(callback) && callbacks.size === 0) {
                subscriptions.delete(topic);
                if (hostOrigin) {
                    sendToHost({ type: 'unsubscribe', topic });
                }
            }
        };
    },

    /**
     * Answers requests on a topic from other apps. One handler per topic in
     * an app; when several apps answer the same topic, the desktop asks the
     * one that was opened first.
     *
     * @param {string} topic
     * @param {function(*, object): *} handler - Gets the data and who asked;
     *        returns the answer (or a promise of it). An error it throws is
     *        passed back to the app that asked.
     * @returns {function} Call it to stop answering.
     * @throws {TypeError} If the topic isn't valid.
     */
    handle(topic, handler) {
        checkTopic(topic);
        handlers.set(topic, handler);
        if (hostOrigin) {
            sendToHost({ type: 'handle', topic });
        }
        return () => {
            if (handlers.get(topic) === handler) {
                handlers.delete(topic);
                if (hostOrigin) {
                    sendToHost({ type: 'unhandle', topic });
                }
            }
        };
    },

    /**
     * Asks another app (or the desktop) and waits for the answer.
     *
     * @param {string} topic
     * @param {*} [data]
     * @param {object} [options]
     * @param {number} [options.timeout=5000] - How long to wait (ms).
     * @returns {Promise<*>} The answer. Rejects if the app isn't in a desktop,
     *          the topic isn't valid, nothing answers the topic, the answer fails, or
     *          it takes too long.
     */
    async request(topic, data, { timeout = REQUEST_TIMEOUT } = {}) {
        checkTopic(topic);
        if (!hostOrigin && !await ready) {
            throw new Error('This app isn\'t in a desktop.');
        }
        const id = nextId('r');
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                pending.delete(id);
                reject(new Error(`No answer to "${topic}" in ${timeout} ms.`));
            }, timeout);
            pending.set(id, { resolve, reject, timer });
            try {
                sendToHost({ type: 'request', id, topic, data });
            } catch (err) {
                clearTimeout(timer);
                pending.delete(id);
                reject(err);
            }
        });
    },

    /**
     * Changes the title of this app's window.
     *
     * @param {string} title
     * @returns {Promise<boolean>} False if the app isn't in a desktop.
     */
    setTitle(title) {
        return whenConnected({ type: 'title', title: String(title) });
    },

    /**
     * Asks the desktop to open an app (or bring its window to the front).
     *
     * @param {string} app - The app's name, e.g. `NetworkManager`.
     * @returns {Promise<boolean>} False if the app isn't in a desktop.
     */
    open(app) {
        return whenConnected({ type: 'open', app: String(app) });
    },

    /**
     * Closes this app's window.
     *
     * @returns {Promise<boolean>} False if the app isn't in a desktop.
     */
    close() {
        return whenConnected({ type: 'close' });
    },
};

// ---------------------------------------------------------------------------
// In the desktop

/** Longest window title an app can set. */
const MAX_TITLE = 200;

/** How long the desktop keeps track of a request it passed on (ms). */
const HUB_REQUEST_TIMEOUT = 60000;

/**
 * Passes messages between the apps in a desktop's windows (iframes opened
 * with `desktop.open({ url })`), and lets the desktop take part too.
 */
class MessageHub {
    #desktop;
    #openApp;
    /** window -> { subscriptions: Set, handlers: Set } */
    #apps = new Map();
    /** the desktop's own subscriptions: pattern -> Set of callbacks */
    #subscriptions = new Map();
    /** the desktop's own handlers: topic -> handler */
    #handlers = new Map();
    /** requests passed on to an app: id -> { from, id, to, timer } */
    #requests = new Map();
    #ids = new WeakMap();

    /**
     * Makes a hub for a desktop's windows. It only keeps the desktop and the
     * options: call `start()` to begin passing messages.
     *
     * @param {HTMLElement} desktopElement - The `<m-desktop>`.
     * @param {object} [options]
     * @param {function(string, HTMLElement)} [options.openApp] - Opens an app by name
     *        when an app asks with `desktop.open(name)`. Gets the name and the asking window.
     */
    constructor(desktopElement, { openApp } = {}) {
        this.#desktop = desktopElement;
        this.#openApp = openApp;
    }

    /** Starts passing messages. */
    start() {
        window.addEventListener('message', this.#onMessage);
        // welcome each app when its page loads (load doesn't bubble, but it can be captured)
        this.#desktop.addEventListener('load', this.#onFrameLoad, true);
        this.#desktop.addEventListener('m-desktop-change', this.#forgetClosed);
        for (const win of this.#desktop.windows) {
            this.#welcome(win);
        }
    }

    /** Stops passing messages. */
    stop() {
        window.removeEventListener('message', this.#onMessage);
        this.#desktop.removeEventListener('load', this.#onFrameLoad, true);
        this.#desktop.removeEventListener('m-desktop-change', this.#forgetClosed);
        for (const request of this.#requests.values()) {
            clearTimeout(request.timer);
        }
        this.#requests.clear();
    }

    /**
     * Sends data to every app that subscribes to the topic, and to the
     * desktop's own subscribers (`subscribe`).
     *
     * @param {string} topic
     * @param {*} [data]
     * @throws {TypeError} If the topic isn't valid.
     */
    publish(topic, data) {
        checkTopic(topic);
        this.#deliver(topic, data, { app: '', title: '', origin: location.origin, windowId: null }, null);
    }

    /**
     * Calls back with the data of every message on a topic from the apps.
     *
     * @param {string} topic - A topic, or a pattern ending in `*`.
     * @param {function(*, object, string)} callback - Gets the data, who sent it, and the topic.
     * @returns {function} Call it to stop.
     * @throws {TypeError} If the topic isn't a valid topic or pattern.
     */
    subscribe(topic, callback) {
        checkTopic(topic, { pattern: true });
        if (!this.#subscriptions.has(topic)) {
            this.#subscriptions.set(topic, new Set());
        }
        this.#subscriptions.get(topic).add(callback);
        return () => {
            const set = this.#subscriptions.get(topic);
            set?.delete(callback);
            if (set && set.size === 0) {
                this.#subscriptions.delete(topic);
            }
        };
    }

    /**
     * Answers requests on a topic from the apps, when no app answers it.
     *
     * @param {string} topic
     * @param {function(*, object): *} handler - Gets the data and who asked; returns the answer.
     * @returns {function} Call it to stop answering.
     * @throws {TypeError} If the topic isn't valid.
     */
    handle(topic, handler) {
        checkTopic(topic);
        this.#handlers.set(topic, handler);
        return () => {
            if (this.#handlers.get(topic) === handler) {
                this.#handlers.delete(topic);
            }
        };
    }

    /** The iframe in a window, if it has one. */
    #frameOf(win) {
        return win.content?.querySelector(':scope > iframe') || null;
    }

    /**
     * The origin an app's messages must come from: its iframe's address, or
     * "null" when it's sandboxed without allow-same-origin.
     */
    #expectedOrigin(frame) {
        const sandbox = frame.getAttribute('sandbox');
        if (sandbox !== null && !sandbox.toLowerCase().split(/\s+/).includes('allow-same-origin')) {
            return 'null';
        }
        try {
            return new URL(frame.src, location.href).origin;
        } catch {
            return null;
        }
    }

    #post(win, message) {
        const frame = this.#frameOf(win);
        const origin = frame && this.#expectedOrigin(frame);
        if (!origin || !frame.contentWindow) {
            return;
        }
        // an opaque ("null") origin can only be reached with "*"; the message
        // still only goes to this iframe's window
        frame.contentWindow.postMessage({ moonsault: PROTOCOL, ...message }, origin === 'null' ? '*' : origin);
    }

    #idOf(win) {
        if (!this.#ids.has(win)) {
            this.#ids.set(win, nextId('w'));
        }
        return this.#ids.get(win);
    }

    #who(win) {
        const frame = this.#frameOf(win);
        return {
            app: win.dataset.appName || win.dataset.app || '',
            title: win.title,
            origin: frame ? this.#expectedOrigin(frame) : '',
            windowId: this.#idOf(win),
        };
    }

    #welcome(win) {
        if (this.#frameOf(win)) {
            this.#post(win, { type: 'welcome', windowId: this.#idOf(win) });
        }
    }

    #cancelRequestsFor(win) {
        for (const [id, request] of [...this.#requests.entries()]) {
            if (request.to === win || request.from === win) {
                this.#requests.delete(id);
                clearTimeout(request.timer);
                if (request.to === win && request.from?.isConnected) {
                    this.#post(request.from, { type: 'response', id: request.id, error: 'The window closed before answering.' });
                }
            }
        }
    }

    #onFrameLoad = (event) => {
        const win = event.target instanceof HTMLIFrameElement ? event.target.closest('m-window') : null;
        if (win?.parentElement === this.#desktop) {
            // a new page in the iframe starts with nothing subscribed
            this.#apps.delete(win);
            this.#cancelRequestsFor(win);
            this.#welcome(win);
        }
    };

    #forgetClosed = () => {
        const open = new Set(this.#desktop.windows);
        for (const win of this.#apps.keys()) {
            if (!open.has(win)) {
                this.#apps.delete(win);
                this.#cancelRequestsFor(win);
            }
        }
        // also cancel pending requests from/to closed windows that never subscribed or handled
        for (const request of [...this.#requests.values()]) {
            if (request.from && !open.has(request.from)) {
                this.#cancelRequestsFor(request.from);
            }
            if (request.to && !open.has(request.to)) {
                this.#cancelRequestsFor(request.to);
            }
        }
    };

    /** Finds the window whose iframe sent a message, if it came from the right origin. */
    #sender(event) {
        for (const win of this.#desktop.windows) {
            const frame = this.#frameOf(win);
            if (frame && frame.contentWindow === event.source) {
                return this.#expectedOrigin(frame) === event.origin ? win : null;
            }
        }
        return null;
    }

    #state(win) {
        if (!this.#apps.has(win)) {
            this.#apps.set(win, { subscriptions: new Set(), handlers: new Set() });
        }
        return this.#apps.get(win);
    }

    #deliver(topic, data, from, sender) {
        for (const [win, state] of this.#apps) {
            if (win !== sender && win.isConnected && [...state.subscriptions].some((pattern) => topicMatches(pattern, topic))) {
                try {
                    this.#post(win, { type: 'message', topic, data, from });
                } catch (err) {
                    console.error(`moonsault: couldn't deliver "${topic}" to a window.`, err);
                }
            }
        }
        for (const [pattern, callbacks] of this.#subscriptions) {
            if (topicMatches(pattern, topic)) {
                for (const callback of [...callbacks]) {
                    try {
                        callback(data, from, topic);
                    } catch (err) {
                        console.error(`moonsault: the desktop's subscriber to "${pattern}" failed.`, err);
                    }
                }
            }
        }
    }

    async #request(sender, { id, topic, data }) {
        const from = this.#who(sender);
        const answer = (reply) => this.#post(sender, { type: 'response', id, ...reply });
        // the first other app (in the order they were opened) that answers the topic
        const to = this.#desktop.windows.find((win) => win !== sender && this.#apps.get(win)?.handlers.has(topic));
        if (to) {
            const forwardId = nextId('h');
            const timer = setTimeout(() => {
                this.#requests.delete(forwardId);
                answer({ error: `No answer to "${topic}".` });
            }, HUB_REQUEST_TIMEOUT);
            this.#requests.set(forwardId, { from: sender, id, to, timer });
            this.#post(to, { type: 'request', id: forwardId, topic, data, from });
            return;
        }
        const handler = this.#handlers.get(topic);
        if (!handler) {
            answer({ error: `Nothing in the desktop answers "${topic}".` });
            return;
        }
        try {
            answer({ result: await handler(data, from) });
        } catch (err) {
            answer({ error: errorMessage(err) });
        }
    }

    #response(sender, { id, result, error }) {
        const request = this.#requests.get(id);
        // only the app that was asked can answer
        if (!request || request.to !== sender) {
            return;
        }
        this.#requests.delete(id);
        clearTimeout(request.timer);
        this.#post(request.from, { type: 'response', id: request.id, ...(error !== undefined ? { error: String(error) } : { result }) });
    }

    #onMessage = (event) => {
        if (!isValidMessage(event.data)) {
            return;
        }
        const win = this.#sender(event);
        if (!win) {
            return;
        }
        const message = event.data;
        switch (message.type) {
            case 'hello':
                this.#apps.delete(win);
                this.#welcome(win);
                break;
            case 'subscribe':
                this.#state(win).subscriptions.add(message.topic);
                break;
            case 'unsubscribe':
                this.#state(win).subscriptions.delete(message.topic);
                break;
            case 'handle':
                this.#state(win).handlers.add(message.topic);
                break;
            case 'unhandle':
                this.#state(win).handlers.delete(message.topic);
                break;
            case 'publish':
                this.#deliver(message.topic, message.data, this.#who(win), win);
                break;
            case 'request':
                this.#request(win, message);
                break;
            case 'response':
                this.#response(win, message);
                break;
            case 'title':
                win.title = message.title.slice(0, MAX_TITLE);
                break;
            case 'open':
                this.#openApp?.(message.app, win);
                break;
            case 'close':
                win.close();
                break;
            default:
                break;
        }
    };
}

export { desktop, MessageHub };
