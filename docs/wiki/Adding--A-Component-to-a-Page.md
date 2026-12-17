## Adding a Component to a Page

If the server is not already started, run `npm run start`, and then in your browser, go to `http://localhost:8080`.

This assumes that you named your component `TestComponent`, and your app is named `TestApp`. The examples below use the HelloWorld and Markdown components, which come with the demo (`node create app TestApp --demo`).

Next, you'll want to add the component a page in your app. Open `src/apps/TestApp/pages/Home/html.js`. It should look like this:

```
import '../../components/HelloWorld/index.js';
import '../../components/Markdown/index.js';

const html = `
<h1>HOME</h1>
<p>This is the home page!</p>
<c-hello-world></c-hello-world>
<c-markdown data-src="HelloWorld.md"></c-markdown>
`;

export default html;
```

Add an import at the top of the file for your component you just created:

```
import '../../components/TestComponent/index.js';
```

Add the new component element to the html template literal:
```
<c-test-component></c-test-component>
```

You'll notice that the name of the component is `c-test-component`. This is because custom html elements have [requirements](https://developer.mozilla.org/en-US/docs/Web/API/CustomElementRegistry/define#valid_custom_element_names) on their naming conventions. When you create a component through the moonsault create command line app, it will automatically add the `c-` portion to the name of the component, and separate the words with `-` (`TestComponent` becomes `c-test-component`). See [Naming](Application-Components-and-Pages.md#naming).

The page's html.js should now look like this:

```
import '../../components/HelloWorld/index.js';
import '../../components/Markdown/index.js';
import '../../components/TestComponent/index.js';

const html = `
<h1>HOME</h1>
<p>This is the home page!</p>
<c-hello-world></c-hello-world>
<c-markdown data-src="HelloWorld.md"></c-markdown>
<c-test-component></c-test-component>
`;

export default html;
```

Save the file, and then go to `http://localhost:8080` in your browser. You should now see the text `TestComponent` at the bottom of the page.
![testcomponent](assets/418399569-c7f3b3fc-d702-4290-9113-a4f02388943e.png)
