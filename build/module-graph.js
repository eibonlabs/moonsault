/**
 * @module build/module-graph
 * @description Reads the imports of ES modules, without running them. Used by
 * the build (to preload an app's modules) and by the app checker.
 */

const fs = require('fs');
const path = require('path');

const REGEX_PRECEDERS = new Set(['(', '[', '{', ',', ';', ':', '=', '!', '?', '&', '|', '^', '~', '+', '-', '*', '/', '%', '<', '>']);
const REGEX_KEYWORDS = new Set(['return', 'typeof', 'void', 'delete', 'await', 'yield', 'throw', 'case', 'in', 'of', 'else']);

/**
 * Advances past a string or template literal starting at `start`, handling
 * escapes and nested strings, comments, and templates inside `${...}` expressions.
 *
 * @param {string} source - JavaScript source.
 * @param {number} start - Index of the opening quote or backtick.
 * @returns {number} Index of the closing quote/backtick (or `source.length` if unterminated).
 */
const scanStringLiteral = (source, start) => {
    const quote = source[start];
    let j = start + 1;
    while (j < source.length && source[j] !== quote) {
        if (source[j] === '\\') {
            j += 2;
        } else if (quote === '`' && source[j] === '$' && source[j + 1] === '{') {
            j += 2;
            let depth = 1;
            while (j < source.length && depth > 0) {
                const c = source[j];
                const n = source[j + 1];
                if (c === '/' && n === '/') {
                    const end = source.indexOf('\n', j);
                    j = end === -1 ? source.length : end + 1;
                } else if (c === '/' && n === '*') {
                    const end = source.indexOf('*/', j + 2);
                    j = end === -1 ? source.length : end + 2;
                } else if (c === '\'' || c === '"' || c === '`') {
                    j = scanStringLiteral(source, j) + 1;
                } else if (c === '{') {
                    depth += 1;
                    j += 1;
                } else if (c === '}') {
                    depth -= 1;
                    j += 1;
                } else {
                    j += 1;
                }
            }
        } else {
            j += 1;
        }
    }
    return j;
};

/**
 * Replaces comments (and regex literal bodies) with spaces (keeping line breaks),
 * so rules only look at code and strings. Strings and template literals are kept.
 *
 * @param {string} source - JavaScript source.
 * @returns {string}
 */
const stripComments = (source) => {
    let out = '';
    let i = 0;
    let prevToken = '';
    const blank = (text) => text.replace(/[^\n]/g, ' ');
    while (i < source.length) {
        const char = source[i];
        const next = source[i + 1];
        if (char === '/' && next === '/') {
            const end = source.indexOf('\n', i);
            const stop = end === -1 ? source.length : end;
            out += blank(source.slice(i, stop));
            i = stop;
        } else if (char === '/' && next === '*') {
            const end = source.indexOf('*/', i + 2);
            const stop = end === -1 ? source.length : end + 2;
            out += blank(source.slice(i, stop));
            i = stop;
        } else if (char === '/' && (prevToken === '' || REGEX_PRECEDERS.has(prevToken) || REGEX_KEYWORDS.has(prevToken))) {
            // regex literal: skip until unescaped closing / (outside [...])
            let j = i + 1;
            let inClass = false;
            while (j < source.length && source[j] !== '\n') {
                if (source[j] === '\\') {
                    j += 2;
                    continue;
                }
                if (source[j] === '[') inClass = true;
                else if (source[j] === ']') inClass = false;
                else if (source[j] === '/' && !inClass) break;
                j += 1;
            }
            if (source[j] === '/') {
                j += 1;
                while (/[a-z]/i.test(source[j] || '')) j += 1;
                out += blank(source.slice(i, j));
                i = j;
                prevToken = '/';
            } else {
                out += char;
                i += 1;
                prevToken = char;
            }
        } else if (char === '\'' || char === '"' || char === '`') {
            const j = scanStringLiteral(source, i);
            out += source.slice(i, j + 1);
            i = j + 1;
            prevToken = '"';
        } else {
            out += char;
            if (!/\s/.test(char)) {
                if (/[A-Za-z0-9_$]/.test(char)) {
                    const match = /^[A-Za-z0-9_$]+/.exec(source.slice(i));
                    prevToken = match[0];
                    if (match[0].length > 1) {
                        out += match[0].slice(1);
                        i += match[0].length;
                        continue;
                    }
                } else {
                    prevToken = char;
                }
            }
            i += 1;
        }
    }
    return out;
};

/**
 * Finds the start/end indices of string and template literals in code so
 * pattern searches can ignore import-like text inside strings.
 *
 * @param {string} code
 * @returns {Array.<[number, number]>}
 */
const stringSpans = (code) => {
    const spans = [];
    for (let i = 0; i < code.length; i += 1) {
        const ch = code[i];
        if (ch === '\'' || ch === '"' || ch === '`') {
            const start = i;
            const j = scanStringLiteral(code, i);
            spans.push([start, j]);
            i = j;
        }
    }
    return spans;
};

/**
 * Finds the import specifiers in a module: static imports, `export ... from`,
 * and dynamic `import()` with a string.
 *
 * @param {string} code - Source without comments.
 * @returns {Array.<{specifier: string, index: number, dynamic: boolean}>}
 */
const findImports = (code) => {
    const found = [];
    const spans = stringSpans(code);
    const inString = (index) => spans.some(([start, end]) => index >= start && index <= end);
    const patterns = [
        /(?<!\.)\bimport\s*(?:[\w*{}\s,$]+\s*from\s*)?(['"])([^'"]+)\1/g,
        /(?<!\.)\bexport\s*(?:\*(?:\s*as\s+[\w$]+)?|\{[^}]*\})\s*from\s*(['"])([^'"]+)\1/g,
        /(?<!\.)\bimport\s*\(\s*(['"`])([^'"`$]+)\1\s*\)/g,
    ];
    patterns.forEach((pattern, i) => {
        for (const match of code.matchAll(pattern)) {
            if (!inString(match.index)) {
                found.push({ specifier: match[2], index: match.index, dynamic: i === 2 });
            }
        }
    });
    return found;
};

/**
 * Lists the modules an entry module loads through static imports with
 * relative paths (`./x.js`, `../../lib/y.js`), in the order they're found,
 * starting with the entry module itself. Dynamic `import()` is left out,
 * because those modules may never be needed. Files that don't exist are
 * skipped.
 *
 * @param {string} entry - Path of the entry module, e.g. src/apps/Todo/app.js.
 * @returns {string[]} Absolute paths.
 */
const moduleGraph = (entry) => {
    const seen = new Set();
    const queue = [path.resolve(entry)];
    while (queue.length > 0) {
        const file = queue.shift();
        if (seen.has(file) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
            continue;
        }
        seen.add(file);
        const code = stripComments(fs.readFileSync(file, 'utf8'));
        for (const { specifier, dynamic } of findImports(code)) {
            if (!dynamic && specifier.startsWith('.') && /\.m?js$/.test(specifier)) {
                queue.push(path.resolve(path.dirname(file), specifier));
            }
        }
    }
    return [...seen];
};

module.exports = { stripComments, findImports, moduleGraph };
