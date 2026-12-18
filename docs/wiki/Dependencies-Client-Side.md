The moonsault framework itself has no client-side dependencies. Your apps can use third-party libraries, copied into each app's `assets/lib`: see [Using Third-Party Libraries](Using-Third-Party-Libraries.md).

[Marked.js](https://github.com/markedjs/marked) is part of the demo's Markdown component (apps created with `--demo`), and is used for turning Markdown files into HTML. A copy is in `assets/lib/marked/marked.esm.js` (listed in `assets/lib/libraries.json`), and the component uses `components/Markdown/sanitize.js` to make the HTML safe to show. If your app doesn't use the Markdown component, you can delete its folder and `assets/lib/marked/`.

The other demo components are examples too. Delete any your app doesn't use.
