/**
 * @module create/create/accessibility
 * @description Accessibility testing for moonsault create's Validation tab.
 * The checker (`check.js`) reads an app's files; this opens the app in a frame
 * and tests what people get: every page in routes.js, with the text, labels,
 * and colours it has once its code has run, in light and in dark mode. It runs
 * in the browser and needs no packages.
 *
 * Each problem names the success criterion of the Web Content Accessibility
 * Guidelines (WCAG 2.2, levels A and AA) it's about. Errors are failures of
 * one; warnings are things that usually are, for a person to look at.
 *
 * No automatic test finds everything. What opens later (dialogs, menus), the
 * order the keyboard goes in, whether the focus is visible, and whether a text
 * makes sense to someone who only hears it have to be tried by a person.
 *
 *     const { testApp } = await import('/create/accessibility.js');
 *     const result = await testApp('/apps/Todo/');
 */

import { waitUntil, settle, shownRoute, makeFrame, openApp } from './app-frame.js';

/**
 * @typedef {object} AccessibilityProblem
 * @property {string} severity - `error` or `warning`.
 * @property {string} rule - The rule's name, e.g. `field-label`.
 * @property {string} wcag - The success criterion, e.g. `1.4.3 Contrast (Minimum)`.
 * @property {string} where - The component or page, and the element in it, e.g. `c-header a.logo`.
 * @property {string} html - The element's opening tag ('' for the page itself).
 * @property {string} message - What's wrong, and how to fix it.
 * @property {string[]} pages - The routes it was found on (from testApp).
 */

/** The rules: how serious each is, and the success criterion it's about. */
const RULES = {
    'page-language': ['error', '3.1.1 Language of Page'],
    'page-title': ['error', '2.4.2 Page Titled'],
    'page-zoom': ['error', '1.4.4 Resize Text'],
    'image-alt': ['error', '1.1.1 Non-text Content'],
    'control-name': ['error', '4.1.2 Name, Role, Value'],
    'field-label': ['error', '4.1.2 Name, Role, Value'],
    'field-placeholder': ['warning', '3.3.2 Labels or Instructions'],
    'frame-title': ['error', '4.1.2 Name, Role, Value'],
    'dialog-name': ['warning', '4.1.2 Name, Role, Value'],
    'nested-control': ['error', '4.1.2 Name, Role, Value'],
    'click-only': ['warning', '2.1.1 Keyboard'],
    'tab-order': ['warning', '2.4.3 Focus Order'],
    'hidden-focus': ['error', '4.1.2 Name, Role, Value'],
    'aria-role': ['error', '4.1.2 Name, Role, Value'],
    'aria-attribute': ['error', '4.1.2 Name, Role, Value'],
    'aria-reference': ['error', '1.3.1 Info and Relationships'],
    'heading-empty': ['warning', '1.3.1 Info and Relationships'],
    'list-items': ['warning', '1.3.1 Info and Relationships'],
    'table-headers': ['warning', '1.3.1 Info and Relationships'],
    'video-captions': ['warning', '1.2.2 Captions (Prerecorded)'],
    contrast: ['error', '1.4.3 Contrast (Minimum)'],
};

/** The roles of WAI-ARIA 1.2, without the abstract ones. */
const ROLES = new Set(`alert alertdialog application article banner blockquote button caption cell checkbox code
    columnheader combobox complementary contentinfo definition deletion dialog directory document emphasis feed figure
    form generic grid gridcell group heading img insertion link list listbox listitem log main marquee math menu menubar
    menuitem menuitemcheckbox menuitemradio meter navigation none note option paragraph presentation progressbar radio
    radiogroup region row rowgroup rowheader scrollbar search searchbox separator slider spinbutton status strong
    subscript superscript switch tab table tablist tabpanel term textbox time timer toolbar tooltip tree treegrid
    treeitem mark comment suggestion image`.split(/\s+/));

/** The attributes of WAI-ARIA 1.2 and the drafts of 1.3, without `aria-`. */
const ARIA_ATTRIBUTES = new Set(`activedescendant atomic autocomplete braillelabel brailleroledescription busy checked
    colcount colindex colindextext colspan controls current describedby description details disabled dropeffect
    errormessage expanded flowto grabbed haspopup hidden invalid keyshortcuts label labelledby level live modal
    multiline multiselectable orientation owns placeholder posinset pressed readonly relevant required roledescription
    rowcount rowindex rowindextext rowspan selected setsize sort valuemax valuemin valuenow valuetext`.split(/\s+/));

/** Roles of controls that are named by their content, or `aria-label`. */
const CONTROL_ROLES = ['button', 'link', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'tab', 'checkbox', 'radio', 'switch', 'option', 'treeitem'];
/** Roles of fields, which need a label. */
const FIELD_ROLES = ['textbox', 'searchbox', 'combobox', 'listbox', 'slider', 'spinbutton'];

/**
 * Makes a selector for elements with one of some roles.
 *
 * @param {string[]} roles
 * @returns {string}
 */
const roleSelector = (roles) => roles.map((role) => `[role="${role}"]`).join(', ');
const CONTROLS = `button, a[href], summary, input[type="button"], input[type="image"], ${roleSelector(CONTROL_ROLES)}`;
const FIELDS = `input:not([type="hidden"], [type="submit"], [type="reset"], [type="button"], [type="image"]), select, textarea, ${roleSelector(FIELD_ROLES)}`;
/** What the keyboard can get to. */
const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, iframe, [tabindex], [contenteditable=""], [contenteditable="true"]';

/** The size of the frame the app is tested in. */
const FRAME = { width: 1280, height: 800 };
/** How long to wait for each page (milliseconds). */
const PAGE_TIME = 5000;

// ---- colours ----

/**
 * Puts a colour over an opaque one.
 *
 * @param {{r: number, g: number, b: number, a: number}} top
 * @param {{r: number, g: number, b: number}} back
 * @param {number} [opacity=1] - Of the top colour, besides its own.
 * @returns {{r: number, g: number, b: number, a: number}} What's seen: opaque.
 */
const over = (top, back, opacity = 1) => {
    const a = top.a * opacity;
    const mix = (channel) => top[channel] * a + back[channel] * (1 - a);
    return { r: mix('r'), g: mix('g'), b: mix('b'), a: 1 };
};

/**
 * The contrast ratio of two opaque colours (WCAG 2), from 1 to 21.
 *
 * @param {{r: number, g: number, b: number}} first
 * @param {{r: number, g: number, b: number}} second
 * @returns {number}
 */
const contrastRatio = (first, second) => {
    const luminance = ({ r, g, b }) => {
        const [red, green, blue] = [r, g, b].map((channel) => {
            const c = channel / 255;
            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    };
    const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
    return (light + 0.05) / (dark + 0.05);
};

/**
 * What's seen of a text and of what's behind it, through every layer:
 * backgrounds that let some of the next one through, and elements with an
 * `opacity`, which fade what's in them as a whole.
 *
 * @param {Array<{colors: object[], opacity: number}>} layers - From the outside in. A layer with
 *        more than one colour is a gradient: each could be the one behind the text.
 * @param {{r: number, g: number, b: number, a: number}} text - The text's colour.
 * @param {{r: number, g: number, b: number}} backdrop - The opaque colour behind the layers.
 * @returns {Array<{text: object, back: object}>} One for each combination of the layers' colours.
 */
const paint = ([layer, ...inner], text, backdrop) => {
    if (!layer) {
        return [{ text: over(text, backdrop), back: backdrop }];
    }
    return layer.colors.flatMap((color) => paint(inner, text, over(color, backdrop)))
        .map((seen) => ({ text: over(seen.text, backdrop, layer.opacity), back: over(seen.back, backdrop, layer.opacity) }));
};

/** Colours read before, by their CSS text. */
const colorCache = new Map();
let canvas = null;

/**
 * Reads a computed colour, in any of CSS's notations.
 *
 * @param {string} value - e.g. `rgb(0, 0, 0)`, or `oklab(0.5 0 0 / 0.5)`.
 * @returns {{r: number, g: number, b: number, a: number}}
 */
const readColor = (value) => {
    if (!colorCache.has(value)) {
        const rgb = /^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/.exec(value);
        if (rgb) {
            const [r, g, b, a = 1] = rgb.slice(1).filter((part) => part !== undefined).map(Number);
            colorCache.set(value, { r, g, b, a });
        } else {
            // the browser knows the other notations: let it paint one pixel
            canvas ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
            canvas.clearRect(0, 0, 1, 1);
            canvas.fillStyle = value;
            canvas.fillRect(0, 0, 1, 1);
            const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
            colorCache.set(value, { r, g, b, a: a / 255 });
        }
    }
    return colorCache.get(value);
};

/**
 * Writes an opaque colour the way people do in CSS.
 *
 * @param {{r: number, g: number, b: number}} color
 * @returns {string} e.g. `#1a2b3c`.
 */
const toHex = ({ r, g, b }) => `#${[r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`;

// ---- elements ----

/**
 * An element's computed style.
 *
 * @param {Element} element
 * @param {string} [pseudo] - e.g. `::before`.
 * @returns {CSSStyleDeclaration}
 */
const styleOf = (element, pseudo) => element.ownerDocument.defaultView.getComputedStyle(element, pseudo);

/**
 * True if an element is on the page for someone looking at it (it can still
 * be scrolled away, or moved out of sight on purpose).
 *
 * @param {Element} element
 * @returns {boolean}
 */
const isRendered = (element) => {
    // `display: contents` has no box of its own, which checkVisibility calls hidden
    while (element.parentElement && styleOf(element).display === 'contents') {
        element = element.parentElement;
    }
    return element.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true });
};

/**
 * True if assistive technology, like a screen reader, gets an element.
 *
 * @param {Element} element
 * @returns {boolean}
 */
const isExposed = (element) => !element.closest('[aria-hidden="true"], [inert]') && isRendered(element);

/**
 * The text of an element and what's in it, as a screen reader would say it.
 *
 * @param {Element} element
 * @returns {string}
 */
const contentName = (element) => {
    // icon fonts use characters that mean nothing (the private use area)
    const generated = (pseudo) => (/^"(.*)"$/.exec(styleOf(element, pseudo).content)?.[1] ?? '').replace(/\p{Co}/gu, '');
    const inside = [...element.childNodes].map((node) => {
        if (node.nodeType === 3) {
            return node.data;
        }
        if (node.nodeType !== 1 || node.matches('[aria-hidden="true"], input, select, textarea, script, style, template')
            || (node.localName !== 'title' && !isRendered(node))) {
            return '';
        }
        return ` ${node.getAttribute('aria-label')?.trim() || (node.localName === 'img' ? node.alt : contentName(node)) || node.getAttribute('title') || ''} `;
    });
    return `${generated('::before')}${inside.join('')}${generated('::after')}`.replace(/\s+/g, ' ').trim();
};

/**
 * An element's name for assistive technology (a short version of the W3C's
 * "Accessible Name and Description Computation").
 *
 * @param {Element} element
 * @param {object} [options]
 * @param {boolean} [options.fromContent=false] - The text in it is its name, as for a button.
 * @returns {string} '' when it has none.
 */
const accessibleName = (element, { fromContent = false } = {}) => {
    const labelledBy = (element.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean)
        .map((id) => element.ownerDocument.getElementById(id))
        .map((label) => (label ? label.getAttribute('aria-label') || contentName(label) || label.textContent : ''))
        .join(' ').trim();
    const svgTitle = element.localName === 'svg' ? element.querySelector(':scope > title')?.textContent : '';
    const buttonText = /^(button|submit|reset)$/.test(element.type) && element.localName === 'input' ? element.value : '';
    return [
        labelledBy,
        element.getAttribute('aria-label'),
        ['img', 'input', 'area'].includes(element.localName) ? element.getAttribute('alt') : '',
        [...(element.labels ?? [])].map((label) => label.getAttribute('aria-label') || contentName(label)).join(' '),
        svgTitle,
        buttonText,
        fromContent ? contentName(element) : '',
        element.getAttribute('title'),
    ].map((name) => name?.trim()).find(Boolean) ?? '';
};

/**
 * Says where an element is: the component or page it's in, and which element.
 *
 * @param {Element} element
 * @returns {string} e.g. `c-header a.logo`.
 */
const describe = (element) => {
    let owner = element;
    while (owner && !owner.localName.includes('-')) {
        owner = owner.parentElement;
    }
    const own = `${element.localName}${element.id ? `#${element.id}` : [...element.classList].map((name) => `.${name}`).join('')}`;
    return owner && owner !== element ? `${owner.localName} ${own}` : own;
};

/**
 * An element's opening tag, to find it in the code.
 *
 * @param {Element} element
 * @returns {string} Shortened when it's long.
 */
const openingTag = (element) => {
    const tag = `<${[element.localName, ...[...element.attributes].map(({ name, value }) => (value === '' ? name : `${name}="${value}"`))].join(' ')}>`;
    return tag.length > 160 ? `${tag.slice(0, 159)}…` : tag;
};

// ---- tests ----

/**
 * Tests a page's structure: names, labels, roles, and what the keyboard gets to.
 *
 * @param {Document} doc - The page, as it is now.
 * @returns {AccessibilityProblem[]} Without `pages`.
 */
const testStructure = (doc) => {
    const problems = [];
    const report = (rule, element, message) => {
        const [severity, wcag] = RULES[rule];
        problems.push({ severity, rule, wcag, where: element ? describe(element) : 'index.html', html: element ? openingTag(element) : '', message });
    };
    const exposed = (selector) => [...doc.body.querySelectorAll(selector)].filter(isExposed);

    if (!doc.documentElement.lang.trim()) {
        report('page-language', null, 'The page doesn\'t say which language it\'s in, so a screen reader may pronounce it wrong. Add lang to <html>, e.g. <html lang="en">.');
    }
    if (!doc.title.trim()) {
        report('page-title', null, 'The page has no title, which is the first thing a screen reader says and what browser tabs show. Add a <title>.');
    }
    const viewport = doc.querySelector('meta[name="viewport"]')?.content ?? '';
    if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*(0|1)(\.\d+)?\s*(,|;|$)/i.test(viewport)) {
        report('page-zoom', null, 'The viewport <meta> keeps people from zooming in. Leave out user-scalable and maximum-scale.');
    }

    for (const image of exposed('img, [role="img"], svg[role="image"]')) {
        // alt="" says that an image is only decoration
        const decoration = image.localName === 'img' && image.getAttribute('alt') !== null;
        if (!decoration && !image.matches('[role="none"], [role="presentation"]') && !accessibleName(image)) {
            report('image-alt', image, image.localName === 'img'
                ? 'This image has no alt, so a screen reader can only say its file name. Say what it shows with alt="...", or use alt="" if it\'s only decoration.'
                : 'This is shown as an image, but has no name. Say what it shows with aria-label, or use aria-hidden="true" if it\'s only decoration.');
        }
    }

    for (const control of exposed(CONTROLS)) {
        if (!accessibleName(control, { fromContent: true })) {
            report('control-name', control, `This ${control.matches('a, [role="link"]') ? 'link' : 'control'} has no name, so a screen reader can't say what it does. Put text in it, or, when it only has an icon, add aria-label.`);
        }
        const outer = control.parentElement?.closest('button, a[href], [role="button"], [role="link"]');
        if (outer) {
            report('nested-control', control, `This control is inside another one (${describe(outer)}), so the keyboard and screen readers may not get to it. Put them next to each other.`);
        }
    }

    for (const field of exposed(FIELDS)) {
        if (!accessibleName(field)) {
            const placeholder = field.getAttribute('placeholder')?.trim() || field.getAttribute('aria-placeholder')?.trim();
            if (placeholder) {
                report('field-placeholder', field, 'Only a placeholder says what this field is for, and it\'s gone once someone types. Add a <label>, or aria-label.');
            } else {
                report('field-label', field, 'This field has no label, so a screen reader can\'t say what it\'s for. Put it in a <label> with its text, connect one with for="ID", or add aria-label.');
            }
        }
    }

    for (const frame of exposed('iframe')) {
        if (!accessibleName(frame)) {
            report('frame-title', frame, 'This frame has no name. Say what\'s in it with title="...".');
        }
    }
    for (const dialog of exposed('dialog, [role="dialog"], [role="alertdialog"]')) {
        if (!accessibleName(dialog)) {
            report('dialog-name', dialog, 'This dialog has no name, so a screen reader can\'t say what opened. Point aria-labelledby at its heading, or add aria-label.');
        }
    }
    for (const heading of exposed('h1, h2, h3, h4, h5, h6, [role="heading"]')) {
        if (!accessibleName(heading, { fromContent: true })) {
            report('heading-empty', heading, 'This heading has no text. People move through a page by its headings: give it text, or take it out.');
        }
    }

    for (const element of exposed('*')) {
        // the cursor is inherited: only where it starts
        if (styleOf(element).cursor === 'pointer' && element.parentElement && styleOf(element.parentElement).cursor !== 'pointer'
            && !element.matches(`label, option, ${FOCUSABLE}`) && !element.closest(`label, ${CONTROLS}`) && !element.querySelector(FOCUSABLE)) {
            report('click-only', element, 'This looks like something to click (cursor: pointer), but the keyboard can\'t get to it. Use a <button>, or a link with href.');
        }
    }
    for (const element of exposed('[tabindex]')) {
        if (element.tabIndex > 0) {
            report('tab-order', element, `tabindex="${element.tabIndex}" puts this before everything else on the page, whatever the order on the screen. Use tabindex="0", and the order of the HTML.`);
        }
    }
    for (const element of doc.body.querySelectorAll('[aria-hidden="true"]')) {
        const focusable = [element, ...element.querySelectorAll(FOCUSABLE)]
            .find((inner) => inner.matches(FOCUSABLE) && inner.tabIndex >= 0 && !inner.matches(':disabled') && !inner.closest('[inert]') && isRendered(inner));
        if (focusable) {
            report('hidden-focus', focusable, 'The keyboard gets to this, but aria-hidden="true" hides it from screen readers, so it\'s as if nothing has the focus. Take aria-hidden off, or hide it from everyone with hidden.');
        }
    }

    for (const element of doc.body.querySelectorAll('*')) {
        const roles = (element.getAttribute('role') ?? '').toLowerCase().split(/\s+/).filter(Boolean);
        // several roles are fallbacks: one that browsers know is enough
        if (roles.length > 0 && !roles.some((role) => ROLES.has(role) || /^(doc|graphics)-/.test(role))) {
            report('aria-role', element, `role="${element.getAttribute('role')}" doesn't exist, so it does nothing.`);
        }
        for (const { name, value } of element.attributes) {
            if (!name.startsWith('aria-')) {
                continue;
            }
            if (!ARIA_ATTRIBUTES.has(name.slice(5))) {
                report('aria-attribute', element, `${name} doesn't exist, so it does nothing.`);
            } else if (name === 'aria-labelledby' || name === 'aria-describedby') {
                const missing = value.split(/\s+/).filter((id) => id && !doc.getElementById(id));
                if (missing.length > 0) {
                    report('aria-reference', element, `${name} names ${missing.map((id) => `"${id}"`).join(', ')}, but nothing on the page has that id.`);
                }
            }
        }
    }

    for (const list of exposed('ul:not([role]), ol:not([role])')) {
        const other = [...list.children].find((child) => !child.matches('li, script, template, [role="listitem"], [role="none"], [role="presentation"]'));
        if (other) {
            report('list-items', list, `A list only has <li> in it, but this one has <${other.localName}>, so screen readers may not count its items. Put each item in an <li>.`);
        }
    }
    for (const item of exposed('li:not([role])')) {
        if (!item.parentElement.matches('ul, ol, menu, [role]')) {
            report('list-items', item, 'This <li> isn\'t directly in a <ul> or <ol>, so it isn\'t part of a list.');
        }
    }
    for (const table of exposed('table:not([role])')) {
        if (table.rows.length > 1 && !table.querySelector('th, [role="columnheader"], [role="rowheader"]')) {
            report('table-headers', table, 'This table has no header cells, so a screen reader can\'t say which column or row a value is in. Use <th> for them.');
        }
    }
    for (const video of exposed('video')) {
        if (!video.muted && !video.querySelector('track[kind="captions"], track[kind="subtitles"]')) {
            report('video-captions', video, 'This video has no captions for people who can\'t hear it. Add a <track kind="captions"> (a video without sound can have muted).');
        }
    }
    return problems;
};

/**
 * Splits a computed `background-image` into its layers.
 *
 * @param {string} value - e.g. `linear-gradient(rgb(0, 0, 0), rgb(1, 1, 1)), url("a.png")`.
 * @returns {string[]} The top one first.
 */
const splitLayers = (value) => {
    const layers = [''];
    let depth = 0;
    for (const char of value) {
        depth += char === '(' ? 1 : char === ')' ? -1 : 0;
        if (char === ',' && depth === 0) {
            layers.push('');
        } else {
            layers[layers.length - 1] += char;
        }
    }
    return layers.map((layer) => layer.trim());
};

/**
 * Puts a colour over one that may let some of what's behind it through.
 *
 * @param {{r: number, g: number, b: number, a: number}} top
 * @param {{r: number, g: number, b: number, a: number}} under
 * @returns {{r: number, g: number, b: number, a: number}}
 */
const blend = (top, under) => {
    const a = top.a + under.a * (1 - top.a);
    const mix = (channel) => (a === 0 ? 0 : (top[channel] * top.a + under[channel] * under.a * (1 - top.a)) / a);
    return { r: mix('r'), g: mix('g'), b: mix('b'), a };
};

/**
 * The colours an element puts behind what's in it.
 *
 * @param {Element} element
 * @param {CSSStyleDeclaration} style - The element's.
 * @returns {object[]|null} One, or those a gradient can have; null when it's an image, or can't be told.
 */
const backgroundColors = (element, style) => {
    const color = readColor(style.backgroundColor);
    // a <select>'s image is its arrow, beside the text
    if (style.backgroundImage === 'none' || element.localName === 'select') {
        return [color];
    }
    if (style.backgroundClip.includes('text') || !/^(auto|cover|100%|100% 100%)(, (auto|cover|100%|100% 100%))*$/.test(style.backgroundSize)) {
        return null;
    }
    let colors = [color];
    for (const layer of splitLayers(style.backgroundImage).reverse()) {
        const stops = layer.includes('gradient(') ? layer.match(/(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)/g) : null;
        if (!stops || stops.length * colors.length > 200) {
            return null;
        }
        colors = [...new Set(stops)].flatMap((stop) => colors.map((under) => blend(readColor(stop), under)));
    }
    return colors;
};

/**
 * Works out what's behind an element's text.
 *
 * @param {Element} element
 * @param {{r: number, g: number, b: number}} canvasColor - The browser's own background.
 * @returns {{layers: object[], backdrop: object}|null} For paint(); null when it can't be told: an
 *          image, a filter, or an element that's placed over others.
 */
const behind = (element, canvasColor) => {
    const chain = [];
    for (let at = element; at; at = at.parentElement) {
        chain.push({ at, style: styleOf(at) });
    }
    if (chain.some(({ style }) => style.filter !== 'none' || style.mixBlendMode !== 'normal')) {
        return null;
    }
    const outermostFade = chain.findLastIndex(({ style }) => Number(style.opacity) < 1);
    const layers = [];
    for (const [i, { at, style }] of chain.entries()) {
        const colors = backgroundColors(at, style);
        if (!colors) {
            return null;
        }
        layers.unshift({ colors, opacity: Number(style.opacity) });
        // nothing further out shows through
        if (i > outermostFade && colors.every((color) => color.a > 0.999)) {
            break;
        }
        // what's under it on the screen needn't be what it's in
        if (/absolute|fixed|sticky/.test(style.position)) {
            return null;
        }
    }
    return { layers, backdrop: canvasColor };
};

/**
 * True if something that isn't around the text is drawn right behind it,
 * such as a picture placed under it.
 *
 * @param {Element} element - The text's element.
 * @param {DOMRect} rect - Where the text is.
 * @returns {boolean} False as well when it's outside the part of the page that's shown.
 */
const hasNeighbourBehind = (element, rect) => {
    const stack = element.ownerDocument.elementsFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
    for (const other of stack.slice(stack.indexOf(element) + 1)) {
        const style = styleOf(other);
        const opaque = readColor(style.backgroundColor).a === 1;
        if (other.contains(element)) {
            if (opaque) {
                return false;
            }
        } else if (opaque || style.backgroundImage !== 'none' || other.matches('img, picture, video, canvas, svg, iframe')) {
            return stack.includes(element);
        }
    }
    return false;
};

/**
 * Finds the text on a page: each element with text of its own, and fields
 * with what's typed in them, or their placeholder.
 *
 * @param {Document} doc
 * @returns {Array<{element: Element, text: string, rect: DOMRect, color: object}>}
 */
const findText = (doc) => {
    const found = new Map();
    const walker = doc.createTreeWalker(doc.body, 4 /* NodeFilter.SHOW_TEXT */);
    while (walker.nextNode()) {
        const { currentNode: node } = walker;
        const element = node.parentElement;
        if (!found.has(element) && /[\p{L}\p{N}]/u.test(node.data) && !element.closest('script, style, noscript, template, option, textarea, title')) {
            const range = doc.createRange();
            range.selectNodeContents(node);
            found.set(element, { element, text: node.data.trim().replace(/\s+/g, ' '), rect: range.getBoundingClientRect(), color: readColor(styleOf(element).color) });
        }
    }
    for (const element of doc.body.querySelectorAll('input:not([type="hidden"], [type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="file"], [type="image"]), select, textarea')) {
        const value = element.localName === 'select' ? element.selectedOptions[0]?.text : element.value;
        const text = value || element.placeholder;
        if (text) {
            const style = styleOf(element, value ? undefined : '::placeholder');
            const color = readColor(style.color);
            found.set(element, {
                element,
                // what someone typed, or a password, isn't shown in a report
                text: value && element.localName !== 'select' ? '' : text,
                rect: element.getBoundingClientRect(),
                color: value ? color : { ...color, a: color.a * Number(style.opacity) },
            });
        }
    }
    const { scrollX, scrollY } = doc.defaultView;
    return [...found.values()].filter(({ element, rect }) => {
        const box = element.getBoundingClientRect();
        return isRendered(element)
            // text only for screen readers: clipped to nothing, or moved off the page
            && (styleOf(element).display === 'contents' || (box.width > 1 && box.height > 1))
            && rect.width > 1 && rect.height > 1 && rect.right + scrollX > 0 && rect.bottom + scrollY > 0
            // a control that's turned off needn't be easy to read
            && !element.closest(':disabled, [aria-disabled="true"], [inert]')
            && !element.closest('label')?.control?.disabled;
    });
};

/**
 * Tests whether a page's text is easy to read: 4.5:1 with what's behind it,
 * and 3:1 for large text.
 *
 * @param {Document} doc - The page, as it is now.
 * @param {string} mode - `light` or `dark`, for the messages.
 * @returns {{problems: AccessibilityProblem[], unsure: string[]}} `unsure` has where the text is that
 *          can't be measured, such as over an image, for a person to look at.
 */
const testContrast = (doc, mode) => {
    const problems = [];
    const unsure = [];
    // the browser's own background, white or nearly black, for what the page leaves open
    const probe = doc.createElement('div');
    probe.style.backgroundColor = 'Canvas';
    doc.documentElement.append(probe);
    const canvasColor = readColor(styleOf(probe).backgroundColor);
    probe.remove();

    for (const { element, text, rect, color } of findText(doc)) {
        const style = styleOf(element);
        const back = behind(element, canvasColor);
        if (!back || style.textShadow !== 'none' || hasNeighbourBehind(element, rect)) {
            unsure.push(describe(element));
            continue;
        }
        const seen = paint(back.layers, color, back.backdrop).map((pair) => ({ ...pair, ratio: contrastRatio(pair.text, pair.back) }));
        // faded out completely: not shown (yet)
        if (back.layers.some(({ opacity }) => opacity === 0) || color.a === 0) {
            continue;
        }
        const size = parseFloat(style.fontSize);
        const needed = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) ? 3 : 4.5;
        const low = seen.filter(({ ratio }) => ratio < needed);
        if (low.length === 0) {
            continue;
        }
        if (low.length < seen.length) {
            unsure.push(describe(element)); // it depends on the part of the gradient it's on
            continue;
        }
        const worst = low.reduce((a, b) => (a.ratio < b.ratio ? a : b));
        const colors = `${toHex(worst.text)} on ${toHex(worst.back)}`;
        const [severity, wcag] = RULES.contrast;
        problems.push({
            severity,
            rule: 'contrast',
            wcag,
            where: describe(element),
            html: openingTag(element),
            message: `In ${mode} mode, ${text ? `"${text.length > 40 ? `${text.slice(0, 39)}…` : text}"` : 'the text in this field'} is hard to read: ${colors} has a contrast of ${(Math.floor(worst.ratio * 100) / 100).toFixed(2)}:1, and it needs ${needed}:1. The theme's text colours (--m-text, --m-text-muted, --m-text-faint) have enough on its backgrounds, in both modes.`,
            same: `${mode} ${colors}`,
        });
    }
    return { problems, unsure };
};

// ---- the app ----

/**
 * Tests the page that's shown, in light and in dark mode. The mode is only
 * changed in the frame, not for the site.
 *
 * @param {Window} win - The frame's window.
 * @returns {{problems: AccessibilityProblem[], unsure: string[]}}
 */
const testPage = (win) => {
    const doc = win.document;
    const root = doc.documentElement;
    const problems = testStructure(doc);
    const unsure = [];
    const before = root.getAttribute('data-mode');
    // colours change at once, rather than being measured halfway
    const still = new win.CSSStyleSheet();
    still.replaceSync('*, ::before, ::after, ::placeholder { transition: none !important; }');
    doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, still];
    try {
        for (const mode of ['light', 'dark']) {
            root.setAttribute('data-mode', mode);
            const result = testContrast(doc, mode);
            problems.push(...result.problems);
            unsure.push(...result.unsure);
        }
    } finally {
        if (before === null) {
            root.removeAttribute('data-mode');
        } else {
            root.setAttribute('data-mode', before);
        }
        doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter((sheet) => sheet !== still);
    }
    return { problems, unsure };
};

/**
 * Runs `testApp` inside the site origin's read-only inspector frame so the app
 * never executes on `CREATE_PORT`.
 *
 * @param {string} siteOrigin - Origin serving the app (PORT).
 * @param {string} appPath - App path on `siteOrigin`, e.g. `/apps/Todo/`.
 * @param {object} [options]
 * @param {function(string, number, number): void} [options.onPage]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<{problems: AccessibilityProblem[], errors: number, warnings: number, pages: string[], untested: string[], unsure: string[]}>}
 */
const testAppRemote = (siteOrigin, appPath, { onPage, signal } = {}) => new Promise((resolve, reject) => {
    if (signal?.aborted) {
        reject(signal.reason);
        return;
    }
    const id = `a11y-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const frame = makeFrame({ title: 'Accessibility test', ...FRAME });
    Object.assign(frame.style, { position: 'fixed', top: '0', left: '0', opacity: '0', zIndex: '-1' });
    const cleanup = () => {
        window.removeEventListener('message', onMessage);
        signal?.removeEventListener('abort', onAbort);
        frame.remove();
    };
    const onAbort = () => {
        try {
            frame.contentWindow?.postMessage({ type: 'abort', id }, siteOrigin);
        } catch {
            // frame already gone
        }
        cleanup();
        reject(signal.reason);
    };
    const onMessage = (event) => {
        if (event.source !== frame.contentWindow || event.origin !== siteOrigin || !event.data || typeof event.data !== 'object') {
            return;
        }
        const msg = event.data;
        if (msg.type === 'moonsault:inspect:ready') {
            frame.contentWindow.postMessage({ type: 'accessibility', id, appPath }, siteOrigin);
            return;
        }
        if (msg.id !== id) {
            return;
        }
        if (msg.type === 'page') {
            onPage?.(msg.route, msg.index, msg.total);
        } else if (msg.type === 'result') {
            cleanup();
            resolve(msg.result);
        } else if (msg.type === 'error') {
            cleanup();
            reject(new Error(msg.message || 'The app couldn\'t be tested.'));
        }
    };
    window.addEventListener('message', onMessage);
    signal?.addEventListener('abort', onAbort, { once: true });
    frame.src = `${siteOrigin}/__moonsault_inspect__/`;
    document.body.append(frame);
});

/**
 * Tests every page of an app, in a frame that's taken away afterwards. The
 * app runs as it does for anyone who opens those pages, without parameters.
 *
 * @param {string} appPath - The app's address, e.g. `/apps/Todo/`.
 * @param {object} [options]
 * @param {function(string, number, number): void} [options.onPage] - Called before each page: its route,
 *        its number (from 1), and how many there are.
 * @param {AbortSignal} [options.signal] - Stops the test.
 * @param {string} [options.siteOrigin] - Origin serving the app (PORT) when different from this page.
 * @returns {Promise<{problems: AccessibilityProblem[], errors: number, warnings: number, pages: string[], untested: string[], unsure: string[]}>}
 *          A problem found more than once (in a list, or a header on every page) is there once, with all
 *          of its `pages`. `untested` has the routes that didn't show their page, and `unsure` where the
 *          text is that has to be looked at.
 * @throws {Error} If the app doesn't open, or the test is stopped.
 */
const testApp = async (appPath, { onPage, signal, siteOrigin } = {}) => {
    if (siteOrigin && siteOrigin !== window.location.origin) {
        return testAppRemote(siteOrigin, appPath, { onPage, signal });
    }
    const frame = makeFrame({ title: 'Accessibility test', ...FRAME });
    // in view, but not seen: browsers slow down frames that are out of view
    Object.assign(frame.style, { position: 'fixed', top: '0', left: '0', opacity: '0', zIndex: '-1' });
    document.body.append(frame);
    const shown = () => shownRoute(frame);

    const problems = new Map();
    const pages = [];
    const untested = [];
    const unsure = new Set();
    try {
        if (!await openApp(frame, appPath, signal)) {
            throw new Error('The app didn\'t show a page. Open it in the Preview tab, and look for errors in the browser\'s console.');
        }
        const routes = Object.keys(frame.contentWindow.moonsault.routes);
        for (const [i, route] of routes.entries()) {
            onPage?.(route, i + 1, routes.length);
            let result;
            try {
                const win = frame.contentWindow;
                // replace() keeps the pages out of this tab's history
                win.location.replace(`${win.location.pathname}${win.location.search}${route}`);
                const arrived = await waitUntil(() => shown() === route, PAGE_TIME, signal);
                if (arrived) {
                    await settle(win, signal);
                }
                // a page can send people on to another one, such as to sign in
                if (!arrived || shown() !== route) {
                    untested.push(route);
                    continue;
                }
                result = testPage(win);
            } catch (err) {
                signal?.throwIfAborted();
                console.error(`moonsault create: ${route} couldn't be tested.`, err);
                untested.push(route);
                continue;
            }
            pages.push(route);
            result.unsure.forEach((where) => unsure.add(where));
            for (const { same, ...problem } of result.problems) {
                const key = [problem.rule, problem.where, same ?? problem.message].join('\n');
                if (!problems.has(key)) {
                    problems.set(key, { ...problem, pages: [] });
                }
                const found = problems.get(key).pages;
                if (!found.includes(route)) {
                    found.push(route);
                }
            }
        }
    } finally {
        frame.remove();
    }
    const list = [...problems.values()].sort((a, b) => a.severity.localeCompare(b.severity));
    return {
        problems: list,
        errors: list.filter(({ severity }) => severity === 'error').length,
        warnings: list.filter(({ severity }) => severity === 'warning').length,
        pages,
        untested,
        unsure: [...unsure],
    };
};

export { testApp, testStructure, testContrast, contrastRatio, paint };
