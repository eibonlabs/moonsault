# src/lib/localize.js

[API reference](Home.md) › Framework

Text in the app's language: `localize(element)` fills in the
elements with `data-localize="key"` from `localization.js`, for the
current language, and `resolveLanguage` finds the best language for a
language code (`en-US` uses `en` when there's no `en-US`). An element
whose key has no translation keeps its text; a missing language is
reported once in the console.

## Exports

### `resolveLanguage(language, localization)`

Finds the language in the localization data that best matches a language
code: an exact match first, then a match ignoring case, then the base
language. For example, `en-US` uses `en` when there is no `en-US`.

| Parameter | Type | Description |
| --- | --- | --- |
| `language` | `string` | Language code, e.g. `en-US`. |
| `localization` | `object` | Localization data, keyed by language. |

**Returns** `string\|null`: A key of `localization`, or null if none matches.

<sub>`src/lib/localize.js:34`</sub>

### `localize(element)`

Localizes text by evaluating `data-localize` attributes and retrieving
corresponding translations from `moonsault.localization` based on the
current `moonsault.language` (or the best match for it, found with
`resolveLanguage`, so `en-US` uses `en`). Elements whose key has no
translation keep their text.

| Parameter | Type | Description |
| --- | --- | --- |
| `element` | `HTMLElement` | The root element to search for localized strings. |

**Returns** `HTMLElement`: The same element, after replacing the text of it and of each descendant whose `data-localize` key has a translation (any child elements of those are replaced too).

**Throws** `TypeError`: If element isn't an HTMLElement.

<sub>`src/lib/localize.js:63`</sub>

## Inside the module

### `warned`

Warnings that have been shown, so each is only shown once.

<sub>`src/lib/localize.js:12`</sub>

### `warnOnce(message)`

Shows a warning in the console, unless the same warning was shown before.

| Parameter | Type | Description |
| --- | --- | --- |
| `message` | `string` | The warning. |

<sub>`src/lib/localize.js:18`</sub>
