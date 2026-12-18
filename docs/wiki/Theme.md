Every app on a moonsault site shares one theme: the colours, type, spacing, and shapes, and how buttons, form fields, links, tables, and dialogs look. Each theme has a light and a dark mode. The desktop, its windows, moonsault create, the welcome screen, the list of apps, this wiki, and the API explorer use it too, so everything on the site looks alike. The last four also share a bar across the top (`<m-site-bar>`), with links to each other and the theme switch.

moonsault comes with four themes, Default, Slate, Forest, and Night ops, and people choose one in the theme switch. To make your own, see [Making a Theme](Making-a-Theme.md).

Apps can still have styles of their own. The theme is what they get by default, and anything an app sets wins over it, whichever theme is chosen.

To see all of it at once, try the Theme Gallery example: run `node create install ThemeGallery`. It shows every colour with its current value, the type, every kind of button and form field, and common components, and changes with the theme and the mode.

## Where it is

| File | |
| --- | --- |
| `src/assets/css/theme.css` | The Default theme: every custom property (`--m-accent`, `--m-surface`, …), with values for light and dark mode. It also loads the other themes. |
| `src/assets/themes/` | The site's other themes, one CSS file each; `themes.js` lists them and names the site's default theme. See [Making a Theme](Making-a-Theme.md). |
| `src/assets/css/base.css` | How HTML elements look with them. |
| `src/assets/css/framework.css` | Loads the theme and `base.css`. Every app's `index.html` links it. |
| `src/lib/theme.js` | The choice of theme and mode, and the `<m-theme-switch>` element. Loaded by `moonsault.js`. |

`base.css` writes every rule inside `:where()`, which has no specificity, and the themes are in a [cascade layer](https://developer.mozilla.org/en-US/docs/Web/CSS/@layer), `moonsault-theme`. So a rule in an app's `app.css`, a component's `css.js`, or a third-party library's CSS always wins over both, without `!important` or longer selectors.

## Themes, and light and dark mode

Two choices decide how the site looks:

- **The theme:** Default, or one of the site's other themes.
- **The mode:** Light, Dark, or System. With System, the default, it follows the operating system's setting (`prefers-color-scheme`).

People choose both with `<m-theme-switch>`: a menu of the site's themes (hidden when there's only one), and three buttons for Light, Dark, and System.

```html
<m-theme-switch></m-theme-switch>
```

The starter app's header, the desktop's taskbar, and the site bar have one. The choices are for the whole site:

- They're remembered in the browser (`localStorage`, under `moonsault:theme` and `moonsault:mode`).
- Every app uses them.
- Every open window changes at once, including other tabs and the apps in a desktop's windows.

In a desktop's window, an app's own switch is hidden, since the taskbar's changes every window.

From code:

```js
moonsault.setTheme('forest');  // a name from moonsault.themes
moonsault.setMode('dark');     // 'light', 'dark', or 'system'
moonsault.theme;               // 'forest'
moonsault.themes;              // [{ name: 'default', label: 'Default' }, ...]
moonsault.mode;                // 'dark': the choice
moonsault.scheme;              // 'light' or 'dark': what's shown
document.addEventListener('moonsault:themechange', (event) => {
    event.detail;              // { theme, mode, scheme }, after either changes
});
```

On `<html>`, `data-theme="forest"` names the theme (none for Default), and `data-mode="light"` or `data-mode="dark"` the mode (none for System).

To translate the switch's labels, add `themeLabel`, `modeLabel`, `modeLight`, `modeDark`, and `modeSystem` to `localization.js`. Without them, they're in English. A theme's name is its `label` in `themes.js`, which can have one for each language.

## Using the theme in an app

Elements are already styled, so an app's CSS is mostly layout. For colours and sizes, use the theme's custom properties rather than values of your own; they're right in every theme and both modes:

```js
const css = `
c-order-summary {
    display: block;
    padding: var(--m-space-4);
    border: 1px solid var(--m-border);
    border-radius: var(--m-radius-lg);
    background: var(--m-surface);
}
c-order-summary .total {
    color: var(--m-text-muted);
}
`;
```

Buttons get a class for their role:

| Class | |
| --- | --- |
| (none) | An ordinary button. |
| `primary` | The main action. A form's `type="submit"` button is one already. |
| `danger` | Deletes something, or can't be undone. |
| `quiet` | No background, for toolbars and icon buttons. |

## Panels, alerts, and badges

A few patterns most apps need are classes in the theme too:

| Class | |
| --- | --- |
| `panel` | A raised area: a form, a table, a card. |
| `alert` | A message: a soft background, with a faint outline in the same colour. Add `info` (the default), `success`, `warning`, or `danger`. |
| `badge` | A small, rounded label. Add `accent`, `teal`, `violet`, `success`, `warning`, or `danger`; without one, it's grey. |

```html
<form class="panel">…</form>
<div class="alert danger" role="alert">The file couldn't be uploaded.</div>
<span class="badge success">Active</span>
```

Like the element styles, they're in `:where()`, so an app's own `.panel` or `.badge` rules win.

## Dialogs

To ask, confirm, or tell people something, use a `<dialog>` element, not the browser's `alert()`, `confirm()`, or `prompt()`. The theme styles `<dialog>` (its surface, border, corners, shadow, and the backdrop behind it) in every theme and mode, while the browser's dialogs ignore the theme and the app's language, stop the page, and can only say OK and Cancel, which don't answer a question like "Delete this item?". `node create check` warns about them (`native-dialog`).

Put the dialog in the component's `html.js`, with a `<form method="dialog">`. A button in that form closes the dialog, and its `value` becomes the dialog's `returnValue`. Name the buttons for what they do:

```html
<dialog class="confirm-delete" aria-labelledby="confirm-delete-title">
    <form method="dialog">
        <h2 id="confirm-delete-title" data-localize="confirmDelete">Delete this item?</h2>
        <p data-localize="confirmDeleteText">This can't be undone.</p>
        <div class="dialog-actions">
            <button value="cancel" data-localize="cancel" autofocus>Cancel</button>
            <button value="delete" class="danger" data-localize="deleteButton">Delete item</button>
        </div>
    </form>
</dialog>
```

```js
const dialog = this.querySelector('dialog.confirm-delete');
this.querySelector('.delete').addEventListener('click', () => {
    dialog.returnValue = ''; // Escape closes it without a value
    dialog.showModal();
});
dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'delete') {
        this.deleteItem();
    }
});
```

Lay out the buttons in the component's CSS (`display: flex; justify-content: flex-end; gap: var(--m-space-2);`). Put the safe choice first, with `autofocus` when the other one destroys something, and the main action last, with the role class that fits (`primary`, or `danger`). To ask for a value, use an ordinary `<form>` instead of `method="dialog"`, with a `type="button"` Cancel that calls `dialog.close()`, and close the dialog yourself once the answer is saved. In a `method="dialog"` form, an empty `required` field stops Cancel from closing the dialog, and Enter in a field presses the first button (the EquipmentCheckout example's dialogs show how). To tell people something they don't have to acknowledge, show it in the page instead, as an `alert` (above). Examples: the Inventory example's Item page, the Notes example's note editor, and the Theme Gallery's Components page.

## The custom properties

| Custom property | |
| --- | --- |
| `--m-bg` | The page's background. |
| `--m-surface`, `--m-surface-raised`, `--m-surface-sunken` | Panels and cards; menus and title bars; inputs and wells. |
| `--m-border`, `--m-border-strong` | Lines and outlines. |
| `--m-hover` | Background of a hovered row or item. |
| `--m-text`, `--m-text-muted`, `--m-text-faint` | Text, secondary text, hints. |
| `--m-accent`, `--m-accent-hover`, `--m-accent-soft`, `--m-on-accent` | The accent (links, the main button, selection); a pale fill of it; text on it. |
| `--m-teal`, `--m-violet` (and `-soft`) | Second colours, e.g. tags and charts. |
| `--m-danger`, `--m-danger-soft`, `--m-on-danger` | Errors, danger fills, and text on `--m-danger`. |
| `--m-success`, `--m-warning` (and `-soft`) | States: success and warnings. |
| `--m-focus`, `--m-selection` | The focus outline, selected text. |
| `--m-selected-background`, `--m-selected-shadow` | Something selected or current, like a list's selected row or the taskbar's active window: a soft fill of the accent (`background`), pressed into its background by a faint outline and an inner shadow (`box-shadow`). |
| `--m-gradient-bar`, `--m-gradient-raised`, `--m-gradient-accent`, `--m-gradient-accent-hover` | Header and toolbar backgrounds; raised buttons; the main button. |
| `--m-backdrop` | The background behind the desktop, the welcome screen, moonsault create, and the list of apps (an aurora in the Default theme). |
| `--m-shadow-sm`, `--m-shadow`, `--m-shadow-lg` | Cards; floating panels; menus and windows. |
| `--m-font`, `--m-font-mono` | Fonts: the system's own, so nothing is downloaded. |
| `--m-font-size-sm`, `--m-font-size`, `--m-font-size-lg`, `--m-font-size-xl`, `--m-font-size-2xl` | Text sizes. |
| `--m-line-height`, `--m-font-weight-strong` | Line height; the weight of headings and labels. |
| `--m-space-1` … `--m-space-6` | Spacing: 4, 8, 12, 16, 24, and 32 pixels. |
| `--m-radius-sm`, `--m-radius`, `--m-radius-lg` | Corners. |
| `--m-control-height` | The height of buttons and fields. |
| `--m-duration`, `--m-ease` | Transitions (0 when the system asks for reduced motion). |

## Changing the theme

**For one app:** set the custom properties in its `assets/css/app.css`. They apply in every theme and both modes:

```css
:root {
    --m-accent: #0a8f6a;
    --m-radius: 2px;
}
```

To change one mode only, use the same selectors as `theme.css`: one for when it's chosen, and one for the system's dark mode when nothing is chosen:

```css
:root[data-mode="dark"] {
    --m-bg: #000000;
}

@media (prefers-color-scheme: dark) {
    :root:not([data-mode="light"]) {
        --m-bg: #000000;
    }
}
```

**For one element:** write the rule in the app's CSS as usual. It wins over the theme's element styles:

```css
c-toolbar button {
    border-radius: 999px;
}
```

**For one theme only**, add the theme's name: `:root[data-theme="forest"] { --m-accent: #1b5e20; }`.

**For the whole site:** make a theme and set it as the site's default in `src/assets/themes/themes.js`; see [Making a Theme](Making-a-Theme.md). Change the Default theme, `src/assets/css/theme.css`, only to change moonsault itself: keep its two dark blocks the same (a unit test checks that they are), and check the other themes still read well with `node create check`.
