// Where windows go (src/lib/window-layout.js): the geometry rules the window
// manager relies on, which are easy to break and hard to notice by eye.
import assert from 'node:assert/strict';
import { test } from 'node:test';

const {
    MIN_SIZE, KEEP_VISIBLE, clampGeometry, cascadePosition, cascadeLayout, tileHorizontalLayout, tileVerticalLayout, gridLayout, snapZone, snapGeometry, unsnapGeometry,
} = await import('../../src/lib/window-layout.js');

const desktop = { width: 1000, height: 600 };

test('windows stay usable: a size between the smallest size and the desktop, and reachable', () => {
    assert.deepEqual(clampGeometry({ x: 10, y: 20, width: 300, height: 200 }, desktop), { x: 10, y: 20, width: 300, height: 200 });
    assert.deepEqual(clampGeometry({ x: 0, y: 0, width: 5, height: 5 }, desktop), { x: 0, y: 0, ...MIN_SIZE });
    assert.deepEqual(clampGeometry({ x: 0, y: 0, width: 5000, height: 5000 }, desktop), { x: 0, y: 0, width: 1000, height: 600 });
    // the title bar never goes above the desktop, and part of the window stays on it
    const far = clampGeometry({ x: -5000, y: -50, width: 300, height: 200 }, desktop);
    assert.equal(far.y, 0);
    assert.equal(far.x + far.width, KEEP_VISIBLE);
    const away = clampGeometry({ x: 5000, y: 5000, width: 300, height: 200 }, desktop);
    assert.equal(away.x, desktop.width - KEEP_VISIBLE);
    assert.equal(away.y, desktop.height - KEEP_VISIBLE);
    // a desktop smaller than the smallest window
    assert.deepEqual(clampGeometry({ x: 0, y: 0, width: 400, height: 300 }, { width: 150, height: 100 }), { x: 0, y: 0, width: 150, height: 100 });
    // attribute values are strings, and missing ones get defaults
    assert.deepEqual(clampGeometry({ x: '12', y: '34', width: '300', height: '200' }, desktop), { x: 12, y: 34, width: 300, height: 200 });
    assert.equal(Number.isFinite(clampGeometry({}, desktop).x), true);
});

test('new windows cascade, and start again at the top left before leaving the desktop', () => {
    const size = { width: 400, height: 300 };
    const positions = Array.from({ length: 30 }, (_, index) => cascadePosition(index, desktop, size));
    assert.deepEqual(positions[0], { x: 0, y: 0, width: 400, height: 300 });
    assert.ok(positions[1].x > 0 && positions[1].y > 0);
    for (const position of positions) {
        assert.ok(position.x + position.width <= desktop.width && position.y + position.height <= desktop.height, JSON.stringify(position));
    }
    assert.ok(positions.slice(1).some((position) => position.x === 0), 'starts again');
    assert.equal(cascadeLayout(3, desktop).length, 3);
});

test('tiled and grid windows fill the desktop exactly, without overlapping', () => {
    const layouts = { tileHorizontalLayout, tileVerticalLayout, gridLayout };
    for (const [name, layoutFor] of Object.entries(layouts)) {
        assert.deepEqual(layoutFor(0, desktop), [], name);
        for (let count = 1; count <= 10; count += 1) {
            const layout = layoutFor(count, { width: 1001, height: 599 });
            assert.equal(layout.length, count);
            const area = layout.reduce((sum, { width, height }) => sum + width * height, 0);
            assert.equal(area, 1001 * 599, `${name}: ${count} windows cover the desktop`);
            for (const [i, a] of layout.entries()) {
                for (const b of layout.slice(i + 1)) {
                    const overlaps = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
                    assert.equal(overlaps, false, `${name}, ${count} windows: ${JSON.stringify(a)} and ${JSON.stringify(b)} overlap`);
                }
            }
        }
    }
    // horizontal: full-width rows, top to bottom; vertical: full-height columns, left to right
    assert.deepEqual(tileHorizontalLayout(3, { width: 900, height: 600 }).map(({ x, y, width, height }) => [x, y, width, height]),
        [[0, 0, 900, 200], [0, 200, 900, 200], [0, 400, 900, 200]]);
    assert.deepEqual(tileVerticalLayout(3, { width: 900, height: 600 }).map(({ x, y, width, height }) => [x, y, width, height]),
        [[0, 0, 300, 600], [300, 0, 300, 600], [600, 0, 300, 600]]);
    // grid: rows and columns together
    assert.deepEqual(gridLayout(4, { width: 800, height: 600 }).map(({ x, y }) => [x, y]), [[0, 0], [400, 0], [0, 300], [400, 300]]);
    assert.deepEqual(gridLayout(3, { width: 800, height: 600 }).map(({ width }) => width), [400, 400, 800]);
});

test('dragging to an edge snaps: left and right halves, top maximizes', () => {
    assert.equal(snapZone(500, 300, desktop), null);
    assert.equal(snapZone(0, 300, desktop), 'left');
    assert.equal(snapZone(999, 300, desktop), 'right');
    assert.equal(snapZone(500, 0, desktop), 'top');
    assert.deepEqual(snapGeometry('left', desktop), { x: 0, y: 0, width: 500, height: 600 });
    assert.deepEqual(snapGeometry('right', { width: 1001, height: 600 }), { x: 501, y: 0, width: 500, height: 600 });
    assert.deepEqual(snapGeometry('top', desktop), { x: 0, y: 0, width: 1000, height: 600 });
    // with the arrangements' gap around and between the halves; maximizing still fills the desktop
    assert.deepEqual(snapGeometry('left', desktop, { gap: 8 }), { x: 8, y: 8, width: 488, height: 584 });
    assert.deepEqual(snapGeometry('right', desktop, { gap: 8 }), { x: 504, y: 8, width: 488, height: 584 });
    assert.deepEqual(snapGeometry('top', desktop, { gap: 8 }), { x: 0, y: 0, width: 1000, height: 600 });
});

test('dragged out of a snap or an arrangement, a window gets its size back under the pointer', () => {
    const snapped = { x: 0, y: 0, width: 500, height: 600 };
    // taken hold of a fifth of the way across: still a fifth of the way across
    assert.deepEqual(unsnapGeometry(snapped, { width: 300, height: 200 }, 100), { x: 40, y: 0, width: 300, height: 200 });
    // a pointer outside the window counts as its nearest edge
    assert.deepEqual(unsnapGeometry(snapped, { width: 300, height: 200 }, 900), { x: 600, y: 0, width: 300, height: 200 });
});

test('arranging with a gap leaves that space around and between the windows', () => {
    const bounds = { width: 1001, height: 599 };
    const gap = 8;
    for (const layoutFor of [tileHorizontalLayout, tileVerticalLayout, gridLayout]) {
        for (let count = 1; count <= 10; count += 1) {
            const layout = layoutFor(count, bounds, { gap });
            const name = `${layoutFor.name}, ${count} windows`;
            for (const { x, y, width, height } of layout) {
                assert.ok(x >= gap && y >= gap && x + width <= bounds.width - gap && y + height <= bounds.height - gap, `${name}: inside the margin`);
            }
            for (const [i, a] of layout.entries()) {
                for (const b of layout.slice(i + 1)) {
                    const apart = a.x + a.width + gap <= b.x || b.x + b.width + gap <= a.x
                        || a.y + a.height + gap <= b.y || b.y + b.height + gap <= a.y;
                    assert.ok(apart, `${name}: ${JSON.stringify(a)} and ${JSON.stringify(b)} are at least ${gap}px apart`);
                }
            }
            // the outer margin is exactly the gap: the windows reach it on every side
            assert.equal(Math.min(...layout.map((w) => w.x)), gap, name);
            assert.equal(Math.max(...layout.map((w) => w.y + w.height)), bounds.height - gap, name);
        }
    }
    assert.deepEqual(tileVerticalLayout(2, { width: 900, height: 600 }, { gap: 10 }).map(({ x, y, width, height }) => [x, y, width, height]),
        [[10, 10, 435, 580], [455, 10, 435, 580]]);
    // cascade starts in from the corner
    assert.deepEqual(cascadeLayout(2, { width: 900, height: 600 }, { gap: 10 }).map(({ x, y }) => [x, y]), [[10, 10], [42, 42]]);
    // a desktop too small for the gap gets a smaller one, not windows of no size
    for (const { width, height } of tileVerticalLayout(3, { width: 10, height: 10 }, { gap: 8 })) {
        assert.ok(width >= 1 && height >= 1);
    }
});
