moonsault includes instructions for AI coding assistants, so that apps they build are written the moonsault way: web components and modules only, with no other frameworks, packages, or build tools mixed in. They're plain Markdown files, so they work with on-premises assistants, Claude Code, and Gemini / Antigravity.

## The Files

| File | For |
| --- | --- |
| `AGENTS.md` | The starting point. Loaded automatically by Gemini / Antigravity, Codex, and other tools; `CLAUDE.md` points to it. |
| `.claude/skills/moonsault-app/SKILL.md` | Building or changing apps: the workflow, the shape of an app, and the rules. |
| `.claude/skills/moonsault-app/reference/api.md` | Everything the framework provides. |
| `.claude/skills/moonsault-app/reference/recipes.md` | Lists, forms, data from services, URL parameters, events, languages, styling. |
| `.claude/skills/moonsault-app/reference/rules.md` | What the checker enforces, and why. |
| `.claude/skills/moonsault-theme/SKILL.md` | Making or changing a theme for the whole site: the workflow, the rules, and how to choose the colours. |
| `.claude/skills/moonsault-theme/reference/properties.md` | Every property a theme can set, what it styles, and what to watch for. |
| `.claude/skills/moonsault-framework/SKILL.md` | Changing moonsault itself: everything that must be updated together. |
| `.claude/agents/moonsault-reviewer.md` | A reviewer that checks an app and reports problems. |
| `.agents/skills.json` | Registers `.claude/skills/` for Gemini / Antigravity so the same skills load without duplicating them. |
| `.agents/skills/moonsault-reviewer/SKILL.md` | Exposes the reviewer checklist (`.claude/agents/moonsault-reviewer.md`) as a skill for Gemini / Antigravity. |

Claude Code discovers the skills and the reviewer agent in `.claude/` on its own. Gemini / Antigravity discovers `AGENTS.md`, `.agents/skills.json`, and `.agents/skills/` on its own. For other assistants, add `AGENTS.md` and the `moonsault-app` skill files to the assistant's context or project instructions (many tools have a setting for "rules" or "instructions" files), or ask the assistant to read them first.

## How the Assistant Should Work

The skill tells the assistant to:

1. Look at the app with `node create list APP`.
2. Create apps, pages, and components with the create tool (`node create app`, `node create page`, `node create component`), so names, files, and routes are right.
3. Write the code following the API and the recipes, using `examples/Todo` as an example, and document every function, method, and backend route as it goes, with a comment right above it (see [Documenting Code](Documenting-Code.md)). The comments show up in the API explorer at `/api/docs/`, and help the next person or assistant who reads the code.
4. Give a new app its own title, description, and icon in `index.html`. Unless you supply an icon, the assistant draws one as a small `favicon.svg` (one simple object that says what the app is for, readable on light and dark backgrounds) in place of the starter's generic one.
5. Run `node create check APP` and fix every problem.
6. Try the app under a strict Content Security Policy.

The [checker](Checking-an-Application.md) is what makes this dependable: whatever the assistant writes, `node create check` catches other frameworks, npm imports, inline code, outside connections, and naming and routing mistakes. Run it on every change, by hand or in your pipeline.

## Example Requests

- "Using moonsault, make an app called Inventory with a list page, a detail page, and a form to add items. Store the items with a backend service."
- "Add a Settings page to the Inventory app with a language picker."
- "Review the Inventory app with the moonsault reviewer."

## Keeping the Instructions Current

When the framework changes, the skills change with it (see `.claude/skills/moonsault-framework/SKILL.md`). A unit test (`tests/unit/guidance.test.mjs`) fails if the instructions mention removed APIs, files that don't exist, or commands the create tool doesn't have, or if they leave out part of the API.
