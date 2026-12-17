> This example is part of the demo. Create an app with `node create app NAME --demo` (or choose to include the demo in the menu or GUI) to get it.

The [TestRequest](../../create/Demo/components/TestRequest) component is an example of using external HTML and CSS files to populate a web component. 

The main difference with this approach is that the html and css imports are replaced with async functions that use `fetch()` to request the file contents. The `connectedCallback()` method is async, and uses `await` when calling the `html()` and `css()` methods. 

The build script supports having these files in the component directory, and will redeploy them automatically when changes are detected.

```
/* this is an example of requesting html and css for the component from an external, non-JS source */
const componentName = 'c-test-request';

import { buildComponent } from '../../../../lib/moonsault.js';

const html = async () => {
    return await fetch(`${moonsault.currentAppPath}components/TestRequest/index.html`).then((response) => {
        return response.text()
    });
};

const css = async () => {
    return await fetch(`${moonsault.currentAppPath}components/TestRequest/index.css`).then((response) => {
        return response.text()
    });
};

// web component
customElements.define(componentName, class extends HTMLElement {
    constructor() {
        super();
    }

    // connect component
    async connectedCallback() {
        buildComponent(await html(), await css(), this);
        console.info('TestRequest Component Connected');
    }
});
```