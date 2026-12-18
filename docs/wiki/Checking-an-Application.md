moonsault apps follow a few rules that keep them working without a build, without internet access, and under a strict Content Security Policy. The checker reads an app's files and lists anything that breaks those rules, with the file, the line, and how to fix it.

## Running the Check

From the command line:

```
node create check TodoApp     # one app
npm run check                 # every app
```

It prints each problem and exits with code 1 if there are errors, so it can run in a script or a pipeline. In the [moonsault create](Getting-Started-Creating-an-Application.md) GUI, choose an app: its **Validation** tab says whether it passed, and lists any problems. The app is checked whenever you choose it or add a component or page, and when you click **Validate Again**. The interactive `node create` menu has **Check an application** too.

```
TodoApp: 2 error(s), 1 warning(s)
  ✗ error   components/Cart/index.js:2 [bare-import]
            "react" is an npm package (or needs a build to resolve). Apps only import their own files and ../../lib/*.js (from app.js), with paths like './html.js'.
  ✗ error   components/Cart/html.js:1 [inline-event-handler]
            onclick="" (and other on...="") attributes are blocked by a Content Security Policy. Use addEventListener in index.js.
  ! warning components/Cart/index.js:14 [innerhtml-interpolation]
            innerHTML with ${...} can inject HTML from data (a security risk). Use textContent, create elements, or bind(); sanitize HTML you don't control.
```

Errors must be fixed. Warnings point at things that usually cause problems later.

## What It Checks

- **Only moonsault and web standards:** no other frameworks (React, Vue, Angular, Lit, jQuery), no npm packages, no files that need a compiler (TypeScript, JSX, Sass), and imports with full file names that stay inside the app.
- **Content Security Policy:** no inline `<script>`, `<style>`, `style=""`, `onclick=""`, `javascript:`, `eval`, or `new Function`.
- **No outside connections:** no code, fonts, stylesheets, or images from other servers. Full URLs are a warning; put addresses of other servers in [config.js](Application-config.js.md).
- **Paths to the app's files** (a warning): they start with `moonsault.currentAppPath`, so they're also found when the app is the site's default app. See [Assets](Application-Assets.md#using-images-and-other-files).
- **Structure:** the files every app needs; `index.js`, `html.js`, and `css.js` in each component and page; element names (`c-todo-list` for `components/TodoList`, `p-...` for pages); `buildComponent(html, css, this)` in `connectedCallback`.
- **An icon of its own:** `index.html` links an icon that isn't the starter's generic `favicon.png` (a warning, so a new app has one until you give it an icon). See [index.html](Application-index.html.md#title-description-and-icon).
- **Routes:** every route looks like `#/name`, shows a page that exists and is imported, and `defaultRoute` and `errorRoute` are routes.
- **Text:** every `data-localize` key has text in every language in [localization.js](Application-localization.js.md), and is on an element with only text in it, since the text replaces everything inside (a warning).
- **Backend services:** `api/services.js` exports `start`, front-end code doesn't import from `api/`, services don't use Express or npm packages, and service code that writes files uses the app's data folder (`dataDir`; see [Keeping Data](Backend-Services.md#keeping-data)). What's in the app's `data/` folder isn't checked.
- **Documentation comments** (warnings): every function, class method, and backend route has a `/** ... */` comment right above it, every route has an `@endpoint` comment (so it shows in the API explorer), and each comment can be read: tags that exist, a type on each `@param`, and a `@param` for each parameter. Swagger comments (OpenAPI written in YAML), which moonsault no longer reads, are an error. See [Documenting Code](Documenting-Code.md).
- **Dialogs** (a warning): no `alert()`, `confirm()`, or `prompt()`, the browser's own dialogs, which ignore the theme and the app's language; use a `<dialog>` instead. See [Dialogs](Theme.md#dialogs).
- **Windows:** an app that uses `<m-desktop>`, `<m-window>`, or `<m-taskbar>` imports `lib/windows.js` somewhere (otherwise they'd show as plain content). See [Windows](Windows.md).
- **Third-party libraries** (in `assets/lib/`): each is listed in `assets/lib/libraries.json` with its version, license, and source; the libraries the app imports don't import others by npm package name (browsers can't load those); outside URLs in them are a warning. See [Using Third-Party Libraries](Using-Third-Party-Libraries.md).

`node create check` with no app (and `npm run check`) also checks the site's themes in `src/assets/themes/`: their blocks and properties, that both modes are complete, and that text is easy to read. See [Making a Theme](Making-a-Theme.md#the-rules).

The checker never runs the app's code. The code of third-party libraries (in `assets/lib/`, or named `*.esm.js` or `*.min.js`) isn't checked against the moonsault rules, and their files (like `package.json` or `.d.ts`) are allowed there.

## Testing Accessibility

The checker reads code, so it can't tell whether people can read and use what the app shows. For that, the **Validation** tab in moonsault create has **Test Accessibility**. It opens each of the app's pages in a hidden frame, waits until the page has finished loading, and tests what's there, against the levels A and AA of the Web Content Accessibility Guidelines (WCAG 2.2). It's part of moonsault, so it works without internet access and adds nothing to your app. It starts only when you click it, since it opens every page, and the button stops it while it runs.

It looks for:

| rule | what it finds |
| --- | --- |
| `contrast` | Text that's hard to read, in light or in dark mode: less than 4.5:1 with what's behind it, or 3:1 for large text. It measures the colours on the screen, in the theme that's chosen now. |
| `field-label`, `field-placeholder` | Form fields without a label, or with only a placeholder (a warning). |
| `control-name`, `image-alt`, `frame-title`, `dialog-name` (a warning) | Buttons, links, images, frames, and open dialogs that a screen reader can't name. |
| `click-only` (a warning), `nested-control`, `hidden-focus`, `tab-order` (a warning) | Things the keyboard can't get to, controls inside controls, focus on something hidden from screen readers, and a `tabindex` above 0. |
| `aria-role`, `aria-attribute`, `aria-reference` | Roles and `aria-` attributes that don't exist, and `aria-labelledby` or `aria-describedby` with an id that isn't on the page. |
| `heading-empty`, `list-items`, `table-headers`, `video-captions` (warnings) | Empty headings, lists with something other than `<li>` in them, tables without `<th>`, and videos without captions. |
| `page-language`, `page-title`, `page-zoom` | A page without a language or a title, or that can't be zoomed. |

Each problem says which component or page it's in, the element, how to fix it, the WCAG criterion, and the routes it's on. Errors don't meet the criterion; warnings need someone to look. The list ends with what couldn't be tested:

- **not tested:** routes that didn't show their page, for example because the page goes on to another one.
- **look at:** text over an image, over a gradient where only part of it is dark or light enough, or over other content.

The pages open without parameters, as they would from a plain link, and their code runs, including requests to the app's backend services. The site's theme and mode don't change.

No automatic test finds everything. Dialogs and menus are closed while it runs, so also try these yourself:

1. Use the app with only the keyboard: can you get to everything, in an order that makes sense, and see where you are?
2. Open each dialog and menu, with the keyboard, in light and dark mode.
3. Zoom to 200%, and make the window narrow.
4. Listen to the main tasks with a screen reader (NVDA on Windows, VoiceOver on a Mac, Orca on Linux).

`node create check` doesn't include this test, since it needs a browser.

## The Full List of Rules

The full list of the checker's rules, and why each exists, is in `.claude/skills/moonsault-app/reference/rules.md`.
