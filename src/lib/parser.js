/**
 * @module parser
 * @description Puts components on the page: their HTML (localized) and
 * their CSS (as constructable stylesheets, added once for each kind of
 * component, so they work under a strict Content Security Policy), and
 * loads scripts.
 */

import { localize } from './localize.js';

/**
 * Parses a template, localizes it, and appends its top-level elements to the
 * web component. Only elements are added: top-level text is dropped, and so
 * are `<link>`, `<style>`, and `<meta>` elements that come before any other
 * content (the HTML parser puts those in the parsed document's `<head>`).
 *
 * @param {string} template - The HTML to add to the web component.
 * @param {HTMLElement} parentElement - The component to attach the template to.
 */
const buildTemplateNodes = (template, parentElement) => {
    // build template and attach to web component
    const parsedDOM = new DOMParser().parseFromString(`${template}`, 'text/html').querySelectorAll('body > *');

    // localize, then add to the page
    for (let element of parsedDOM) {
        parentElement.appendChild(localize(element));
    }
};

/** Names of components whose styles have been added. */
const adoptedStyles = new Set();

/**
 * Whether the browser supports constructable stylesheets (otherwise styles
 * are added with a `<style>` element).
 *
 * @returns {boolean} True if the browser supports constructable stylesheets.
 */
const supportsAdoptedStyles = () => typeof CSSStyleSheet === 'function'
    && 'replaceSync' in CSSStyleSheet.prototype
    && 'adoptedStyleSheets' in Document.prototype;

/**
 * Adds a component's CSS to the document, once for each kind of
 * component. The CSS is added as a constructable stylesheet
 * (`document.adoptedStyleSheets`), which works under a strict Content
 * Security Policy (no `'unsafe-inline'` needed). Browsers without
 * constructable stylesheets get a `<style>` element instead.
 *
 * Component stylesheets come after the page's own stylesheets, so when a rule
 * in a component's CSS and one in `app.css` are equally specific, the
 * component's rule wins.
 *
 * @param {string} style - The component's CSS.
 * @param {string} componentName - The component name, used to add the CSS only once.
 */
const buildStyleNodes = (style, componentName) => {
    if (adoptedStyles.has(componentName)) {
        return;
    }
    adoptedStyles.add(componentName);

    if (supportsAdoptedStyles()) {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(style);
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    } else {
        const styleNode = document.createElement('style');
        styleNode.dataset.component = componentName;
        styleNode.textContent = style;
        document.head.append(styleNode);
    }
};

/**
 * Creates a script element with the path to the JS library and adds it to
 * `<head>`. Does nothing if `<head>` already has a script with that `src`.
 *
 * @param {string} scriptPath - The path of the script to load.
 * @param {string} [type] - The type of script to load (`module`, `text/javascript`, etc.).
 */
const loadScript = (scriptPath, type) => {
    const resolved = new URL(scriptPath, document.baseURI).href;
    const exists = [...document.head.querySelectorAll('script[src]')].some((script) => script.src === resolved);
    if (!exists) {
        const component = document.createElement('script');
        component.setAttribute('src', `${scriptPath}`);
        if (type) {
            component.setAttribute('type', type);
        }
        document.querySelector('head').appendChild(component);
    }
}

export { buildTemplateNodes, buildStyleNodes, loadScript };