---
name: moonsault-theme
description: Create or change a moonsault theme, a named look for the whole site (colours, type, spacing, corners, shadows, and the desktop's backdrop) with a light and a dark mode, chosen in the theme switch. Use when someone asks for a new theme, a colour scheme, a brand look, or a change to one of the site's themes (src/assets/themes/).
---

# Building moonsault themes

A **theme** is a named look for the whole site: every app, the desktop and its
windows, moonsault create, the wiki, and the list of apps. People choose one in
the theme switch (`<m-theme-switch>`, in app headers, the desktop's taskbar,
and the site bar), together with the **mode**: Light, Dark, or System. Every
theme has both a light and a dark mode.

A theme is one CSS file of custom properties. It changes how the site looks
only through the `--m-*` properties that `base.css`, windows, and apps already
use, so a good theme needs no other change anywhere.

## Which kind of change is it?

- **A new look people can choose** (or a brand look for the site): a new theme.
  Follow this skill.
- **A change to one of the site's themes** (`slate`, `forest`, `night-ops`, or
  one made here): edit its file in `src/assets/themes/`. Follow this skill.
- **The site's default look**: choose an existing theme as `defaultTheme` in
  `src/assets/themes/themes.js`, or make a theme and choose it. Leave the
  Default theme (`src/assets/css/theme.css`) alone unless the framework itself
  should change; that's the `moonsault-framework` skill.
- **One app's own look**, whatever theme is chosen: set the properties in that
  app's `assets/css/app.css`. That's the `moonsault-app` skill (`reference/api.md`,
  "The theme").
- **How one kind of element looks** (all buttons, all tables): not a theme. A
  theme never styles elements; ask whether the properties can do it (corners,
  control height, the accent gradients) before changing `base.css`.

## Workflow

1. **Look first.** Read `src/assets/css/theme.css` (the Default theme: every
   property, with comments) and one example theme in `src/assets/themes/`:
   `slate.css` (flat, quiet), `forest.css` (warm, rounded), `night-ops.css`
   (dark-first, compact). The list is `src/assets/themes/themes.js`.
2. **Create it with the create tool**, never by hand:
   `node create theme NAME [--base THEME]` (PascalCase: `OceanBreeze` makes the
   theme `ocean-breeze`, labelled "Ocean Breeze", starting from Default or
   `--base`). It writes `src/assets/themes/NAME.css` (here `ocean-breeze.css`),
   adds it to the list in `themes.js` and the imports in `themes.css`,
   so it's in the theme switch at once. You can also create and edit custom
   themes visually in moonsault create (`/create` → **Themes** → **Create a
   New Theme**, or **Edit** / **Customize** beside any theme); built-in themes
   cannot be overwritten there.
3. **Design the palette** before writing values: a background family (page,
   surfaces), a text family, one accent, two highlight colours (teal and
   violet roles), and the status colours, each for light and for dark mode.
   See "Designing the colours" below and [the properties](reference/properties.md).
4. **Edit the file.** Change what the theme changes; delete the properties it
   keeps from Default (the theme then follows Default for them). Properties
   that are the same in both modes (type, spacing, corners, motion) are in a
   comment at the top of the first block: copy in only those you change.
5. **Check it:** `node create check` (it checks the site's themes as well as the
   apps) and fix every error and warning. It reports wrong blocks or
   selectors, properties that aren't the theme's, colours set in one mode only,
   dark blocks that differ, files that come from other servers, and text with
   too little contrast, in both modes.
6. **Try it:** start the server (`npm run start`), choose the theme in the
   switch, and look at it in both modes in the Theme Gallery
   (`examples/ThemeGallery`, copied into `src/apps/`), which shows every
   property, button, form field, and component. Look at a desktop too (the
   backdrop, windows, and taskbar), and moonsault create (`/create`).
7. **Edit the label** in `themes.js` if needed: a string, or one per language,
   `{ name: 'ocean-breeze', label: { en: 'Ocean Breeze', es: 'Brisa marina' } }`.

## The shape of a theme

```css
/*
 * Ocean Breeze: what it's for and how it looks.
 */

/* ---- light, and what's the same in both modes ---- */
:root[data-theme="ocean-breeze"] {
    --m-radius: 8px;            /* the same in both modes: set once, here */

    color-scheme: light;
    --m-bg: #eef5f8;            /* every colour: here for light mode ... */
    --m-accent: #0b6f8f;
}

/* ---- dark: chosen, or the system's when nothing is chosen (keep the two blocks the same) ---- */
:root[data-theme="ocean-breeze"][data-mode="dark"] {
    color-scheme: dark;
    --m-bg: #07141a;            /* ... and here for dark mode */
    --m-accent: #4cc3e6;
}

@media (prefers-color-scheme: dark) {
    :root[data-theme="ocean-breeze"]:not([data-mode="light"]) {
        color-scheme: dark;     /* an exact copy of the block above */
        --m-bg: #07141a;
        --m-accent: #4cc3e6;
    }
}
```

## Rules (the checker enforces them)

- **Only the three blocks**, with exactly these selectors. Plain CSS can't share
  one block between a selector and a media query, so dark mode is written
  twice; **the two dark blocks must be identical**. Edit the first, then copy
  it over the second.
- **Only the theme's properties:** `--m-*` properties that the Default theme
  defines, and `color-scheme`. No element selectors, classes, `@font-face`,
  `@import`, or other at-rules: a theme never styles elements.
- **A colour is set in both modes, or in neither.** If light mode sets
  `--m-accent`, dark mode sets it too; otherwise dark mode would show
  Default's dark accent next to this theme's other colours.
- **Type, spacing, corners, control height, and motion are set once**, in the
  first block, never in the dark blocks.
- **Nothing from the internet:** `url()` only for files copied into
  `src/assets/themes/` (relative paths). Fonts are the system's: set
  `--m-font` to a font stack, never a downloaded font.
- **Readable text** in both modes (warnings, but fix them): at least 4.5:1 for
  text (`--m-text`, `--m-text-muted`, and `--m-text-faint` on the page,
  surfaces, and the sunken surface of fields; the accent, teal, violet, and the
  status colours on the page and on surfaces, also with their own `-soft`
  colour in between, as in a badge; and `--m-on-accent` on the middle of the
  accent gradients), 3:1 for the focus outline.
- **Don't leave the comment** the create tool writes at the top unchanged:
  describe what the theme is for and how it looks.
- Never change `base.css`, `src/lib/theme.js`, or other themes to make a theme
  work. If a theme seems to need it, the framework is missing a property:
  say so, and leave that to a framework change.

## Designing the colours

- **Start from roles, not hues.** Choose the page background, then three
  surfaces a little lighter (light mode: white or near it; dark mode: a step
  lighter each, `--m-surface` < `--m-surface-raised`), and `--m-surface-sunken`
  for inputs (a little darker than the page in light mode, darker than the
  surface in dark mode).
- **Text:** `--m-text` near black or near white; `--m-text-muted` clearly
  lighter; `--m-text-faint`, for hints and placeholders, lighter again but
  still 4.5:1, also on `--m-surface-sunken`.
- **One accent** for links, the main button, focus, and selection. In dark
  mode, use a lighter, more saturated version: dark accents disappear on dark
  surfaces. `--m-on-accent` is the text on the main button: white on a dark
  accent, near black on a light one (check it against the middle of
  `--m-gradient-accent` and `--m-gradient-accent-hover`).
- **`-soft` colours** are the same colour with low alpha (`rgba(r, g, b, 0.1)`
  in light mode, about `0.15` in dark), so they tint whatever is behind them.
  `--m-accent-soft` is also the selected row's fill.
- **`--m-teal` and `--m-violet`** are the second and third colours (tags,
  charts, symbols). They can be other hues that suit the theme, but keep them
  distinct from the accent and from each other, and readable as text.
- **Status colours** (`--m-danger`, `--m-success`, `--m-warning`) must still
  read as red, green, and amber: people rely on them.
- **Gradients:** `--m-gradient-raised` (buttons), `--m-gradient-bar` (headers,
  title bars), and `--m-gradient-accent` (the main button) are gradients so a
  theme can be glossy or flat; a flat theme uses the same colour at both stops.
- **`--m-backdrop`** is behind the desktop, the welcome screen, moonsault
  create, and the list of apps: layered gradients (radial glows, a grid with
  `repeating-linear-gradient`), never a photo from the internet. Keep it calm;
  windows and text sit on it.
- **Shadows:** soft and tinted with the theme's darkest colour in light mode;
  deeper and black in dark mode, where they show less.
- **Compact or roomy:** a dense theme (operations screens) lowers the font
  sizes, spacing, and `--m-control-height` together; a soft one raises the
  corners and control height. Keep `--m-control-height` at 28px or more, so
  controls are easy to hit.

## Before you finish

- `node create check` shows no errors or warnings for Themes.
- The theme looks right in light and dark mode, in the Theme Gallery and a
  desktop, and the switch shows its label.
- If the site should use it by default, `defaultTheme` in `themes.js` names it.
- When this is part of a change to moonsault itself (a theme that ships with
  it), also follow the `moonsault-framework` skill: docs, tests.

## Where to look

- [reference/properties.md](reference/properties.md): every property, what it
  styles, and what to watch for.
- `src/assets/css/theme.css`: the Default theme, with every property.
- `src/assets/themes/`: the site's themes, `themes.js` (the list and the
  default), and `themes.css` (the imports).
- `docs/wiki/Making-a-Theme.md` and `docs/wiki/Theme.md`: the developer
  documentation.
- `create/create/api/services/check-themes.js`: what the checker checks.
