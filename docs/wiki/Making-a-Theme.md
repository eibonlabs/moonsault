A theme is a named look for the whole site: its colours, type, spacing, corners, shadows, and the backdrop behind the desktop. People choose one in the theme switch, next to Light, Dark, and System, and every app, the desktop and its windows, moonsault create, the list of apps, and this wiki change with it. Every theme has a light and a dark mode.

moonsault comes with four:

| Theme | |
| --- | --- |
| Default | The site's own look: blue, with soft gradients and an aurora behind the desktop. `src/assets/css/theme.css`. |
| Slate | Quiet and professional: neutral greys, a muted indigo accent, tighter corners, and flat surfaces. |
| Forest | Warm and natural: greens and earthy neutrals, rounder corners, roomier controls, and a leafy backdrop. |
| Night ops | For operations screens, dark first: amber and phosphor green on near-black, compact type and spacing, and a grid behind the desktop. |

The others are in `src/assets/themes/`. They're also examples to start from: each changes different things.

To see how [the theme](Theme.md) is used in apps, and how one app can change it for itself, see the Theme page. This page is about making a theme for the whole site.

## Where themes live

| File | |
| --- | --- |
| `src/assets/css/theme.css` | The Default theme. It sets every property, and the other themes change only some of them. |
| `src/assets/themes/themes.js` | The list of themes, in the order the switch shows them, with their labels, and `defaultTheme`: the theme used until someone chooses one. |
| `src/assets/themes/themes.css` | Imports each theme's file. |
| `src/assets/themes/NAME.css` | A theme: `slate.css`, `forest.css`, `night-ops.css`. |

`theme.css` loads the themes into the same [cascade layer](https://developer.mozilla.org/en-US/docs/Web/CSS/@layer), `moonsault-theme`, so an app's own styles always win over any theme, without longer selectors.

## Making one

```
node create theme OceanBreeze
node create theme OceanBreeze --base slate
```

This creates `src/assets/themes/ocean-breeze.css` (starting from the Default theme, or from `--base` if given), adds `{ name: 'ocean-breeze', label: 'Ocean Breeze' }` to `themes.js`, and adds `@import 'ocean-breeze.css';` to `themes.css`. The theme is in the switch at once. It's also in the menu (`node create`) and in moonsault create (`/create`: open the **Themes** panel, and click **Create a New Theme** below the list, or click **Edit** / **Customize** beside any theme to open the live Theme Editor).

In the Theme Editor, you can switch between light and dark mode, tweak `--m-*` tokens with a live preview and contrast check, and save changes back to disk. Built-in themes (`default`, `slate`, `forest`, `night-ops`) are read-only so they cannot be overwritten—use **Save as New Theme** to save a modified copy under a new name.

The new file starts as a copy of the Default theme's colours, for light and dark mode, so it looks like Default until you change it:

1. **Change the colours** for light mode in the first block, and for dark mode in the second.
2. **Copy the second block into the third**, so the two dark blocks are the same (see below).
3. **Delete what you keep as it is.** The theme then follows Default for those properties.
4. **Change type, spacing, or corners** by copying them in from the comment at the top of the first block. They're the same in both modes, so they're set once.
5. **Check it** with `node create check`, and fix what it reports.
6. **Try it:** choose it in the switch, in both modes, in the Theme Gallery example (run `node create install ThemeGallery`), a desktop, and moonsault create.

To make it the site's default look, set `defaultTheme` in `themes.js` to its name. To give it a label in each language the site's apps use, write the label as an object: `label: { en: 'Ocean Breeze', es: 'Brisa marina' }`.

## What a theme looks like

```css
/* ---- light, and what's the same in both modes ---- */
:root[data-theme="ocean-breeze"] {
    --m-radius: 8px;

    color-scheme: light;
    --m-bg: #eef5f8;
    --m-accent: #0b6f8f;
}

/* ---- dark: chosen, or the system's when nothing is chosen (keep the two blocks the same) ---- */
:root[data-theme="ocean-breeze"][data-mode="dark"] {
    color-scheme: dark;
    --m-bg: #07141a;
    --m-accent: #4cc3e6;
}

@media (prefers-color-scheme: dark) {
    :root[data-theme="ocean-breeze"]:not([data-mode="light"]) {
        color-scheme: dark;
        --m-bg: #07141a;
        --m-accent: #4cc3e6;
    }
}
```

Dark mode is used when someone chooses Dark (`data-mode="dark"` on `<html>`), or chooses System and their computer is in dark mode. Plain CSS can't share one block between a selector and a media query, so dark mode is written twice, and the two must stay the same.

## The rules

`node create check` checks the site's themes along with the apps, and reports each of these:

- **Three blocks, with these selectors**, and nothing else. A theme never styles elements: no `button { }`, classes, `@font-face`, or `@import`.
- **Only the theme's properties:** the `--m-*` properties the Default theme defines, and `color-scheme`. A misspelt property is reported, since nothing would use it.
- **The two dark blocks are the same.**
- **A colour is set in both modes, or in neither.** Otherwise one mode would mix this theme's colours with Default's.
- **Type, spacing, corners, control height, and motion are set once,** in the first block.
- **Nothing from other servers.** A `url()` can only point to a file copied into `src/assets/themes/`. Fonts are the system's: `--m-font` is a list of fonts, and nothing is downloaded.
- **Text is easy to read** in both modes. Text needs a contrast of at least 4.5:1 with what's behind it (WCAG AA), also for hints and placeholders, and the focus outline 3:1. The check measures body text, muted text, and hints on the page, surfaces, and fields; links, the second colours, and status colours on the page and on surfaces, and on their own soft colour there, as in badges; and the main button's label on the middle of its gradient, filling in Default's values for anything the theme doesn't set.
- **The list, the imports, and the files agree.** Every theme in `themes.js` has a file and is imported, `default` is in the list, and `defaultTheme` names a theme in it.

The rules are in `create/create/api/services/check-themes.js`.

## Choosing the colours

- **Start from roles, not hues:** the page, then surfaces a little lighter (in dark mode, each a step lighter), and inputs a little darker. Then text, muted text, and hints. Then one accent.
- **Make the accent lighter in dark mode.** A dark accent disappears on dark surfaces. `--m-on-accent`, the main button's text, is white on a dark accent and near black on a light one.
- **Soft colours are translucent:** the colour with an alpha of about 0.1 in light mode and 0.15 in dark, so they tint whatever is behind them.
- **Teal and violet are names, not rules.** They're the second and third colours, for tags, charts, and symbols. A theme can use other hues, as long as they're distinct from the accent and readable.
- **Keep the status colours recognisable:** red for danger, green for success, amber for warnings. Amber is hard to read on white; darken it.
- **Gradients can be flat.** `--m-gradient-raised`, `--m-gradient-bar`, and `--m-gradient-accent` are gradients so a theme can be glossy or flat; Slate uses the same colour at both ends of each.
- **Keep the backdrop calm.** Windows and text sit on it. It's made of gradients: radial glows (Default, Forest) or a grid of `repeating-linear-gradient` lines (Night ops).
- **Compact or roomy themes change sizes together:** Night ops lowers the font sizes, spacing, and control height at once; Forest raises the corners and control height. Keep controls at least 28px tall.

Every property, what it styles, and what to watch for, is listed in `.claude/skills/moonsault-theme/reference/properties.md`, the guide AI assistants follow when they make a theme.

## Removing a theme

Delete its line in `themes.js`, its `@import` in `themes.css`, and its file. Anyone who had chosen it gets the site's default theme.
