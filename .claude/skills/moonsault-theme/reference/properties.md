# The theme's properties

Every property a theme can set. The Default theme (`src/assets/css/theme.css`)
sets them all; a theme sets only those it changes. "Both modes" properties are
set once, in the theme's first block; colours are set in the first block for
light mode and in the dark blocks for dark mode.

## Colours (set for light and for dark mode)

| Property | Styles | Watch for |
| --- | --- | --- |
| `color-scheme` | The browser's own parts: scroll bars, date pickers, autofill. | `light` in the first block, `dark` in the dark blocks. |
| `--m-bg` | The page behind everything. | Text on it: 4.5:1 for `--m-text`, `--m-text-muted`, and the accent. |
| `--m-surface` | Panels, cards, tables, windows' contents. | The main reading surface: every text colour is checked on it. |
| `--m-surface-raised` | Menus, title bars, the selected mode button. | A step above `--m-surface` (lighter in dark mode). |
| `--m-surface-sunken` | Inputs, wells, the theme switch's background. | Darker than the page in light mode; text must still read. |
| `--m-hover` | A hovered row or item. | A low-alpha tint (`rgba(..., 0.05)`), dark in light mode and light in dark mode. |
| `--m-border`, `--m-border-strong` | Lines and outlines; inputs' outlines. | Strong is for controls: it should be visible on the surface. |
| `--m-text` | Body text, headings. | 4.5:1 on every surface (aim for 10:1 or more). |
| `--m-text-muted` | Secondary text, labels, descriptions. | 4.5:1 on the page and on surfaces. |
| `--m-text-faint` | Hints, placeholders, disabled text. | 4.5:1 on the page, on surfaces, and on `--m-surface-sunken`. |
| `--m-accent` | Links, focus, the checkbox, selection, badges. | 4.5:1 as text on the page and on surfaces. Lighter in dark mode. |
| `--m-accent-hover` | Links and the accent on hover. | A little darker (light mode) or lighter (dark mode) than the accent. |
| `--m-accent-soft` | A pale fill of the accent: selected rows, accent badges. | Low alpha, about 0.1 (light) and 0.15 (dark): the accent needs 4.5:1 on it, and so do the other colours on theirs. |
| `--m-on-accent` | Text on the main button. | 4.5:1 on the middle of `--m-gradient-accent` and `-hover`. |
| `--m-teal`, `--m-teal-soft` | The second colour: tags, charts, symbols. | Readable as text; distinct from the accent. Any hue that suits the theme. |
| `--m-violet`, `--m-violet-soft` | The third colour. | As for teal. |
| `--m-danger`, `--m-danger-soft` | Errors, the danger button's text, danger alerts. | Must read as red; 4.5:1 as text. |
| `--m-success`, `--m-success-soft` | Success messages and badges. | Must read as green; 4.5:1. |
| `--m-warning`, `--m-warning-soft` | Warnings. | Must read as amber or orange; 4.5:1 (amber is hard on white: darken it). |
| `--m-focus` | The keyboard focus outline. | 3:1 on the page and on surfaces. Often the accent. |
| `--m-selection` | Selected text's background. | A translucent accent. |
| `--m-gradient-raised` | Ordinary buttons. | A flat theme: one colour at both stops. |
| `--m-gradient-bar` | Headers, toolbars, the taskbar, title bars. | Close to the surface colours. |
| `--m-gradient-accent`, `--m-gradient-accent-hover` | The main button (`primary`, `type="submit"`). | `--m-on-accent` must read on their middle. |
| `--m-backdrop` | Behind the desktop, the welcome screen, moonsault create, the list of apps. | Layers of gradients only; no images from other servers. Calm enough for windows on top. |
| `--m-shadow-sm`, `--m-shadow`, `--m-shadow-lg` | Cards; floating panels; menus and windows. | Tinted and soft in light mode; deeper, black, in dark mode. |
| `--m-selected-shadow` | The inner outline of something selected (with `--m-selected-background`). | Usually `inset ... color-mix(in srgb, var(--m-accent) N%, transparent)`. |

## The same in both modes (set once, in the first block)

| Property | Styles | Watch for |
| --- | --- | --- |
| `--m-font`, `--m-font-mono` | All text; code. | Font stacks of fonts on the computer; nothing is downloaded. |
| `--m-font-size`, `--m-font-size-sm`, `--m-font-size-lg`, `--m-font-size-xl`, `--m-font-size-2xl` | Body text; small text; headings. | Change them together, keeping their steps. Body text 13px or more. |
| `--m-line-height` | Body text. | 1.4 to 1.6. |
| `--m-font-weight-strong` | Headings, labels, strong text. | 600 or 700. |
| `--m-space-1` … `--m-space-6` | Spacing everywhere (padding, gaps). | Keep them increasing; a compact theme scales them all down. |
| `--m-radius-sm`, `--m-radius`, `--m-radius-lg` | Corners: small controls; buttons and inputs; panels and windows. | Keep them increasing. 0 is square. |
| `--m-control-height` | Buttons and fields. | 28px or more. |
| `--m-selected-background` | Something selected or current. | Usually `var(--m-accent-soft)`. |
| `--m-duration`, `--m-ease` | Transitions. | Short (0.1 to 0.2s). The site sets the duration to 0 when the system asks for less motion, in every theme. |
