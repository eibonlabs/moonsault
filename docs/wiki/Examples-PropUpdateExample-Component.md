> This example is part of the demo. Create an app with `node create app NAME --demo` (or choose to include the demo in the menu or GUI) to get it.

The `PropUpdateExample` component (`create/Demo/components/PropUpdateExample`) is an example of how to set props (attributes) on your web component, and have that trigger a render with new data.

In `html.js` (`create/Demo/components/PropUpdateExample/html.js`), you'll see that we have a button element for setting the prop (which will hold the current time):

```
<button class="set-data">Set Value on "data-current-time"</button>
```

and a div for displaying the updated value:

```
<div class="data-current-time">No Data</div>
```

In `index.js` (`create/Demo/components/PropUpdateExample/index.js`), in the `connectedCallback()` method, we've got an event listener set up for our button:

```
const thisComponent = this;

this.querySelector('.set-data').addEventListener('click', (e) => {
    // set the 'data-current-time' prop to the current time.
    thisComponent.setAttribute('data-current-time', Date.now());
});
```
This event listener will check to see if the button with a `set-data` class name is clicked, and if it is, it will set the `data-current-time` attribute of the web component to `Date.now()`.

In order for this property to be monitored, we need to add it to the web component's observable attributes. This is done outside of the `connectedCallback()` method.

```
// the prop we want to watch
static observedAttributes = [
    'data-current-time'
];
```

Web components have a built in method called `attributeChangedCallback()`. This method is called automatically any time an observed attribute has changed! In this example, the method looks like this:

```
// attributeChangedCallback is called whenever a property watched by observedAttributes
// is changed.
attributeChangedCallback(name, oldValue, newValue) {
    // find an element with a class name that matches the prop that has changed.
    // set the value (if the component has already been built).
    const target = this.querySelector(`.${name}`);
    if (target) {
        target.textContent = newValue;
    }
}
```
When the `data-current-time` attribute is modified on the web component, the `attributeChangedCallback()` method is called, and we then just use a querySelector to find an element with a matching class name, and set the value. This is a simplified example, but you could have something more complex that branches off to other methods based on the name that is received by the `attributeChangedCallback()` method.

You can read more about `attributeChangedCallback()` on the [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_custom_elements#custom_element_lifecycle_callbacks).
