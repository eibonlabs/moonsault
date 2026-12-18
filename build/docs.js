/**
 * @module build/docs
 * @description Makes moonsault's API reference (`npm run docs`): a Markdown
 * page for each module of the framework, the server, the build, and the create
 * tool, written into `docs/wiki/api/` from the modules' documentation comments
 * and read in the wiki at `/wiki/`. No packages are needed: the comments are
 * read by `server/doc-comments.js`.
 *
 * The comments are checked as they're read. Errors (a tag that doesn't exist,
 * a `@param` for a parameter the function doesn't have) stop the reference
 * from being written; warnings (a function with no comment, a parameter with
 * no `@param`) are listed.
 *
 * - `node build/docs.js` writes the reference, and removes pages for modules
 *   that are gone.
 * - `node build/docs.js --check` writes nothing; it fails if the comments
 *   have errors or warnings, or if the pages in `docs/wiki/api/` don't match
 *   the source (run `npm run docs` to bring them up to date).
 */

const fs = require('fs');
const path = require('path');
const { readSource, checkDeclaration, undocumented } = require('../server/doc-comments.js');

const ROOT = path.resolve(__dirname, '..');
/** Where the reference is written, inside the wiki. */
const OUT_DIR = path.join(ROOT, 'docs', 'wiki', 'api');

/** The parts of moonsault the reference covers, in the order they're listed. */
const GROUPS = [
    {
        title: 'Framework',
        intro: 'The library every app imports (`src/lib`). It runs in the browser; `moonsault.js` is the entry point.',
        dirs: ['src/lib'],
        first: ['src/lib/moonsault.js'],
    },
    {
        title: 'Server',
        intro: 'The development server (`server/`), which serves the site, runs the apps\' backend services, and hosts the wiki, the API explorer, and moonsault create. Node.js.',
        dirs: ['server'],
        first: ['server/server.js', 'server/http-app.js'],
    },
    {
        title: 'Build',
        intro: 'The build that copies `src/` into `public/` (`build/`), and this reference. Node.js.',
        dirs: ['build'],
        first: ['build/build.js'],
    },
    {
        title: 'Create tool',
        intro: 'moonsault create: the command line (`node create`), its menu, and the services behind the page at `/create`, the checker (Node.js), and the accessibility test and the previews (in the browser).',
        files: ['create/commands.js', 'create/index.js', 'create/create/api/services.js', 'create/create/accessibility.js', 'create/create/previews.js', 'create/create/app-frame.js', 'create/create/inspect.js', 'create/create/preview.js', 'create/create/theme-editor.js'],
        dirs: ['create/create/api/services'],
    },
];

/**
 * Lists a group's source files, its `first` files leading.
 *
 * @param {object} group - One of GROUPS.
 * @returns {string[]} Paths relative to the project, with `/`.
 */
const groupFiles = (group) => {
    const files = [...(group.files || [])];
    for (const dir of group.dirs || []) {
        for (const name of fs.readdirSync(path.join(ROOT, dir)).sort()) {
            if (name.endsWith('.js') && !name.includes('.esm.') && !name.startsWith('_')) {
                files.push(`${dir}/${name}`);
            }
        }
    }
    const first = group.first || [];
    return [...first.filter((file) => files.includes(file)), ...files.filter((file) => !first.includes(file))];
};

/**
 * The name of a module's page: its path, with `-` for `/`.
 *
 * @param {string} file - e.g. `src/lib/router.js`.
 * @returns {string} e.g. `src-lib-router.js.md`.
 */
const pageName = (file) => `${file.replaceAll('/', '-')}.md`;

/**
 * Makes text safe for a Markdown table cell (one line, no `|`).
 *
 * @param {string} text
 * @returns {string}
 */
const cell = (text) => String(text || '').replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|').trim();

/**
 * Shows a type as code, safe for a table cell.
 *
 * @param {string} type
 * @returns {string}
 */
const typeText = (type) => (type ? `\`${cell(type)}\`` : '');

/**
 * The first sentence of a description, for lists.
 *
 * @param {string} text
 * @returns {string}
 */
const firstSentence = (text) => {
    const paragraph = String(text || '').split(/\n\s*\n/)[0].replace(/\s*\n\s*/g, ' ').trim();
    const end = paragraph.search(/[.!?](\s|$)/);
    return end === -1 ? paragraph : paragraph.slice(0, end + 1);
};

/**
 * A function's signature, from its documented parameters (or its code's).
 *
 * @param {object} declaration - From readSource.
 * @returns {string} e.g. `navigate(route, [params])`.
 */
const signature = (declaration) => {
    const doc = declaration.doc;
    let params;
    if (doc && doc.params.length > 0) {
        params = doc.params.filter((param) => !param.name.includes('.') && !param.name.includes('['))
            .map((param) => (param.optional ? `[${param.name}]` : param.name));
    } else {
        params = (declaration.params || []).map((name) => name || '{…}');
    }
    return `${declaration.name}(${params.join(', ')})`;
};

/**
 * The Markdown for a description's details: parameters, what's returned,
 * errors, examples, and links.
 *
 * @param {object} doc - A doc from readSource.
 * @returns {string[]} Lines.
 */
const details = (doc) => {
    const lines = [];
    if (doc.deprecated) {
        lines.push(`> **Deprecated.** ${cell(doc.deprecated)}`, '');
    }
    if (doc.description) {
        lines.push(doc.description, '');
    }
    const table = (heading, rows) => {
        if (rows.length === 0) {
            return;
        }
        lines.push(`| ${heading} | Type | Description |`, '| --- | --- | --- |');
        for (const row of rows) {
            const name = `\`${cell(row.name)}\`${row.optional ? ' (optional)' : ''}`;
            const fallback = row.defaultValue ? ` Default: \`${cell(row.defaultValue)}\`.` : '';
            lines.push(`| ${name} | ${typeText(row.type)} | ${cell(row.description)}${fallback} |`);
        }
        lines.push('');
    };
    table('Parameter', doc.params);
    table('Property', doc.properties);
    if (doc.type) {
        lines.push(`**Type:** ${typeText(doc.type)}`, '');
    }
    if (doc.returns) {
        lines.push(`**Returns** ${typeText(doc.returns.type)}${doc.returns.description ? `: ${cell(doc.returns.description)}` : ''}`, '');
    }
    for (const thrown of doc.throws) {
        lines.push(`**Throws** ${typeText(thrown.type)}${thrown.description ? `: ${cell(thrown.description)}` : ''}`, '');
    }
    for (const example of doc.examples) {
        lines.push('**Example**', '', '```js', example, '```', '');
    }
    if (doc.see.length > 0) {
        lines.push(`**See also:** ${doc.see.map(cell).join('; ')}`, '');
    }
    return lines;
};

/**
 * Where something is defined, for the end of its entry.
 *
 * @param {string} file
 * @param {number} line
 * @returns {string}
 */
const source = (file, line) => `<sub>\`${file}:${line}\`</sub>`;

/**
 * The Markdown entry for a declaration, with its members (a class's methods,
 * or a function's returned object).
 *
 * @param {object} declaration - From readSource.
 * @param {object[]} members - Declarations owned by this one.
 * @param {string} file - The module's path.
 * @returns {string[]} Lines.
 */
const entry = (declaration, members, file) => {
    const doc = declaration.doc || { description: '', params: [], properties: [], throws: [], examples: [], see: [] };
    const lines = [];
    const heading = {
        function: `\`${signature(declaration)}\``,
        class: `class \`${declaration.name}\``,
        constant: `\`${declaration.name}\``,
    }[declaration.kind];
    lines.push(`### ${heading}`, '');
    lines.push(...details(doc));
    if (!declaration.doc) {
        lines.push('*Not described yet.*', '');
    }
    lines.push(source(file, declaration.line), '');
    for (const member of members) {
        const label = [];
        if (member.isStatic) {
            label.push('static');
        }
        if (member.kind === 'accessor') {
            label.push(member.accessor === 'set' ? 'setter' : 'getter');
        }
        if (member.kind === 'field') {
            label.push('property');
        }
        const name = member.kind === 'method' ? signature(member) : member.name;
        lines.push(`#### \`${name}\`${label.length ? ` (${label.join(', ')})` : ''}`, '');
        lines.push(...details(member.doc));
        lines.push(source(file, member.line), '');
    }
    return lines;
};

/**
 * Makes the page for one module.
 *
 * @param {string} file - The module's path, relative to the project.
 * @param {string} groupTitle - The group it's listed in.
 * @returns {{page: string, summary: string, problems: object[]}} The page's
 * Markdown, a one-line summary for the overview, and what's wrong with its comments.
 */
const modulePage = (file, groupTitle) => {
    const result = readSource(fs.readFileSync(path.join(ROOT, file), 'utf8'));
    const problems = [...result.problems];
    for (const declaration of result.declarations) {
        problems.push(...checkDeclaration(declaration));
    }
    for (const declaration of undocumented(result.declarations)) {
        const name = declaration.owner ? `${declaration.owner}.${declaration.name}` : declaration.name;
        problems.push({ line: declaration.line, severity: 'warning', message: `${name} has no doc comment.` });
    }

    const shown = (declaration) => !(declaration.doc && declaration.doc.private) && !declaration.name.startsWith('#');
    const top = result.declarations.filter((declaration) => !declaration.owner && shown(declaration)
        && (declaration.doc || (declaration.exported && declaration.kind !== 'constant')));
    const membersOf = (owner) => result.declarations.filter((declaration) => declaration.owner === owner
        && declaration.doc && shown(declaration) && !(declaration.kind === 'accessor' && declaration.accessor === 'set'
            && result.declarations.some((other) => other !== declaration && other.owner === owner && other.name === declaration.name && other.doc && other.accessor === 'get')));

    const lines = [`# ${file}`, '', `[API reference](Home.md) › ${groupTitle}`, ''];
    const description = result.module ? result.module.description : '';
    if (description) {
        lines.push(description, '');
    }
    const section = (title, declarations) => {
        if (declarations.length === 0) {
            return;
        }
        lines.push(`## ${title}`, '');
        for (const declaration of declarations) {
            lines.push(...entry(declaration, membersOf(declaration.name), file));
        }
    };
    section('Exports', top.filter((declaration) => declaration.exported));
    section('Inside the module', top.filter((declaration) => !declaration.exported));
    // classes that aren't declared at the top (e.g. inside customElements.define)
    const owners = new Set(result.declarations.filter((declaration) => declaration.owner).map((declaration) => declaration.owner));
    const unlisted = [...owners].filter((owner) => !top.some((declaration) => declaration.name === owner) && membersOf(owner).length > 0);
    for (const owner of unlisted) {
        lines.push(`## \`${owner}\``, '');
        for (const member of membersOf(owner)) {
            lines.push(...entry({ ...member, kind: member.kind === 'method' ? 'function' : 'constant' }, [], file));
        }
    }
    const types = [...result.typedefs, ...result.callbacks].filter((doc) => !doc.private);
    if (types.length > 0) {
        lines.push('## Types', '');
        for (const doc of types) {
            const name = doc.typedef ? doc.typedef.name : doc.callback;
            const kind = doc.typedef ? ` (${typeText(doc.typedef.type)})` : ' (callback)';
            lines.push(`### \`${name}\`${kind}`, '', ...details(doc), source(file, doc.line), '');
        }
    }
    const page = `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
    return { page, summary: firstSentence(description), problems };
};

/**
 * Makes the whole reference: a page for each module, and the overview
 * (`Home.md`) that lists them by group.
 *
 * @returns {{pages: Map<string, string>, problems: object[]}} The pages by
 * file name, and every problem found, each with its `file`.
 */
const buildReference = () => {
    const pages = new Map();
    const problems = [];
    const home = [
        '# API Reference',
        '',
        'Every module of moonsault, with its functions, classes, and types. These pages are made by `npm run docs` from the documentation comments in the source, so don\'t edit them: change the comments, then run `npm run docs`. [Documenting Code](../Documenting-Code.md) explains how to write the comments.',
        '',
        'For the endpoints of your apps\' backend services, open the API explorer at `/api/docs/` while the development server is running.',
        '',
    ];
    for (const group of GROUPS) {
        home.push(`## ${group.title}`, '', group.intro, '');
        for (const file of groupFiles(group)) {
            const { page, summary, problems: found } = modulePage(file, group.title);
            pages.set(pageName(file), page);
            problems.push(...found.map((problem) => ({ ...problem, file })));
            home.push(`- [${file}](${pageName(file)})${summary ? `: ${summary}` : ''}`);
        }
        home.push('');
    }
    pages.set('Home.md', `${home.join('\n').trim()}\n`);
    return { pages, problems };
};

/**
 * Prints problems as `file:line severity message`.
 *
 * @param {object[]} problems
 */
const printProblems = (problems) => {
    for (const problem of problems) {
        console.log(`${problem.file}:${problem.line} ${problem.severity}: ${problem.message}`);
    }
};

/**
 * Runs `npm run docs` (or `--check`).
 *
 * @param {string[]} args - The command line's arguments.
 * @returns {number} The exit code.
 */
const main = (args) => {
    const check = args.includes('--check');
    const { pages, problems } = buildReference();
    const errors = problems.filter((problem) => problem.severity === 'error');
    printProblems(problems);
    if (check) {
        const existing = fs.existsSync(OUT_DIR) ? fs.readdirSync(OUT_DIR).filter((name) => name.endsWith('.md')) : [];
        const stale = [...pages].filter(([name, page]) => !existing.includes(name) || fs.readFileSync(path.join(OUT_DIR, name), 'utf8') !== page).map(([name]) => name);
        const extra = existing.filter((name) => !pages.has(name));
        for (const name of [...stale, ...extra]) {
            console.log(`docs/wiki/api/${name} doesn't match the source. Run npm run docs.`);
        }
        return problems.length > 0 || stale.length > 0 || extra.length > 0 ? 1 : 0;
    }
    if (errors.length > 0) {
        console.log(`The API reference wasn't written: ${errors.length} error(s) in the documentation comments.`);
        return 1;
    }
    fs.mkdirSync(OUT_DIR, { recursive: true });
    for (const name of fs.readdirSync(OUT_DIR)) {
        if (name.endsWith('.md') && !pages.has(name)) {
            fs.rmSync(path.join(OUT_DIR, name));
        }
    }
    for (const [name, page] of pages) {
        const file = path.join(OUT_DIR, name);
        if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== page) {
            fs.writeFileSync(file, page);
        }
    }
    const warnings = problems.length - errors.length;
    console.log(`API reference: ${pages.size} page(s) in docs/wiki/api${warnings ? `, ${warnings} warning(s)` : ''}.`);
    return 0;
};

if (require.main === module) {
    process.exitCode = main(process.argv.slice(2));
}

module.exports = { buildReference, modulePage, pageName, GROUPS, OUT_DIR };
