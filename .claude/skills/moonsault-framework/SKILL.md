---
name: moonsault-framework
description: Change the moonsault framework itself (src/lib, server, build, the create tool, the template, the checker, or these skills). Use for any work outside src/apps/ in this repository. Lists everything that must be updated together.
---

# Changing the moonsault framework

Read `AGENTS.md` first: it describes the project's goals, commands, and layout.
The goals decide every change:

- **No build required.** `src/` must run in browsers as it is.
- **No dependencies.** The server (`server/http-app.js`), the build
  (`build/build.js`), the create tool, the API reference (`build/docs.js`),
  and the API explorer (`server/api-docs.js`) use only Node.js. Use Node.js
  built-ins; don't add packages.
- **Nothing from the internet**, at runtime or in the docs viewer.
- **Strict Content Security Policy** (`default-src 'self'`) must keep working.
- **One way to do each thing.** Apps are written by people and by AI
  assistants; a single clear API keeps them consistent.
- **Everything is documented.** Every function, class method, and backend
  endpoint you add or change, in the framework, the template, the demo, the
  desktop, and the examples, has a `/** ... */` comment right above it, in the
  style of `docs/wiki/Documenting-Code.md`: a description, a
  `@param {type} name - ...` for each parameter, and `@returns {type}`.
  Routes get `@endpoint` comments. A module starts with a `@module` comment.
  The framework's comments become the API reference in `docs/wiki/api/`, so
  write them for someone reading the reference without the code.

- **One look.** Everything the framework draws (windows, the taskbar, the
  welcome screen, `/apps/`, moonsault create, the wiki viewer, the API
  explorer, which share `<m-site-bar>` from `src/lib/site-bar.js` across the
  top: add a new page of the development server to it) and everything new apps start
  with uses the theme in `src/assets/css/theme.css` and `base.css`: `--m-*`
  custom properties instead of colours of its own, in every theme
  (`src/assets/themes/`) and both light and dark mode. Framework elements keep
  their styles in `:where()` so apps can override them. A new property goes in
  the Default theme's blocks (`theme.css`), the theme template the create
  tool writes from it, the checker's contrast pairs if it's text, the
  `moonsault-theme` skill's `reference/properties.md`, and `Theme.md`; the
  other themes fall back to Default for it. Making or changing a theme itself
  is the `moonsault-theme` skill.

## Every change updates all of these

A change isn't finished until each item that it affects is updated. Go through
the list every time.

1. **Code**: `src/lib/`, `server/`, `build/`, or `create/`.
2. **Template and examples**: `create/Template/` (what new apps copy),
   `create/Demo/` (what `--demo` copies over it), `create/Desktop/` (what
   `--desktop` copies over it), and the example apps in
   `examples/` (`examples/Todo/` shares the demo's components). Nothing in
   `create/Template/` may import or link to a demo file. The repository has
   no apps in `src/apps` and no default app in `src/index.html`, so a new
   copy starts clean: keep it that way.
3. **Create tool**: the CLI commands (`create/commands.js`), the interactive menu
   (`create/index.js`), and the GUI (`create/create/index.html` and
   `create/create/api/services/`). Both write through `helpers.js`.
4. **Checker**: `create/create/api/services/check.js` for apps, and
   `check-themes.js` for the site's themes. New conventions get a rule;
   retired APIs get caught.
5. **AI guidance**: `.claude/skills/moonsault-theme/` when the theme changes,
   `.claude/skills/moonsault-app/` (`SKILL.md` and
   `reference/api.md`, `recipes.md`, `rules.md`), this skill, and
   `.claude/agents/moonsault-reviewer.md`. They are read by on-premises
   assistants as well as Claude, so keep them plain Markdown, accurate, and
   free of anything that isn't in the code.
6. **Docs**: the affected `docs/wiki/*.md` pages (API tables on
   `Application-Architecture.md`), `README.md`, and `AGENTS.md`.
7. **Tests**: add unit tests (`tests/unit/*.test.mjs`, `node:test`) where they
   protect something easy to break and hard to notice, and add or update
   end-to-end Playwright tests (`tests/browser/smoke.spec.mjs`) whenever a
   user-facing feature is added or a browser/UI bug is fixed.
   `tests/unit/guidance.test.mjs` fails when the guidance mentions
   retired API names or files and commands that don't exist. Add retired names
   to its list when you remove an API.
8. **Documentation comments and the API reference**: comment what you
   added or changed, then run `npm run docs` to update `docs/wiki/api/`
   (`npm test` fails while the reference doesn't match the source, or a
   comment has a problem).
9. **No changelog**: Do not create or update `CHANGELOG.md`.

## Before finishing

```sh
npm test              # unit tests, including the checker and guidance tests
npm run lint
npm run check         # every app follows the rules
npm run test:browser  # Chromium and Firefox, under a strict CSP
npm run docs          # the API reference, with no problems reported
```

Also try what you changed by hand: create an app with `node create app Scratch`
(and `node create app ScratchDemo --demo` if the template or demo changed),
add a page and a component, check it, open it with `CSP=strict npm run start:nobuild`,
then delete the Scratch app's folder.

## Before tagging a release

1. Make sure the repository has no apps: `src/apps/` holds only `apps.txt`,
   and `<body>` in `src/index.html` has no `data-app`. Move any app you were
   trying things with out of `src/apps/` first.
2. Rebuild what's committed but generated. `public/` (the built site, so it
   can be served without running the build) and `docs/wiki/api/` (the API
   reference) are in the repository, so they must match the source:
   ```sh
   npm run build:once
   npm run docs
   ```
3. Run every check in "Before finishing" above.
4. Make sure the version in `package.json` is up to date (e.g. `1.4.0`).
5. Check `git status` (no apps under `src/apps/` or `public/apps/`): commit the rebuilt `public/` and `docs/wiki/api/` with the
   change, then tag the commit with the version (e.g. `v.1.4.0`).
