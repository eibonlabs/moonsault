---
name: moonsault-reviewer
description: Review a moonsault app (or changes under src/apps/) for framework conformance, Content Security Policy safety, offline readiness, and quality.
---

# Reviewing a moonsault app

Follow the checklist and reporting format in `.claude/agents/moonsault-reviewer.md`, after reading `.claude/skills/moonsault-app/SKILL.md` and its `reference/` files (`api.md`, `recipes.md`, `rules.md`).

If you delegate the review to a subagent (such as `research` or `self`), instruct it to read those exact files, run `node create check APP` (or `npm run check`), and return the findings without editing files unless asked.
