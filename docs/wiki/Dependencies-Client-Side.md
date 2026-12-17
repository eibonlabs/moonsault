The moonsault framework itself has no client-side dependencies. Your apps can use third-party libraries, copied into each app's `assets/lib`: see [Using Third-Party Libraries](Using-Third-Party-Libraries.md).

[Marked.js](https://github.com/markedjs/marked) is part of the demo's Markdown component (apps created with `--demo`), and is used for turning Markdown files into HTML. A copy is in the component's folder (`components/Markdown/marked.esm.js`), along with `sanitize.js`, which makes the HTML safe to show. If your app doesn't use the Markdown component, you can delete its folder.

The other demo components are examples too. Delete any your app doesn't use.
