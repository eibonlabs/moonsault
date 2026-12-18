/**
 * @module server/doc-comments
 * @description Reads documentation comments (`/** ... *\/`, written the JSDoc
 * way) from JavaScript source, without running it and without any packages.
 *
 * One reader serves three tools:
 *
 * - `npm run docs` (`build/docs.js`) turns the framework's comments into the
 *   API reference in `docs/wiki/api/`.
 * - The development server (`server/api-docs.js`) turns the `@endpoint`
 *   comments in each app's `api/` folder into the API explorer at `/api/docs/`.
 * - The checker (`node create check`) reports undocumented functions and
 *   endpoints, and comments it can't read.
 *
 * The source is read with a small scanner that knows about strings, template
 * literals, regular expressions, and comments, so text inside them is never
 * mistaken for code. Every declaration at the top of a module, in a class
 * body, or in a named object literal is found, with the comment right above
 * it (if there is one).
 */

/**
 * The tags the reader knows. Any other tag is reported as a problem, so a
 * typo doesn't quietly disappear from the documentation.
 */
const KNOWN_TAGS = new Set([
    // describing a function, class, or value
    'description', 'desc', 'summary', 'param', 'arg', 'argument', 'returns', 'return', 'throws', 'exception',
    'example', 'deprecated', 'see', 'since', 'default', 'type', 'typedef', 'callback', 'property', 'prop',
    'module', 'private', 'ignore', 'internal', 'function', 'func', 'method', 'class', 'constructor',
    'constant', 'const', 'static', 'async', 'override', 'readonly', 'abstract', 'fires', 'event',
    'template', 'license', 'todo',
    // describing a backend endpoint
    'endpoint', 'path', 'query', 'body', 'response',
]);

/** Tags that are other names for another tag. */
const ALIASES = { desc: 'description', arg: 'param', argument: 'param', return: 'returns', exception: 'throws', prop: 'property', func: 'function', const: 'constant' };

/** HTTP methods an `@endpoint` can have. */
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

/** Methods custom elements get called by the browser, which need no documentation of their own. */
const LIFECYCLE = new Set(['connectedCallback', 'disconnectedCallback', 'adoptedCallback', 'attributeChangedCallback',
    'connectedMoveCallback', 'formAssociatedCallback', 'formDisabledCallback', 'formResetCallback',
    'formStateRestoreCallback', 'observedAttributes', 'constructor']);

/** Words after which a `/` starts a regular expression rather than a division. */
const REGEX_AFTER_WORDS = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void',
    'throw', 'case', 'do', 'else', 'yield', 'await']);

/** Characters after which a `/` starts a regular expression. */
const REGEX_AFTER_CHARS = new Set(['', '(', ',', '=', ':', '[', '!', '&', '|', '?', '{', '}', ';', '+', '-', '*', '%', '<', '>', '~', '^', '=>']);

/** Characters after which `{` starts an object literal rather than a block. */
const OBJECT_AFTER = new Set(['=', '(', ',', ':', '[', '?', 'return', '=>(']);

/** Characters after which `/` starts a regular expression in a parameter list or expression. */
const REGEX_AFTER = new Set(['', '(', '[', '{', ',', ';', ':', '=', '!', '?', '&', '|', '^', '~', '+', '-', '*', '/', '%', '<', '>']);

/**
 * Skips a string, comment, or regex literal starting at `index` in `text`.
 *
 * @param {string} text
 * @param {number} index
 * @param {string} prevChar - Previous non-whitespace character.
 * @returns {number} End index of the token (inclusive), or -1 if none starts here.
 */
const skipLiteralOrComment = (text, index, prevChar) => {
    const char = text[index];
    const next = text[index + 1];
    if (char === '/' && next === '/') {
        const end = text.indexOf('\n', index + 2);
        return end === -1 ? text.length - 1 : end;
    }
    if (char === '/' && next === '*') {
        const end = text.indexOf('*/', index + 2);
        return end === -1 ? text.length - 1 : end + 1;
    }
    if (char === '/' && REGEX_AFTER.has(prevChar)) {
        let j = index + 1;
        let inClass = false;
        while (j < text.length && text[j] !== '\n') {
            if (text[j] === '\\') {
                j += 2;
                continue;
            }
            if (text[j] === '[') inClass = true;
            else if (text[j] === ']') inClass = false;
            else if (text[j] === '/' && !inClass) {
                while (/[a-z]/i.test(text[j + 1] || '')) j += 1;
                return j;
            }
            j += 1;
        }
    }
    if (char === '\'' || char === '"' || char === '`') {
        let j = index + 1;
        while (j < text.length && text[j] !== char) {
            if (text[j] === '\\') {
                j += 2;
            } else if (char === '`' && text[j] === '$' && text[j + 1] === '{') {
                const close = matchBracket(text, j + 1);
                j = close === -1 ? text.length : close + 1;
            } else {
                j += 1;
            }
        }
        return j;
    }
    return -1;
};

/**
 * Finds the end of a bracketed piece of source, skipping strings, comments,
 * and regular expressions inside it.
 *
 * @param {string} text
 * @param {number} open - Index of the opening `(`, `[`, or `{`.
 * @returns {number} Index of the matching closing bracket, or -1 if there's none.
 */
const matchBracket = (text, open) => {
    const pairs = { '(': ')', '[': ']', '{': '}' };
    const stack = [];
    let prevChar = '';
    for (let i = open; i < text.length; i++) {
        const char = text[i];
        const skipped = skipLiteralOrComment(text, i, prevChar);
        if (skipped !== -1) {
            if (char !== '/' || (text[i + 1] !== '/' && text[i + 1] !== '*')) {
                prevChar = char;
            }
            i = skipped;
            continue;
        }
        if (pairs[char]) {
            stack.push(pairs[char]);
        } else if (char === stack[stack.length - 1]) {
            stack.pop();
            if (stack.length === 0) {
                return i;
            }
        }
        if (!/\s/.test(char)) {
            prevChar = char;
        }
    }
    return -1;
};

/**
 * Splits a list at its top-level commas (not the ones inside brackets,
 * strings, comments, or regular expressions).
 *
 * @param {string} text - e.g. the inside of a parameter list.
 * @returns {string[]} The trimmed parts, without empty ones.
 */
const splitTopLevel = (text) => {
    const parts = [];
    let depth = 0;
    let start = 0;
    let prevChar = '';
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const skipped = skipLiteralOrComment(text, i, prevChar);
        if (skipped !== -1) {
            if (char !== '/' || (text[i + 1] !== '/' && text[i + 1] !== '*')) {
                prevChar = char;
            }
            i = skipped;
            continue;
        }
        if ('([{'.includes(char)) {
            depth += 1;
        } else if (')]}'.includes(char)) {
            depth -= 1;
        } else if (char === ',' && depth === 0) {
            parts.push(text.slice(start, i));
            start = i + 1;
        }
        if (!/\s/.test(char)) {
            prevChar = char;
        }
    }
    parts.push(text.slice(start));
    return parts
        .map((part) => part.replace(/^(?:\s|\/\/[^\n]*\n?|\/\*[\s\S]*?\*\/)+|(?:\s|\/\/[^\n]*|\/\*[\s\S]*?\*\/)+$/g, ''))
        .filter(Boolean);
};

/**
 * Reads a function's parameter names from its parameter list.
 *
 * @param {string} list - The text between the parentheses.
 * @returns {Array<string|null>} One name for each parameter; null for one
 * that is destructured (`{ a, b }` or `[a, b]`).
 */
const parameterNames = (list) => splitTopLevel(list).map((part) => {
    const plain = part.replace(/^\.\.\./, '');
    if (/^[{[]/.test(plain)) {
        return null;
    }
    const match = /^[\w$]+/.exec(plain);
    return match ? match[0] : null;
});

/**
 * Scans JavaScript source: finds its comments and, for each line, what it's
 * inside of (the top of the module, a class body, an object literal, or
 * anything else).
 *
 * @param {string} source
 * @returns {{comments: object[], lines: object[]}} `comments` has
 * `{ text, start, end, doc }` for each block comment (`doc` for `/** *\/`
 * ones); `lines` has `{ start, context }` for each line, where `context` is
 * null at the top of the module, or `{ kind, name }` (`kind` is `class`,
 * `object`, `template` (inside a template literal's `${}`), or `other`).
 */
const scan = (source) => {
    const comments = [];
    const lines = [{ start: 0, context: null }];
    const stack = [];
    // the last word or punctuation seen, to tell regular expressions from division
    let last = '';
    // the stack depth at a `class` keyword, so the `{` that opens its body is recognised
    let classAt = null;
    let i = 0;

    const context = () => {
        const top = stack[stack.length - 1];
        return top ? { kind: top.kind, name: top.name } : null;
    };
    const newline = (index) => {
        lines.push({ start: index + 1, context: context() });
    };
    // a class's name: `class Name`, or what it's assigned to
    const className = (start, bodyStart) => {
        const header = source.slice(start, bodyStart);
        const named = /^class\s+(?!extends\b)([\w$]+)/.exec(header);
        if (named) {
            return named[1];
        }
        const before = source.slice(Math.max(0, start - 200), start);
        const assigned = /(?:const|let|var)\s+([\w$]+)\s*=\s*$/.exec(before);
        if (assigned) {
            return assigned[1];
        }
        const defined = /customElements\.define\(\s*(?:(['"`])([\w-]+)\1|([\w$]+))\s*,\s*$/.exec(before);
        if (defined) {
            if (defined[2]) {
                return defined[2];
            }
            const escaped = defined[3].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const value = new RegExp(`(?:const|let|var)\\s+${escaped}\\s*=\\s*(['"\`])([\\w-]+)\\1`).exec(source);
            return value ? value[2] : defined[3];
        }
        return 'class';
    };
    // an object literal's name: `const name = {`, or `const name = (...) => ({`
    const objectName = (index) => {
        const before = source.slice(Math.max(0, index - 300), index);
        const assigned = /(?:const|let|var)\s+([\w$]+)\s*=\s*$/.exec(before);
        if (assigned) {
            return assigned[1];
        }
        const returned = /(?:const|let|var)\s+([\w$]+)\s*=\s*(?:async\s*)?\([^()]*\)\s*=>\s*\(\s*$/.exec(before);
        return returned ? returned[1] : null;
    };
    // reads template literal text from i (just after ` or a `}` that closes `${`)
    const readTemplate = () => {
        while (i < source.length) {
            const char = source[i];
            if (char === '\\') {
                i += 2;
            } else if (char === '`') {
                i += 1;
                last = 'string';
                return;
            } else if (char === '$' && source[i + 1] === '{') {
                stack.push({ kind: 'template', name: null });
                i += 2;
                last = '(';
                return;
            } else {
                if (char === '\n') {
                    newline(i);
                }
                i += 1;
            }
        }
    };

    while (i < source.length) {
        const char = source[i];
        const next = source[i + 1];
        if (char === '\n') {
            newline(i);
            i += 1;
        } else if (/\s/.test(char)) {
            i += 1;
        } else if (char === '/' && next === '/') {
            const end = source.indexOf('\n', i);
            i = end === -1 ? source.length : end;
        } else if (char === '/' && next === '*') {
            const end = source.indexOf('*/', i + 2);
            const stop = end === -1 ? source.length : end + 2;
            const text = source.slice(i, stop);
            comments.push({ text, start: i, end: stop, doc: text.startsWith('/**') && text !== '/**/' });
            for (let j = i; j < stop; j++) {
                if (source[j] === '\n') {
                    newline(j);
                }
            }
            i = stop;
        } else if (char === '\'' || char === '"') {
            i += 1;
            while (i < source.length && source[i] !== char && source[i] !== '\n') {
                i += source[i] === '\\' ? 2 : 1;
            }
            i += 1;
            last = 'string';
        } else if (char === '`') {
            i += 1;
            readTemplate();
        } else if (char === '/' && (REGEX_AFTER_CHARS.has(last) || REGEX_AFTER_WORDS.has(last))) {
            let inClass = false;
            i += 1;
            while (i < source.length && source[i] !== '\n') {
                if (source[i] === '\\') {
                    i += 2;
                    continue;
                }
                if (source[i] === '[') {
                    inClass = true;
                } else if (source[i] === ']') {
                    inClass = false;
                } else if (source[i] === '/' && !inClass) {
                    break;
                }
                i += 1;
            }
            i += 1;
            while (/[a-z]/i.test(source[i] || '')) {
                i += 1;
            }
            last = 'regex';
        } else if (/[\w$]/.test(char)) {
            let j = i;
            while (j < source.length && /[\w$]/.test(source[j])) {
                j += 1;
            }
            const word = source.slice(i, j);
            if (word === 'class' && last !== '.') {
                classAt = { depth: stack.length, start: i };
            }
            last = /^\d/.test(word) ? 'number' : word;
            i = j;
        } else if (char === '{') {
            if (classAt && classAt.depth === stack.length) {
                stack.push({ kind: 'class', name: className(classAt.start, i) });
                classAt = null;
            } else if (OBJECT_AFTER.has(last)) {
                // only objects at the top of the module (or returned by a function there) are named
                const top = stack[stack.length - 1];
                stack.push({ kind: 'object', name: !top || (stack.length === 1 && top.char === '(') ? objectName(i) : null, char: '{' });
            } else {
                stack.push({ kind: 'other', name: null });
            }
            last = '{';
            i += 1;
        } else if (char === '(' || char === '[') {
            stack.push({ kind: 'other', name: null, char });
            last = last === '=>' && char === '(' ? '=>(' : char;
            i += 1;
        } else if (char === '}') {
            const top = stack.pop();
            i += 1;
            if (top && top.kind === 'template') {
                readTemplate();
            } else {
                last = '}';
            }
        } else if (char === ')' || char === ']') {
            stack.pop();
            last = ')';
            i += 1;
        } else if (char === '=' && next === '>') {
            last = '=>';
            i += 2;
        } else {
            last = char;
            i += 1;
        }
    }
    return { comments, lines };
};

/**
 * Splits a doc comment into its description and its tags.
 *
 * @param {string} text - The whole comment, from `/**` to `*\/`.
 * @returns {{description: string, tags: Array<{tag: string, text: string, offset: number}>}}
 * `offset` is the tag's line within the comment, counted from 0.
 */
const parseComment = (text) => {
    const body = text.replace(/^\/\*\*/, '').replace(/\*\/$/, '');
    const rows = body.split('\n').map((row) => row.replace(/^\s*\* ?/, '').replace(/^\s+$/, ''));
    if (rows.length > 1) {
        // the text on the first line (`/** text`) has no leading `*`
        rows[0] = rows[0].trim();
    }
    const description = [];
    const tags = [];
    let fenced = false;
    rows.forEach((row, offset) => {
        const tag = !fenced && /^\s*@([a-zA-Z]+)\b\s?([\s\S]*)$/.exec(row);
        if (/^\s*```/.test(row)) {
            fenced = !fenced;
        }
        if (tag) {
            tags.push({ tag: tag[1], text: tag[2], offset });
        } else if (tags.length > 0) {
            tags[tags.length - 1].text += `\n${row}`;
        } else {
            description.push(row);
        }
    });
    for (const tag of tags) {
        tag.text = tag.tag === 'example' ? tag.text.replace(/^\n+|\s+$/g, '') : tag.text.trim();
    }
    return { description: description.join('\n').trim(), tags };
};

/**
 * Reads a `{type}` from the start of a tag's text.
 *
 * @param {string} text
 * @returns {{type: string, rest: string}} `type` is '' if there's none.
 */
const readType = (text) => {
    if (!text.startsWith('{')) {
        return { type: '', rest: text };
    }
    const end = matchBracket(text, 0);
    if (end === -1) {
        return { type: text.slice(1).trim(), rest: '' };
    }
    return { type: text.slice(1, end).trim(), rest: text.slice(end + 1).trim() };
};

/**
 * Reads a `name`, `[name]`, or `[name=default]` and the description after it,
 * as in `@param {string} [name='x'] - What it is.`
 *
 * @param {string} text - The tag's text after its type.
 * @returns {{name: string, optional: boolean, defaultValue: string, description: string}}
 */
const readName = (text) => {
    let name;
    let optional = false;
    let defaultValue = '';
    let rest;
    if (text.startsWith('[')) {
        const end = matchBracket(text, 0);
        const inside = end === -1 ? text.slice(1) : text.slice(1, end);
        const equals = inside.indexOf('=');
        name = (equals === -1 ? inside : inside.slice(0, equals)).trim();
        defaultValue = equals === -1 ? '' : inside.slice(equals + 1).trim();
        optional = true;
        rest = end === -1 ? '' : text.slice(end + 1);
    } else {
        const match = /^[\w$.[\]]+/.exec(text);
        name = match ? match[0] : '';
        rest = text.slice(name.length);
    }
    return { name, optional, defaultValue, description: rest.replace(/^\s*-\s*/, '').trim() };
};

/**
 * Turns a doc comment's tags into a description of the thing it documents.
 *
 * @param {{description: string, tags: object[]}} comment - From parseComment.
 * @param {function(string, number): void} problem - Called with a message and
 * the comment line it's about, for each tag that can't be read.
 * @returns {object} `{ description, params, returns, throws, properties,
 * examples, deprecated, see, typedef, callback, type, module, private,
 * endpoint, path, query, body, responses }`.
 */
const readTags = (comment, problem) => {
    const doc = {
        description: comment.description, params: [], returns: null, throws: [], properties: [], examples: [],
        deprecated: null, see: [], typedef: null, callback: null, type: '', module: null, private: false,
        endpoint: null, path: [], query: [], body: [], responses: [],
    };
    for (const { tag: written, text, offset } of comment.tags) {
        const tag = ALIASES[written] || written;
        if (!KNOWN_TAGS.has(written)) {
            problem(`@${written} isn't a tag moonsault reads. See the Documenting Code wiki page for the tags.`, offset);
            continue;
        }
        const { type, rest } = readType(text);
        switch (tag) {
            case 'description':
            case 'summary':
                doc.description = [doc.description, text].filter(Boolean).join('\n\n');
                break;
            case 'param':
            case 'property':
            case 'path':
            case 'query':
            case 'body': {
                // a @body without a name is the whole body: `@body {todo} The todo.`
                const whole = tag === 'body' && !/^(\[[^\]]*\]|[\w$.[\]]+)\s*(-|$)/.test(rest);
                const named = whole ? { name: '', optional: false, defaultValue: '', description: rest } : readName(rest);
                if (!named.name && tag !== 'body') {
                    problem(`@${written} needs a name: @${written} {type} name - What it is.`, offset);
                    break;
                }
                if (!type && tag !== 'body') {
                    problem(`@${written} ${named.name} needs a type: @${written} {type} ${named.name} - What it is.`, offset);
                }
                const list = { param: doc.params, property: doc.properties, path: doc.path, query: doc.query, body: doc.body }[tag];
                list.push({ type, ...named });
                break;
            }
            case 'returns':
                doc.returns = { type, description: rest };
                break;
            case 'throws':
                doc.throws.push({ type, description: rest });
                break;
            case 'example':
                doc.examples.push(text);
                break;
            case 'deprecated':
                doc.deprecated = text || 'Deprecated.';
                break;
            case 'see':
                doc.see.push(text);
                break;
            case 'typedef': {
                const name = rest.split(/\s/)[0];
                if (!name) {
                    problem('@typedef needs a name: @typedef {object} Name', offset);
                }
                doc.typedef = { type: type || 'object', name };
                break;
            }
            case 'callback':
                doc.callback = text.split(/\s/)[0];
                break;
            case 'type':
                doc.type = type || text;
                break;
            case 'module':
                doc.module = text || '';
                break;
            case 'private':
            case 'ignore':
            case 'internal':
                doc.private = true;
                break;
            case 'endpoint': {
                const match = /^([A-Za-z]+)\s+(\S+)\s*$/.exec(text);
                if (!match) {
                    problem('@endpoint needs a method and a path: @endpoint GET /api/things/:id', offset);
                    break;
                }
                const method = match[1].toUpperCase();
                if (!METHODS.includes(method)) {
                    problem(`@endpoint ${match[1]}: the method must be one of ${METHODS.join(', ')}.`, offset);
                }
                if (!match[2].startsWith('/')) {
                    problem(`@endpoint ${match[1]} ${match[2]}: the path starts with / and is relative to the app, e.g. /api/things.`, offset);
                }
                doc.endpoint = { method, path: match[2] };
                break;
            }
            case 'response': {
                const match = /^(\d{3}|default)\b\s*([\s\S]*)$/.exec(text);
                if (!match) {
                    problem('@response needs a status code: @response 200 {type} What is sent back.', offset);
                    break;
                }
                const { type: responseType, rest: description } = readType(match[2].trim());
                doc.responses.push({ status: match[1], type: responseType, description });
                break;
            }
            default:
                // known tags that only mark something (@async, @static, ...) change nothing here
                break;
        }
    }
    return doc;
};

/**
 * Patterns for the declarations the reader recognises, by where they are.
 * Each one gives the kind, the name, and where the parameter list starts.
 */
const DECLARATIONS = {
    top: [
        [/^(export\s+(?:default\s+)?)?(?:async\s+)?function\s*\*?\s*([\w$]+)\s*(\()/, 'function'],
        [/^(export\s+(?:default\s+)?)?class\s+([\w$]+)/, 'class'],
        [/^(export\s+)?(?:const|let|var)\s+([\w$]+)\s*=\s*class\b/, 'class'],
        [/^(export\s+)?(?:const|let|var)\s+([\w$]+)\s*=\s*(?:async\s+)?(?:function\b[^(]*(\()|(\()|([\w$]+)\s*=>)/, 'function'],
        [/^(export\s+)?(?:const|let|var)\s+([\w$]+)/, 'constant'],
    ],
    class: [
        [/^(static\s+)?(?:async\s+)?(get|set)\s+(#?[\w$]+)\s*(\()/, 'accessor'],
        [/^(static\s+)?(?:async\s+)?\*?\s*(#?[\w$]+)\s*(\()/, 'method'],
        // a field that holds a function (`render = () => { ... }`) is read as a method
        [/^(static\s+)?(#?[\w$]+)\s*=\s*(?:async\s+)?(?:function\b[^(]*(\()|(\()|([\w$]+)\s*=>)/, 'function field'],
        [/^(static\s+)?(#?[\w$]+)\s*(?:=|;|$)/, 'field'],
    ],
    object: [
        [/^(?:async\s+)?(get|set)\s+([\w$]+)\s*(\()/, 'accessor'],
        [/^(?:async\s+)?\*?\s*([\w$]+)\s*(\()/, 'method'],
        [/^([\w$]+)\s*:\s*(?:async\s+)?(?:function\b[^(]*(\()|(\()|([\w$]+)\s*=>)/, 'method'],
        [/^([\w$]+)\s*:/, 'field'],
    ],
};

/** Words that start a statement, so a class-body line starting with one isn't a method. */
const STATEMENT_WORDS = new Set(['if', 'for', 'while', 'switch', 'return', 'catch', 'function', 'super', 'await', 'typeof']);

/**
 * Reads the parameter list that starts at an index.
 *
 * @param {string} source
 * @param {number} open - Index of the `(`.
 * @returns {{names: Array<string|null>, arrow: boolean, end: number}|null} The
 * names, whether `=>` follows the list, and the index after it; null if the
 * list doesn't close.
 */
const readParameters = (source, open) => {
    const close = matchBracket(source, open);
    if (close === -1) {
        return null;
    }
    const after = source.slice(close + 1, close + 40);
    return { names: parameterNames(source.slice(open + 1, close)), arrow: /^\s*=>/.test(after), end: close + 1 };
};

/**
 * Recognises a declaration at the start of a line.
 *
 * @param {string} source
 * @param {number} start - Index of the line's first character that isn't a space.
 * @param {{kind: string, name: string}|null} context - From scan.
 * @returns {object|null} `{ kind, name, params, exported, isStatic, owner }`,
 * plus `ownerKind` (`class` or `object`) and `accessor` (`get`, `set`, or
 * null) for the members of a class or object; null if the line doesn't start
 * a declaration.
 */
const readDeclaration = (source, start, context) => {
    const text = source.slice(start, start + 400);
    if (!context) {
        for (const [pattern, kind] of DECLARATIONS.top) {
            const match = pattern.exec(text);
            if (!match) {
                continue;
            }
            const declaration = { kind, name: match[2], params: null, exported: Boolean(match[1]), isStatic: false, owner: null };
            if (kind === 'function') {
                if (match[5]) {
                    declaration.params = [match[5]];
                    return declaration;
                }
                const open = match[3] !== undefined || match[4] !== undefined ? match.index + match[0].length - 1 : -1;
                const parsed = open === -1 ? null : readParameters(source, start + open);
                if (!parsed || (match[4] !== undefined && !parsed.arrow)) {
                    // `const x = (a + b)` is a value, not a function
                    return { ...declaration, kind: 'constant' };
                }
                declaration.params = parsed.names;
            }
            return declaration;
        }
        return null;
    }
    if (context.kind === 'class') {
        const word = /^[\w$]+/.exec(text);
        if (word && STATEMENT_WORDS.has(word[0])) {
            return null;
        }
        for (const [pattern, kind] of DECLARATIONS.class) {
            const match = pattern.exec(text);
            if (!match) {
                continue;
            }
            const name = kind === 'accessor' ? match[3] : match[2];
            const declaration = { kind, name, params: null, exported: false, isStatic: Boolean(match[1]), owner: context.name, ownerKind: 'class', accessor: kind === 'accessor' ? match[2] : null };
            if (kind === 'function field') {
                if (match[5]) {
                    return { ...declaration, kind: 'method', params: [match[5]] };
                }
                const parsed = readParameters(source, start + match.index + match[0].length - 1);
                // `total = (a + b) * 2` is a value, not a function
                if (!parsed || (match[4] !== undefined && !parsed.arrow)) {
                    continue;
                }
                return { ...declaration, kind: 'method', params: parsed.names };
            }
            if (kind !== 'field') {
                const parsed = readParameters(source, start + match.index + match[0].length - 1);
                declaration.params = parsed ? parsed.names : [];
            }
            return declaration;
        }
        return null;
    }
    if (context.kind === 'object' && context.name) {
        for (const [pattern, kind] of DECLARATIONS.object) {
            const match = pattern.exec(text);
            if (!match) {
                continue;
            }
            const name = kind === 'accessor' ? match[2] : match[1];
            if (STATEMENT_WORDS.has(name)) {
                return null;
            }
            const declaration = { kind, name, params: null, exported: false, isStatic: false, owner: context.name, ownerKind: 'object', accessor: kind === 'accessor' ? match[1] : null };
            if (kind === 'method') {
                if (match[4]) {
                    declaration.params = [match[4]];
                } else {
                    const parsed = readParameters(source, start + match.index + match[0].length - 1);
                    if (!parsed || (match[3] !== undefined && !parsed.arrow)) {
                        return { ...declaration, kind: 'field' };
                    }
                    declaration.params = parsed.names;
                }
            } else if (kind === 'accessor') {
                declaration.params = [];
            }
            return declaration;
        }
    }
    return null;
};

/**
 * Finds the names a module exports: `export` declarations, `export { ... }`,
 * and `module.exports = { ... }` (or `= name`, or `module.exports.name =`).
 *
 * @param {string} source
 * @returns {Set<string>}
 */
const exportedNames = (source) => {
    const names = new Set();
    for (const match of source.matchAll(/^export\s*\{([^}]*)\}/gm)) {
        for (const part of splitTopLevel(match[1])) {
            names.add(part.split(/\s+as\s+/)[0].trim());
        }
    }
    const objectExport = /^module\.exports\s*=\s*\{/m.exec(source);
    if (objectExport) {
        const open = objectExport.index + objectExport[0].length - 1;
        const close = matchBracket(source, open);
        for (const part of splitTopLevel(source.slice(open + 1, close === -1 ? undefined : close))) {
            const value = part.includes(':') ? part.slice(part.indexOf(':') + 1) : part;
            const name = /^[\w$]+/.exec(value.trim());
            if (name) {
                names.add(name[0]);
            }
        }
    }
    for (const match of source.matchAll(/^module\.exports\s*=\s*([\w$]+)\s*;?\s*$/gm)) {
        names.add(match[1]);
    }
    for (const match of source.matchAll(/^(?:module\.)?exports\.([\w$]+)\s*=\s*([\w$]+)?/gm)) {
        names.add(match[2] || match[1]);
    }
    return names;
};

/**
 * Reads a module's documentation: what it declares (with the comment right
 * above it, if it has one; a blank line between them separates them), the comments that stand on their own (`@typedef`, `@callback`,
 * `@endpoint`), and the module's own description.
 *
 * @param {string} source - The module's source.
 * @returns {{module: object|null, declarations: object[], typedefs: object[],
 * callbacks: object[], endpoints: object[], problems: object[]}} Each item has
 * the `line` it starts on. `problems` has `{ line, message, severity }`.
 * A declaration's `doc` is null when it has no comment.
 *
 * @example
 * const { declarations } = readSource(fs.readFileSync('src/lib/router.js', 'utf8'));
 * declarations.filter((d) => !d.doc).map((d) => d.name); // the undocumented ones
 */
const readSource = (source) => {
    const { comments, lines } = scan(source);
    const lineOf = (index) => source.slice(0, index).split('\n').length;
    const problems = [];
    const result = { module: null, declarations: [], typedefs: [], callbacks: [], endpoints: [], problems };
    const docComments = comments.filter((comment) => comment.doc);
    const used = new Set();
    const exported = exportedNames(source);

    const read = (comment) => {
        const line = lineOf(comment.start);
        return readTags(parseComment(comment.text), (message, offset) => problems.push({ line: line + offset, message, severity: 'error' }));
    };

    // the module's description: a comment with @module, or the first comment, before any code
    const firstCode = source.search(/^(?!\s*(\/\/|\/\*|\*|$))/m);
    const header = comments.find((comment) => comment.start < (firstCode === -1 ? Infinity : firstCode));

    // each declaration, with the doc comment that ends right above it
    for (const { start, context } of lines) {
        const indent = /^[ \t]*/.exec(source.slice(start))[0].length;
        const at = start + indent;
        if (/^(\/\/|\/\*|\*|\n|$)/.test(source.slice(at, at + 2))) {
            continue;
        }
        const declaration = readDeclaration(source, at, context);
        if (!declaration) {
            continue;
        }
        const comment = docComments.find((candidate) => !used.has(candidate) && candidate.end <= at && /^[ \t]*\r?\n?[ \t]*$/.test(source.slice(candidate.end, at)));
        let doc = null;
        if (comment) {
            used.add(comment);
            doc = read(comment);
            doc.line = lineOf(comment.start);
        }
        if (comment && comment === header && doc.module !== null) {
            // a module comment right above the first declaration describes the module, not the declaration
            result.module = doc;
            doc = null;
        }
        if (!declaration.owner && exported.has(declaration.name)) {
            declaration.exported = true;
        }
        if (declaration.ownerKind === 'object' && exported.has(declaration.owner)) {
            declaration.ownerExported = true;
        }
        result.declarations.push({ ...declaration, line: lineOf(at), doc });
    }

    // comments that stand on their own
    for (const comment of docComments) {
        if (used.has(comment)) {
            continue;
        }
        const doc = read(comment);
        doc.line = lineOf(comment.start);
        if (doc.endpoint) {
            result.endpoints.push(doc);
        } else if (doc.typedef) {
            result.typedefs.push(doc);
        } else if (doc.callback) {
            result.callbacks.push(doc);
        } else if (doc.module !== null || comment === header) {
            result.module = result.module || doc;
        }
    }
    if (!result.module && header && !header.doc) {
        // a plain /* comment */ at the top describes the module too
        const text = header.text.replace(/^\/\*+|\*\/$/g, '').split('\n').map((row) => row.replace(/^\s*\* ?/, '')).join('\n').trim();
        result.module = { description: text, line: lineOf(header.start) };
    }
    // typedefs and endpoints written right above code count too
    for (const declaration of result.declarations) {
        const doc = declaration.doc;
        if (doc && doc.endpoint) {
            result.endpoints.push(doc);
            declaration.doc = null;
            declaration.endpointComment = true;
        } else if (doc && doc.typedef) {
            result.typedefs.push(doc);
        }
    }
    result.endpoints.sort((a, b) => a.line - b.line);
    result.typedefs.sort((a, b) => a.line - b.line);
    return result;
};

/**
 * Whether a declaration needs a doc comment: functions and classes at the top
 * of a module; the methods, getters, and setters of classes (a field that
 * holds a function counts as a method); and the methods, getters, and setters
 * of an object the module exports (a store, say). Not private ones (`#name`),
 * constructors, or the callbacks the browser calls on custom elements
 * (`connectedCallback`, ...). Methods of objects the module keeps to itself
 * may have one.
 *
 * @param {object} declaration - From readSource.
 * @returns {boolean}
 */
const needsDoc = (declaration) => {
    if (declaration.name.startsWith('#') || LIFECYCLE.has(declaration.name)) {
        return false;
    }
    if (!declaration.owner) {
        return declaration.kind === 'function' || declaration.kind === 'class';
    }
    if (declaration.kind !== 'method' && declaration.kind !== 'accessor') {
        return false;
    }
    return declaration.ownerKind === 'class' || Boolean(declaration.ownerExported);
};

/**
 * The declarations of a module that need a doc comment and have none. A
 * getter and setter of the same name share one comment.
 *
 * @param {object[]} declarations - From readSource.
 * @returns {object[]}
 */
const undocumented = (declarations) => declarations.filter((declaration) => {
    if (declaration.doc || declaration.endpointComment || !needsDoc(declaration)) {
        return false;
    }
    if (declaration.kind === 'accessor') {
        return !declarations.some((other) => other !== declaration && other.doc && other.kind === 'accessor'
            && other.owner === declaration.owner && other.name === declaration.name);
    }
    return true;
});

/**
 * Checks a declaration's comment against its code: every `@param` names a
 * real parameter, and every parameter is documented.
 *
 * @param {object} declaration - From readSource, with its `doc`.
 * @returns {Array<{line: number, message: string, severity: string}>}
 */
const checkDeclaration = (declaration) => {
    const problems = [];
    const { doc, params } = declaration;
    if (!doc || !params || doc.private || declaration.name.startsWith('#')) {
        return problems;
    }
    const documented = doc.params.map((param) => param.name).filter((name) => !name.includes('.') && !name.includes('['));
    const actual = params.filter(Boolean);
    const destructured = params.some((name) => name === null);
    const title = declaration.owner ? `${declaration.owner}.${declaration.name}` : declaration.name;
    for (const name of documented) {
        if (!actual.includes(name) && !destructured) {
            problems.push({ line: doc.line, severity: 'error', message: `${title}: @param ${name} isn't one of its parameters (${actual.join(', ') || 'it has none'}).` });
        }
    }
    for (const name of actual) {
        if (!documented.includes(name)) {
            problems.push({ line: doc.line, severity: 'warning', message: `${title}: the parameter ${name} has no @param.` });
        }
    }
    if (destructured && documented.length < params.length) {
        problems.push({ line: doc.line, severity: 'warning', message: `${title}: each parameter needs a @param (name a destructured one, e.g. options, and its parts options.name).` });
    }
    return problems;
};

/**
 * The names of the path parameters in an endpoint's path (`:id` in
 * `/api/todos/:id`).
 *
 * @param {string} route
 * @returns {string[]}
 */
const routeParameters = (route) => [...route.matchAll(/:([\w$]+)/g)].map((match) => match[1]);

/**
 * Checks an endpoint comment: each `@path` parameter is in the path, it has a
 * description, and it says what it sends back.
 *
 * @param {object} endpoint - An endpoint doc from readSource.
 * @returns {Array<{line: number, message: string, severity: string}>}
 */
const checkEndpoint = (endpoint) => {
    const problems = [];
    const { method, path } = endpoint.endpoint;
    const inPath = routeParameters(path);
    for (const param of endpoint.path) {
        if (!inPath.includes(param.name)) {
            problems.push({ line: endpoint.line, severity: 'error', message: `${method} ${path}: @path ${param.name} isn't in the path (write it as :${param.name}).` });
        }
    }
    if (!endpoint.description) {
        problems.push({ line: endpoint.line, severity: 'warning', message: `${method} ${path}: say what the endpoint does, above its @endpoint tag.` });
    }
    if (endpoint.responses.length === 0) {
        problems.push({ line: endpoint.line, severity: 'warning', message: `${method} ${path}: add a @response for what it sends back, e.g. @response 200 {object} The thing.` });
    }
    return problems;
};

module.exports = {
    KNOWN_TAGS, METHODS, scan, parseComment, readType, readName, readTags, readSource, needsDoc, undocumented,
    checkDeclaration, checkEndpoint, routeParameters, exportedNames, parameterNames, matchBracket,
};
