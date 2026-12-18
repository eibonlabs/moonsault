All components and pages within moonsault are native [web components](https://developer.mozilla.org/en-US/docs/Web/API/Web_Components). The components and pages in moonsault are separated into three files:

- css.js
- html.js
- index.js

The `css.js` and `html.js` files are used to style the component or page and to also set its initial template. These files are setup as standard [ES6 modules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules), and simply export template literals that will be used by the component defined in the `index.js` file.

Inside the index.js file of your component or page, you'll see where the web component name is defined (in the `componentName` variable, used with `customElements.define`), and also where some imports occur.

```
import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';
```

The `buildComponent` method is imported from the moonsault framework, and is used to set up the web component. Call it from `connectedCallback()`:

```
if (!buildComponent(html, css, this)) {
    return;
}
```

It does the following:

1. Sets the web component's content to the template from html.js, translating any `data-localize` text.
2. Adds the CSS from css.js to the document, once for each kind of component. It's added as a constructable stylesheet, which works under a strict Content Security Policy. Component styles come after `app.css`, so a component's rule wins over an equally specific rule in `app.css`.

It takes exactly these three arguments, and throws an error explaining how to call it if it gets anything else.

### Components That Are Moved

`connectedCallback()` runs every time a component is added to the page, including when it's moved somewhere else in the page (for example, when a list is re-ordered). `buildComponent` only adds the template the first time, and returns `true` the first time and `false` after that. Use the return value to skip one-time setup, such as adding event listeners, so it doesn't happen twice:

```
connectedCallback() {
    // false if this component was already built (e.g. it was moved)
    if (!buildComponent(html, css, this)) {
        return;
    }

    this.querySelector('button').addEventListener('click', () => this.save());
}
```

If you remove something in `disconnectedCallback()` (like a listener on `document`, or a timer), add it back on every connect instead of only the first time. Keep anything that only needs doing once inside `if (buildComponent(...))`:

```
connectedCallback() {
    if (buildComponent(html, css, this)) {
        // the first time only
        this.#time = this.querySelector('time');
    }
    // every time it's connected, also after a move: disconnectedCallback stops these
    this.#timer = setInterval(this.#render, 15000);
    document.addEventListener('moonsault:languagechange', this.#render);
}

disconnectedCallback() {
    clearInterval(this.#timer);
    document.removeEventListener('moonsault:languagechange', this.#render);
}
```

If there's nothing to set up once, call `buildComponent(html, css, this);` on its own line. Anywhere else, use its result: `node create check` warns (`build-guard`) when a component ignores it and has no `disconnectedCallback`.

To import a component into a page, just use the `import` statement in a component or page's html.js file, and then use that tag in the template literal. For example, lets say I have an html.js file where I want to import a component called `c-hello-world`. My html.js file could look like this:

```
import '../HelloWorld/index.js';

const html =`
<div class="example">
    <c-hello-world></c-hello-world>
</div>`;

export default html;
```

## Naming

Custom HTML elements have [naming requirements](https://developer.mozilla.org/en-US/docs/Web/API/CustomElementRegistry/define#valid_custom_element_names): they must contain a `-` and be lowercase. moonsault uses `c-` for components and `p-` for pages.

When you create a component or page with the moonsault create GUI or command line app, the name you type becomes the folder name, and the element name is made from it with words separated by `-`:

| You type | Folder | Element | Route (pages) |
| --- | --- | --- | --- |
| `TodoList` (component) | `components/TodoList` | `c-todo-list` | |
| `ShoppingCart` (page) | `pages/ShoppingCart` | `p-shopping-cart` | `#/shopping-cart` |
| `About` (page) | `pages/About` | `p-about` | `#/about` |

The create tools tell you the element name (and route) after they create it. Apps made with older versions used names like `c-todolist` (without hyphens between words); those keep working.

## Finding Components and Calling Their Methods

Components and pages can have public methods, which is how they pass data to each other. Find a component with `moonsault.getComponent` (the first match) or `moonsault.getComponents` (all matches). Both take a tag name or any CSS selector:

```
// call a method on the todo list
moonsault.getComponent('c-todo-list').refresh();

// every item in the list
for (const item of moonsault.getComponents('c-todo-item')) {
    console.log(item.dataset.title);
}
```

For example, the HelloWorld component (part of the demo) has a `helloWorld` public method. On the `#/home` route, run `moonsault.getComponent('c-hello-world').helloWorld()` in your web developer tools console to display "You called the public API!".

For something that many components care about, like "the list of todos changed", a [custom event](https://developer.mozilla.org/en-US/docs/Web/Events/Creating_and_triggering_events) is often simpler than calling methods: dispatch it on `document` from one component, and listen for it in the others.

`moonsault.getComponent` is `document.querySelector`, so any selector works, e.g. `moonsault.getComponent('c-todo-item[data-id="3"]')`. moonsault doesn't give components `id`s; add one yourself if you want to find a component by it.
