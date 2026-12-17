/**
 * @module Window-layout
 * @description Where windows go: keeping them on the desktop, snapping them
 * to its edges, and arranging them. Pure functions (no DOM), used by
 * windows.js. Geometry is `{ x, y, width, height }` in pixels, relative to
 * the desktop's top-left corner.
 */

/** Smallest size of a window. */
const MIN_SIZE = Object.freeze({ width: 200, height: 120 });

/** Size of a new window when none is given. */
const DEFAULT_SIZE = Object.freeze({ width: 480, height: 320 });

/** How much of a window's title bar must stay on the desktop, so it can be dragged back. */
const KEEP_VISIBLE = 80;

/** How close to an edge of the desktop (px) a window must be dragged to snap. */
const SNAP_DISTANCE = 8;

/** How far each new window is moved from the one before. */
const CASCADE_STEP = 32;

/**
 * Reads a number, e.g. from a data- attribute.
 *
 * @param {*} value - The value, e.g. `"120"` or `120`.
 * @param {number} fallback - Given when the value isn't a number.
 * @returns {number} The number, or the fallback.
 */
const toNumber = (value, fallback) => {
    const number = Number.parseFloat(value);
    return Number.isFinite(number) ? number : fallback;
};

/**
 * Keeps a window a usable size and on the desktop: at least MIN_SIZE (or the
 * desktop, if that's smaller), no bigger than the desktop, its title bar
 * below the top edge, and at least KEEP_VISIBLE pixels of it inside.
 *
 * @param {{x: number, y: number, width: number, height: number}} geometry
 * @param {{width: number, height: number}} bounds - The desktop's size.
 * @param {{width: number, height: number}} [min] - The window's smallest size.
 * @returns {{x: number, y: number, width: number, height: number}}
 */
const clampGeometry = (geometry, bounds, min = MIN_SIZE) => {
    const minWidth = Math.min(min.width, bounds.width);
    const minHeight = Math.min(min.height, bounds.height);
    const width = Math.round(Math.min(Math.max(toNumber(geometry.width, DEFAULT_SIZE.width), minWidth), bounds.width));
    const height = Math.round(Math.min(Math.max(toNumber(geometry.height, DEFAULT_SIZE.height), minHeight), bounds.height));
    const keep = Math.min(KEEP_VISIBLE, width);
    const x = Math.round(Math.min(Math.max(toNumber(geometry.x, 0), keep - width), bounds.width - keep));
    const y = Math.round(Math.min(Math.max(toNumber(geometry.y, 0), 0), Math.max(bounds.height - Math.min(KEEP_VISIBLE, height), 0)));
    return { x, y, width, height };
};

/**
 * Where a new window goes: each one a little below and to the right of the
 * one before, starting again at the top left when they'd go off the desktop.
 *
 * @param {number} index - How many windows are already open.
 * @param {{width: number, height: number}} bounds - The desktop's size.
 * @param {{width: number, height: number}} [size] - The new window's size.
 * @returns {{x: number, y: number, width: number, height: number}}
 */
const cascadePosition = (index, bounds, size = DEFAULT_SIZE) => {
    const width = Math.min(size.width, bounds.width);
    const height = Math.min(size.height, bounds.height);
    const stepsAcross = Math.max(Math.floor((bounds.width - width) / CASCADE_STEP), 0);
    const stepsDown = Math.max(Math.floor((bounds.height - height) / CASCADE_STEP), 0);
    const steps = Math.max(Math.min(stepsAcross, stepsDown) + 1, 1);
    const step = index % steps;
    return { x: step * CASCADE_STEP, y: step * CASCADE_STEP, width, height };
};

/**
 * The space to leave around arranged windows: `gap`, made smaller if the
 * desktop is too small for it (each window keeps at least a pixel per part).
 *
 * @param {number} gap
 * @param {number} length - The desktop's width or height.
 * @param {number} count - How many windows share that length.
 * @returns {number}
 */
const fitGap = (gap, length, count) => Math.max(0, Math.min(Math.floor(toNumber(gap, 0)), Math.floor((length - count) / (count + 1))));

/**
 * Arranges windows one behind another, each a little below and to the right,
 * starting `gap` pixels in from the desktop's top left corner.
 *
 * @param {number} count - How many windows.
 * @param {{width: number, height: number}} bounds - The desktop's size.
 * @param {object} [options]
 * @param {number} [options.gap=0] - Space around the windows, in pixels.
 * @returns {Array.<{x: number, y: number, width: number, height: number}>}
 */
const cascadeLayout = (count, bounds, { gap = 0 } = {}) => {
    const space = Math.min(fitGap(gap, bounds.width, 1), fitGap(gap, bounds.height, 1));
    const inner = { width: bounds.width - space * 2, height: bounds.height - space * 2 };
    const size = {
        width: Math.max(Math.round(inner.width * 0.6), Math.min(MIN_SIZE.width, inner.width)),
        height: Math.max(Math.round(inner.height * 0.6), Math.min(MIN_SIZE.height, inner.height)),
    };
    return Array.from({ length: count }, (_, index) => {
        const position = cascadePosition(index, inner, size);
        return { ...position, x: position.x + space, y: position.y + space };
    });
};

/**
 * Splits a length into `count` whole-pixel parts, with `gap` pixels before,
 * between, and after them; parts and gaps add up to the length exactly.
 *
 * @param {number} length
 * @param {number} count
 * @param {number} [gap=0]
 * @returns {Array.<{start: number, size: number}>}
 */
const split = (length, count, gap = 0) => {
    const space = fitGap(gap, length, count);
    const inner = length - space * (count + 1);
    return Array.from({ length: count }, (_, index) => {
        const start = Math.round((index * inner) / count);
        return { start: start + space * (index + 1), size: Math.round(((index + 1) * inner) / count) - start };
    });
};

/**
 * Tile Horizontal: windows stacked from top to bottom, each the full width
 * of the desktop (one row each).
 *
 * @param {number} count - How many windows.
 * @param {{width: number, height: number}} bounds - The desktop's size.
 * @param {object} [options]
 * @param {number} [options.gap=0] - Space between the windows and around them, in pixels.
 * @returns {Array.<{x: number, y: number, width: number, height: number}>}
 */
const tileHorizontalLayout = (count, bounds, { gap = 0 } = {}) => {
    const [across] = split(bounds.width, 1, gap);
    return split(bounds.height, Math.max(count, 0), gap)
        .map(({ start, size }) => ({ x: across.start, y: start, width: across.size, height: size }));
};

/**
 * Tile Vertical: windows side by side from left to right, each the full
 * height of the desktop (one column each).
 *
 * @param {number} count - How many windows.
 * @param {{width: number, height: number}} bounds - The desktop's size.
 * @param {object} [options]
 * @param {number} [options.gap=0] - Space between the windows and around them, in pixels.
 * @returns {Array.<{x: number, y: number, width: number, height: number}>}
 */
const tileVerticalLayout = (count, bounds, { gap = 0 } = {}) => {
    const [down] = split(bounds.height, 1, gap);
    return split(bounds.width, Math.max(count, 0), gap)
        .map(({ start, size }) => ({ x: start, y: down.start, width: size, height: down.size }));
};

/**
 * Grid: windows in rows and columns that fill the desktop (as square as
 * possible). When the last row has fewer windows, they're wider.
 *
 * @param {number} count - How many windows.
 * @param {{width: number, height: number}} bounds - The desktop's size.
 * @param {object} [options]
 * @param {number} [options.gap=0] - Space between the windows and around them, in pixels.
 * @returns {Array.<{x: number, y: number, width: number, height: number}>}
 */
const gridLayout = (count, bounds, { gap = 0 } = {}) => {
    if (count <= 0) {
        return [];
    }
    const columns = Math.ceil(Math.sqrt(count));
    const rows = split(bounds.height, Math.ceil(count / columns), gap);
    return rows.flatMap((row, index) => {
        const inRow = index < rows.length - 1 ? columns : count - columns * (rows.length - 1);
        return split(bounds.width, inRow, gap).map((column) => ({ x: column.start, y: row.start, width: column.size, height: row.size }));
    });
};

/**
 * Which edge of the desktop the pointer is at, while dragging a window.
 *
 * @param {number} x - Pointer position, relative to the desktop.
 * @param {number} y - Pointer position, relative to the desktop.
 * @param {{width: number, height: number}} bounds - The desktop's size.
 * @returns {('left'|'right'|'top'|null)} left or right: half of the desktop; top: maximize.
 */
const snapZone = (x, y, bounds) => {
    if (y <= SNAP_DISTANCE) {
        return 'top';
    }
    if (x <= SNAP_DISTANCE) {
        return 'left';
    }
    if (x >= bounds.width - SNAP_DISTANCE) {
        return 'right';
    }
    return null;
};

/**
 * The geometry of a window snapped to an edge of the desktop. A window
 * snapped to the left or right gets that half of the desktop, with the same
 * space around it as the arrangements (Tile Vertical with two windows); the
 * top maximizes it, so it gets the whole desktop.
 *
 * @param {('left'|'right'|'top')} zone
 * @param {{width: number, height: number}} bounds - The desktop's size.
 * @param {object} [options]
 * @param {number} [options.gap=0] - Space around the snapped window, in pixels.
 * @returns {{x: number, y: number, width: number, height: number}}
 */
const snapGeometry = (zone, bounds, { gap = 0 } = {}) => {
    if (zone === 'left' || zone === 'right') {
        const [down] = split(bounds.height, 1, gap);
        const halves = split(bounds.width, 2, gap);
        const across = zone === 'left' ? halves[0] : halves[1];
        return { x: across.start, y: down.start, width: across.size, height: down.size };
    }
    return { x: 0, y: 0, width: bounds.width, height: bounds.height };
};

/**
 * Where a window goes when it's dragged out of an arrangement or a snap: it
 * gets back the size it had before (`saved`), and stays under the pointer at
 * the same place across its title bar (as a share of its width).
 *
 * @param {{x: number, y: number, width: number, height: number}} current - Where the window is now (arranged or snapped).
 * @param {{width: number, height: number}} saved - The size it had before.
 * @param {number} pointerX - Where the pointer took hold of it, relative to the desktop.
 * @returns {{x: number, y: number, width: number, height: number}}
 */
const unsnapGeometry = (current, saved, pointerX) => {
    const share = current.width > 0 ? Math.min(Math.max((pointerX - current.x) / current.width, 0), 1) : 0.5;
    return { x: Math.round(pointerX - share * saved.width), y: current.y, width: saved.width, height: saved.height };
};

export {
    MIN_SIZE,
    DEFAULT_SIZE,
    KEEP_VISIBLE,
    clampGeometry,
    cascadePosition,
    cascadeLayout,
    tileHorizontalLayout,
    tileVerticalLayout,
    gridLayout,
    snapZone,
    snapGeometry,
    unsnapGeometry,
};
