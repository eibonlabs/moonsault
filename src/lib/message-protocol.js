/**
 * @module Message-protocol
 * @description The messages that apps in windows and the desktop send each
 * other with `postMessage` (see messages.js). Pure functions (no DOM), so
 * they can be tested in Node.
 *
 * Every message is an object with `moonsault: PROTOCOL` and a `type`. From an
 * app to the desktop: `hello`, `subscribe`, `unsubscribe`, `handle`,
 * `unhandle`, `publish`, `request`, `response`, `title`, `open`, `close`.
 * From the desktop to an app: `welcome`, `message`, `request`, `response`.
 */

/** Marks moonsault's messages, so other messages sent to the page are ignored. */
const PROTOCOL = 'moonsault-windows/1';

/** Longest topic (characters). */
const MAX_TOPIC = 200;

const TYPES = new Set(['hello', 'welcome', 'subscribe', 'unsubscribe', 'handle', 'unhandle', 'publish',
    'message', 'request', 'response', 'title', 'open', 'close']);

/** Types that need a topic. */
const TOPIC_TYPES = new Set(['subscribe', 'unsubscribe', 'handle', 'unhandle', 'publish', 'message', 'request']);

/**
 * Checks a topic: letters, numbers, and `.:_-/`, e.g. `sensors:temperature`.
 * Subscriptions can end in `*` to match every topic that starts the same way.
 *
 * @param {*} topic
 * @param {object} [options]
 * @param {boolean} [options.pattern] - Allow a `*` at the end.
 * @returns {boolean}
 */
const isValidTopic = (topic, { pattern = false } = {}) => typeof topic === 'string'
    && topic.length > 0
    && topic.length <= MAX_TOPIC
    && (pattern ? /^[\w.:/-]*\*?$/ : /^[\w.:/-]+$/).test(topic);

/**
 * Whether a subscription matches a topic: the same, or a pattern ending in
 * `*` that the topic starts with (`sensors:*` matches `sensors:temperature`;
 * `*` matches everything).
 *
 * @param {string} pattern
 * @param {string} topic
 * @returns {boolean}
 */
const topicMatches = (pattern, topic) => (pattern.endsWith('*') ? topic.startsWith(pattern.slice(0, -1)) : pattern === topic);

/**
 * Checks that something received with postMessage is one of moonsault's
 * messages, with the fields its type needs. Anything else is ignored.
 *
 * @param {*} message
 * @returns {boolean}
 */
const isValidMessage = (message) => {
    if (!message || typeof message !== 'object' || message.moonsault !== PROTOCOL || !TYPES.has(message.type)) {
        return false;
    }
    const pattern = message.type === 'subscribe' || message.type === 'unsubscribe';
    if (TOPIC_TYPES.has(message.type) && !isValidTopic(message.topic, { pattern })) {
        return false;
    }
    if ((message.type === 'request' || message.type === 'response') && typeof message.id !== 'string') {
        return false;
    }
    if (message.type === 'title' && typeof message.title !== 'string') {
        return false;
    }
    if (message.type === 'open' && typeof message.app !== 'string') {
        return false;
    }
    return true;
};

export { PROTOCOL, MAX_TOPIC, isValidTopic, topicMatches, isValidMessage };
