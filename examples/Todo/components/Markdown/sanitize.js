/*
 * A small HTML sanitizer for the markdown component.
 *
 * Markdown can contain raw HTML, so a markdown file (especially one loaded from
 * another site) could include things like <script> tags or onerror handlers.
 * This removes everything that isn't on the allowlists below before the HTML is
 * added to the page.
 *
 * - Allowed elements are kept with only their allowed attributes.
 * - Dangerous elements (and everything inside them) are removed.
 * - Any other element is replaced by its children, so its text is kept.
 * - Links and images may only use http, https, mailto, or relative URLs.
 * - Links get rel="noopener noreferrer", and an <input> (a task list item) is
 *   always a disabled checkbox.
 */

const ALLOWED_TAGS = new Set([
    'a', 'abbr', 'b', 'blockquote', 'br', 'code', 'dd', 'del', 'details', 'div', 'dl', 'dt',
    'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'img', 'input', 'ins', 'kbd', 'li',
    'mark', 'ol', 'p', 'pre', 'q', 's', 'small', 'span', 'strong', 'sub', 'summary', 'sup',
    'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'u', 'ul'
]);

// removed together with their contents
const REMOVED_TAGS = new Set([
    'script', 'style', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'link',
    'meta', 'base', 'template', 'noscript', 'svg', 'math', 'form', 'textarea', 'select',
    'button', 'video', 'audio', 'source', 'track', 'canvas', 'title'
]);

const ALLOWED_ATTRIBUTES = {
    '*': ['title'],
    a: ['href'],
    img: ['src', 'alt', 'width', 'height'],
    input: ['type', 'checked', 'disabled'],
    ol: ['start'],
    td: ['align'],
    th: ['align'],
    code: ['class'],
    details: ['open']
};

const URL_ATTRIBUTES = new Set(['href', 'src']);
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

/**
 * Whether a link or image address is safe to keep: http, https, or mailto
 * (relative addresses count as the page's own).
 *
 * @param {string} value - A URL from an href or src attribute.
 * @returns {boolean} True when the URL is safe to keep.
 */
const isSafeUrl = (value) => {
    try {
        // relative URLs resolve against the page, so they get http(s)
        return ALLOWED_PROTOCOLS.has(new URL(value, document.baseURI).protocol);
    } catch {
        return false;
    }
};

/**
 * Removes the attributes that aren't allowed on an element, and links and
 * image addresses that aren't safe.
 *
 * @param {Element} element - Element whose attributes are cleaned.
 */
const cleanAttributes = (element) => {
    const tag = element.localName;
    const allowed = [...ALLOWED_ATTRIBUTES['*'], ...(ALLOWED_ATTRIBUTES[tag] || [])];

    for (const { name, value } of [...element.attributes]) {
        const keep = allowed.includes(name)
            && (!URL_ATTRIBUTES.has(name) || isSafeUrl(value))
            // only language-xxx classes on code blocks (used for syntax highlighting)
            && (name !== 'class' || /^language-[\w-]+$/.test(value));
        if (!keep) {
            element.removeAttribute(name);
        }
    }

    // the only input markdown creates is a task list checkbox
    if (tag === 'input') {
        element.setAttribute('type', 'checkbox');
        element.setAttribute('disabled', '');
    }

    // links to other sites shouldn't get access to this page
    if (tag === 'a' && element.hasAttribute('href')) {
        element.setAttribute('rel', 'noopener noreferrer');
    }
};

/**
 * Cleans the children of a node, depth first.
 *
 * @param {Node} parent - Node whose children are cleaned.
 */
const cleanChildren = (parent) => {
    for (const node of [...parent.childNodes]) {
        if (node.nodeType === Node.TEXT_NODE) {
            continue;
        }
        if (node.nodeType !== Node.ELEMENT_NODE) {
            // comments, processing instructions, etc.
            node.remove();
            continue;
        }

        const tag = node.localName;
        if (REMOVED_TAGS.has(tag)) {
            node.remove();
            continue;
        }

        cleanChildren(node);

        if (ALLOWED_TAGS.has(tag)) {
            cleanAttributes(node);
        } else {
            node.replaceWith(...node.childNodes);
        }
    }
};

/**
 * Sanitizes an HTML string.
 *
 * @param {string} html - Untrusted HTML.
 * @returns {DocumentFragment} Safe nodes, ready to be added to the page.
 */
const sanitize = (html) => {
    // DOMParser creates an inert document: scripts don't run and images don't load
    const body = new DOMParser().parseFromString(html, 'text/html').body;
    cleanChildren(body);

    const fragment = document.createDocumentFragment();
    fragment.append(...[...body.childNodes].map((node) => document.importNode(node, true)));
    return fragment;
};

export { sanitize };
