/**
 * @module create/create/api/services/check
 * @description Checks that an app is written the moonsault way: plain
 * JavaScript modules and web components that run without a build, with no
 * npm packages or other frameworks, no outside connections, and templates
 * that work under a strict Content Security Policy. Functions, methods, and
 * backend endpoints have documentation comments (see the Documenting Code
 * wiki page).
 *
 * Used by `node create check`, `npm run check`, the create GUI, and the tests.
 * Every problem says what's wrong and how to fix it.
 */

const fs = require('fs');
const path = require('path');
const { builtinModules } = require('module');
const { parseJsDataModule } = require('./js-data');
const { SRC_DIR, APPS_DIR, toKebabCase, tagName, listDirectories, sendResult, appExists, findClosingBrace } = require('./helpers');
const { stripComments, findImports } = require('../../../../build/module-graph.js');
const { readSource, checkDeclaration, checkEndpoint, undocumented } = require('../../../../server/doc-comments.js');

const LIB_DIR = path.join(SRC_DIR, 'lib');

/** Files every app needs. */
const REQUIRED_FILES = ['index.html', 'app.js', 'routes.js', 'config.js', 'localization.js', 'assets/css/app.css'];

/** The starter's generic icon, which new apps start with (create/Template/favicon.png). */
const STARTER_ICON = path.join(__dirname, '..', '..', '..', 'Template', 'favicon.png');

/**
 * The icon index.html links to, as a path in the app, or null when it links none.
 *
 * @param {string} html
 * @returns {?string} e.g. 'favicon.svg'; '' for an icon outside the app.
 */
const linkedIcon = (html) => {
    for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
        if (!/\brel\s*=\s*["'](?:shortcut )?icon["']/i.test(tag)) {
            continue;
        }
        const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1] ?? '';
        return /^[a-z][a-z0-9+.-]*:|^\/|\.\./i.test(href) ? '' : href.replace(/^\.\//, '').split(/[?#]/)[0];
    }
    return null;
};

/**
 * True if the file has the same bytes as the starter's icon.
 *
 * @param {string} file - The file's path.
 * @returns {boolean} True if it's the starter's icon (false if either can't be read).
 */
const isStarterIcon = (file) => {
    try {
        return fs.readFileSync(file).equals(fs.readFileSync(STARTER_ICON));
    } catch {
        return false;
    }
};

/** Files that need a build step or a different toolchain. */
const BUILD_ONLY = /\.(ts|tsx|jsx|vue|svelte|scss|sass|less|styl|coffee)$/i;

/** Other frameworks and libraries that don't belong in a moonsault app. */
const FOREIGN = [
    [/\bReact(DOM)?\b/, 'React'],
    [/\buse(State|Effect|Memo|Ref|Context|Reducer|Callback)\s*\(/, 'React hooks'],
    [/\bjQuery\b|\$\(\s*(document|window|['"`])/, 'jQuery'],
    [/\bVue\b|\bdefineComponent\s*\(/, 'Vue'],
    [/\bangular\b|@Component\s*\(/, 'Angular'],
    [/\bLitElement\b|\blit-html\b/, 'Lit'],
    [/\bpreact\b/i, 'Preact'],
    [/\bclassName\s*=\s*["{]/, 'JSX (className)'],
];

/**
 * Third-party ES modules copied into an app (like marked.esm.js) aren't
 * checked: name them *.esm.js or *.min.js, or put them in assets/lib.
 *
 * @param {string} rel - Path relative to the app.
 * @returns {boolean}
 */
const isVendored = (rel) => /\.(esm|min)\.js$/.test(rel) || rel.startsWith('assets/lib/');

/** Where an app's third-party libraries go, and the file that lists them. */
const LIBRARY_DIR = 'assets/lib';
const LIBRARY_LIST = `${LIBRARY_DIR}/libraries.json`;
/** What each library in libraries.json must say. */
const LIBRARY_FIELDS = ['version', 'license', 'source'];

/**
 * Reads an app's list of third-party libraries (assets/lib/libraries.json):
 * an object with an entry for each file or folder in assets/lib, e.g.
 * { "cesium": { "version": "1.148.1", "license": "Apache-2.0", "source": "...", "changes": "..." } }.
 *
 * @param {string} appDir
 * @returns {{libraries: object, error: (string|null)}} libraries is {} when there's no list.
 */
const readLibraries = (appDir) => {
    const file = path.join(appDir, LIBRARY_LIST);
    if (!fs.existsSync(file)) {
        return { libraries: {}, error: null };
    }
    try {
        const libraries = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (libraries === null || typeof libraries !== 'object' || Array.isArray(libraries)) {
            return { libraries: {}, error: 'must be an object with an entry for each library' };
        }
        return { libraries, error: null };
    } catch (err) {
        return { libraries: {}, error: `isn't valid JSON (${err.message})` };
    }
};

/**
 * Gives the line a position in a text is on.
 *
 * @param {string} source - The text.
 * @param {number} index - The position (0-based).
 * @returns {number} The 1-based line number of a position.
 */
const lineAt = (source, index) => source.slice(0, index).split('\n').length;

/**
 * Lists every file in a directory, relative to it, with forward slashes.
 *
 * @param {string} dir
 * @returns {string[]}
 */
const listFiles = (dir) => fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath || entry.path, entry.name)).split(path.sep).join('/'))
    .sort();

/**
 * Counts the arguments of the first call to a function.
 *
 * @param {string} code
 * @param {string} name - Function name.
 * @returns {number|null} The number of arguments, or null if it isn't called.
 */
const countArguments = (code, name) => {
    const start = code.search(new RegExp(`\\b${name}\\s*\\(`));
    if (start === -1) {
        return null;
    }
    let i = code.indexOf('(', start) + 1;
    let depth = 0;
    let count = 0;
    let hasArg = false;
    for (; i < code.length; i += 1) {
        const char = code[i];
        if ('([{'.includes(char)) {
            depth += 1;
            hasArg = true;
        } else if (')]}'.includes(char)) {
            if (depth === 0) {
                break;
            }
            depth -= 1;
        } else if (char === ',' && depth === 0) {
            if (hasArg) {
                count += 1;
                hasArg = false;
            }
        } else if (char === '\'' || char === '"' || char === '`') {
            hasArg = true;
            let j = i + 1;
            while (j < code.length && code[j] !== char) {
                j += code[j] === '\\' ? 2 : 1;
            }
            i = j;
        } else if (!/\s/.test(char)) {
            hasArg = true;
        }
    }
    return count + (hasArg ? 1 : 0);
};

/**
 * Reads the custom element name a component's index.js defines.
 *
 * @param {string} code - Source without comments.
 * @returns {string|null}
 */
const definedElementName = (code) => {
    const define = /customElements\.define\(\s*(?:(['"])([^'"]+)\1|(\w+))/.exec(code);
    if (!define) {
        return null;
    }
    if (define[2]) {
        return define[2];
    }
    const constant = new RegExp(`\\b(?:const|let|var)\\s+${define[3]}\\s*=\\s*(['"])([^'"]+)\\1`).exec(code);
    return constant ? constant[2] : null;
};

/**
 * Lists an app's components or pages, with what's needed to show each one.
 *
 * @param {string} appDir - The app's directory.
 * @param {'components'|'pages'} type
 * @returns {Array<{name: string, tag: string, module: string, route: (string|null)}>} The folder's name, the
 *          element its index.js defines, that file's path in the app, and, for a page, the route that shows it
 *          (null when none does).
 */
const listParts = (appDir, type) => {
    const read = (file) => (fs.existsSync(path.join(appDir, file)) ? stripComments(fs.readFileSync(path.join(appDir, file), 'utf8')) : '');
    const routes = type === 'pages'
        ? [...read('routes.js').matchAll(/(['"])(#\/[^'"]*)\1\s*:\s*(['"])([^'"]*)\3/g)].map((match) => ({ route: match[2], tag: match[4] }))
        : [];
    return listDirectories(path.join(appDir, type)).filter((name) => name !== '_TEMPLATE_').map((name) => {
        const module = `${type}/${name}/index.js`;
        const tag = definedElementName(read(module)) ?? tagName(type, name);
        return { name, tag, module, route: routes.find((entry) => entry.tag === tag)?.route ?? null };
    });
};

/** A path that isn't relative: one made in code (`${...}`), a full address, one from the site's root, or a `#` in the page. */
const NOT_RELATIVE = String.raw`\s*(?:\$\{|[a-z][a-z0-9+.-]*:|/|#|\\?["'])`;

/** Files and services loaded with a path relative to the page's address: in a template or from code. */
const PAGE_RELATIVE = new RegExp([
    String.raw`(?<![\w[-])(?:src|srcset|poster)\s*=\s*\\?["'](?!${NOT_RELATIVE})([^"'$\\]*\.[a-z0-9]{2,5}\b)`,
    String.raw`(?<![\w$.])fetch\(\s*["'\x60](?!${NOT_RELATIVE})([^"'\x60$]+)`,
].join('|'), 'gi');

/** The same for url() in a component's css.js. */
const PAGE_RELATIVE_CSS = new RegExp(String.raw`\burl\(\s*\\?["']?(?!${NOT_RELATIVE})([^"')$\\]+)`, 'gi');

/** An element with data-localize, up to the first tag inside it (or after it, when it can't have content). */
const LOCALIZED_WITH_TAG = /<([a-z][\w-]*)(?=\s)(?:"[^"]*"|'[^']*'|[^"'<>])*\sdata-localize\s*=(?:"[^"]*"|'[^']*'|[^"'<>])*>[^<]*<(?!\/\1\b|!--)/gi;

/** Elements that never have text, so data-localize does nothing on them. */
const VOID_ELEMENTS = new Set(['input', 'img', 'br', 'hr', 'source', 'track', 'embed', 'area', 'col', 'wbr']);

/**
 * Checks an app.
 *
 * @param {string} appDir - The app's directory, e.g. src/apps/Todo.
 * @param {object} [options]
 * @param {string} [options.appName] - The name in index.html's data-app (defaults to the directory name).
 * @param {string[]} [options.files] - The files to check, relative to the directory (defaults to all of them).
 * @param {boolean} [options.runLocalization=true] - Check the text in localization.js
 *        (parsed statically without executing code).
 * @returns {Promise<{app: string, problems: object[], errors: number, warnings: number}>}
 */
const checkApp = async (appDir, { appName = path.basename(appDir), files: onlyFiles, runLocalization = true } = {}) => {
    const problems = [];
    const report = (severity, rule, file, line, message) => problems.push({ severity, rule, file, line, message });
    const error = (...args) => report('error', ...args);
    const warning = (...args) => report('warning', ...args);

    if (!fs.existsSync(appDir) || !fs.statSync(appDir).isDirectory()) {
        error('app-missing', '', 0, `There's no app at ${appDir}.`);
        return summarize(appName, problems);
    }

    // the app's data folder holds what its services saved, not code: not checked
    const files = (onlyFiles ?? listFiles(appDir)).filter((rel) => !/^data\//i.test(rel));
    const read = (rel) => fs.readFileSync(path.join(appDir, rel), 'utf8');
    const isPlaceholder = (rel) => rel.split('/').includes('_TEMPLATE_');

    // ---- structure ----
    for (const rel of REQUIRED_FILES) {
        if (!files.includes(rel)) {
            error('required-file', rel, 0, `${rel} is missing. Every app has ${REQUIRED_FILES.join(', ')}; create apps with \`node create app NAME\` to get them.`);
        }
    }
    for (const rel of files) {
        if (rel.startsWith(`${LIBRARY_DIR}/`)) {
            continue; // a library's own files (package.json, .d.ts, ...) are kept as they come
        }
        if (BUILD_ONLY.test(rel)) {
            error('build-only-file', rel, 0, `${path.extname(rel)} files need a build step or another framework. moonsault apps are plain JavaScript (.js), HTML, and CSS that browsers run as they are.`);
        }
        if (/(^|\/)(package\.json|node_modules\/)/.test(rel)) {
            error('npm-package', rel, 0, 'Apps don\'t use npm packages. Write the code with web standards, or copy a small ES module library into the app (named *.esm.js, or in assets/lib).');
        }
    }

    // ---- front-end code ----
    const frontEnd = files.filter((rel) => /\.m?js$/.test(rel) && !rel.startsWith('api/') && !isVendored(rel) && !isPlaceholder(rel));
    const localizeKeys = new Map();
    // windows (<m-desktop>, <m-window>, <m-taskbar>) need lib/windows.js
    let usesWindows = null;
    let importsWindows = false;
    // third-party modules the app imports; their own imports are checked below
    const libraryModules = new Set();

    for (const rel of frontEnd) {
        const source = read(rel);
        const code = stripComments(source);
        const at = (index) => lineAt(source, index);

        for (const { specifier, index } of findImports(code)) {
            if (/^(https?:)?\/\//.test(specifier)) {
                error('remote-import', rel, at(index), `"${specifier}" is loaded from another server. Copy what you need into the app, so it works without outside connections.`);
                continue;
            }
            if (!specifier.startsWith('.')) {
                error('bare-import', rel, at(index), `"${specifier}" is an npm package (or needs a build to resolve). Apps only import their own files and ../../lib/*.js (from app.js), with paths like './html.js'.`);
                continue;
            }
            if (!/\.m?js$/.test(specifier)) {
                error('import-extension', rel, at(index), `"${specifier}" needs its file extension (.js). Browsers don't guess extensions.`);
                continue;
            }
            const target = path.resolve(appDir, path.dirname(rel), specifier);
            const fromApp = path.relative(appDir, target).split(path.sep).join('/');
            if (fromApp.startsWith('../../lib/')) {
                if (!fs.existsSync(path.join(LIB_DIR, fromApp.slice('../../lib/'.length)))) {
                    error('missing-import', rel, at(index), `"${specifier}" isn't a file in the moonsault library (src/lib).`);
                }
            } else if (fromApp.startsWith('..')) {
                error('import-outside-app', rel, at(index), `"${specifier}" is outside the app. Apps only import their own files and the moonsault library.`);
            } else if (fromApp.startsWith('api/')) {
                error('import-service', rel, at(index), `"${specifier}" is backend service code, which runs on the server. Call the service with fetch(\`\${moonsault.currentAppPath}api/...\`) instead.`);
            } else if (!fs.existsSync(target)) {
                error('missing-import', rel, at(index), `"${specifier}" doesn't exist.`);
            } else if (isVendored(fromApp)) {
                libraryModules.add(fromApp);
            }
        }

        for (const [pattern, name] of FOREIGN) {
            const match = pattern.exec(code);
            if (match) {
                error('foreign-framework', rel, at(match.index), `This looks like ${name}. moonsault apps use web components (customElements.define, buildComponent), template strings in html.js, and bind() for data binding, not other frameworks.`);
            }
        }

        const checks = [
            [/\brequire\s*\(/, 'error', 'require-in-browser', 'require() is for Node.js. Front-end code uses import.'],
            [/\beval\s*\(|\bnew\s+Function\s*\(/, 'error', 'eval', 'eval() and new Function() run strings as code, which a Content Security Policy blocks and which is unsafe.'],
            [/\bdocument\.write\s*\(/, 'error', 'document-write', 'document.write() doesn\'t work with modules. Put HTML in html.js.'],
            [/<script\b/i, 'error', 'inline-script', 'Inline <script> elements are blocked by a Content Security Policy. Put code in index.js.'],
            [/<style\b/i, 'error', 'inline-style-element', '<style> elements are blocked by a Content Security Policy. Put CSS in css.js (or app.css).'],
            [/<[a-z][^>]*\sstyle\s*=\s*["'{\\]/i, 'error', 'inline-style-attribute', 'style="" attributes are blocked by a Content Security Policy. Use a class with CSS in css.js, or set element.style.property from JavaScript.'],
            [/<[a-z][^>]*\son[a-z]+\s*=\s*\\?["']/i, 'error', 'inline-event-handler', 'onclick="" (and other on...="") attributes are blocked by a Content Security Policy. Use addEventListener in index.js.'],
            [/setAttribute\(\s*['"](style|on[a-z]+)['"]/i, 'error', 'inline-attribute', 'Setting style or on... attributes is blocked by a Content Security Policy. Use element.style.property, or addEventListener.'],
            [/javascript:/i, 'error', 'javascript-url', 'javascript: URLs are blocked by a Content Security Policy. Use addEventListener.'],
            [/\.attachShadow\s*\(/, 'warning', 'shadow-dom', 'moonsault components use the regular DOM, not shadow DOM: app.css, component CSS, and data-localize don\'t reach inside a shadow root.'],
            // a call, not a method of the same name (confirm() { ... })
            [/(?<![\w$.])(?:window\.)?(?:alert|confirm|prompt)\s*\((?![^)]*\)\s*\{)/, 'warning', 'native-dialog', 'alert(), confirm(), and prompt() are the browser\'s own dialogs: they ignore the site\'s theme and language, can only say OK and Cancel, and stop the page. Use a <dialog> in html.js with a <form method="dialog"> and buttons that say what they do; see "Dialogs" in the app skill\'s recipes.'],
            [/\.innerHTML\s*=\s*(?!['"`]\s*['"`])[^\n;]*\$\{/, 'warning', 'innerhtml-interpolation', 'innerHTML with ${...} can inject HTML from data (a security risk). Use textContent, create elements, or bind(); sanitize HTML you don\'t control.'],
        ];
        for (const [pattern, severity, rule, message] of checks) {
            const match = pattern.exec(code);
            if (match) {
                report(severity, rule, rel, at(match.index), message);
            }
        }

        if (rel !== 'config.js') {
            for (const match of code.matchAll(/(['"`(]|\burl\()\s*(https?:\/\/[^\s'"`)]+)/g)) {
                if (!match[2].startsWith('http://www.w3.org/')) {
                    warning('absolute-url', rel, at(match.index), `${match[2]} is a full address. Use paths relative to the app (moonsault.currentAppPath), and put the addresses of other servers in config.js (moonsault.config).`);
                    break;
                }
            }
        }

        // when the app is the site's default app, the page is the site's own
        // index.html, so paths relative to the page don't start in the app
        const relativePaths = [...code.matchAll(PAGE_RELATIVE), ...(/(^|\/)css\.js$/.test(rel) ? code.matchAll(PAGE_RELATIVE_CSS) : [])];
        for (const match of relativePaths) {
            const file = (match[1] || match[2]).trim();
            warning('asset-path', rel, at(match.index), `"${file}" is relative to the page's address, so it isn't found when this is the site's default app. Start it with the app's path: \${moonsault.currentAppPath}${file.replace(/^(\.\.?\/)+/, '')} (in a template string).`);
        }

        // data-localize replaces everything in its element with the text
        for (const match of code.matchAll(LOCALIZED_WITH_TAG)) {
            const tag = match[1].toLowerCase();
            warning('localize-text', rel, at(match.index), VOID_ELEMENTS.has(tag)
                ? `data-localize sets an element's text, and <${tag}> has none. Set a placeholder, title, alt, or aria-label from code, and again on moonsault:languagechange; see "Text and languages" in the app skill's recipes.`
                : `data-localize replaces everything inside <${tag}> with the text, so the elements in it are removed. Put the text in its own <span data-localize="...">.`);
        }

        const windowElement = /<m-(desktop|window|taskbar)\b|createElement\(\s*['"`]m-(desktop|window|taskbar)['"`]/.exec(code);
        if (windowElement && !usesWindows) {
            usesWindows = { file: rel, line: at(windowElement.index) };
        }
        if (findImports(code).some(({ specifier }) => /(^|\/)lib\/windows\.js$/.test(specifier))) {
            importsWindows = true;
        }

        for (const match of code.matchAll(/data-localize\s*=\s*\\?["']([^"'\\$]+)\\?["']/g)) {
            if (!localizeKeys.has(match[1])) {
                localizeKeys.set(match[1], { file: rel, line: at(match.index) });
            }
        }
    }

    // component and page index.html templates (when used instead of html.js)
    const partHtmlFiles = files.filter((rel) => /^(components|pages)\/[^/]+\/index\.html$/i.test(rel) && !isPlaceholder(rel));
    for (const rel of partHtmlFiles) {
        const source = read(rel);
        const uncommented = source.replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, ' '));
        const at = (index) => lineAt(source, index);
        const htmlChecks = [
            [/<script\b/i, 'error', 'inline-script', 'Inline <script> elements are blocked by a Content Security Policy. Put code in index.js.'],
            [/<style\b/i, 'error', 'inline-style-element', '<style> elements are blocked by a Content Security Policy. Put CSS in css.js (or app.css).'],
            [/<[a-z][^>]*\sstyle\s*=\s*["']/i, 'error', 'inline-style-attribute', 'style="" attributes are blocked by a Content Security Policy. Use a class with CSS in css.js, or set element.style.property from JavaScript.'],
            [/<[a-z][^>]*\son[a-z]+\s*=\s*["']/i, 'error', 'inline-event-handler', 'onclick="" (and other on...="") attributes are blocked by a Content Security Policy. Use addEventListener in index.js.'],
            [/javascript:/i, 'error', 'javascript-url', 'javascript: URLs are blocked by a Content Security Policy. Use addEventListener.'],
        ];
        for (const [pattern, severity, rule, message] of htmlChecks) {
            const match = pattern.exec(uncommented);
            if (match) {
                report(severity, rule, rel, at(match.index), message);
            }
        }
        for (const match of uncommented.matchAll(/(['"(])\s*(https?:\/\/[^\s'"`)]+)/gi)) {
            if (!match[2].startsWith('http://www.w3.org/')) {
                warning('absolute-url', rel, at(match.index), `${match[2]} is a full address. Use paths relative to the app (moonsault.currentAppPath), and put the addresses of other servers in config.js (moonsault.config).`);
                break;
            }
        }
        for (const match of uncommented.matchAll(PAGE_RELATIVE)) {
            const file = (match[1] || match[2]).trim();
            warning('asset-path', rel, at(match.index), `"${file}" is relative to the page's address, so it isn't found when this is the site's default app. Start it with the app's path: \${moonsault.currentAppPath}${file.replace(/^(\.\.?\/)+/, '')} (in a template string).`);
        }
        for (const match of uncommented.matchAll(LOCALIZED_WITH_TAG)) {
            const tag = match[1].toLowerCase();
            warning('localize-text', rel, at(match.index), VOID_ELEMENTS.has(tag)
                ? `data-localize sets an element's text, and <${tag}> has none. Set a placeholder, title, alt, or aria-label from code, and again on moonsault:languagechange; see "Text and languages" in the app skill's recipes.`
                : `data-localize replaces everything inside <${tag}> with the text, so the elements in it are removed. Put the text in its own <span data-localize="...">.`);
        }
        const windowElement = /<m-(desktop|window|taskbar)\b/.exec(uncommented);
        if (windowElement && !usesWindows) {
            usesWindows = { file: rel, line: at(windowElement.index) };
        }
        for (const match of uncommented.matchAll(/data-localize\s*=\s*["']([^"'\\$]+)["']/g)) {
            if (!localizeKeys.has(match[1])) {
                localizeKeys.set(match[1], { file: rel, line: at(match.index) });
            }
        }
    }

    if (usesWindows && !importsWindows) {
        warning('windows-import', usesWindows.file, usesWindows.line, 'This uses moonsault\'s windows, but no file imports lib/windows.js, so they\'d show as plain content. Add import \'../../../../lib/windows.js\'; to the index.js of the page or component that uses them.');
    }

    // third-party modules can't use npm package names either: browsers only
    // load files by their path (an import map would need an inline script)
    const checkedLibraryModules = new Set();
    const libraryQueue = [...libraryModules];
    while (libraryQueue.length > 0) {
        const rel = libraryQueue.shift();
        if (checkedLibraryModules.has(rel)) {
            continue;
        }
        checkedLibraryModules.add(rel);
        const source = read(rel);
        for (const { specifier, index } of findImports(stripComments(source))) {
            if (specifier.includes('${')) {
                continue; // made at runtime, not a real import
            }
            const at = lineAt(source, index);
            if (/^(https?:)?\/\//.test(specifier)) {
                warning('library-remote-url', rel, at, `This library imports "${specifier}" from another server. Copy that module into assets/lib too and import it with a relative path, so the app works without outside connections.`);
            } else if (!specifier.startsWith('.') && !specifier.startsWith('/')) {
                error('library-bare-import', rel, at, `This library imports "${specifier}" by its npm package name, which browsers can't load without a build (and an import map would need an inline script). Copy that package into assets/lib too and change the import to a relative path, or use the library's single-file ES module build. Note the change in ${LIBRARY_LIST}.`);
            } else if (specifier.startsWith('.')) {
                const target = path.resolve(appDir, path.dirname(rel), specifier);
                const fromApp = path.relative(appDir, target).split(path.sep).join('/');
                if (fromApp.startsWith('..') || !fs.statSync(target, { throwIfNoEntry: false })?.isFile()) {
                    error('missing-import', rel, at, `This library imports "${specifier}", which isn't in the app. Copy all of the library's files.`);
                } else {
                    libraryQueue.push(fromApp);
                }
            }
        }
    }

    // CSS files: no remote imports or fonts
    for (const rel of files.filter((file) => file.endsWith('.css') || /(^|\/)css\.js$/.test(file))) {
        if (isPlaceholder(rel)) {
            continue;
        }
        const source = read(rel);
        const uncommented = source.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
        const match = /(@import\s+(url\()?|url\()\s*['"]?(https?:)?\/\//i.exec(uncommented);
        if (match && rel.startsWith(`${LIBRARY_DIR}/`)) {
            warning('library-remote-url', rel, lineAt(source, match.index), 'This library\'s CSS loads something from another server (fonts, images, or @import). Check that the app doesn\'t use it, or copy the file into assets/lib and change the URL.');
        } else if (match) {
            error('remote-css', rel, lineAt(source, match.index), 'CSS loads something from another server (fonts, images, or @import). Copy it into the app\'s assets folder.');
        }
    }

    // ---- libraries (assets/lib) ----
    // every library is listed in libraries.json, so reviewers can see what's
    // in the app, and whoever updates a library knows what was changed in it
    const libraryEntries = [...new Set(files
        .filter((rel) => rel.startsWith(`${LIBRARY_DIR}/`))
        .map((rel) => rel.slice(LIBRARY_DIR.length + 1).split('/')[0]))]
        .filter((name) => name !== 'libraries.json' && name !== 'lib.txt');
    const { libraries, error: listError } = readLibraries(appDir);
    if (listError) {
        error('library-list', LIBRARY_LIST, 0, `${LIBRARY_LIST} ${listError}.`);
    }
    for (const name of libraryEntries) {
        if (!Object.hasOwn(libraries, name)) {
            warning('library-unlisted', `${LIBRARY_DIR}/${name}`, 0, `${name} isn't listed in ${LIBRARY_LIST}. Add it with its ${LIBRARY_FIELDS.join(', ')}, and any changes you made to it, e.g. "${name}": { "version": "1.0.0", "license": "MIT", "source": "npm package ${name}" }.`);
        }
    }
    for (const [name, details] of Object.entries(libraries)) {
        if (!libraryEntries.includes(name)) {
            warning('library-list', LIBRARY_LIST, 0, `${LIBRARY_LIST} lists "${name}", but there's no ${LIBRARY_DIR}/${name}.`);
            continue;
        }
        const missing = LIBRARY_FIELDS.filter((field) => typeof details?.[field] !== 'string' || details[field].trim() === '');
        if (missing.length > 0) {
            error('library-list', LIBRARY_LIST, 0, `"${name}" in ${LIBRARY_LIST} needs its ${missing.join(', ')}.`);
        }
    }

    // ---- components and pages ----
    const elements = new Map();
    const pagesByElement = new Map();
    for (const type of ['components', 'pages']) {
        const prefix = type === 'pages' ? 'p' : 'c';
        const dirs = fs.existsSync(path.join(appDir, type))
            ? fs.readdirSync(path.join(appDir, type), { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== '_TEMPLATE_').map((d) => d.name)
            : [];
        for (const dir of dirs) {
            const base = `${type}/${dir}`;
            const has = (name) => files.includes(`${base}/${name}`);
            if (!has('index.js')) {
                error('component-files', base, 0, `${base} has no index.js. Each ${type === 'pages' ? 'page' : 'component'} has index.js, html.js, and css.js; create them with \`node create ${type === 'pages' ? 'page' : 'component'} APP ${dir}\`.`);
                continue;
            }
            if (!(has('html.js') && has('css.js')) && !(has('index.html') && has('index.css'))) {
                error('component-files', base, 0, `${base} needs html.js and css.js (its HTML and CSS).`);
            }
            const source = read(`${base}/index.js`);
            const code = stripComments(source);
            const rel = `${base}/index.js`;
            const name = definedElementName(code);
            if (!name) {
                error('define-element', rel, 0, 'index.js must define the element: customElements.define(componentName, class extends HTMLElement { ... }).');
                continue;
            }
            const expected = `${prefix}-${toKebabCase(dir)}`;
            if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)+$/.test(name) || !name.startsWith(`${prefix}-`)) {
                error('element-name', rel, 0, `"${name}" should be "${expected}": ${type === 'pages' ? 'pages start with p-' : 'components start with c-'}, then the folder name in lowercase words joined by "-".`);
            } else if (name !== expected) {
                warning('element-name', rel, 0, `"${name}" doesn't match its folder; the expected name is "${expected}".`);
            }
            if (elements.has(name)) {
                error('duplicate-element', rel, 0, `"${name}" is also defined in ${elements.get(name)}. Each element name can only be defined once.`);
            }
            elements.set(name, rel);
            if (type === 'pages') {
                pagesByElement.set(name, dir);
            }

            const args = countArguments(code, 'buildComponent');
            if (args === null) {
                error('build-component', rel, 0, 'connectedCallback() must call buildComponent(html, css, this), which adds the template and CSS.');
            } else if (args !== 3) {
                error('build-component', rel, lineAt(source, code.search(/\bbuildComponent\s*\(/)), `buildComponent takes 3 arguments, (html, css, this), not ${args}.`);
            } else if (!/disconnectedCallback\s*\(/.test(code)
                && !/if\s*\(\s*!?\s*(await\s+)?buildComponent\s*\(/.test(code)) {
                // buildComponent's result says whether this is the first time. Only a component whose
                // disconnectedCallback undoes something (and so redoes it on every connect) may ignore it.
                warning('build-guard', rel, lineAt(source, code.search(/\bbuildComponent\s*\(/)), 'Use `if (!buildComponent(html, css, this)) { return; }` so setup isn\'t done again when the component is moved in the page. (A component whose disconnectedCallback removes listeners or stops timers adds them back on every connect, with any one-time setup in `if (buildComponent(html, css, this)) { ... }`.)');
            }
        }
    }

    // ---- routes.js ----
    if (files.includes('routes.js')) {
        const source = read('routes.js');
        const code = stripComments(source);
        const routesStart = /\bconst\s+routes\s*=\s*\{/.exec(code);
        const routesBraces = routesStart && findClosingBrace(code, routesStart.index + routesStart[0].length - 1);
        if (!routesBraces) {
            error('routes', 'routes.js', 0, 'routes.js must have `const routes = { \'#/home\': \'p-home\', ... };` and export it.');
        } else {
            const bodyStart = routesStart.index + routesStart[0].length;
            const bodyText = code.slice(bodyStart, routesBraces.close);
            const routes = new Map();
            for (const match of bodyText.matchAll(/(['"])([^'"]*)\1\s*:\s*(['"])([^'"]*)\3/g)) {
                routes.set(match[2], match[4]);
                const line = lineAt(source, bodyStart + match.index);
                if (!/^#\/[a-z0-9-]*$/.test(match[2])) {
                    error('route-format', 'routes.js', line, `The route "${match[2]}" should look like "#/kebab-case-name".`);
                }
                const dir = pagesByElement.get(match[4]);
                if (!dir) {
                    error('route-page-missing', 'routes.js', line, `The route "${match[2]}" shows <${match[4]}>, but no page in pages/ defines it.`);
                } else if (!findImports(code).some(({ specifier }) => specifier === `./pages/${dir}/index.js`)) {
                    error('route-import-missing', 'routes.js', line, `routes.js must import './pages/${dir}/index.js' for <${match[4]}>.`);
                }
            }
            for (const name of ['defaultRoute', 'errorRoute']) {
                const value = new RegExp(`\\bconst\\s+${name}\\s*=\\s*(['"])([^'"]*)\\1`).exec(code);
                if (!value || !new RegExp(`export\\s*\\{[^}]*\\b${name}\\b`).test(code)) {
                    error('routes', 'routes.js', 0, `routes.js must define and export ${name} (e.g. const ${name} = '${name === 'errorRoute' ? '#/error' : '#/home'}';), and app.js passes it to setupApp.`);
                } else if (!routes.has(value[2])) {
                    error('routes', 'routes.js', lineAt(source, value.index), `${name} "${value[2]}" isn't one of the routes.`);
                }
            }
            const routed = new Set(routes.values());
            for (const [element, dir] of pagesByElement) {
                if (!routed.has(element)) {
                    warning('page-unused', `pages/${dir}`, 0, `<${element}> has no route, so it can't be shown. Add it to routes.js (\`node create page\` does this for you).`);
                }
            }
        }
    }

    // ---- app.js and index.html ----
    if (files.includes('app.js')) {
        const code = stripComments(read('app.js'));
        if (!/\bsetupApp\s*\(/.test(code)) {
            error('setup-app', 'app.js', 0, 'app.js must call setupApp({ config, localization, routes, defaultRoute, errorRoute, layout }).');
        } else if (!/id\s*=\s*\\?["']page\\?["']/.test(code)) {
            error('setup-app', 'app.js', 0, 'The layout in app.js must contain <div id="page"></div>, where pages are shown.');
        }
    }
    if (files.includes('index.html')) {
        const rawHtml = read('index.html');
        const html = rawHtml.replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, ' '));
        const dataApp = /<body[^>]*\bdata-app\s*=\s*["']([^"']+)["']/i.exec(html);
        if (!dataApp || dataApp[1] !== appName) {
            error('index-html', 'index.html', 0, `The <body> in index.html must have data-app="${appName}".`);
        }
        if (/<script\b(?![^>]*\bsrc=)/i.test(html) || /<style\b/i.test(html) || /<[a-z][^>]*\sstyle\s*=\s*["']/i.test(html)) {
            error('index-html', 'index.html', 0, 'index.html can\'t have inline scripts or styles (a Content Security Policy blocks them).');
        }
        const inlineEvent = /<[a-z][^>]*\son[a-z]+\s*=\s*["']/i.exec(html);
        if (inlineEvent) {
            error('inline-event-handler', 'index.html', lineAt(rawHtml, inlineEvent.index), 'onclick="" (and other on...="") attributes are blocked by a Content Security Policy. Use addEventListener in index.js.');
        }
        const jsUrl = /javascript:/i.exec(html);
        if (jsUrl) {
            error('javascript-url', 'index.html', lineAt(rawHtml, jsUrl.index), 'javascript: URLs are blocked by a Content Security Policy. Use addEventListener.');
        }
        const remoteResource = /<(?:script|link|img)\b[^>]*(?:\bsrc|\bhref)\s*=\s*["']\s*(?:https?:)?\/\//i.exec(html);
        if (remoteResource) {
            error('remote-import', 'index.html', lineAt(rawHtml, remoteResource.index), 'index.html loads a script, stylesheet, or image from another server. Copy what you need into the app.');
        }
        const instances = /<meta\b[^>]*\bname\s*=\s*["']moonsault-instances["'][^>]*>/i.exec(html);
        const instancesValue = instances && /\bcontent\s*=\s*["']\s*([^"']*?)\s*["']/i.exec(instances[0]);
        if (instances && !['single', 'multiple'].includes(instancesValue?.[1].toLowerCase())) {
            warning('instances', 'index.html', 0, '<meta name="moonsault-instances"> must be content="single" (one window on a desktop) or content="multiple" (a new window each time). Anything else counts as multiple.');
        }
        // its own icon, shown in the browser tab, /apps/, and a desktop's launcher and windows
        const icon = linkedIcon(html);
        if (icon === null) {
            warning('app-icon', 'index.html', 0, 'index.html has no icon. Give the app its own, e.g. favicon.svg in its folder, linked with <link rel="icon" href="favicon.svg">.');
        } else if (icon !== '' && isStarterIcon(path.join(appDir, icon))) {
            warning('app-icon', 'index.html', 0, `The app still uses the starter's generic icon (${icon}). Give it its own, e.g. favicon.svg in its folder, linked with <link rel="icon" href="favicon.svg">, and delete ${icon}.`);
        }
    }

    // ---- localization ----
    if (runLocalization && files.includes('localization.js')) {
        let localization = null;
        let parsed = false;
        try {
            // localization.js is data: parse it statically without executing any code
            const data = parseJsDataModule(read('localization.js'));
            parsed = true;
            localization = 'localization' in data ? data.localization : null;
        } catch (err) {
            error('localization', 'localization.js', 0, `localization.js couldn't be loaded: ${err.message}`);
        }
        if (parsed && (!localization || typeof localization !== 'object' || Object.keys(localization).length === 0)) {
            error('localization', 'localization.js', 0, 'localization.js must export `localization`, an object with a set of strings for each language, e.g. { en: { title: "..." } }.');
        } else if (localization) {
            const languages = Object.keys(localization);
            for (const [key, { file, line }] of localizeKeys) {
                const missing = languages.filter((language) => !Object.hasOwn(localization[language] || {}, key));
                if (missing.length > 0) {
                    error('localization-key', file, line, `data-localize="${key}" has no text in localization.js for: ${missing.join(', ')}.`);
                }
            }
            const allKeys = new Set(languages.flatMap((language) => Object.keys(localization[language] || {})));
            for (const key of allKeys) {
                const missing = languages.filter((language) => !Object.hasOwn(localization[language] || {}, key));
                if (missing.length > 0 && !localizeKeys.has(key)) {
                    warning('localization-incomplete', 'localization.js', 0, `"${key}" is missing for: ${missing.join(', ')}.`);
                }
            }
        }
    }

    // ---- backend services ----
    if (files.includes('api/services.js')) {
        const code = stripComments(read('api/services.js'));
        if (/^\s*(export|import)\s/m.test(code) || !/module\.exports/.test(code) || !/\bstart\b/.test(code)) {
            error('service-entry', 'api/services.js', 0, 'api/services.js runs in Node.js: it must use require() and `module.exports = { start }`, where start(app, appName) registers the routes.');
        }
    }
    // what goes on after the routes are gone has to be stopped by the service itself
    const canStop = files.includes('api/services.js') && /module\.exports\s*=\s*\{[^}]*\bstop\b|\bexports\.stop\s*=/.test(stripComments(read('api/services.js')));
    // services use the app the server gives them, and Node.js's own modules
    for (const rel of files.filter((file) => file.startsWith('api/') && /\.(c|m)?js$/.test(file))) {
        const source = read(rel);
        const code = stripComments(source);
        const esm = /^\s*(?:import\s+(?:[\w*{}\s,$]+\s+from\s+)?['"]|export\s+(?:default\b|\{|const\b|let\b|var\b|function\b|async\b|class\b|\*))/m.exec(code);
        if (esm) {
            warning('service-esm', rel, lineAt(source, esm.index), 'Backend services should use CommonJS (require / module.exports), not ES module import/export, so the development server can reload them cleanly on restart.');
        }
        for (const match of code.matchAll(/\brequire\s*\(\s*(['"])([^'"]+)\1\s*\)/g)) {
            const name = match[2];
            if (name.startsWith('.') || builtinModules.includes(name) || builtinModules.includes(name.replace(/^node:/, '').split('/')[0])) {
                continue;
            }
            if (name === 'express' || name.startsWith('express/')) {
                error('service-express', rel, lineAt(source, match.index), 'moonsault doesn\'t use Express. Register routes on the app that start(app, appName) receives: app.get/post/put/delete(path, (request, response) => ...), with request.params, request.query, request.body, and response.status(...).send(...). See the Backend Services wiki page.');
            } else {
                warning('service-package', rel, lineAt(source, match.index), `"${name}" is an npm package. Backend services need only Node.js's own modules; if this package is really needed, make sure it's approved and installed wherever the server runs.`);
            }
        }
        const goesOn = /\b(setInterval|fs\.watch|fs\.watchFile|[\w.]*\.listen)\s*\(/.exec(code);
        if (goesOn && !canStop) {
            warning('service-stop', rel, lineAt(source, Math.max(0, source.indexOf(goesOn[0]))), `${goesOn[1]}() keeps going after the app's service is stopped, restarted, or deleted. Export a stop() from api/services.js that ends it: module.exports = { start, stop }. See the Backend Services wiki page.`);
        }
        // what a service saves goes in the app's own data folder, which the server passes to start()
        const write = /\b(writeFile|appendFile|createWriteStream|mkdir|mkdtemp|copyFile|cp|rename|rm|rmdir|unlink|symlink|truncate)(Sync)?\s*\(/.exec(code);
        if (write && !/\bdataDir\b/.test(code)) {
            warning('data-dir', rel, lineAt(source, Math.max(0, source.indexOf(write[0]))), `${write[1]}() changes files, but this file doesn't use dataDir. Keep what the app saves in its own data folder: take it from start(app, appName, { dataDir }) and save only inside it (path.join(dataDir, ...)). It's src/apps/APP/data/, never served, copied by the build, or committed. See the Backend Services wiki page.`);
        }
    }

    // ---- documentation comments ----
    checkDocs(files.filter((rel) => /\.(c|m)?js$/.test(rel) && !isVendored(rel) && !isPlaceholder(rel)), read, report);

    return summarize(appName, problems);
};

/**
 * Finds the routes a service registers: `app.get(path, ...)` and the like.
 * Paths are read from a string or template literal, or a constant holding
 * one (`const base = \`/apps/${appName}/api/todos\``), and made relative to
 * the app; routes whose path can't be worked out are left out.
 *
 * @param {string} source - The service's source.
 * @returns {Array<{method: string, path: string, index: number}>} e.g. `{ method: 'GET', path: '/api/todos/:id' }`.
 */
const routesIn = (source) => {
    const code = stripComments(source);
    const constants = new Map();
    for (const match of code.matchAll(/\b(?:const|let|var)\s+([\w$]+)\s*=\s*(`[^`]*`|'[^'\n]*'|"[^"\n]*")/g)) {
        constants.set(match[1], match[2].slice(1, -1));
    }
    const routes = [];
    for (const match of code.matchAll(/\bapp\.(get|post|put|patch|delete)\s*\(\s*(`[^`]*`|'[^'\n]*'|"[^"\n]*"|[\w$]+)\s*[,)]/g)) {
        let route = /^[`'"]/.test(match[2]) ? match[2].slice(1, -1) : constants.get(match[2]);
        for (let i = 0; route !== undefined && i < 3; i++) {
            route = route.replace(/\$\{([\w$]+)\}/g, (whole, name) => (name !== 'appName' && constants.has(name) ? constants.get(name) : whole));
        }
        if (route === undefined) {
            continue;
        }
        route = route.replace(/^\/apps\/\$\{[\w$]+\}/, '');
        if (route.startsWith('/') && !route.includes('${')) {
            routes.push({ method: match[1].toUpperCase(), path: route, index: match.index });
        }
    }
    return routes;
};

/**
 * A route in a form that compares equal however it's written: lower case,
 * without a trailing `/`, and with every `:name` the same.
 *
 * @param {string} method
 * @param {string} route
 * @returns {string}
 */
const routeKey = (method, route) => `${method} ${route.toLowerCase().replace(/\/+$/, '').replace(/:[\w$]+/g, ':')}`;

/**
 * Checks the documentation comments of an app's code: every function, class
 * method, and route has one, and each one can be read.
 *
 * @param {string[]} files - The app's JavaScript files (relative paths), without third-party code.
 * @param {function(string): string} read - Reads a file of the app.
 * @param {function(string, string, string, number, string): void} report - Adds a problem (severity, rule, file, line, message).
 */
const checkDocs = (files, read, report) => {
    const documented = new Set();
    const routes = [];
    for (const rel of files) {
        const source = read(rel);
        const result = readSource(source);
        for (const problem of result.problems) {
            if (/^@swagger\b/.test(problem.message)) {
                report('error', 'doc-swagger', rel, problem.line, 'moonsault doesn\'t read @swagger comments any more. Describe the endpoint above its route with @endpoint, @path, @query, @body, and @response, and its objects with @typedef (see the Documenting Code wiki page).');
            } else {
                report('warning', 'doc-comment', rel, problem.line, problem.message);
            }
        }
        for (const declaration of result.declarations) {
            for (const problem of checkDeclaration(declaration)) {
                report('warning', 'doc-comment', rel, problem.line, problem.message);
            }
        }
        for (const declaration of undocumented(result.declarations)) {
            const name = declaration.owner ? `${declaration.owner}.${declaration.name}` : declaration.name;
            report('warning', 'doc-missing', rel, declaration.line, `${name} has no documentation comment. Add a /** ... */ comment above it saying what it does, with @param {type} name for each parameter and @returns {type} for what it returns (see the Documenting Code wiki page).`);
        }
        for (const endpoint of result.endpoints) {
            documented.add(routeKey(endpoint.endpoint.method, endpoint.endpoint.path));
            for (const problem of checkEndpoint(endpoint)) {
                report('warning', 'doc-comment', rel, problem.line, problem.message);
            }
        }
        if (rel.startsWith('api/')) {
            routes.push(...routesIn(source).map((route) => ({ ...route, rel, line: lineAt(source, route.index) })));
        }
    }
    for (const route of routes) {
        if (!documented.has(routeKey(route.method, route.path))) {
            report('warning', 'endpoint-missing', route.rel, route.line, `${route.method} ${route.path} has no @endpoint comment, so the API explorer (/api/docs/) doesn't show it. Above the route, add a comment saying what it does, with @endpoint ${route.method} ${route.path} and a @response for what it sends back (see the Documenting Code wiki page).`);
        }
    }
};

/**
 * Makes an app's check result: its problems and how many are errors and warnings.
 *
 * @param {string} app - The app's name.
 * @param {object[]} problems - The problems found.
 * @returns {{app: string, problems: object[], errors: number, warnings: number}}
 */
const summarize = (app, problems) => ({
    app,
    problems,
    errors: problems.filter((p) => p.severity === 'error').length,
    warnings: problems.filter((p) => p.severity === 'warning').length,
});

/**
 * Formats a check result as text for the terminal.
 *
 * @param {object} result - From checkApp.
 * @returns {string}
 */
const formatResult = (result) => {
    const lines = [];
    if (result.problems.length === 0) {
        lines.push(`✓ ${result.app}: no problems found.`);
        return lines.join('\n');
    }
    lines.push(`${result.app}: ${result.errors} error(s), ${result.warnings} warning(s)`);
    for (const p of result.problems) {
        const where = p.file ? `${p.file}${p.line ? `:${p.line}` : ''}` : '';
        lines.push(`  ${p.severity === 'error' ? '✗ error  ' : '! warning'} ${where} [${p.rule}]`);
        lines.push(`            ${p.message}`);
    }
    return lines.join('\n');
};

/**
 * Registers the check endpoint used by the create GUI.
 *
 * @param {object} app - The server's app (server/http-app.js).
 */
const start = (app) => {
    /**
     * Checks that an app follows the moonsault rules, the same check as
     * `node create check APP`.
     *
     * @endpoint GET /create/api/:appName/check
     * @path {string} appName - The app's name.
     * @response 200 {object} `{ message, status, data }`, where `data` is `{ app, problems, errors, warnings }`.
     * @response 404 {object} There's no such app: `{ message, status }`.
     * @response 500 {object} The app couldn't be checked: `{ message, status }`.
     */
    app.get('/create/api/:appName/check', async (request, response) => {
        const { appName } = request.params;
        if (!appExists(appName)) {
            sendResult(response, 404, `The ${appName} application does not exist.`);
            return;
        }
        try {
            const result = await checkApp(path.join(APPS_DIR, appName));
            sendResult(response, 200, result.errors === 0 ? `${appName} follows the moonsault rules.` : `${appName} has ${result.errors} problem(s) to fix.`, result);
        } catch (err) {
            console.error(err);
            sendResult(response, 500, 'The app could not be checked.');
        }
    });
};

module.exports = { checkApp, listParts, formatResult, readLibraries, stripComments, routesIn, start };
