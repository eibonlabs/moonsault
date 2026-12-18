> This example is part of the demo. Create an app with `node create app NAME --demo` (or choose to include the demo in the menu or GUI) to get it.

This component is used for displaying markdown content. Markdown files go in your application's `assets/content` directory, but you can also point to any URL that you want. The following code shows how you would use the component:

`<c-markdown data-src="HelloWorld.md"></c-markdown>`

Make sure that you `import` the markdown component in any page (or component) that is using it, like this:

page level import inside your page's html.js file
`import '../../components/Markdown/index.js';`

component level import inside your component's html.js file

`import '../Markdown/index.js';`

Full URLs (starting with `http://` or `https://`) are loaded as they are, though note that cross-origin URLs are blocked under a strict Content Security Policy (`default-src 'self'`) and unavailable on isolated/offline networks. Keep Markdown files in your application's `assets/content` directory for offline and CSP-safe apps. Anything else is loaded from your application's `assets/content` directory.

## Safety

Markdown can contain raw HTML. Before the converted HTML is added to the page, the component sanitizes it with `sanitize.js` (in the component's directory). It keeps normal markdown output such as headings, links, images, tables, task lists, and code blocks, and removes anything that could run code, such as `<script>`, `<iframe>`, `<svg>`, event handler attributes like `onerror`, `style` attributes, and `javascript:` or `data:` links.

To allow more HTML, edit the allowlists at the top of `sanitize.js`.
