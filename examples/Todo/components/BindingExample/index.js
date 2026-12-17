const componentName = 'c-binding-example';

import { buildComponent } from '../../../../lib/moonsault.js';
import { bind } from '../../../../lib/bind.js';

import html from './html.js';
import css from './css.js';

// web component
customElements.define(componentName, class extends HTMLElement {

    /**
     * Logs a bound value; bound to test3 as an example of a callback target.
     *
     * @param {*} value - The new value.
     */
    exampleCallback(value) {
        console.log(`Passed the value to a callback ${value}`);
    };

    #exampleVars = {};
    #timers = [];

    #model = {
        value: 20,
        value2: 30,
        nestedObject: {
            nestedValue: 40,
            nestedValue2: 50
        }
    };

    /**
     * Adds 1 to the model's value (the bound elements show the change).
     */
    increment() {
        this.#model.value += 1;
    };

    /**
     * Subtracts 1 from the model's value (the bound elements show the change).
     */
    decrement() {
        this.#model.value -= 1;
    };

    /**
     * Adds 1 to the nested object's value (the bound elements show the change).
     */
    nestedIncrement() {
        this.#model.nestedObject.nestedValue += 1;
    };

    /**
     * Subtracts 1 from the nested object's value (the bound elements show the change).
     */
    nestedDecrement() {
        this.#model.nestedObject.nestedValue -= 1;
    };

    // connect component
    connectedCallback() {
        if (buildComponent(html, css, this)) {
            console.info('Binding Example Component Connected');

            bind(this.#exampleVars, "test", 0, this.querySelector(".test"));
            bind(this.#exampleVars, "test2", 0, this.querySelector(".test2"));
            bind(this.#exampleVars, "test3", 0, this.exampleCallback);

            bind(this.#model, "value", this.#model.value, this.querySelector("#modelValue"));

            bind(
                this.#model.nestedObject,
                "nestedValue",
                this.#model.nestedObject.nestedValue,
                this.querySelector("#nestedValue")
            );

            // two-way binding: the input updates the model, and the model updates
            // every target (here an input and a <strong>)
            bind(this.#model, "name", "World", this.querySelector(".name-input"), this.querySelector(".name-output"));

            // checkboxes are bound to their checked state; a callback can show the value too
            bind(this.#model, "subscribed", true, this.querySelector(".subscribed-input"), (value) => {
                this.querySelector(".subscribed-output").textContent = value ? "(yes)" : "(no)";
            });

            this.querySelector("#increment").addEventListener("click", () => {
                this.increment();
            });

            this.querySelector("#decrement").addEventListener("click", () => {
                this.decrement();
            });

            this.querySelector("#nestedIncrement").addEventListener("click", () => {
                this.nestedIncrement();
            });

            this.querySelector("#nestedDecrement").addEventListener("click", () => {
                this.nestedDecrement();
            });
        }

        this.disconnectedCallback();
        this.#timers = [
            setInterval(() => {
                this.#exampleVars.test += 1;
            }, 1000),
            setInterval(() => {
                this.#exampleVars.test2 += 2;
            }, 1500),
            setInterval(() => {
                this.#exampleVars.test3 += 1;
            }, 2500),
        ];
    }

    disconnectedCallback() {
        for (const timer of this.#timers) {
            clearInterval(timer);
        }
        this.#timers = [];
    }
});