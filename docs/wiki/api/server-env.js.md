# server/env.js

[API reference](Home.md) › Server

Loads settings for the development tools from `.env.local`
and `.env` in the project root, using Node.js's built-in loader.

Precedence: variables already set in the shell win, then `.env.local`
(your own machine's settings; don't commit it), then `.env` (shared
defaults). See `.env.example` for the available settings. Backend services
can read their own settings from `process.env` too.

## Exports

### `loadEnv()`

Loads `.env.local`, then `.env`, if they exist. Safe to call more than once.

**Returns** `string[]`: The files that were loaded.

<sub>`server/env.js:22`</sub>
