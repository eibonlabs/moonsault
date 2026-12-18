> This example is part of the demo. Create an app with `node create app NAME --demo` (or choose to include the demo in the menu or GUI) to get it.

Data binding is provided through the bind module, and there is a full example in the `BindingExample` component (`create/Demo/components/BindingExample`). You can test this component by including it in your page, just as you would any other component.

In your page's `html.js` file, include the following at the top of the file:
`import '../../components/BindingExample/index.js';`

And then include the component tag within your html variable:

`<c-binding-example></c-binding-example>`

## Using `bind`

```
import { bind } from '../../../../lib/bind.js';

const unbind = bind(object, 'propertyName', initialValue, target1, target2, ...);
```

- **object**: the object that holds your data, like a private `#model = {}` field.
- **property name**: the property on the object to bind.
- **initial value**: the property's first value.
- **targets**: one or more elements or functions (or an array of them). Every time the property is set, every target is updated.
- **return value**: a cleanup function (`unbind()`) that detaches form-field listeners and releases its targets — useful when binding to a shared store or model inside a component that can be removed (`disconnectedCallback`).

How each kind of target is updated:

| Target | What happens when the property is set | Two-way? |
| --- | --- | --- |
| Function | Called with `(value, object)` | |
| Checkbox | `checked` is set to `true` or `false` | Yes, on `change` |
| Radio buttons of a group | The one whose `value` is the property's value is checked, and the others aren't | Yes, on `change`: the property becomes the chosen one's `value` |
| `<input>`, `<select>`, `<textarea>` | `value` is set | Yes (`input` for typing, `change` for selects) |
| Any other element | Its text is set (as text, never as HTML) | |

**Two-way** means that when the user changes the field, the property is updated, and so are the other targets. If the property was a number, typed numbers stay numbers. If it was a boolean, radio buttons with the values `true` and `false` keep it one.

## Examples

```
// one-way: the <span> shows the count
#model = {};
bind(this.#model, 'count', 0, this.querySelector('.count'));
this.#model.count += 1;   // the span now shows 1

// two-way: typing in the input updates the model and the <strong>
bind(this.#model, 'name', 'World', this.querySelector('input.name'), this.querySelector('strong.name'));
console.log(this.#model.name); // whatever was typed

// checkbox, plus a function that runs on every change
bind(this.#model, 'subscribed', true, this.querySelector('input[type=checkbox]'), (value) => {
    this.querySelector('.status').textContent = value ? 'Subscribed' : 'Not subscribed';
});

// radio buttons: pass every one in the group. the property is the chosen one's value
bind(this.#model, 'plan', 'free', ...this.querySelectorAll('input[name="plan"]'));

// a form: bind each field, then send the model
bind(this.#form, 'title', '', form.elements.title);
bind(this.#form, 'done', false, form.elements.done);
form.addEventListener('submit', (event) => {
    event.preventDefault();
    save({ title: this.#form.title, done: this.#form.done });
});
```

Binding a property that already exists (like `value` in a `#model = { value: 20 }` object) works too; pass its current value as the initial value:

```
bind(this.#model, 'value', this.#model.value, this.querySelector('#modelValue'));
```

## Limits

- `bind` updates the targets when the property itself is set. Changing something inside the value (like pushing to an array) doesn't update them; set the property again instead (`model.items = [...model.items, item]`).
- To show a list, bind a function and build the list in it.

Please see the `BindingExample` component (`create/Demo/components/BindingExample`) for more examples.
