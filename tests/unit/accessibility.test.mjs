// The accessibility test's colour maths: a mistake here would pass text that
// can't be read, or report text that can, without looking wrong anywhere.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contrastRatio, paint } from '../../create/create/accessibility.js';

const color = (r, g, b, a = 1) => ({ r, g, b, a });
const [black, white] = [color(0, 0, 0), color(255, 255, 255)];

test('contrast is measured as WCAG does', () => {
    assert.equal(contrastRatio(black, white), 21);
    assert.equal(contrastRatio(white, white), 1);
    // the well-known greys on either side of 4.5:1
    assert.ok(contrastRatio(color(0x76, 0x76, 0x76), white) >= 4.5);
    assert.ok(contrastRatio(color(0x77, 0x77, 0x77), white) < 4.5);
});

test('see-through layers, fading, and gradients are what\'s seen', () => {
    const layer = (colors, opacity = 1) => ({ colors, opacity });
    // half-black over white, with see-through text on it
    const [glass] = paint([layer([color(0, 0, 0, 0.5)])], color(255, 255, 255, 0.5), white);
    assert.equal(glass.back.r, 127.5);
    assert.equal(glass.text.r, 191.25);
    // opacity fades the text and its background together, towards what's behind the element
    const [faded] = paint([layer([white]), layer([black], 0.5)], white, white);
    assert.deepEqual([faded.back.r, faded.text.r], [127.5, 255]);
    // each colour of a gradient can be the one behind the text
    assert.deepEqual(paint([layer([white, black])], black, white).map(({ back }) => back.r), [255, 0]);
});
