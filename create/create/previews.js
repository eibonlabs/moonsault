/**
 * @module create/create/previews
 * @description The small previews in moonsault create's lists: each theme in
 * its own colours, and each page and component of the chosen app. Runs in the
 * browser.
 *
 * Previews of pages and components are still pictures, made of HTML and CSS.
 * The app is opened once, out of sight, and goes through its pages; each page,
 * and each component the first time it's seen, is copied without its code.
 * Then the app is closed, so however many previews there are, nothing runs.
 *
 * Previews are only for looking at: the keyboard, the mouse, and screen
 * readers skip them, and the list has each one's name beside it.
 */

import { pause, waitUntil, settle, shownRoute, makeFrame, openApp } from './app-frame.js';

/** The width of a preview, as in the page's styles. */
const THUMBNAIL_WIDTH = 240;
/** How much of an app a preview shows: a whole page, or a component by itself, which is smaller. */
const VIEWS = { page: { width: 960, height: 600 }, component: { width: 480, height: 300 } };
/** How long to wait for a new component or page, which the build copies first, and for each page (milliseconds). */
const WAIT = { build: 15000, page: 5000, quiet: 250 };

// ---- pages and components ----

/**
 * True if there's anything to see of an element: text, a picture, a control,
 * or something with a colour or an outline.
 *
 * @param {Element} element
 * @returns {boolean}
 */
const isVisible = (element) => [element, ...element.querySelectorAll('*')].some((part) => {
    const { width, height } = part.getBoundingClientRect();
    if (width < 2 || height < 2 || !part.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true, opacityProperty: true, checkOpacity: true })) {
        return false;
    }
    const style = part.ownerDocument.defaultView.getComputedStyle(part);
    return part.matches('img, svg, canvas, video, iframe, input, select, textarea, button, progress, meter')
        || [...part.childNodes].some((node) => node.nodeType === 3 && node.data.trim() !== '')
        || style.backgroundImage !== 'none' || !/^rgba\(.*, 0\)$|^transparent$/.test(style.backgroundColor)
        || (style.borderStyle !== 'none' && parseFloat(style.borderTopWidth) > 0);
});

/**
 * Copies an element as it looks now: with what's typed and chosen in its
 * fields, and what's drawn on its canvases, and without anything that runs.
 *
 * @param {Element} element
 * @returns {Element} The copy, not in a page.
 */
const copyElement = (element) => {
    // a document without a window: custom elements in it are only elements
    const copy = document.implementation.createHTMLDocument('').importNode(element, true);
    const copies = copy.querySelectorAll('*');
    element.querySelectorAll('*').forEach((original, i) => {
        const same = copies[i];
        same.removeAttribute('autofocus');
        if (original.localName === 'canvas' && original.width > 0 && original.height > 0) {
            const picture = same.ownerDocument.createElement('img');
            for (const { name, value } of original.attributes) {
                picture.setAttribute(name, value);
            }
            try {
                picture.src = original.toDataURL();
                same.replaceWith(picture);
            } catch {
                // it has a picture from another site on it, which can't be copied
            }
        } else if (original.localName === 'img') {
            const src = original.currentSrc || original.src;
            if (src) {
                same.src = src;
            }
            same.removeAttribute('srcset');
            same.loading = 'eager';
        } else if (original.localName === 'input' && original.type !== 'file') {
            same.setAttribute('value', original.type === 'password' ? '' : original.value);
            same.toggleAttribute('checked', original.checked);
        } else if (original.localName === 'textarea') {
            same.textContent = original.value;
        } else if (original.localName === 'option') {
            same.toggleAttribute('selected', original.selected);
        }
    });
    for (const part of copy.querySelectorAll('script, noscript, link, meta')) {
        part.remove();
    }
    // a window of a desktop stays empty: what's in it is another app
    for (const part of copy.querySelectorAll('iframe, object, embed')) {
        part.removeAttribute('src');
        part.removeAttribute('srcdoc');
        part.removeAttribute('data');
    }
    return copy;
};

/**
 * Takes a still picture of a page, or of one thing on it: a whole HTML
 * document with its styles.
 *
 * @param {Document} doc - The app's page.
 * @param {Element} [element] - What to show by itself; the whole page by default.
 * @returns {string} HTML.
 */
const takePicture = (doc, element) => {
    const picture = document.implementation.createHTMLDocument('');
    const copyAttributes = (from, to) => [...from.attributes].forEach(({ name, value }) => to.setAttribute(name, value));
    copyAttributes(doc.documentElement, picture.documentElement);
    copyAttributes(doc.body, picture.body);
    for (const link of doc.querySelectorAll('link[rel~="stylesheet"]')) {
        const copy = picture.createElement('link');
        copy.rel = 'stylesheet';
        copy.href = link.href;
        picture.head.append(copy);
    }
    const addStyle = (css) => {
        const style = picture.createElement('style');
        style.textContent = css.replace(/<\/style/gi, '<\\/style');
        picture.head.append(style);
    };
    // the components' styles; addresses in them start from the app's page
    for (const sheet of [...[...doc.querySelectorAll('style')].map((style) => style.sheet).filter(Boolean), ...doc.adoptedStyleSheets]) {
        addStyle([...sheet.cssRules].map((rule) => rule.cssText).join('\n')
            .replace(/url\("(?!data:|#)([^"]+)"\)/g, (whole, url) => {
                try {
                    return `url("${new URL(url, doc.baseURI).href}")`;
                } catch {
                    return whole;
                }
            }));
    }
    // what moves is at its end
    addStyle('*, ::before, ::after { transition: none !important; animation-duration: 0s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; }');
    if (element) {
        const stage = picture.createElement('div');
        stage.style.cssText = 'position: fixed; inset: 0; display: grid; align-content: safe center; overflow: hidden; box-sizing: border-box; padding: 16px; background: var(--m-bg);';
        const copy = copyElement(element);
        if (!isVisible(element)) {
            // a dialog waits to be opened: show what's in it
            copy.querySelector('dialog')?.setAttribute('open', '');
        }
        stage.append(copy);
        picture.body.append(stage);
    } else {
        picture.body.append(...copyElement(doc.body).childNodes);
    }
    return `<!doctype html>${picture.documentElement.outerHTML}`;
};

/**
 * Calls a function right after an app has drawn what's on its canvases: a 3D
 * canvas is empty at any other time.
 *
 * @param {Window} win - The frame's window.
 * @param {function(): *} action
 * @param {AbortSignal} [signal] - Stops waiting if aborted.
 * @returns {Promise<*>} What it returned.
 */
const afterDrawing = (win, action, signal) => new Promise((resolve, reject) => {
    if (signal?.aborted) {
        reject(signal.reason);
        return;
    }
    let done = false;
    let rafId = null;
    let timer = null;
    const cleanup = () => {
        if (rafId !== null) win.cancelAnimationFrame?.(rafId);
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
    };
    const onAbort = () => {
        if (!done) {
            done = true;
            cleanup();
            reject(signal.reason);
        }
    };
    const run = () => {
        if (!done) {
            done = true;
            cleanup();
            try {
                resolve(action());
            } catch (err) {
                reject(err);
            }
        }
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    rafId = win.requestAnimationFrame(run);
    timer = setTimeout(run, 500); // nothing is drawn in a window that's out of sight
});

/**
 * Goes through an app once, and hands over a picture of each page and component.
 *
 * @param {object} options
 * @param {string} options.appPath - The app's address, e.g. `/apps/Todo/`.
 * @param {object[]} options.components - `{ name, tag, module }` for each.
 * @param {object[]} options.pages - `{ name, tag, route, module }` for each.
 * @param {function(object, (string|null), string=): void} options.onPicture - Called with each part, its
 *        picture (null when there's none), and what to say instead.
 * @param {AbortSignal} options.signal - Stops it.
 * @returns {Promise<void>}
 * @throws {Error} If the app doesn't open, or it's stopped.
 */
const goThrough = async ({ appPath, components, pages, onPicture, signal }) => {
    const address = (part) => new URL(`${appPath}${part.module}`, window.location.href).href;
    // new ones are built in the background
    const end = Date.now() + WAIT.build;
    await Promise.all([...components, ...pages].map(async (part) => {
        while (!(await fetch(address(part), { method: 'HEAD', cache: 'no-store', signal })).ok && Date.now() < end) {
            await pause(500);
        }
    }));
    signal.throwIfAborted();

    const frame = makeFrame({ title: 'Previews', ...VIEWS.page });
    Object.assign(frame.style, { position: 'fixed', top: '0', left: '0', opacity: '0', zIndex: '-1' });
    frame.inert = true; // also keeps the app from taking the focus
    document.body.append(frame);
    try {
        if (!await openApp(frame, appPath, signal)) {
            throw new Error('The app didn\'t show a page.');
        }
        const win = frame.contentWindow;
        const doc = win.document;
        const missing = new Set(components);
        const takeComponents = () => {
            for (const part of missing) {
                const element = [...doc.querySelectorAll(part.tag)].find(isVisible);
                if (element) {
                    missing.delete(part);
                    onPicture(part, takePicture(doc, element));
                }
            }
        };

        // the page it starts with first: it's there already
        const first = shownRoute(frame);
        for (const page of [...pages].sort((a, b) => (b.route === first) - (a.route === first))) {
            if (!page.route) {
                onPicture(page, null, 'No route shows this page');
                continue;
            }
            win.location.replace(`${win.location.pathname}${win.location.search}${page.route}`);
            if (!await waitUntil(() => shownRoute(frame) === page.route, WAIT.page, signal)) {
                onPicture(page, null, 'Couldn\'t be shown');
                continue;
            }
            await settle(win, signal, WAIT.quiet);
            await afterDrawing(win, () => {
                onPicture(page, takePicture(doc));
                takeComponents();
            }, signal);
            signal.throwIfAborted();
        }

        // the ones no page shows as it is now: by themselves
        const stage = doc.createElement('div');
        Object.assign(stage.style, { position: 'fixed', top: '0', left: '0', width: `${VIEWS.component.width}px` });
        doc.body.append(stage);
        const alone = new Map();
        for (const part of missing) {
            if (!win.customElements.get(part.tag)) {
                const script = doc.createElement('script');
                script.type = 'module';
                script.src = address(part);
                doc.head.append(script);
            }
            const element = doc.createElement(part.tag);
            stage.append(element);
            alone.set(part, element);
        }
        if (alone.size > 0) {
            await waitUntil(() => [...missing].every(({ tag }) => win.customElements.get(tag)), WAIT.page, signal);
            await settle(win, signal, WAIT.quiet);
            await afterDrawing(win, () => alone.forEach((element, part) => {
                const hasDialog = element.querySelector('dialog:not([open])') !== null;
                onPicture(part, isVisible(element) || hasDialog ? takePicture(doc, element) : null, 'Nothing to show on its own');
            }), signal);
        }
    } finally {
        frame.remove();
    }
};

/** The pictures on the page, which follow the site's theme. */
const pictures = new Set();

/**
 * Shows a picture the way the site is now: in its theme, and light or dark.
 *
 * @param {HTMLIFrameElement} frame
 */
const matchTheme = (frame) => {
    const root = frame.contentDocument?.documentElement;
    for (const name of ['data-theme', 'data-mode']) {
        const value = document.documentElement.getAttribute(name);
        if (value === null) {
            root?.removeAttribute(name);
        } else {
            root?.setAttribute(name, value);
        }
    }
};

document.addEventListener('moonsault:themechange', () => pictures.forEach(matchTheme));

/**
 * Runs `goThrough` inside the site origin's read-only inspector frame so the
 * app never executes on `CREATE_PORT`.
 *
 * @param {object} options
 * @param {string} options.siteOrigin - Origin serving the app (PORT).
 * @param {string} options.appPath - App path on `siteOrigin`, e.g. `/apps/Todo/`.
 * @param {object[]} options.components - Component descriptors.
 * @param {object[]} options.pages - Page descriptors.
 * @param {function(object, (string|null), string=): void} options.onPicture - Picture callback.
 * @param {AbortSignal} options.signal - Abort signal.
 * @returns {Promise<void>}
 */
const goThroughRemote = ({ siteOrigin, appPath, components, pages, onPicture, signal }) => new Promise((resolve, reject) => {
    if (signal?.aborted) {
        reject(signal.reason);
        return;
    }
    const id = `previews-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const byKey = new Map();
    const taggedComponents = components.map((part) => {
        const key = `component:${part.name}`;
        byKey.set(key, part);
        return { ...part, kind: 'component' };
    });
    const taggedPages = pages.map((part) => {
        const key = `page:${part.name}`;
        byKey.set(key, part);
        return { ...part, kind: 'page' };
    });

    const frame = makeFrame({ title: 'Previews', ...VIEWS.page });
    Object.assign(frame.style, { position: 'fixed', top: '0', left: '0', opacity: '0', zIndex: '-1' });
    frame.inert = true;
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
            frame.contentWindow.postMessage({
                type: 'previews',
                id,
                appPath,
                components: taggedComponents,
                pages: taggedPages,
            }, siteOrigin);
            return;
        }
        if (msg.id !== id) {
            return;
        }
        if (msg.type === 'picture') {
            const part = byKey.get(msg.key);
            if (part) {
                onPicture(part, msg.picture, msg.instead);
            }
        } else if (msg.type === 'done') {
            cleanup();
            resolve();
        } else if (msg.type === 'error') {
            cleanup();
            reject(new Error(msg.message || 'The app didn\'t show a page.'));
        }
    };
    window.addEventListener('message', onMessage);
    signal?.addEventListener('abort', onAbort, { once: true });
    frame.src = `${siteOrigin}/__moonsault_inspect__/`;
    document.body.append(frame);
});

/**
 * Adds a preview to the start of each row of the app's lists. They stay empty
 * until `start` is called, since making them runs the app.
 *
 * @param {object} options
 * @param {string} options.appPath - The app's address, e.g. `/apps/Todo/`.
 * @param {{list: HTMLElement, parts: object[]}} options.components - The list, whose children are the rows, and
 *        the component of each row: `{ name, tag, route, module }`.
 * @param {{list: HTMLElement, parts: object[]}} options.pages - The same for pages.
 * @param {string} [options.siteOrigin] - Origin serving the app (PORT) when different from this page.
 * @returns {{start: function(): void, stop: function(): void}} `start` makes the previews, the first time it's
 *          called; `stop` ends that, for when another app is chosen.
 */
const makePreviews = ({ appPath, components, pages, siteOrigin }) => {
    const stopping = new AbortController();
    const places = new Map();
    for (const { list, parts } of [components, pages]) {
        [...list.children].forEach((row, i) => {
            const place = document.createElement('div');
            place.className = 'thumbnail';
            place.inert = true;
            place.append(document.createElement('span'));
            row.prepend(place);
            places.set(parts[i], place);
        });
    }
    const frames = [];
    const say = (place, text) => {
        place.dataset.state = 'empty';
        place.querySelector('span').textContent = text;
    };
    const onPicture = (part, picture, instead) => {
        const place = places.get(part);
        if (!picture) {
            say(place, instead);
            return;
        }
        const view = pages.parts.includes(part) ? VIEWS.page : VIEWS.component;
        const frame = makeFrame({ title: `${part.name} preview`, ...view });
        frame.setAttribute('sandbox', 'allow-same-origin'); // no scripts
        frame.style.transform = `scale(${THUMBNAIL_WIDTH / view.width})`;
        frame.srcdoc = picture;
        frame.addEventListener('load', () => {
            matchTheme(frame);
            place.dataset.state = 'shown';
        });
        place.append(frame);
        frames.push(frame);
        pictures.add(frame);
    };
    let started = false;
    return {
        start: async () => {
            if (started) {
                return;
            }
            started = true;
            places.forEach((place) => {
                place.querySelector('span').textContent = 'Loading…';
            });
            try {
                if (siteOrigin && siteOrigin !== window.location.origin) {
                    await goThroughRemote({ siteOrigin, appPath, components: components.parts, pages: pages.parts, onPicture, signal: stopping.signal });
                } else {
                    await goThrough({ appPath, components: components.parts, pages: pages.parts, onPicture, signal: stopping.signal });
                }
            } catch (err) {
                if (!stopping.signal.aborted) {
                    console.warn('moonsault create: not every preview could be made.', err);
                    places.forEach((place) => {
                        if (!place.querySelector('iframe') && !place.dataset.state) {
                            say(place, 'Couldn\'t be shown');
                        }
                    });
                }
            }
        },
        stop: () => {
            stopping.abort();
            frames.forEach((frame) => pictures.delete(frame));
        },
    };
};

// ---- themes ----

/**
 * Reads the values of every theme in both modes. A theme's rules are for a
 * whole page, so they're read in a frame that's a page of its own.
 *
 * @param {string[]} names - The themes' names.
 * @returns {Promise<Map<string, {light: Map<string, string>, dark: Map<string, string>}>>}
 */
const readThemes = async (names) => {
    // every theme sets only properties that the Default theme has
    const css = await (await fetch('/assets/css/theme.css', { cache: 'no-cache' })).text();
    const properties = [...new Set([...css.matchAll(/(--m-[\w-]+)\s*:/g)].map((match) => match[1]))];
    const frame = makeFrame({ title: 'Themes', width: 100, height: 100 });
    Object.assign(frame.style, { position: 'fixed', top: '0', left: '0', opacity: '0', zIndex: '-1' });
    frame.srcdoc = '<!doctype html><html lang="en"><title>Themes</title><link rel="stylesheet" href="/assets/css/theme.css"></html>';
    const loaded = new Promise((resolve) => {
        frame.addEventListener('load', resolve, { once: true });
    });
    document.body.append(frame);
    try {
        await loaded;
        const root = frame.contentDocument.documentElement;
        const style = frame.contentWindow.getComputedStyle(root);
        const read = (name, mode) => {
            root.dataset.theme = name;
            root.dataset.mode = mode;
            return new Map(properties.map((property) => [property, style.getPropertyValue(property)]));
        };
        return new Map(names.map((name) => [name, { light: read(name, 'light'), dark: read(name, 'dark') }]));
    } finally {
        frame.remove();
    }
};

/**
 * Makes a sample of a theme in one mode: its page, a panel with text, the
 * main button, and badges, styled like anything else on the page.
 *
 * @param {Map<string, string>} values - The theme's properties, from readThemes.
 * @param {string} mode - `light` or `dark`.
 * @returns {HTMLElement}
 */
const makeSample = (values, mode) => {
    const add = (parent, tag, className, text = '') => {
        const element = document.createElement(tag);
        element.className = className;
        element.textContent = text;
        parent.append(element);
        return element;
    };
    const sample = document.createElement('div');
    sample.className = 'theme-sample';
    sample.style.colorScheme = mode;
    values.forEach((value, property) => sample.style.setProperty(property, value));
    const panel = add(sample, 'div', 'panel');
    add(panel, 'strong', '', 'Aa');
    add(panel, 'span', 'secondary', mode === 'light' ? 'Light' : 'Dark');
    add(panel, 'button', 'primary', 'Button').type = 'button';
    const badges = add(panel, 'span', 'colors');
    for (const color of ['accent', 'teal', 'violet', 'success', 'warning', 'danger']) {
        add(badges, 'i', color).style.background = `var(--m-${color})`;
    }
    return sample;
};

/**
 * Adds a sample of its theme, in light and in dark mode, to each row of a list.
 *
 * @param {HTMLElement} list - Its children are the rows.
 * @param {string[]} names - The theme of each row.
 * @returns {Promise<void>}
 */
const showThemeSamples = async (list, names) => {
    const rows = [...list.children];
    const themes = await readThemes(names);
    rows.forEach((row, i) => {
        const samples = document.createElement('div');
        samples.className = 'theme-samples';
        samples.inert = true;
        const { light, dark } = themes.get(names[i]);
        samples.append(makeSample(light, 'light'), makeSample(dark, 'dark'));
        row.prepend(samples);
    });
};

export { goThrough, makePreviews, showThemeSamples };
