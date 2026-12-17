> This example is part of the demo. Create an app with `node create app NAME --demo` (or choose to include the demo in the menu or GUI) to get it.

If you would like to call a public method on a component whenever URL parameters change for the current route, you can add the `data-on-hash-change` attribute. Here is an example:

`<c-hello-world data-on-hash-change="helloWorld"></c-hello-world>`

Note that `helloWorld` is a public method of the hello world component. Whenever the URL parameters change while this route is shown (through a link, `moonsault.navigate`, or the back and forward buttons), `moonsault.params` is updated first, and then this method is called.

A page can do this too. For example, a detail page that loads the item in its `id` parameter:

```
// in the page's connectedCallback
this.setAttribute('data-on-hash-change', 'load');
```

```
// the page's load method reads the current parameter
async load() {
    const id = moonsault.params.id;
    // ...
}
```

If the attribute names a method the component doesn't have, a warning is shown in the console.
