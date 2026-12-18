/**
 * @module server/api-docs/explorer
 * @description The API explorer at `/api/docs/` (served by `server/api-docs.js`):
 * lists the endpoints from `endpoints.json`, one app at a time (chosen in the
 * sidebar, or all of them), shows what each one takes and sends back, and sends
 * requests to try them. Text from the comments is always added as text, never as HTML.
 */

const list = document.querySelector('#list');
const detail = document.querySelector('#detail');
const filter = document.querySelector('#filter');
const picker = document.querySelector('#app-picker');

/** The picker's value for showing every app's endpoints at once. */
const ALL_APPS = '*';

/** The app whose endpoints the list shows, or ALL_APPS; null until one is shown. */
let chosen = null;

/** What endpoints.json sent: { apps: [{ name, endpoints, types, problems }] }. */
let data = { apps: [] };

/** Methods that usually send a body. */
const BODY_METHODS = new Set(['POST', 'PUT', 'PATCH']);

/**
 * Makes an element with attributes and children (strings become text).
 *
 * @param {string} tag
 * @param {object} [attributes] - Attributes to set; `className` sets the class.
 * @param {...(Node|string|null)} children - Nulls are left out.
 * @returns {HTMLElement}
 */
const el = (tag, attributes = {}, ...children) => {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) {
        if (value === undefined || value === null || value === false) {
            continue;
        }
        if (name === 'className') {
            element.className = value;
        } else {
            element.setAttribute(name, value === true ? '' : value);
        }
    }
    element.append(...children.filter((child) => child !== null && child !== undefined));
    return element;
};

/**
 * Shows text from a comment: paragraphs, with `code` in backticks.
 *
 * @param {string} text
 * @returns {DocumentFragment}
 */
const prose = (text) => {
    const fragment = document.createDocumentFragment();
    for (const paragraph of String(text || '').split(/\n\s*\n/)) {
        if (!paragraph.trim()) {
            continue;
        }
        fragment.append(el('p', {}, ...inline(paragraph.replace(/\s*\n\s*/g, ' '))));
    }
    return fragment;
};

/**
 * Splits a line of text at its `code` spans.
 *
 * @param {string} text
 * @returns {Array<string|HTMLElement>}
 */
const inline = (text) => String(text || '').split(/(`[^`]+`)/).filter(Boolean)
    .map((part) => (part.startsWith('`') && part.endsWith('`') ? el('code', {}, part.slice(1, -1)) : part));

/**
 * The address of an endpoint's page in the explorer.
 *
 * @param {string} app
 * @param {object} endpoint
 * @returns {string} e.g. `#Todo/GET/api/todos/:id`.
 */
const hashOf = (app, endpoint) => `#${app}/${endpoint.method}${endpoint.path}`;

/**
 * Decodes a URI component safely, returning the original text if malformed.
 *
 * @param {string} value
 * @returns {string}
 */
const safeDecode = (value) => {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
};

/**
 * Escapes regular expression meta-characters.
 *
 * @param {string} value
 * @returns {string}
 */
const escapeRegExp = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Finds the endpoint the URL's hash names.
 *
 * @returns {{app: object, endpoint: object}|null}
 */
const fromHash = () => {
    const hash = safeDecode(location.hash);
    for (const app of data.apps) {
        for (const endpoint of app.endpoints) {
            if (hashOf(app.name, endpoint) === hash) {
                return { app, endpoint };
            }
        }
    }
    return null;
};

/**
 * A method's label, coloured by what it does.
 *
 * @param {string} method
 * @returns {HTMLElement}
 */
const methodBadge = (method) => el('span', { className: `method method-${method.toLowerCase()}` }, method);

/**
 * Replaces what the main area shows, leaving out the parts that are null.
 *
 * @param {...(Node|null)} parts
 */
const show = (...parts) => {
    detail.replaceChildren(...parts.filter((part) => part !== null && part !== undefined));
};

/** Fills the app picker: each app with how many endpoints it has, then all of them. */
const fillPicker = () => {
    const options = data.apps.map((app) => el('option', { value: app.name }, `${app.name} (${app.endpoints.length})`));
    if (data.apps.length > 1) {
        options.push(el('option', { value: ALL_APPS }, 'All apps'));
    }
    picker.replaceChildren(...options);
    picker.disabled = data.apps.length === 0;
};

/**
 * Shows an app's endpoints in the list (or every app's), and in the picker.
 *
 * @param {string} name - An app's name, or ALL_APPS.
 */
const choose = (name) => {
    chosen = name;
    picker.value = name;
    showList();
};

/** Fills the list with the chosen app's endpoints (or every app's, under their names). */
const showList = () => {
    const apps = chosen === ALL_APPS ? data.apps : data.apps.filter((app) => app.name === chosen);
    const sections = apps.map((app) => el('section', {},
        chosen === ALL_APPS ? el('h2', {}, app.name) : null,
        app.problems.length > 0 ? el('p', { className: 'problem-count' }, `${app.problems.length} comment problem(s): see below each endpoint`) : null,
        el('ul', {}, ...app.endpoints.map((endpoint) => el('li', { 'data-search': `${app.name} ${endpoint.method} ${endpoint.path} ${endpoint.summary}`.toLowerCase() },
            el('a', { href: hashOf(app.name, endpoint) }, methodBadge(endpoint.method), el('span', { className: 'path' }, endpoint.path)))))));
    list.replaceChildren(...sections);
    applyFilter();
    markCurrent();
};

/** Hides the endpoints that don't match the filter. */
const applyFilter = () => {
    const words = filter.value.toLowerCase().split(/\s+/).filter(Boolean);
    for (const item of list.querySelectorAll('li')) {
        item.hidden = !words.every((word) => item.dataset.search.includes(word));
    }
    for (const section of list.querySelectorAll('section')) {
        section.hidden = [...section.querySelectorAll('li')].every((item) => item.hidden);
    }
};

/** Marks the endpoint being shown in the list. */
const markCurrent = () => {
    for (const link of list.querySelectorAll('a')) {
        if (safeDecode(link.getAttribute('href')) === safeDecode(location.hash)) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    }
};

/**
 * Finds the app's types a type mentions (`todo`, `todo[]`, `Array<todo>`).
 *
 * @param {string} type
 * @param {object} app
 * @returns {object[]}
 */
const typesIn = (type, app) => app.types.filter((known) => new RegExp(`(^|[^\\w$])${escapeRegExp(known.name)}([^\\w$]|$)`).test(type || ''));

/**
 * A table of parameters, body fields, or properties.
 *
 * @param {string} heading - The first column's heading.
 * @param {object[]} rows - Each `{ name, type, optional, description, defaultValue }`.
 * @returns {HTMLElement|null}
 */
const fieldTable = (heading, rows) => {
    if (rows.length === 0) {
        return null;
    }
    return el('table', {},
        el('thead', {}, el('tr', {}, el('th', {}, heading), el('th', {}, 'Type'), el('th', {}, 'Description'))),
        el('tbody', {}, ...rows.map((row) => el('tr', {},
            el('td', {}, el('code', {}, row.name || '(the body)'), row.optional ? el('span', { className: 'optional' }, ' optional') : null),
            el('td', {}, row.type ? el('code', {}, row.type) : ''),
            el('td', {}, ...inline(row.description), row.defaultValue ? ` Default: ${row.defaultValue}.` : '')))));
};

/**
 * The form that sends a request to an endpoint, and shows the response.
 *
 * @param {object} endpoint
 * @returns {HTMLElement}
 */
const tryForm = (endpoint) => {
    const field = (kind, param) => {
        const id = `${kind}-${param.name}`;
        return el('div', { className: 'field' },
            el('label', { for: id }, el('code', {}, param.name), kind === 'path' || !param.optional ? '' : el('span', { className: 'optional' }, ' optional')),
            el('input', { id, name: param.name, 'data-kind': kind, required: kind === 'path', placeholder: param.type || '', 'aria-describedby': param.description ? `${id}-help` : null }),
            param.description ? el('small', { id: `${id}-help` }, param.description) : null);
    };
    const hasBody = endpoint.params.body.length > 0 || BODY_METHODS.has(endpoint.method);
    const body = hasBody ? el('textarea', { id: 'request-body', rows: 8, spellcheck: 'false', 'aria-describedby': 'body-help' }) : null;
    if (body) {
        body.value = endpoint.bodyExample === null || endpoint.bodyExample === undefined ? '' : JSON.stringify(endpoint.bodyExample, null, 2);
    }
    const bodyError = el('p', { className: 'body-error', id: 'body-help', role: 'alert' });
    const send = el('button', { type: 'submit', className: 'primary' }, 'Send request');
    const result = el('div', { className: 'result', 'aria-live': 'polite' });

    const form = el('form', { className: 'try', novalidate: true },
        el('h3', {}, 'Try it'),
        endpoint.params.path.length ? el('fieldset', {}, el('legend', {}, 'Path'), ...endpoint.params.path.map((param) => field('path', param))) : null,
        endpoint.params.query.length ? el('fieldset', {}, el('legend', {}, 'Query'), ...endpoint.params.query.map((param) => field('query', param))) : null,
        body ? el('div', { className: 'field' }, el('label', { for: 'request-body' }, 'Body (JSON)'), body, bodyError) : null,
        el('div', { className: 'actions' }, send, el('small', {}, body ? 'Ctrl+Enter in the body sends it too.' : '')),
        result);

    body?.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            form.requestSubmit();
        }
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        bodyError.textContent = '';
        let url = endpoint.url;
        for (const input of form.querySelectorAll('[data-kind="path"]')) {
            if (!input.value.trim()) {
                input.setAttribute('aria-invalid', 'true');
                input.focus();
                result.replaceChildren(el('p', { className: 'body-error' }, `Fill in ${input.name}: it's part of the path.`));
                return;
            }
            input.removeAttribute('aria-invalid');
            url = url.replace(new RegExp(`:${escapeRegExp(input.name)}(?=/|$)`), encodeURIComponent(input.value.trim()));
        }
        const query = new URLSearchParams();
        for (const input of form.querySelectorAll('[data-kind="query"]')) {
            if (input.value !== '') {
                query.set(input.name, input.value);
            }
        }
        if (query.size > 0) {
            url += `?${query}`;
        }
        const options = { method: endpoint.method, headers: {} };
        if (body && body.value.trim()) {
            try {
                JSON.parse(body.value);
            } catch (err) {
                body.setAttribute('aria-invalid', 'true');
                bodyError.textContent = `The body isn't valid JSON: ${err.message}`;
                body.focus();
                return;
            }
            body.removeAttribute('aria-invalid');
            options.headers['Content-Type'] = 'application/json';
            options.body = body.value;
        }
        send.disabled = true;
        result.replaceChildren(el('p', { className: 'sending' }, `${endpoint.method} ${url}…`));
        const started = performance.now();
        try {
            const response = await fetch(url, options);
            const text = await response.text();
            result.replaceChildren(responseView(endpoint, url, options, response, text, Math.round(performance.now() - started)));
        } catch (err) {
            result.replaceChildren(el('p', { className: 'body-error' }, `The request couldn't be sent: ${err.message}. Is the server still running?`));
        } finally {
            send.disabled = false;
        }
    });
    return form;
};

/**
 * Shows a response: its status, how long it took, its headers, and its body.
 *
 * @param {object} endpoint
 * @param {string} url - The address the request went to.
 * @param {object} options - The fetch options it was sent with.
 * @param {Response} response
 * @param {string} text - The response's body.
 * @param {number} time - How long it took, in milliseconds.
 * @returns {DocumentFragment}
 */
const responseView = (endpoint, url, options, response, text, time) => {
    let shown = text;
    try {
        if (text && (response.headers.get('content-type') || '').includes('json')) {
            shown = JSON.stringify(JSON.parse(text), null, 2);
        }
    } catch {
        // shown as it came
    }
    const documented = endpoint.responses.find((entry) => entry.status === String(response.status));
    const kind = response.status < 300 ? 'ok' : response.status < 500 ? 'warn' : 'error';
    const curl = [`curl -i -X ${options.method}`, `'${`${location.origin}${url}`.replace(/'/g, `'\\''`)}'`];
    if (options.body) {
        curl.push(`-H 'Content-Type: application/json'`, `--data '${options.body.replace(/'/g, `'\\''`)}'`);
    }
    const fragment = document.createDocumentFragment();
    fragment.append(
        el('p', { className: `status status-${kind}` },
            el('strong', {}, `${response.status} ${response.statusText}`), ` · ${time} ms`,
            documented && documented.description ? el('span', { className: 'documented' }, ` · ${documented.description}`) : null),
        el('details', {}, el('summary', {}, 'Headers'),
            el('pre', {}, [...response.headers].map(([name, value]) => `${name}: ${value}`).join('\n'))),
        el('details', {}, el('summary', {}, 'The same request with curl'), el('pre', {}, curl.join(' '))),
        shown ? el('pre', { className: 'response-body' }, shown) : el('p', { className: 'muted' }, 'No body.'));
    return fragment;
};

/**
 * Shows one endpoint: what it does, what it takes, what it sends back, and
 * the form to try it.
 *
 * @param {object} app
 * @param {object} endpoint
 */
const showEndpoint = (app, endpoint) => {
    const mentioned = new Map();
    for (const type of [...endpoint.params.body, ...endpoint.responses].map((entry) => entry.type)) {
        for (const known of typesIn(type, app)) {
            mentioned.set(known.name, known);
        }
    }
    const problems = app.problems.filter((problem) => problem.file === endpoint.file);
    show(
        el('p', { className: 'crumb' }, app.name),
        el('h2', { className: 'title' }, methodBadge(endpoint.method), el('code', {}, endpoint.url)),
        endpoint.deprecated ? el('p', { className: 'deprecated' }, el('strong', {}, 'Deprecated. '), endpoint.deprecated) : null,
        endpoint.description ? prose(endpoint.description) : el('p', { className: 'muted' }, 'This endpoint has no description yet.'),
        el('p', { className: 'source' }, `Described in ${app.name}/${endpoint.file}:${endpoint.line}`),
        endpoint.params.path.length || endpoint.params.query.length || endpoint.params.body.length ? el('h3', {}, 'Request') : null,
        fieldTable('Path', endpoint.params.path),
        fieldTable('Query', endpoint.params.query),
        fieldTable('Body', endpoint.params.body),
        el('h3', {}, 'Responses'),
        endpoint.responses.length ? el('table', {},
            el('thead', {}, el('tr', {}, el('th', {}, 'Status'), el('th', {}, 'Type'), el('th', {}, 'Description'))),
            el('tbody', {}, ...endpoint.responses.map((response) => el('tr', {},
                el('td', {}, el('code', {}, response.status)),
                el('td', {}, response.type ? el('code', {}, response.type) : ''),
                el('td', {}, ...inline(response.description))))))
            : el('p', { className: 'muted' }, 'No responses are described.'),
        ...[...mentioned.values()].flatMap((type) => [
            el('h3', {}, 'Type ', el('code', {}, type.name)),
            type.description ? prose(type.description) : null,
            fieldTable('Property', type.properties),
        ]).filter(Boolean),
        tryForm(endpoint),
        problems.length ? el('details', { className: 'problems', open: true }, el('summary', {}, `Comment problems in ${endpoint.file}`),
            el('ul', {}, ...problems.map((problem) => el('li', {}, `Line ${problem.line}: ${problem.message}`)))) : null);
    document.title = `${endpoint.method} ${endpoint.path} - ${app.name} - API explorer`;
};

/** Shows the endpoint in the URL's hash, or the first one. */
const route = () => {
    const found = fromHash();
    if (found) {
        if (chosen !== ALL_APPS && chosen !== found.app.name) {
            choose(found.app.name);
        }
        showEndpoint(found.app, found.endpoint);
        markCurrent();
        return;
    }
    const first = data.apps.find((app) => app.endpoints.length > 0);
    if (first) {
        history.replaceState(null, '', hashOf(first.name, first.endpoints[0]));
        route();
        return;
    }
    show(
        el('h2', {}, 'No endpoints yet'),
        el('p', {}, 'None of the apps on this server describe an endpoint. Above each route in an app\'s api folder, add a comment with an @endpoint tag, then reload this page:'),
        el('pre', {}, '/**\n * Lists all the todos.\n *\n * @endpoint GET /api/todos\n * @response 200 {todo[]} All the todos.\n */\napp.get(`/apps/${appName}/api/todos`, (request, response) => { ... });'),
        el('p', {}, 'The Backend Services page in the wiki has more.'),
        ...data.apps.filter((app) => app.problems.length).map((app) => el('details', { className: 'problems', open: true },
            el('summary', {}, `Comment problems in ${app.name}`),
            el('ul', {}, ...app.problems.map((problem) => el('li', {}, `${problem.file}:${problem.line}: ${problem.message}`))))));
};

filter.addEventListener('input', applyFilter);
picker.addEventListener('change', () => {
    choose(picker.value);
    const app = data.apps.find((candidate) => candidate.name === picker.value);
    // show the app's first endpoint, unless one of its endpoints is already shown
    if (app && app.endpoints.length > 0 && fromHash()?.app !== app) {
        location.hash = hashOf(app.name, app.endpoints[0]);
    }
});
window.addEventListener('hashchange', () => {
    route();
    detail.focus({ preventScroll: true });
});

try {
    const response = await fetch('endpoints.json');
    if (!response.ok) {
        throw new Error(`${response.status} ${response.statusText}`);
    }
    data = await response.json();
    fillPicker();
    route();
} catch (err) {
    detail.replaceChildren(el('p', { className: 'body-error' }, `The endpoints couldn't be loaded: ${err.message}`));
}
