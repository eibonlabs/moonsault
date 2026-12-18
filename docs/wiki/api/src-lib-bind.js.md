# src/lib/bind.js

[API reference](Home.md) › Framework

Data binding: `bind(object, key, initialValue, ...targets)` shows a value
in elements or passes it to callbacks whenever it changes. Form fields
(inputs, selects, text areas, checkboxes, radio buttons) are kept in step
both ways, so typing in one changes the object too. Callbacks get
`(value, object)`.

## Exports

### `bind(context, propName, initialValue, targets)`

Binds a property on an object to elements and/or callbacks.
Whenever the property is set, every target is updated:

- a callback is called with the new value (and the object),
- a checkbox is checked or unchecked,
- a radio button is checked when its `value` is the property's value (pass
  every radio button of the group),
- another form field (`<input>`, `<select>`, `<textarea>`) gets the value,
- any other element gets the value as its text.

Form fields also work the other way: when the user changes the field, the
property is updated (and so are the other targets).

| Parameter | Type | Description |
| --- | --- | --- |
| `context` | `object` | The object that holds the data model. |
| `propName` | `string` | Name of the property to bind. |
| `initialValue` | `*` | Initial value to set on the model. |
| `targets` | `...(HTMLElement\|Function\|Array)` | One or more elements or callbacks (or an array of them). |

**Returns** `function(): void`: A function that detaches the binding's form-field listeners and releases its targets.

**Throws** `TypeError`: If context isn't an object, or propName isn't a non-empty string.

**Throws** `Error`: If there are no targets, or one of them is null, undefined, or primitive.

<sub>`src/lib/bind.js:108`</sub>

## Inside the module

### `isFormField(target)`

Whether a target is a form field, whose value `bind()` keeps in step both ways.

| Parameter | Type | Description |
| --- | --- | --- |
| `target` | `*` | An element or a callback. |

**Returns** `boolean`: True for <input>, <select> and <textarea> elements.

<sub>`src/lib/bind.js:16`</sub>

### `isCheckbox(target)`

Whether a target is a checkbox, which `bind()` keeps in step through
`checked` instead of `value`.

| Parameter | Type | Description |
| --- | --- | --- |
| `target` | `*` | An element or a callback. |

**Returns** `boolean`: True for checkboxes.

<sub>`src/lib/bind.js:28`</sub>

### `isRadio(target)`

Whether a target is a radio button. The radio buttons of a group are bound
together: the property holds the `value` of the chosen one.

| Parameter | Type | Description |
| --- | --- | --- |
| `target` | `*` | An element or a callback. |

**Returns** `boolean`: True for radio buttons.

<sub>`src/lib/bind.js:37`</sub>

### `show(target, value, context)`

Shows a value in a target.

| Parameter | Type | Description |
| --- | --- | --- |
| `target` | `*` | Element or callback. |
| `value` | `*` | The value. |
| `context` | `object` | The object the property belongs to. |

<sub>`src/lib/bind.js:46`</sub>

### `read(field, current, [hints])`

Reads the value a user entered in a form field. Numbers stay numbers when
the property holds (or started with) a number, and the radio buttons `true` and
`false` give a boolean when it holds (or started with) a boolean.

| Parameter | Type | Description |
| --- | --- | --- |
| `field` | `HTMLElement` | The form field. |
| `current` | `*` | The property's current value. |
| `hints` (optional) | `object` | Type hints from the initial value. |
| `hints.expectNumber` (optional) | `boolean` |  Default: `false`. |
| `hints.expectBoolean` (optional) | `boolean` |  Default: `false`. |

**Returns** `*`

<sub>`src/lib/bind.js:72`</sub>
