> This example is part of the demo. Create an app with `node create app NAME --demo` (or choose to include the demo in the menu or GUI) to get it.

The [LookAtCursor](../../create/Demo/components/LookAtCursor) component allows you to wrap another component and have that component rotate to look at the cursor as it moves around.

Make sure that you `import` the LookAtCursor component in any page (or component) that is using it, like this:

page level import inside your page's html.js file
`import '../../components/LookAtCursor/index.js';`

component level import inside your component's html.js file

`import '../LookAtCursor/index.js';`

To use the component, wrap another component with the LookAtCursor component.

```
<c-look-at-cursor>
  <c-markdown data-src="HelloWorld.md"></c-markdown>
</c-look-at-cursor>
```

The component provides a data-origin-element attribute that will let you define where the cursor should be tracking from. For example, you could set data-origin-element="body". This is useful for doing things like having a group of elements all keep perspective while scrolling down the page.

If no data-origin-element attribute is specifed, or it is empty, it will track from the parent of the component.