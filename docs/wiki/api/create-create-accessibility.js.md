# create/create/accessibility.js

[API reference](Home.md) › Create tool

Accessibility testing for moonsault create's Validation tab.
The checker (`check.js`) reads an app's files; this opens the app in a frame
and tests what people get: every page in routes.js, with the text, labels,
and colours it has once its code has run, in light and in dark mode. It runs
in the browser and needs no packages.

Each problem names the success criterion of the Web Content Accessibility
Guidelines (WCAG 2.2, levels A and AA) it's about. Errors are failures of
one; warnings are things that usually are, for a person to look at.

No automatic test finds everything. What opens later (dialogs, menus), the
order the keyboard goes in, whether the focus is visible, and whether a text
makes sense to someone who only hears it have to be tried by a person.

    const { testApp } = await import('/create/accessibility.js');
    const result = await testApp('/apps/Todo/');

## Exports

### `contrastRatio(first, second)`

The contrast ratio of two opaque colours (WCAG 2), from 1 to 21.

| Parameter | Type | Description |
| --- | --- | --- |
| `first` | `{r: number, g: number, b: number}` |  |
| `second` | `{r: number, g: number, b: number}` |  |

**Returns** `number`

<sub>`create/create/accessibility.js:120`</sub>

### `paint(layers, text, backdrop)`

What's seen of a text and of what's behind it, through every layer:
backgrounds that let some of the next one through, and elements with an
`opacity`, which fade what's in them as a whole.

| Parameter | Type | Description |
| --- | --- | --- |
| `layers` | `Array<{colors: object[], opacity: number}>` | From the outside in. A layer with more than one colour is a gradient: each could be the one behind the text. |
| `text` | `{r: number, g: number, b: number, a: number}` | The text's colour. |
| `backdrop` | `{r: number, g: number, b: number}` | The opaque colour behind the layers. |

**Returns** `Array<{text: object, back: object}>`: One for each combination of the layers' colours.

<sub>`create/create/accessibility.js:143`</sub>

### `testStructure(doc)`

Tests a page's structure: names, labels, roles, and what the keyboard gets to.

| Parameter | Type | Description |
| --- | --- | --- |
| `doc` | `Document` | The page, as it is now. |

**Returns** `AccessibilityProblem[]`: Without `pages`.

<sub>`create/create/accessibility.js:306`</sub>

### `testContrast(doc, mode)`

Tests whether a page's text is easy to read: 4.5:1 with what's behind it,
and 3:1 for large text.

| Parameter | Type | Description |
| --- | --- | --- |
| `doc` | `Document` | The page, as it is now. |
| `mode` | `string` | `light` or `dark`, for the messages. |

**Returns** `{problems: AccessibilityProblem[], unsure: string[]}`: `unsure` has where the text is that can't be measured, such as over an image, for a person to look at.

<sub>`create/create/accessibility.js:613`</sub>

### `testApp(appPath, [options])`

Tests every page of an app, in a frame that's taken away afterwards. The
app runs as it does for anyone who opens those pages, without parameters.

| Parameter | Type | Description |
| --- | --- | --- |
| `appPath` | `string` | The app's address, e.g. `/apps/Todo/`. |
| `options` (optional) | `object` |  |
| `options.onPage` (optional) | `function(string, number, number): void` | Called before each page: its route, its number (from 1), and how many there are. |
| `options.signal` (optional) | `AbortSignal` | Stops the test. |
| `options.siteOrigin` (optional) | `string` | Origin serving the app (PORT) when different from this page. |

**Returns** `Promise<{problems: AccessibilityProblem[], errors: number, warnings: number, pages: string[], untested: string[], unsure: string[]}>`: A problem found more than once (in a list, or a header on every page) is there once, with all of its `pages`. `untested` has the routes that didn't show their page, and `unsure` where the text is that has to be looked at.

**Throws** `Error`: If the app doesn't open, or the test is stopped.

<sub>`create/create/accessibility.js:775`</sub>

## Inside the module

### `RULES`

The rules: how serious each is, and the success criterion it's about.

<sub>`create/create/accessibility.js:35`</sub>

### `ROLES`

The roles of WAI-ARIA 1.2, without the abstract ones.

<sub>`create/create/accessibility.js:60`</sub>

### `ARIA_ATTRIBUTES`

The attributes of WAI-ARIA 1.2 and the drafts of 1.3, without `aria-`.

<sub>`create/create/accessibility.js:69`</sub>

### `CONTROL_ROLES`

Roles of controls that are named by their content, or `aria-label`.

<sub>`create/create/accessibility.js:76`</sub>

### `FIELD_ROLES`

Roles of fields, which need a label.

<sub>`create/create/accessibility.js:78`</sub>

### `roleSelector(roles)`

Makes a selector for elements with one of some roles.

| Parameter | Type | Description |
| --- | --- | --- |
| `roles` | `string[]` |  |

**Returns** `string`

<sub>`create/create/accessibility.js:86`</sub>

### `FOCUSABLE`

What the keyboard can get to.

<sub>`create/create/accessibility.js:90`</sub>

### `FRAME`

The size of the frame the app is tested in.

<sub>`create/create/accessibility.js:93`</sub>

### `PAGE_TIME`

How long to wait for each page (milliseconds).

<sub>`create/create/accessibility.js:95`</sub>

### `over(top, back, [opacity])`

Puts a colour over an opaque one.

| Parameter | Type | Description |
| --- | --- | --- |
| `top` | `{r: number, g: number, b: number, a: number}` |  |
| `back` | `{r: number, g: number, b: number}` |  |
| `opacity` (optional) | `number` | Of the top colour, besides its own. Default: `1`. |

**Returns** `{r: number, g: number, b: number, a: number}`: What's seen: opaque.

<sub>`create/create/accessibility.js:107`</sub>

### `colorCache`

Colours read before, by their CSS text.

<sub>`create/create/accessibility.js:152`</sub>

### `readColor(value)`

Reads a computed colour, in any of CSS's notations.

| Parameter | Type | Description |
| --- | --- | --- |
| `value` | `string` | e.g. `rgb(0, 0, 0)`, or `oklab(0.5 0 0 / 0.5)`. |

**Returns** `{r: number, g: number, b: number, a: number}`

<sub>`create/create/accessibility.js:161`</sub>

### `toHex(color)`

Writes an opaque colour the way people do in CSS.

| Parameter | Type | Description |
| --- | --- | --- |
| `color` | `{r: number, g: number, b: number}` |  |

**Returns** `string`: e.g. `#1a2b3c`.

<sub>`create/create/accessibility.js:186`</sub>

### `styleOf(element, [pseudo])`

An element's computed style.

| Parameter | Type | Description |
| --- | --- | --- |
| `element` | `Element` |  |
| `pseudo` (optional) | `string` | e.g. `::before`. |

**Returns** `CSSStyleDeclaration`

<sub>`create/create/accessibility.js:197`</sub>

### `isRendered(element)`

True if an element is on the page for someone looking at it (it can still
be scrolled away, or moved out of sight on purpose).

| Parameter | Type | Description |
| --- | --- | --- |
| `element` | `Element` |  |

**Returns** `boolean`

<sub>`create/create/accessibility.js:206`</sub>

### `isExposed(element)`

True if assistive technology, like a screen reader, gets an element.

| Parameter | Type | Description |
| --- | --- | --- |
| `element` | `Element` |  |

**Returns** `boolean`

<sub>`create/create/accessibility.js:220`</sub>

### `contentName(element)`

The text of an element and what's in it, as a screen reader would say it.

| Parameter | Type | Description |
| --- | --- | --- |
| `element` | `Element` |  |

**Returns** `string`

<sub>`create/create/accessibility.js:228`</sub>

### `accessibleName(element, [options])`

An element's name for assistive technology (a short version of the W3C's
"Accessible Name and Description Computation").

| Parameter | Type | Description |
| --- | --- | --- |
| `element` | `Element` |  |
| `options` (optional) | `object` |  |
| `options.fromContent` (optional) | `boolean` | The text in it is its name, as for a button. Default: `false`. |

**Returns** `string`: '' when it has none.

<sub>`create/create/accessibility.js:253`</sub>

### `describe(element)`

Says where an element is: the component or page it's in, and which element.

| Parameter | Type | Description |
| --- | --- | --- |
| `element` | `Element` |  |

**Returns** `string`: e.g. `c-header a.logo`.

<sub>`create/create/accessibility.js:278`</sub>

### `openingTag(element)`

An element's opening tag, to find it in the code.

| Parameter | Type | Description |
| --- | --- | --- |
| `element` | `Element` |  |

**Returns** `string`: Shortened when it's long.

<sub>`create/create/accessibility.js:293`</sub>

### `splitLayers(value)`

Splits a computed `background-image` into its layers.

| Parameter | Type | Description |
| --- | --- | --- |
| `value` | `string` | e.g. `linear-gradient(rgb(0, 0, 0), rgb(1, 1, 1)), url("a.png")`. |

**Returns** `string[]`: The top one first.

<sub>`create/create/accessibility.js:443`</sub>

### `blend(top, under)`

Puts a colour over one that may let some of what's behind it through.

| Parameter | Type | Description |
| --- | --- | --- |
| `top` | `{r: number, g: number, b: number, a: number}` |  |
| `under` | `{r: number, g: number, b: number, a: number}` |  |

**Returns** `{r: number, g: number, b: number, a: number}`

<sub>`create/create/accessibility.js:464`</sub>

### `backgroundColors(element, style)`

The colours an element puts behind what's in it.

| Parameter | Type | Description |
| --- | --- | --- |
| `element` | `Element` |  |
| `style` | `CSSStyleDeclaration` | The element's. |

**Returns** `object[]\|null`: One, or those a gradient can have; null when it's an image, or can't be told.

<sub>`create/create/accessibility.js:477`</sub>

### `behind(element, canvasColor)`

Works out what's behind an element's text.

| Parameter | Type | Description |
| --- | --- | --- |
| `element` | `Element` |  |
| `canvasColor` | `{r: number, g: number, b: number}` | The browser's own background. |

**Returns** `{layers: object[], backdrop: object}\|null`: For paint(); null when it can't be told: an image, a filter, or an element that's placed over others.

<sub>`create/create/accessibility.js:505`</sub>

### `hasNeighbourBehind(element, rect)`

True if something that isn't around the text is drawn right behind it,
such as a picture placed under it.

| Parameter | Type | Description |
| --- | --- | --- |
| `element` | `Element` | The text's element. |
| `rect` | `DOMRect` | Where the text is. |

**Returns** `boolean`: False as well when it's outside the part of the page that's shown.

<sub>`create/create/accessibility.js:541`</sub>

### `findText(doc)`

Finds the text on a page: each element with text of its own, and fields
with what's typed in them, or their placeholder.

| Parameter | Type | Description |
| --- | --- | --- |
| `doc` | `Document` |  |

**Returns** `Array<{element: Element, text: string, rect: DOMRect, color: object}>`

<sub>`create/create/accessibility.js:564`</sub>

### `testPage(win)`

Tests the page that's shown, in light and in dark mode. The mode is only
changed in the frame, not for the site.

| Parameter | Type | Description |
| --- | --- | --- |
| `win` | `Window` | The frame's window. |

**Returns** `{problems: AccessibilityProblem[], unsure: string[]}`

<sub>`create/create/accessibility.js:670`</sub>

### `testAppRemote(siteOrigin, appPath, [options])`

Runs `testApp` inside the site origin's read-only inspector frame so the app
never executes on `CREATE_PORT`.

| Parameter | Type | Description |
| --- | --- | --- |
| `siteOrigin` | `string` | Origin serving the app (PORT). |
| `appPath` | `string` | App path on `siteOrigin`, e.g. `/apps/Todo/`. |
| `options` (optional) | `object` |  |
| `options.onPage` (optional) | `function(string, number, number): void` |  |
| `options.signal` (optional) | `AbortSignal` |  |

**Returns** `Promise<{problems: AccessibilityProblem[], errors: number, warnings: number, pages: string[], untested: string[], unsure: string[]}>`

<sub>`create/create/accessibility.js:709`</sub>

## Types

### `AccessibilityProblem` (`object`)

| Property | Type | Description |
| --- | --- | --- |
| `severity` | `string` | `error` or `warning`. |
| `rule` | `string` | The rule's name, e.g. `field-label`. |
| `wcag` | `string` | The success criterion, e.g. `1.4.3 Contrast (Minimum)`. |
| `where` | `string` | The component or page, and the element in it, e.g. `c-header a.logo`. |
| `html` | `string` | The element's opening tag ('' for the page itself). |
| `message` | `string` | What's wrong, and how to fix it. |
| `pages` | `string[]` | The routes it was found on (from testApp). |

<sub>`create/create/accessibility.js:23`</sub>
