/**
 * @module create/create/api/services/js-data
 * @description Reads plain JavaScript data modules (such as `localization.js`
 * and `themes.js`) without executing any code. Supports `const`/`let`/`var`
 * declarations, `export` statements, comments, and JSON-like literals (objects,
 * arrays, strings, untagged template literals without interpolation, numbers,
 * booleans, `null`, and `undefined`).
 */

/**
 * Parses a JavaScript data module into a map of its declared top-level
 * bindings without evaluating code.
 *
 * @param {string} source - The JavaScript source text.
 * @returns {object} Top-level declared variable names mapped to their values.
 * @throws {SyntaxError} If the source contains executable expressions or invalid syntax.
 */
const parseJsDataModule = (source) => {
    const text = String(source || '');
    let pos = 0;

    const skipWhitespaceAndComments = () => {
        while (pos < text.length) {
            const ch = text[pos];
            if (/\s/.test(ch)) {
                pos += 1;
                continue;
            }
            if (ch === '/' && text[pos + 1] === '/') {
                const end = text.indexOf('\n', pos + 2);
                pos = end === -1 ? text.length : end + 1;
                continue;
            }
            if (ch === '/' && text[pos + 1] === '*') {
                const end = text.indexOf('*/', pos + 2);
                if (end === -1) {
                    throw new SyntaxError('Unterminated block comment.');
                }
                pos = end + 2;
                continue;
            }
            break;
        }
    };

    const fail = (message) => {
        const line = text.slice(0, pos).split('\n').length;
        return new SyntaxError(`${message} (line ${line})`);
    };

    const readString = (quote) => {
        pos += 1;
        let out = '';
        while (pos < text.length) {
            const ch = text[pos];
            if (ch === quote) {
                pos += 1;
                return out;
            }
            if (ch === '\\') {
                pos += 1;
                const esc = text[pos];
                if (esc === undefined) {
                    throw fail('Unterminated string literal');
                }
                pos += 1;
                if (esc === 'n') out += '\n';
                else if (esc === 'r') out += '\r';
                else if (esc === 't') out += '\t';
                else if (esc === 'b') out += '\b';
                else if (esc === 'f') out += '\f';
                else if (esc === 'v') out += '\v';
                else if (esc === '0') out += '\0';
                else if (esc === '\n') out += '';
                else if (esc === '\r') {
                    if (text[pos] === '\n') pos += 1;
                } else if (esc === 'x') {
                    const hex = text.slice(pos, pos + 2);
                    if (!/^[0-9a-fA-F]{2}$/.test(hex)) throw fail('Invalid hex escape');
                    out += String.fromCharCode(parseInt(hex, 16));
                    pos += 2;
                } else if (esc === 'u') {
                    if (text[pos] === '{') {
                        const close = text.indexOf('}', pos + 1);
                        if (close === -1) throw fail('Invalid unicode escape');
                        const hex = text.slice(pos + 1, close);
                        if (!/^[0-9a-fA-F]+$/.test(hex)) throw fail('Invalid unicode escape');
                        out += String.fromCodePoint(parseInt(hex, 16));
                        pos = close + 1;
                    } else {
                        const hex = text.slice(pos, pos + 4);
                        if (!/^[0-9a-fA-F]{4}$/.test(hex)) throw fail('Invalid unicode escape');
                        out += String.fromCharCode(parseInt(hex, 16));
                        pos += 4;
                    }
                } else {
                    out += esc;
                }
                continue;
            }
            if (quote !== '`' && (ch === '\n' || ch === '\r')) {
                throw fail('Unterminated string literal');
            }
            if (quote === '`' && ch === '$' && text[pos + 1] === '{') {
                throw fail('Template literal expressions are not allowed in data modules');
            }
            out += ch;
            pos += 1;
        }
        throw fail('Unterminated string literal');
    };

    const readIdentifier = () => {
        const match = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(text.slice(pos));
        if (!match) {
            return null;
        }
        pos += match[0].length;
        return match[0];
    };

    const bindings = Object.create(null);

    const readPrimary = () => {
        skipWhitespaceAndComments();
        if (pos >= text.length) {
            throw fail('Unexpected end of input');
        }
        const ch = text[pos];
        if (ch === '\'' || ch === '"' || ch === '`') {
            return readString(ch);
        }
        if (ch === '{') {
            pos += 1;
            const obj = {};
            while (true) {
                skipWhitespaceAndComments();
                if (text[pos] === '}') {
                    pos += 1;
                    return obj;
                }
                if (text.startsWith('...', pos)) {
                    pos += 3;
                    const spreadVal = readValue();
                    if (!spreadVal || typeof spreadVal !== 'object' || Array.isArray(spreadVal)) {
                        throw fail('Spread value must be a plain object');
                    }
                    for (const [k, v] of Object.entries(spreadVal)) {
                        if (k !== '__proto__') {
                            Object.defineProperty(obj, k, { value: v, enumerable: true, writable: true, configurable: true });
                        }
                    }
                    skipWhitespaceAndComments();
                    if (text[pos] === ',') {
                        pos += 1;
                        continue;
                    }
                    if (text[pos] === '}') {
                        pos += 1;
                        return obj;
                    }
                    throw fail('Expected "," or "}" in object');
                }
                let key;
                let isIdent = false;
                if (text[pos] === '\'' || text[pos] === '"') {
                    key = readString(text[pos]);
                } else {
                    const numMatch = /^(?:0|[1-9][0-9]*)(?=\s*:)/.exec(text.slice(pos));
                    if (numMatch) {
                        key = numMatch[0];
                        pos += key.length;
                    } else {
                        key = readIdentifier();
                        isIdent = key !== null;
                    }
                }
                if (key === null) {
                    throw fail('Expected property name');
                }
                skipWhitespaceAndComments();
                let val;
                if (isIdent && (text[pos] === ',' || text[pos] === '}')) {
                    if (!Object.hasOwn(bindings, key)) {
                        throw fail(`Unknown shorthand binding "${key}"`);
                    }
                    val = bindings[key];
                } else {
                    if (text[pos] !== ':') {
                        throw fail('Expected ":" after property name');
                    }
                    pos += 1;
                    val = readValue();
                }
                if (key !== '__proto__') {
                    Object.defineProperty(obj, key, { value: val, enumerable: true, writable: true, configurable: true });
                }
                skipWhitespaceAndComments();
                if (text[pos] === ',') {
                    pos += 1;
                    continue;
                }
                if (text[pos] === '}') {
                    pos += 1;
                    return obj;
                }
                throw fail('Expected "," or "}" in object');
            }
        }
        if (ch === '[') {
            pos += 1;
            const arr = [];
            while (true) {
                skipWhitespaceAndComments();
                if (text[pos] === ']') {
                    pos += 1;
                    return arr;
                }
                arr.push(readValue());
                skipWhitespaceAndComments();
                if (text[pos] === ',') {
                    pos += 1;
                    continue;
                }
                if (text[pos] === ']') {
                    pos += 1;
                    return arr;
                }
                throw fail('Expected "," or "]" in array');
            }
        }
        const numMatch = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(text.slice(pos));
        if (numMatch) {
            pos += numMatch[0].length;
            return Number(numMatch[0]);
        }
        const ident = readIdentifier();
        if (ident === 'true') return true;
        if (ident === 'false') return false;
        if (ident === 'null') return null;
        if (ident === 'undefined') return undefined;
        if (ident && Object.hasOwn(bindings, ident)) return bindings[ident];
        throw fail(`Unexpected token "${ident || text[pos]}" (only plain data literals are allowed)`);
    };

    const readValue = () => {
        let value = readPrimary();
        while (true) {
            skipWhitespaceAndComments();
            if (text[pos] !== '+') {
                return value;
            }
            pos += 1;
            const right = readPrimary();
            if (typeof value !== 'string' || typeof right !== 'string') {
                throw fail('Only string concatenation with "+" is allowed in data modules');
            }
            value += right;
        }
    };

    while (true) {
        skipWhitespaceAndComments();
        if (pos >= text.length) {
            break;
        }
        if (text[pos] === ';') {
            pos += 1;
            continue;
        }
        const word = readIdentifier();
        if (!word) {
            throw fail(`Unexpected token "${text[pos]}"`);
        }
        if (word === 'export') {
            skipWhitespaceAndComments();
            if (text[pos] === '{') {
                pos += 1;
                while (true) {
                    skipWhitespaceAndComments();
                    if (text[pos] === '}') {
                        pos += 1;
                        break;
                    }
                    const exported = readIdentifier();
                    if (!exported) {
                        throw fail('Expected exported identifier');
                    }
                    skipWhitespaceAndComments();
                    if (text.startsWith('as', pos) && !/[A-Za-z0-9_$]/.test(text[pos + 2] || '')) {
                        pos += 2;
                        skipWhitespaceAndComments();
                        if (!readIdentifier()) {
                            throw fail('Expected alias after "as"');
                        }
                        skipWhitespaceAndComments();
                    }
                    if (text[pos] === ',') {
                        pos += 1;
                        continue;
                    }
                    if (text[pos] === '}') {
                        pos += 1;
                        break;
                    }
                    throw fail('Expected "," or "}" in export list');
                }
                continue;
            }
            const decl = readIdentifier();
            if (decl !== 'const' && decl !== 'let' && decl !== 'var') {
                throw fail(`Unsupported export "${decl || text[pos]}"`);
            }
        } else if (word !== 'const' && word !== 'let' && word !== 'var') {
            throw fail(`Unsupported statement "${word}" (only plain data declarations are allowed)`);
        }
        while (true) {
            skipWhitespaceAndComments();
            const name = readIdentifier();
            if (!name) {
                throw fail('Expected variable name');
            }
            skipWhitespaceAndComments();
            if (text[pos] !== '=') {
                throw fail(`Expected "=" after ${name}`);
            }
            pos += 1;
            bindings[name] = readValue();
            skipWhitespaceAndComments();
            if (text[pos] === ',') {
                pos += 1;
                continue;
            }
            break;
        }
    }

    return bindings;
};

module.exports = { parseJsDataModule };
