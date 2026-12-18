/**
 * @module Windows
 * @description Windows for moonsault apps: `<m-desktop>`, an area that holds
 * windows and keeps track of them; `<m-window>`, which puts any content in a
 * window that can be moved, resized, minimized, maximized, and closed; and
 * `<m-taskbar>`, which shows a desktop's windows. Import it where you use
 * them:
 *
 *     import '../../../../lib/windows.js';
 *
 *     <m-desktop>
 *         <m-window data-title="Orders" data-width="480" data-height="320">
 *             <c-order-list></c-order-list>
 *         </m-window>
 *     </m-desktop>
 *     <m-taskbar></m-taskbar>
 *
 * Open windows from code with `desktop.open({ title, content })`.
 *
 * The look comes from CSS custom properties (`--m-window-...`,
 * `--m-taskbar-...`) and classes that apps can restyle in their `app.css`.
 * The labels of the buttons can be translated with the localization keys
 * `windowMinimize`, `windowMaximize`, `windowRestore`, `windowClose`,
 * `taskbarWindows`, `arrangeWindows`, `arrangeCascade`,
 * `arrangeTileHorizontal`, `arrangeTileVertical`, and `arrangeGrid`.
 */
import { buildStyleNodes } from './parser.js';
import {
    MIN_SIZE,
    DEFAULT_SIZE,
    clampGeometry,
    cascadePosition,
    cascadeLayout,
    tileHorizontalLayout,
    tileVerticalLayout,
    gridLayout,
    snapZone,
    snapGeometry,
    unsnapGeometry,
} from './window-layout.js';

/** Labels used when the app's localization.js doesn't have them. */
const LABELS = {
    windowMinimize: 'Minimize',
    windowMaximize: 'Maximize',
    windowRestore: 'Restore',
    windowClose: 'Close',
    taskbarWindows: 'Open windows',
    arrangeWindows: 'Arrange windows',
    arrangeCascade: 'Cascade',
    arrangeTileHorizontal: 'Tile Horizontal',
    arrangeTileVertical: 'Tile Vertical',
    arrangeGrid: 'Grid',
};

/** The ways to arrange windows: name, desktop method, and label key. */
const ARRANGEMENTS = [
    { name: 'cascade', method: 'cascade', label: 'arrangeCascade' },
    { name: 'tile-horizontal', method: 'tileHorizontal', label: 'arrangeTileHorizontal' },
    { name: 'tile-vertical', method: 'tileVertical', label: 'arrangeTileVertical' },
    { name: 'grid', method: 'grid', label: 'arrangeGrid' },
];

/**
 * Gives a text for the windows and taskbar in the app's current language, or
 * in English if the app's localization.js doesn't have it.
 *
 * @param {string} key - The text's key, e.g. `arrangeGrid`.
 * @returns {string} The text.
 */
const label = (key) => {
    const moonsault = window.moonsault;
    const strings = moonsault?.localization?.[moonsault.language];
    return strings?.[key] ?? LABELS[key];
};

/** How far the pointer must move with the button down before a title bar drag starts (px). */
const DRAG_DISTANCE = 4;

/** How far the arrow keys move or resize a window (px). */
const KEY_STEP = 16;

/** Buttons a window can have, in the order they're shown. */
const CONTROLS = ['minimize', 'maximize', 'close'];

// Styles use :where(), so an app's own CSS (app.css) wins over them easily.
const CSS = `
:where(m-desktop) {
    /* from the site's theme (assets/css/theme.css), with fallbacks for a page without it */
    --m-window-background: var(--m-surface, #0b1522);
    --m-window-color: var(--m-text, #e5edf7);
    --m-window-border: var(--m-border-strong, #2a3e57);
    --m-window-radius: var(--m-radius-lg, 10px);
    --m-window-shadow: var(--m-shadow-lg, 0 18px 48px rgba(0, 0, 0, 0.6));
    --m-window-titlebar-background: var(--m-surface-raised, #0f1c2c);
    --m-window-titlebar-color: var(--m-text-faint, #77889d);
    --m-window-active-titlebar-background: linear-gradient(180deg, color-mix(in srgb, var(--m-accent, #40a0f2) 14%, var(--m-surface-raised, #0f1c2c)) 0%, var(--m-surface-raised, #0f1c2c) 100%);
    --m-window-active-titlebar-color: var(--m-text, #e5edf7);
    --m-window-snap-preview: var(--m-accent-soft, rgba(64, 160, 242, 0.16));
    --m-window-transition-duration: 0.2s;
    --m-window-arrange-gap: 8px;
    display: block;
    position: relative;
    overflow: hidden;
    isolation: isolate;
}
:where(m-desktop.m-desktop-busy iframe) {
    pointer-events: none;
}
:where(m-desktop > .m-desktop-snap-preview) {
    position: absolute;
    z-index: 100000;
    pointer-events: none;
    background: var(--m-window-snap-preview);
    border: 2px solid var(--m-accent, #40a0f2);
    border-radius: var(--m-window-radius);
    box-sizing: border-box;
}
:where(m-window) {
    position: absolute;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    min-width: 0;
    background: var(--m-window-background);
    color: var(--m-window-color);
    border: 1px solid var(--m-window-border);
    border-radius: var(--m-window-radius);
    box-shadow: var(--m-window-shadow);
    overflow: hidden;
    outline: none;
}
:where(m-window.m-window-maximized) {
    border-radius: 0;
}
/* hidden, but still there to animate back from; visibility also takes it out of the tab order */
:where(m-window.m-window-minimized) {
    visibility: hidden;
    opacity: 0;
    transform: translateY(32px) scale(0.85);
    pointer-events: none;
}
/* closing: it shrinks a little and fades out, then it's removed */
:where(m-window.m-window-closing) {
    opacity: 0;
    transform: scale(0.94);
    transform-origin: center;
    pointer-events: none;
    transition-property: opacity, transform;
    transition-duration: var(--m-window-transition-duration);
    transition-timing-function: ease;
}
/* only while maximizing, minimizing, or restoring: moving and resizing follow the pointer at once */
:where(m-window.m-window-animating) {
    transform-origin: bottom center;
    transition-property: left, top, width, height, opacity, transform, visibility, border-radius;
    transition-duration: var(--m-window-transition-duration);
    transition-timing-function: ease;
}
@media (prefers-reduced-motion: reduce) {
    :where(m-desktop) {
        --m-window-transition-duration: 0s;
    }
}
:where(m-window > .m-window-titlebar) {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 32px;
    padding: 0 4px 0 10px;
    border-bottom: 1px solid var(--m-border, #1b2a3d);
    background: var(--m-window-titlebar-background);
    color: var(--m-window-titlebar-color);
    cursor: default;
    user-select: none;
    touch-action: none;
}
:where(m-window.m-window-active > .m-window-titlebar) {
    background: var(--m-window-active-titlebar-background);
    color: var(--m-window-active-titlebar-color);
}
:where(m-window > .m-window-titlebar:focus-visible) {
    outline: 2px solid var(--m-focus, #4fb2ff);
    outline-offset: -2px;
}
:where(m-window .m-window-icon) {
    width: 16px;
    height: 16px;
    flex: none;
}
:where(m-window .m-window-title) {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: 0.01em;
}
:where(m-window .m-window-controls) {
    display: flex;
    gap: 2px;
}
:where(m-window .m-window-controls button) {
    position: relative;
    display: block;
    width: 28px;
    height: 22px;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--m-radius-sm, 4px);
    background: transparent;
    box-shadow: none;
    color: inherit;
    cursor: pointer;
    transform: none;
}
:where(m-window .m-window-controls button:hover, m-window .m-window-controls button:focus-visible) {
    background: var(--m-hover, rgba(160, 200, 255, 0.08));
    color: var(--m-text, #e5edf7);
}
:where(m-window .m-window-controls .m-window-close:hover) {
    background: var(--m-danger, #f15f72);
    color: var(--m-on-danger, #050b14);
}
:where(m-window .m-window-controls button)::before,
:where(m-window .m-window-controls button)::after {
    content: "";
    position: absolute;
    left: 50%;
    top: 50%;
    box-sizing: border-box;
}
:where(m-window .m-window-minimize)::before {
    width: 10px;
    height: 0;
    border-top: 1.5px solid currentColor;
    transform: translate(-50%, 3px);
}
:where(m-window .m-window-maximize)::before {
    width: 10px;
    height: 10px;
    border: 1.5px solid currentColor;
    transform: translate(-50%, -50%);
}
:where(m-window.m-window-maximized .m-window-maximize)::before {
    width: 8px;
    height: 8px;
    transform: translate(-30%, -70%);
}
:where(m-window.m-window-maximized .m-window-maximize)::after {
    width: 8px;
    height: 8px;
    border: 1.5px solid currentColor;
    background: var(--m-surface-raised, #0f1c2c);
    transform: translate(-70%, -30%);
}
:where(m-window .m-window-close)::before,
:where(m-window .m-window-close)::after {
    width: 12px;
    height: 0;
    border-top: 1.5px solid currentColor;
    transform: translate(-50%, -50%) rotate(45deg);
}
:where(m-window .m-window-close)::after {
    transform: translate(-50%, -50%) rotate(-45deg);
}
:where(m-window > .m-window-content) {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: auto;
}
:where(m-window > .m-window-content > iframe) {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    border: 0;
}
:where(m-window > .m-window-resize) {
    position: absolute;
    z-index: 1;
    touch-action: none;
}
:where(m-window.m-window-maximized > .m-window-resize, m-window.m-window-fixed > .m-window-resize) {
    display: none;
}
:where(m-window > .m-window-resize[data-edge="n"]) { top: -3px; left: 6px; right: 6px; height: 6px; cursor: ns-resize; }
:where(m-window > .m-window-resize[data-edge="s"]) { bottom: -3px; left: 6px; right: 6px; height: 6px; cursor: ns-resize; }
:where(m-window > .m-window-resize[data-edge="e"]) { right: -3px; top: 6px; bottom: 6px; width: 6px; cursor: ew-resize; }
:where(m-window > .m-window-resize[data-edge="w"]) { left: -3px; top: 6px; bottom: 6px; width: 6px; cursor: ew-resize; }
:where(m-window > .m-window-resize[data-edge="ne"]) { top: -3px; right: -3px; width: 12px; height: 12px; cursor: nesw-resize; }
:where(m-window > .m-window-resize[data-edge="sw"]) { bottom: -3px; left: -3px; width: 12px; height: 12px; cursor: nesw-resize; }
:where(m-window > .m-window-resize[data-edge="nw"]) { top: -3px; left: -3px; width: 12px; height: 12px; cursor: nwse-resize; }
:where(m-window > .m-window-resize[data-edge="se"]) { bottom: -3px; right: -3px; width: 12px; height: 12px; cursor: nwse-resize; }
:where(m-taskbar) {
    /* from the site's theme (assets/css/theme.css), with fallbacks for a page without it */
    --m-taskbar-background: var(--m-gradient-bar, #0c1827);
    --m-taskbar-color: var(--m-text-muted, #94a6bd);
    --m-taskbar-button-background: transparent;
    --m-taskbar-active-background: var(--m-selected-background, rgba(64, 160, 242, 0.16));
    --m-taskbar-active-shadow: var(--m-selected-shadow, inset 0 1px 3px rgba(0, 0, 0, 0.5), inset 0 0 0 1px rgba(43, 149, 240, 0.22));
    --m-taskbar-menu-background: var(--m-surface-raised, #0f1c2c);
    --m-taskbar-menu-color: var(--m-text, #e5edf7);
    --m-taskbar-menu-border: var(--m-border, #1b2a3d);
    --m-taskbar-menu-hover: var(--m-hover, rgba(160, 200, 255, 0.08));
    display: flex;
    align-items: center;
    gap: 4px;
    min-height: 36px;
    padding: 2px 6px;
    box-sizing: border-box;
    background: var(--m-taskbar-background);
    color: var(--m-taskbar-color);
}
:where(m-taskbar > .m-taskbar-windows) {
    display: flex;
    flex: 1;
    gap: 4px;
    min-width: 0;
    overflow-x: auto;
}
:where(m-taskbar .m-taskbar-window) {
    display: flex;
    align-items: center;
    gap: 6px;
    max-width: 200px;
    min-width: 0;
    margin: 0;
    min-height: 28px;
    padding: 0 10px;
    border: 0;
    border-radius: var(--m-radius, 6px);
    background: var(--m-taskbar-button-background);
    box-shadow: none;
    color: inherit;
    font: inherit;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
}
:where(m-taskbar .m-taskbar-window:hover) {
    background: var(--m-taskbar-menu-hover);
    color: var(--m-text, #e5edf7);
}
:where(m-taskbar .m-taskbar-window[aria-pressed="true"]) {
    background: var(--m-taskbar-active-background);
    box-shadow: var(--m-taskbar-active-shadow);
    color: var(--m-text, #e5edf7);
}
:where(m-taskbar .m-taskbar-window.m-taskbar-minimized) {
    opacity: 0.65;
}
:where(m-taskbar .m-taskbar-window img) {
    width: 16px;
    height: 16px;
}
:where(m-taskbar .m-taskbar-window span) {
    /* centred on its capital letters, whatever the font (the padding keeps
       the letters that hang below the line from being cut off), and half a
       pixel lower: browsers round text up to whole pixels, so without it
       the label sits a pixel high */
    position: relative;
    top: 0.5px;
    text-box: trim-both cap alphabetic;
    padding-block: 5px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}
:where(m-taskbar > .m-taskbar-arrange) {
    position: relative;
    display: flex;
}
:where(m-taskbar > .m-taskbar-arrange[hidden]) {
    display: none;
}
:where(m-taskbar .m-taskbar-arrange-button) {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 28px;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--m-radius, 6px);
    background: transparent;
    box-shadow: none;
    color: inherit;
    cursor: pointer;
}
:where(m-taskbar .m-taskbar-arrange-button:hover, m-taskbar .m-taskbar-arrange-button[aria-expanded="true"]) {
    background: var(--m-taskbar-menu-hover);
    color: var(--m-text, #e5edf7);
}
:where(m-taskbar .m-taskbar-arrange svg) {
    width: 18px;
    height: 18px;
    flex: none;
}
:where(m-taskbar .m-taskbar-arrange-menu) {
    position: absolute;
    bottom: calc(100% + 6px);
    left: 0;
    z-index: 10;
    min-width: 180px;
    padding: 4px;
    box-sizing: border-box;
    background: var(--m-taskbar-menu-background);
    color: var(--m-taskbar-menu-color);
    border: 1px solid var(--m-taskbar-menu-border);
    border-radius: var(--m-radius-lg, 10px);
    box-shadow: var(--m-shadow-lg, 0 18px 48px rgba(0, 0, 0, 0.6));
}
:where(m-taskbar .m-taskbar-arrange-menu.m-taskbar-arrange-menu-down) {
    bottom: auto;
    top: calc(100% + 6px);
}
:where(m-taskbar .m-taskbar-arrange-menu[hidden]) {
    display: none;
}
:where(m-taskbar .m-taskbar-arrange-item) {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 10px;
    width: 100%;
    margin: 0;
    min-height: 0;
    padding: 7px 10px;
    border: 0;
    border-radius: var(--m-radius-sm, 4px);
    background: transparent;
    box-shadow: none;
    color: inherit;
    font: inherit;
    font-size: 13px;
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
}
:where(m-taskbar .m-taskbar-arrange-item:hover, m-taskbar .m-taskbar-arrange-item:focus-visible) {
    background: var(--m-taskbar-menu-hover);
    outline: none;
}
`;

/**
 * Adds the styles of the windows and the taskbar to the page (only once).
 */
const addStyles = () => buildStyleNodes(CSS, 'm-windows');

/**
 * Makes an element.
 *
 * @param {string} tag - The tag name.
 * @param {string} [className] - Its class names.
 * @param {object} [attributes={}] - Attributes to set: name and value.
 * @returns {HTMLElement} The element.
 */
const element = (tag, className, attributes = {}) => {
    const node = document.createElement(tag);
    if (className) {
        node.className = className;
    }
    for (const [name, value] of Object.entries(attributes)) {
        node.setAttribute(name, value);
    }
    return node;
};

/**
 * A small line drawing: rectangles in a 18 × 18 box, drawn with the text
 * colour. Built as elements, so it works under a strict CSP.
 *
 * @param {Array.<Array.<number>>} rects - [x, y, width, height] for each rectangle.
 * @returns {SVGElement}
 */
const icon = (rects) => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 18 18');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    for (const [x, y, width, height] of rects) {
        const rect = document.createElementNS(ns, 'rect');
        for (const [name, value] of Object.entries({ x, y, width, height, rx: 1 })) {
            rect.setAttribute(name, String(value));
        }
        rect.setAttribute('fill', 'none');
        rect.setAttribute('stroke', 'currentColor');
        rect.setAttribute('stroke-width', '1.5');
        svg.append(rect);
    }
    return svg;
};

/** Pictures of each arrangement (and of the arrange button). */
const ICONS = {
    arrange: [[1.5, 1.5, 6.5, 6.5], [10, 1.5, 6.5, 6.5], [1.5, 10, 6.5, 6.5], [10, 10, 6.5, 6.5]],
    cascade: [[1.5, 1.5, 9, 7], [4.5, 5, 9, 7], [7.5, 8.5, 9, 7]],
    'tile-horizontal': [[1.5, 1.5, 15, 6.5], [1.5, 10, 15, 6.5]],
    'tile-vertical': [[1.5, 1.5, 6.5, 15], [10, 1.5, 6.5, 15]],
    grid: [[1.5, 1.5, 6.5, 6.5], [10, 1.5, 6.5, 6.5], [1.5, 10, 6.5, 6.5], [10, 10, 6.5, 6.5]],
};

let windowCount = 0;

/**
 * A window. Its children become the window's content.
 *
 * Attributes: `data-title`, `data-icon` (an image URL), `data-x`, `data-y`,
 * `data-width`, `data-height` (pixels, relative to the desktop),
 * `data-min-width`, `data-min-height` (its smallest size in pixels; 200 by
 * 120 by default), `data-controls` (which buttons to show: any of
 * `minimize maximize close`; all by default), and `data-resizable="false"`.
 *
 * Events (they bubble): `m-window-close` before the window closes (call
 * `preventDefault()` to keep it open), `m-window-focus` when it becomes the
 * active window, and `m-window-change` when its title, icon, state, or
 * geometry changes (`detail.property`).
 */
class MoonsaultWindow extends HTMLElement {
    static observedAttributes = ['data-title', 'data-icon', 'data-controls', 'data-resizable'];

    #built = false;
    #parts = {};
    #geometry = null;
    #restoreGeometry = null;
    // the size before a tile or grid arrangement, or a snap, placed the window: dragging it gives that back
    #savedGeometry = null;
    #state = 'normal';

    connectedCallback() {
        addStyles();
        if (!this.#built) {
            this.#build();
        }
        document.addEventListener('moonsault:languagechange', this.#relabel);
        if (this.parentElement instanceof MoonsaultDesktop) {
            this.parentElement.windowConnected(this);
        } else if (this.parentElement?.localName !== 'm-desktop') {
            console.warn('moonsault: put <m-window> elements directly inside an <m-desktop>.', this);
        }
    }

    disconnectedCallback() {
        this.#endDrag?.();
        this.#stopAnimating();
        document.removeEventListener('moonsault:languagechange', this.#relabel);
    }

    attributeChangedCallback(name) {
        if (!this.#built) {
            return;
        }
        if (name === 'data-title') {
            this.#parts.title.textContent = this.title;
            this.#parts.content.querySelector(':scope > iframe')?.setAttribute('title', this.title);
            this.#changed('title');
        } else if (name === 'data-icon') {
            this.#renderIcon();
            this.#changed('icon');
        } else {
            this.#renderControls();
        }
    }

    /** The desktop the window is on. */
    get desktop() {
        return this.parentElement instanceof MoonsaultDesktop ? this.parentElement : null;
    }

    /** The element that holds the window's content: add content to it. */
    get content() {
        return this.#parts.content;
    }

    /** The window's title (`data-title`). */
    get title() {
        return this.getAttribute('data-title') || '';
    }

    set title(value) {
        this.setAttribute('data-title', value);
    }

    /** `normal`, `minimized`, or `maximized`. */
    get state() {
        return this.#state;
    }

    /** True if this is the desktop's active (front) window. */
    get active() {
        return this.classList.contains('m-window-active');
    }

    /**
     * Where the window is and its size, relative to the desktop:
     * `{ x, y, width, height }`. Setting it moves and resizes the window
     * (kept on the desktop). While maximized, it's the size the window gets
     * back when it's restored.
     */
    get geometry() {
        return { ...(this.#state === 'maximized' ? this.#restoreGeometry : this.#geometry) };
    }

    set geometry(value) {
        this.setGeometry(value);
    }

    /**
     * Moves and resizes the window (kept on the desktop). Leave out what
     * shouldn't change.
     *
     * @param {object} geometry
     * @param {number} [geometry.x]
     * @param {number} [geometry.y]
     * @param {number} [geometry.width]
     * @param {number} [geometry.height]
     * @param {object} [options]
     * @param {boolean} [options.animate=false] - Tween to the new place, like maximizing does.
     * @param {boolean} [options.arranged=false] - Placed by a tile or grid arrangement (used by the desktop):
     *   the window keeps the size it had before, and gets it back when it's dragged. Otherwise the new size is the one it keeps.
     */
    setGeometry(geometry, { animate = false, arranged = false } = {}) {
        if (!arranged) {
            this.#savedGeometry = null;
        } else if (!this.#savedGeometry && this.#geometry) {
            this.#savedGeometry = { ...(this.#state === 'maximized' ? this.#restoreGeometry : this.#geometry) };
        }
        const next = this.#clamp({ ...this.#geometry, ...geometry });
        if (this.#state === 'maximized') {
            this.#restoreGeometry = next;
        } else {
            if (animate) {
                this.#animate();
            }
            this.#geometry = next;
            this.#render();
        }
        this.#changed('geometry');
    }

    /** Brings the window to the front and makes it the active window. A minimized window is restored. */
    activate() {
        if (this.#state === 'minimized') {
            this.restore();
            return;
        }
        this.desktop?.bringToFront(this);
        if (!this.contains(document.activeElement)) {
            this.focus({ preventScroll: true });
        }
    }

    /**
     * Hides the window; the taskbar (or `restore()`) shows it again. Does
     * nothing if `data-controls` leaves out the minimize button.
     */
    minimize() {
        if (!this.#hasControl('minimize') || this.#state === 'minimized') {
            return;
        }
        this.#endDrag?.();
        this.#stateBeforeMinimize = this.#state;
        this.#setState('minimized');
        this.desktop?.activateTop(this);
    }

    /**
     * Makes the window fill the desktop. Does nothing if `data-controls`
     * leaves out the maximize button.
     */
    maximize() {
        if (!this.#hasControl('maximize') || this.#state === 'maximized') {
            return;
        }
        this.#restoreGeometry = this.#geometry;
        this.#setState('maximized');
        this.activate();
    }

    /** Shows a minimized window again, or gives a maximized one its size back. */
    restore() {
        if (this.#state === 'minimized') {
            this.#setState(this.#stateBeforeMinimize === 'maximized' ? 'maximized' : 'normal');
        } else if (this.#state === 'maximized') {
            this.#geometry = this.#clamp(this.#restoreGeometry || this.#geometry);
            this.#setState('normal');
        }
        this.#render();
        this.activate();
    }

    /** Maximizes the window, or restores it if it's maximized. */
    toggleMaximize() {
        if (this.#state === 'maximized') {
            this.restore();
        } else {
            this.maximize();
        }
    }

    /**
     * Closes the window, unless a listener for `m-window-close` calls
     * `preventDefault()`. It leaves the desktop's list (and the taskbar) at
     * once, shrinks a little and fades out (`--m-window-transition-duration`;
     * at once with `0s` or reduced motion, or when it's minimized), and then
     * it's removed from the page.
     *
     * @returns {boolean} True if the window was closed.
     */
    close() {
        if (this.#closing) {
            return true;
        }
        const allowed = this.dispatchEvent(new CustomEvent('m-window-close', { bubbles: true, cancelable: true }));
        if (!allowed) {
            return false;
        }
        this.#endDrag?.();
        const time = this.isConnected && this.#state !== 'minimized' ? this.#transitionTime() : 0;
        if (time <= 0) {
            this.desktop?.windowClosing(this);
            this.remove();
            return true;
        }
        this.#closing = true;
        this.#stopAnimating();
        // nothing in it can be clicked or focused while it fades
        this.inert = true;
        this.desktop?.windowClosing(this);
        this.classList.add('m-window-closing');
        setTimeout(() => this.remove(), time + 50);
        return true;
    }

    #closing = false;

    #stateBeforeMinimize = 'normal';

    #build() {
        this.#built = true;
        windowCount += 1;
        const titleId = `m-window-title-${windowCount}`;

        const content = element('div', 'm-window-content');
        content.append(...this.childNodes);

        const titlebar = element('div', 'm-window-titlebar', { tabindex: '0' });
        const icon = element('img', 'm-window-icon', { alt: '' });
        const title = element('span', 'm-window-title', { id: titleId });
        title.textContent = this.title;
        const controls = element('div', 'm-window-controls');
        const buttons = {};
        for (const control of CONTROLS) {
            buttons[control] = element('button', `m-window-${control}`, { type: 'button' });
            controls.append(buttons[control]);
        }
        titlebar.append(icon, title, controls);

        const handles = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']
            .map((edge) => element('div', 'm-window-resize', { 'data-edge': edge }));

        this.append(titlebar, content, ...handles);
        this.#parts = { titlebar, icon, title, controls, buttons, content };

        this.setAttribute('role', 'dialog');
        this.setAttribute('aria-labelledby', titleId);
        this.tabIndex = -1;

        buttons.minimize.addEventListener('click', () => this.minimize());
        // minimizing a window behind others leaves the front window as it is:
        // pressing the button doesn't focus it or bring the window forward first
        buttons.minimize.addEventListener('mousedown', (event) => event.preventDefault());
        buttons.maximize.addEventListener('click', () => this.toggleMaximize());
        buttons.close.addEventListener('click', () => this.close());
        titlebar.addEventListener('pointerdown', this.#startMove);
        titlebar.addEventListener('dblclick', (event) => {
            if (!event.target.closest('button')) {
                this.toggleMaximize();
            }
        });
        titlebar.addEventListener('keydown', this.#onKey);
        for (const handle of handles) {
            handle.addEventListener('pointerdown', this.#startResize);
        }
        // clicking or tabbing into a window brings it to the front
        this.addEventListener('pointerdown', (event) => {
            if (!event.target.closest('.m-window-minimize')) {
                this.desktop?.bringToFront(this);
            }
        });
        this.addEventListener('focusin', () => this.desktop?.bringToFront(this));

        this.#geometry = {
            x: this.dataset.x,
            y: this.dataset.y,
            width: this.dataset.width ?? DEFAULT_SIZE.width,
            height: this.dataset.height ?? DEFAULT_SIZE.height,
        };
        this.#renderIcon();
        this.#renderControls();
        this.#relabel();
    }

    /**
     * Places a window that hasn't been given a position (used by the desktop),
     * and keeps it inside the desktop.
     *
     * @param {number} index - How many windows are already open (for the cascade).
     */
    placeIfNeeded(index) {
        const bounds = this.#bounds();
        if (this.dataset.x === undefined || this.dataset.y === undefined) {
            const size = { width: Number.parseFloat(this.#geometry.width), height: Number.parseFloat(this.#geometry.height) };
            this.#geometry = cascadePosition(index, bounds, size);
        }
        this.#geometry = this.#clamp(this.#geometry);
        this.#render();
    }

    /** Keeps the window on the desktop after the desktop changes size (used by the desktop). */
    fitToDesktop() {
        if (this.#restoreGeometry) {
            this.#restoreGeometry = this.#clamp(this.#restoreGeometry);
        }
        if (this.#geometry) {
            this.#geometry = this.#clamp(this.#geometry);
            this.#render();
        }
    }

    #relabel = () => {
        const { buttons } = this.#parts;
        buttons.minimize.setAttribute('aria-label', label('windowMinimize'));
        buttons.minimize.title = label('windowMinimize');
        const maximizeLabel = label(this.#state === 'maximized' ? 'windowRestore' : 'windowMaximize');
        buttons.maximize.setAttribute('aria-label', maximizeLabel);
        buttons.maximize.title = maximizeLabel;
        buttons.close.setAttribute('aria-label', label('windowClose'));
        buttons.close.title = label('windowClose');
    };

    #renderIcon() {
        const src = this.getAttribute('data-icon');
        this.#parts.icon.hidden = !src;
        if (src) {
            this.#parts.icon.src = src;
        } else {
            this.#parts.icon.removeAttribute('src');
        }
    }

    #hasControl(control) {
        const controls = this.getAttribute('data-controls');
        return controls === null || controls.split(/\s+/).includes(control);
    }

    #renderControls() {
        for (const control of CONTROLS) {
            this.#parts.buttons[control].hidden = !this.#hasControl(control);
        }
        this.classList.toggle('m-window-fixed', this.getAttribute('data-resizable') === 'false');
    }

    #setState(state) {
        this.#state = state;
        this.#animate();
        this.classList.toggle('m-window-maximized', state === 'maximized');
        this.classList.toggle('m-window-minimized', state === 'minimized');
        this.#render();
        this.#relabel();
        this.#changed('state');
    }

    #animationTimer = null;

    /** How long state changes take (--m-window-transition-duration), in ms. */
    #transitionTime() {
        const value = getComputedStyle(this).getPropertyValue('--m-window-transition-duration').trim();
        const time = Number.parseFloat(value) || 0;
        return value.endsWith('ms') ? time : time * 1000;
    }

    /**
     * Tweens the next change of position, size, and visibility (the
     * m-window-animating class has the transition), then stops, so moving
     * and resizing aren't slowed down.
     */
    #animate() {
        clearTimeout(this.#animationTimer);
        const time = this.#transitionTime();
        if (time <= 0) {
            this.#stopAnimating();
            return;
        }
        this.classList.add('m-window-animating');
        this.#animationTimer = setTimeout(() => this.#stopAnimating(), time + 50);
    }

    #stopAnimating() {
        clearTimeout(this.#animationTimer);
        this.classList.remove('m-window-animating');
    }

    #changed(property) {
        this.dispatchEvent(new CustomEvent('m-window-change', { bubbles: true, detail: { property } }));
    }

    #bounds() {
        const desktop = this.desktop || this.parentElement;
        return { width: desktop?.clientWidth || window.innerWidth, height: desktop?.clientHeight || window.innerHeight };
    }

    #minSize() {
        return {
            width: Number.parseFloat(this.dataset.minWidth) || MIN_SIZE.width,
            height: Number.parseFloat(this.dataset.minHeight) || MIN_SIZE.height,
        };
    }

    #clamp(geometry) {
        return clampGeometry(geometry, this.#bounds(), this.#minSize());
    }

    #render() {
        if (!this.#geometry) {
            return;
        }
        // maximized (or minimized from maximized): the whole desktop, in
        // pixels, so changes between states can be tweened
        const filling = this.#state === 'maximized' || (this.#state === 'minimized' && this.#stateBeforeMinimize === 'maximized');
        const { x, y, width, height } = filling ? { x: 0, y: 0, ...this.#bounds() } : this.#geometry;
        this.style.left = `${x}px`;
        this.style.top = `${y}px`;
        this.style.width = `${width}px`;
        this.style.height = `${height}px`;
    }

    #endDrag = null;

    #pointerInDesktop(event) {
        const container = this.desktop || this.parentElement;
        if (!container) {
            return { x: 0, y: 0 };
        }
        const rect = container.getBoundingClientRect();
        return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }

    /** Follows the pointer until it's released; while it moves, iframes don't take the pointer. */
    #track(event, target, onMove, onEnd) {
        event.preventDefault();
        this.#stopAnimating();
        this.#endDrag?.();
        try {
            target.setPointerCapture(event.pointerId);
        } catch {
            // synthetic or detached pointers may not support capture
        }
        const desktop = this.desktop;
        desktop?.classList.add('m-desktop-busy');
        const pointerId = event.pointerId;
        let finished = false;
        const move = (moveEvent) => {
            if (moveEvent.pointerId === pointerId) {
                onMove(moveEvent);
            }
        };
        const finish = (endEvent) => {
            if (finished) {
                return;
            }
            finished = true;
            this.#endDrag = null;
            target.removeEventListener('pointermove', move);
            target.removeEventListener('pointerup', onPointerEnd);
            target.removeEventListener('pointercancel', onPointerEnd);
            target.removeEventListener('lostpointercapture', onPointerEnd);
            if (target.hasPointerCapture?.(pointerId)) {
                try {
                    target.releasePointerCapture(pointerId);
                } catch {
                    // ignore if already released
                }
            }
            desktop?.classList.remove('m-desktop-busy');
            if (endEvent) {
                onEnd(endEvent);
            } else {
                desktop?.showSnapPreview(null);
            }
        };
        const onPointerEnd = (endEvent) => {
            if (endEvent.pointerId === pointerId) {
                finish(endEvent);
            }
        };
        this.#endDrag = () => finish(null);
        target.addEventListener('pointermove', move);
        target.addEventListener('pointerup', onPointerEnd);
        target.addEventListener('pointercancel', onPointerEnd);
        target.addEventListener('lostpointercapture', onPointerEnd);
    }

    #startMove = (event) => {
        if (event.button !== 0 || event.target.closest('button')) {
            return;
        }
        this.activate();
        // a maximized window stays put: the Restore button or a double-click gives it its size back
        if (this.#state === 'maximized') {
            return;
        }
        const start = this.#pointerInDesktop(event);
        const bounds = this.#bounds();
        let origin = { ...this.#geometry };
        let moved = false;
        let zone = null;
        const titlebar = this.#parts.titlebar;
        this.#track(event, titlebar, (moveEvent) => {
            const pointer = this.#pointerInDesktop(moveEvent);
            // a click (or the first click of a double-click) isn't a move
            if (!moved) {
                if (Math.hypot(pointer.x - start.x, pointer.y - start.y) < DRAG_DISTANCE) {
                    return;
                }
                moved = true;
                // out of an arrangement or a snap: the size it had before, still under the pointer
                if (this.#savedGeometry) {
                    origin = this.#clamp(unsnapGeometry(origin, this.#savedGeometry, start.x));
                    this.#savedGeometry = null;
                }
            }
            this.#geometry = this.#clamp({ ...origin, x: origin.x + pointer.x - start.x, y: origin.y + pointer.y - start.y });
            this.#render();
            const canSnap = this.#parts && this.#hasControl('maximize') && this.getAttribute('data-resizable') !== 'false';
            zone = canSnap ? snapZone(pointer.x, pointer.y, bounds) : null;
            this.desktop?.showSnapPreview(zone ? snapGeometry(zone, bounds, { gap: this.desktop.arrangeGap }) : null);
        }, () => {
            if (!moved) {
                return;
            }
            this.desktop?.showSnapPreview(null);
            if (zone === 'top') {
                this.#geometry = origin;
                this.maximize();
            } else if (zone) {
                // snapped: dragging it again gives back the size it had before
                this.#savedGeometry = origin;
                this.#animate();
                this.#geometry = this.#clamp(snapGeometry(zone, bounds, { gap: this.desktop?.arrangeGap ?? 0 }));
                this.#render();
            }
            this.#changed('geometry');
        });
    };

    #startResize = (event) => {
        if (event.button !== 0 || this.#state !== 'normal') {
            return;
        }
        event.stopPropagation();
        this.activate();
        const edge = event.currentTarget.dataset.edge;
        const start = this.#pointerInDesktop(event);
        const origin = { ...this.#geometry };
        const min = this.#minSize();
        this.#track(event, event.currentTarget, (moveEvent) => {
            const pointer = this.#pointerInDesktop(moveEvent);
            const dx = pointer.x - start.x;
            const dy = pointer.y - start.y;
            const geometry = { ...origin };
            if (edge.includes('e')) {
                geometry.width = Math.max(origin.width + dx, min.width);
            }
            if (edge.includes('s')) {
                geometry.height = Math.max(origin.height + dy, min.height);
            }
            if (edge.includes('w')) {
                geometry.width = Math.max(origin.width - dx, min.width);
                geometry.x = origin.x + origin.width - geometry.width;
            }
            if (edge.includes('n')) {
                geometry.height = Math.max(origin.height - dy, min.height);
                geometry.y = origin.y + origin.height - geometry.height;
            }
            this.#geometry = this.#clamp(geometry);
            this.#render();
        }, () => {
            // a size chosen by hand is the one the window keeps
            this.#savedGeometry = null;
            this.#changed('geometry');
        });
    };

    // on the title bar: arrow keys move the window, Shift + arrow keys resize it
    #onKey = (event) => {
        const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        if (!(event.key in moves) || this.#state !== 'normal' || event.target !== this.#parts.titlebar) {
            return;
        }
        event.preventDefault();
        const [dx, dy] = moves[event.key];
        const geometry = { ...this.#geometry };
        if (event.shiftKey && this.getAttribute('data-resizable') !== 'false') {
            geometry.width += dx * KEY_STEP;
            geometry.height += dy * KEY_STEP;
        } else {
            geometry.x += dx * KEY_STEP;
            geometry.y += dy * KEY_STEP;
        }
        this.geometry = geometry;
    };
}

/**
 * An area that holds windows (`<m-window>` children). It keeps track of
 * which window is in front, places new windows, keeps windows on it when it
 * changes size, and can arrange them. Give it a size in the app's CSS.
 *
 * Fires `m-desktop-change` whenever a window is opened, closed, activated,
 * or changed, for taskbars and anything else that lists windows.
 */
class MoonsaultDesktop extends HTMLElement {
    #order = [];
    #opened = [];
    #preview = null;
    #mutations = null;
    #resizes = null;

    connectedCallback() {
        addStyles();
        if (!this.#preview) {
            this.#preview = element('div', 'm-desktop-snap-preview', { hidden: '' });
            this.append(this.#preview);
        }
        // windows add themselves (windowConnected); this notices them leaving
        this.#mutations = new MutationObserver((records) => {
            for (const record of records) {
                record.removedNodes.forEach((node) => node instanceof MoonsaultWindow && node.parentElement !== this && this.#remove(node));
            }
        });
        this.#mutations.observe(this, { childList: true });
        this.#resizes = new ResizeObserver(this.#onResize);
        this.#resizes.observe(this);
        this.addEventListener('m-window-change', this.#onWindowChange);
        window.addEventListener('blur', this.#onPageBlur);
        window.addEventListener('focus', this.#onPageFocus);
        // windows that were ready before the desktop was
        for (const win of this.querySelectorAll(':scope > m-window')) {
            if (win instanceof MoonsaultWindow) {
                this.windowConnected(win);
            }
        }
    }

    disconnectedCallback() {
        this.#mutations?.disconnect();
        this.#resizes?.disconnect();
        this.removeEventListener('m-window-change', this.#onWindowChange);
        window.removeEventListener('blur', this.#onPageBlur);
        window.removeEventListener('focus', this.#onPageFocus);
        document.removeEventListener('visibilitychange', this.#onVisibilityChange);
        this.#onPageFocus();
    }

    // Clicks inside an iframe go to the iframe's page, not this one, but the
    // focus moves to the iframe: bring its window to the front then. This
    // works for pages from other servers too. Moving from one iframe to
    // another doesn't fire another blur, so while the focus is in an iframe,
    // check which one has it until this page has the focus again.
    #frameWatch = null;
    #frameTimeout = null;

    #checkFocusedFrame = () => {
        if (document.hidden) {
            return;
        }
        const frame = document.activeElement;
        if (frame instanceof HTMLIFrameElement) {
            const win = frame.closest('m-window');
            if (win?.parentElement === this && !win.active) {
                this.bringToFront(win);
            }
        }
    };

    #onVisibilityChange = () => {
        if (document.hidden) {
            this.#onPageFocus();
        }
    };

    #onPageBlur = () => {
        clearTimeout(this.#frameTimeout);
        this.#frameTimeout = setTimeout(() => {
            this.#checkFocusedFrame();
            const frame = document.activeElement;
            if (!document.hidden && frame instanceof HTMLIFrameElement && frame.closest('m-window')?.parentElement === this) {
                clearInterval(this.#frameWatch);
                this.#frameWatch = setInterval(this.#checkFocusedFrame, 250);
            }
        });
        document.addEventListener('visibilitychange', this.#onVisibilityChange);
    };

    #onPageFocus = () => {
        clearTimeout(this.#frameTimeout);
        this.#frameTimeout = null;
        clearInterval(this.#frameWatch);
        this.#frameWatch = null;
    };

    /** The windows on the desktop, in the order they were opened. */
    get windows() {
        return [...this.#opened];
    }

    /**
     * The space around and between arranged and snapped windows, in pixels:
     * the desktop's `--m-window-arrange-gap`, read as a number (its unit is
     * ignored, so give it in px), or 0 if it isn't a number.
     */
    get arrangeGap() {
        const gap = Number.parseFloat(getComputedStyle(this).getPropertyValue('--m-window-arrange-gap'));
        return Number.isFinite(gap) ? gap : 0;
    }

    /** The active (front) window, or null. */
    get activeWindow() {
        return this.#opened.find((win) => win.active) || null;
    }

    /**
     * Opens a window.
     *
     * @param {object} [options]
     * @param {string} [options.title='']
     * @param {string} [options.icon] - URL of an image for the title bar and taskbar.
     * @param {Node} [options.content] - What to show in the window, e.g. `document.createElement('c-order-list')`.
     * @param {string} [options.url] - A page to show in the window, in an iframe (instead of `content`).
     * @param {string} [options.sandbox] - For `url`: the iframe's `sandbox` attribute, e.g. `'allow-scripts allow-forms'`.
     * @param {string} [options.allow] - For `url`: the iframe's `allow` attribute (permissions such as `fullscreen`).
     * @param {number} [options.x]
     * @param {number} [options.y]
     * @param {number} [options.width]
     * @param {number} [options.height]
     * @param {string} [options.controls] - Which buttons to show, e.g. `'minimize close'`.
     * @param {boolean} [options.resizable] - False for a window that can't be resized.
     * @returns {MoonsaultWindow} The new window.
     * @throws {TypeError} If `url` uses a disallowed protocol.
     */
    open({ title = '', icon, content, url, sandbox, allow, x, y, width, height, controls, resizable } = {}) {
        let parsedUrl = null;
        if (url) {
            parsedUrl = new URL(url, document.baseURI);
            if (!['http:', 'https:', 'blob:'].includes(parsedUrl.protocol)) {
                throw new TypeError(`moonsault: window URL must use http, https, or blob (got ${parsedUrl.protocol})`);
            }
        }
        const win = document.createElement('m-window');
        win.setAttribute('data-title', title);
        const attributes = { icon, x, y, width, height, controls };
        for (const [name, value] of Object.entries(attributes)) {
            if (value !== undefined && value !== null) {
                win.setAttribute(`data-${name}`, value);
            }
        }
        if (resizable === false) {
            win.setAttribute('data-resizable', 'false');
        }
        this.append(win);
        if (parsedUrl) {
            const frame = element('iframe', '', { title });
            if (typeof sandbox === 'string') {
                frame.setAttribute('sandbox', sandbox);
            }
            if (allow) {
                frame.setAttribute('allow', allow);
            }
            frame.src = parsedUrl.href;
            win.content.append(frame);
        } else if (content) {
            win.content.append(content);
        }
        win.activate();
        return win;
    }

    /**
     * Takes a window out of the desktop's list (and the taskbar) while it
     * fades out, and makes the next window active. Called by the window when
     * it starts closing; it's removed from the page afterwards.
     *
     * @param {MoonsaultWindow} win - The window.
     */
    windowClosing(win) {
        this.#remove(win);
    }

    /**
     * Adds a window to the desktop's list. Called by the window when it's added to the desktop.
     *
     * @param {MoonsaultWindow} win - The window.
     */
    windowConnected(win) {
        if (this.#opened.includes(win)) {
            return;
        }
        win.placeIfNeeded(this.#opened.length);
        this.#opened.push(win);
        this.#order.push(win);
        this.bringToFront(win);
        this.#changed();
    }

    /**
     * Brings a window to the front and makes it the active window.
     *
     * @param {MoonsaultWindow} win - The window.
     */
    bringToFront(win) {
        if (!this.#order.includes(win)) {
            return;
        }
        const wasActive = win.active;
        this.#order = [...this.#order.filter((other) => other !== win), win];
        this.#renderOrder(win);
        if (!wasActive) {
            win.dispatchEvent(new CustomEvent('m-window-focus', { bubbles: true }));
            this.#changed();
        }
    }

    /**
     * Activates the front window that isn't minimized (other than `except`), if there is one.
     *
     * @param {MoonsaultWindow} [except] - A window to pass over, e.g. one being minimized.
     */
    activateTop(except) {
        const next = [...this.#order].reverse().find((win) => win !== except && win.state !== 'minimized');
        if (next) {
            next.activate();
        } else {
            this.#renderOrder(null);
            this.#changed();
        }
    }

    /** Arranges the windows that aren't minimized one behind another (maximized ones are restored first). */
    cascade() {
        this.#arrange(cascadeLayout);
    }

    /**
     * Tile Horizontal: the windows that aren't minimized stacked from top to
     * bottom, each the full width of the desktop (maximized ones are restored first).
     */
    tileHorizontal() {
        this.#arrange(tileHorizontalLayout);
    }

    /**
     * Tile Vertical: the windows that aren't minimized side by side, each the
     * full height of the desktop (maximized ones are restored first).
     */
    tileVertical() {
        this.#arrange(tileVerticalLayout);
    }

    /**
     * Grid: the windows that aren't minimized in rows and columns that fill
     * the desktop (maximized ones are restored first).
     */
    grid() {
        this.#arrange(gridLayout);
    }

    /**
     * Arranges the open (not minimized) windows. Used by the taskbar's menu.
     *
     * @param {('cascade'|'tile-horizontal'|'tile-vertical'|'grid')} name - The arrangement.
     * @throws {TypeError} If name isn't one of the arrangements.
     */
    arrange(name) {
        const arrangement = ARRANGEMENTS.find((candidate) => candidate.name === name);
        if (!arrangement) {
            throw new TypeError(`moonsault: "${name}" isn't a way to arrange windows. Use ${ARRANGEMENTS.map((a) => `"${a.name}"`).join(', ')}.`);
        }
        this[arrangement.method]();
    }


    /**
     * Shows where a dragged window will snap, or hides it. Used by windows.
     *
     * @param {?{x: number, y: number, width: number, height: number}} geometry - Where it will snap, or `null` to hide it.
     */
    showSnapPreview(geometry) {
        this.#preview.hidden = !geometry;
        if (geometry) {
            this.#preview.style.left = `${geometry.x}px`;
            this.#preview.style.top = `${geometry.y}px`;
            this.#preview.style.width = `${geometry.width}px`;
            this.#preview.style.height = `${geometry.height}px`;
        }
    }

    // Tiled and grid windows follow the desktop's size: while each is still
    // where its arrangement put it, they're laid out again when it changes.
    // Moving or resizing one, or closing one, ends that.
    #tiled = null;

    #onResize = () => {
        if (this.#tiled && !this.#stillTiled()) {
            this.#tiled = null;
        }
        if (this.#tiled) {
            this.#layOut(this.#tiled.layoutFor, this.#tiled.windows, false);
            for (const win of this.#opened) {
                if (!this.#tiled.windows.includes(win)) {
                    win.fitToDesktop();
                }
            }
        } else {
            this.#opened.forEach((win) => win.fitToDesktop());
        }
    };

    #stillTiled() {
        const { windows, geometries } = this.#tiled;
        return windows.every((win, index) => {
            if (!this.#opened.includes(win) || win.state !== 'normal') {
                return false;
            }
            const now = win.geometry;
            return ['x', 'y', 'width', 'height'].every((key) => Math.abs(now[key] - geometries[index][key]) < 1);
        });
    }

    #layOut(layoutFor, windows, animate) {
        const bounds = { width: this.clientWidth, height: this.clientHeight };
        const layout = layoutFor(windows.length, bounds, { gap: this.arrangeGap });
        // tiled and grid windows keep the size they had before, for when they're dragged out
        const arranged = layoutFor !== cascadeLayout;
        windows.forEach((win, index) => win.setGeometry(layout[index], { animate, arranged }));
        this.#tiled = layoutFor === cascadeLayout ? null : { layoutFor, windows, geometries: windows.map((win) => win.geometry) };
    }

    #arrange(layoutFor) {
        const active = this.activeWindow;
        const windows = this.#opened.filter((win) => win.state !== 'minimized');
        windows.forEach((win) => {
            if (win.state === 'maximized') {
                win.restore();
            }
        });
        this.#layOut(layoutFor, windows, true);
        (active && windows.includes(active) ? active : windows.at(-1))?.activate();
    }

    #remove(win) {
        // already out of the list (it was closing)
        if (!this.#opened.includes(win)) {
            return;
        }
        const wasActive = win.active;
        this.#opened = this.#opened.filter((other) => other !== win);
        this.#order = this.#order.filter((other) => other !== win);
        win.classList.remove('m-window-active');
        if (wasActive) {
            this.activateTop();
        }
        this.#changed();
    }

    #renderOrder(active) {
        this.#order.forEach((win, index) => {
            win.style.zIndex = String(index + 1);
            win.classList.toggle('m-window-active', win === active);
        });
    }

    #onWindowChange = (event) => {
        if (event.target.parentElement === this) {
            this.#changed();
        }
    };

    #changed() {
        this.dispatchEvent(new CustomEvent('m-desktop-change', { bubbles: true }));
    }
}

/**
 * A taskbar: a button for each window on a desktop. Clicking a button brings
 * its window to the front, or minimizes it if it's already in front. The
 * taskbar's own children (a menu button, a clock, ...) come first, then a
 * button whose menu arranges the windows (Cascade, Tile Horizontal, Tile
 * Vertical, and Grid), and then the window buttons. An app's CSS can change
 * the order with `order` (the arrange button is `.m-taskbar-arrange`, the
 * window buttons are in `.m-taskbar-windows`).
 *
 * `data-desktop`: a CSS selector for the desktop (by default, the first
 * `<m-desktop>` in the page). `data-arrange="false"`: no arrange button.
 */
class MoonsaultTaskbar extends HTMLElement {
    static observedAttributes = ['data-arrange'];

    #list = null;
    #buttons = new WeakMap();
    #arrange = null;

    connectedCallback() {
        addStyles();
        if (!this.#list) {
            this.#list = element('div', 'm-taskbar-windows', { role: 'toolbar' });
            this.#arrange = this.#buildArrangeMenu();
            this.append(this.#arrange.container, this.#list);
        }
        document.addEventListener('m-desktop-change', this.#onChange);
        document.addEventListener('moonsault:languagechange', this.#render);
        // the desktop may come after the taskbar in the page
        queueMicrotask(this.#render);
    }

    disconnectedCallback() {
        document.removeEventListener('m-desktop-change', this.#onChange);
        document.removeEventListener('moonsault:languagechange', this.#render);
        this.#closeArrangeMenu();
    }

    attributeChangedCallback() {
        if (this.#list) {
            this.#render();
        }
    }

    /** The desktop whose windows are shown. */
    get desktop() {
        const selector = this.getAttribute('data-desktop');
        return selector ? document.querySelector(selector) : document.querySelector('m-desktop');
    }

    #onChange = (event) => {
        if (event.target === this.desktop) {
            this.#render();
        }
    };

    // the button that arranges the windows, and its menu
    #buildArrangeMenu() {
        const container = element('div', 'm-taskbar-arrange');
        const button = element('button', 'm-taskbar-arrange-button', { type: 'button', 'aria-haspopup': 'menu', 'aria-expanded': 'false' });
        button.append(icon(ICONS.arrange));
        const menu = element('div', 'm-taskbar-arrange-menu', { role: 'menu', hidden: '' });
        const items = ARRANGEMENTS.map((arrangement) => {
            const item = element('button', 'm-taskbar-arrange-item', { type: 'button', role: 'menuitem', 'data-arrange': arrangement.name });
            item.append(icon(ICONS[arrangement.name]), element('span'));
            item.addEventListener('click', () => {
                this.#closeArrangeMenu({ focusButton: true });
                this.desktop?.arrange(arrangement.name);
            });
            return item;
        });
        menu.append(...items);
        container.append(button, menu);
        button.addEventListener('click', () => (menu.hidden ? this.#openArrangeMenu() : this.#closeArrangeMenu()));
        container.addEventListener('keydown', this.#onArrangeKey);
        container.addEventListener('focusout', (event) => {
            if (!container.contains(event.relatedTarget)) {
                this.#closeArrangeMenu();
            }
        });
        return { container, button, menu, items };
    }

    #openArrangeMenu() {
        const { button, menu, items } = this.#arrange;
        // open upwards from a taskbar at the bottom of the screen, downwards from one at the top
        menu.classList.toggle('m-taskbar-arrange-menu-down', this.getBoundingClientRect().top < window.innerHeight / 2);
        menu.hidden = false;
        button.setAttribute('aria-expanded', 'true');
        document.addEventListener('pointerdown', this.#onOutside);
        items[0].focus();
    }

    #closeArrangeMenu({ focusButton = false } = {}) {
        if (!this.#arrange || this.#arrange.menu.hidden) {
            return;
        }
        this.#arrange.menu.hidden = true;
        this.#arrange.button.setAttribute('aria-expanded', 'false');
        document.removeEventListener('pointerdown', this.#onOutside);
        if (focusButton) {
            this.#arrange.button.focus();
        }
    }

    #onOutside = (event) => {
        if (!this.#arrange.container.contains(event.target)) {
            this.#closeArrangeMenu();
        }
    };

    // Escape closes the menu; the arrow keys, Home, and End move between its items
    #onArrangeKey = (event) => {
        const { menu, items } = this.#arrange;
        if (menu.hidden) {
            return;
        }
        const index = items.indexOf(document.activeElement);
        const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: items.length - 1 }[event.key];
        if (event.key === 'Escape') {
            event.preventDefault();
            this.#closeArrangeMenu({ focusButton: true });
        } else if (next !== undefined) {
            event.preventDefault();
            items[(next + items.length) % items.length].focus();
        }
    };

    #render = () => {
        this.#list.setAttribute('aria-label', label('taskbarWindows'));
        const { container, button, items } = this.#arrange;
        container.hidden = this.getAttribute('data-arrange') === 'false';
        button.setAttribute('aria-label', label('arrangeWindows'));
        button.title = label('arrangeWindows');
        items.forEach((item, index) => {
            item.querySelector('span').textContent = label(ARRANGEMENTS[index].label);
        });
        const windows = this.desktop?.windows || [];
        const buttons = windows.map((win) => {
            let button = this.#buttons.get(win);
            if (!button) {
                button = element('button', 'm-taskbar-window', { type: 'button' });
                button.append(element('img', '', { alt: '' }), element('span'));
                button.addEventListener('click', () => {
                    if (win.active && win.state !== 'minimized') {
                        win.minimize();
                    } else {
                        win.activate();
                    }
                });
                this.#buttons.set(win, button);
            }
            const icon = button.querySelector('img');
            const src = win.getAttribute('data-icon');
            icon.hidden = !src;
            if (src) {
                icon.src = src;
            } else {
                icon.removeAttribute('src');
            }
            button.querySelector('span').textContent = win.title;
            button.title = win.title;
            button.setAttribute('aria-pressed', String(win.active && win.state !== 'minimized'));
            button.classList.toggle('m-taskbar-minimized', win.state === 'minimized');
            return button;
        });
        const current = [...this.#list.children];
        if (current.length !== buttons.length || buttons.some((button, i) => current[i] !== button)) {
            this.#list.replaceChildren(...buttons);
        }
    };
}

if (!customElements.get('m-desktop')) {
    customElements.define('m-desktop', MoonsaultDesktop);
    customElements.define('m-window', MoonsaultWindow);
    customElements.define('m-taskbar', MoonsaultTaskbar);
}

export { MoonsaultDesktop, MoonsaultWindow, MoonsaultTaskbar };
