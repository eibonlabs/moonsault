const html = `
<h3>Data Binding Example</h3>

<div>
    <h4>Single prop data binding</h4>
    <span class="test"></span> (Updates every 1000ms)<br/>
    <input class="test2" value="" aria-label="Single value" /> (Updates every 1500ms)<br/>
    <h4>Object Data Binding</h4>
    <button id="decrement" type="button" aria-label="Decrease value">-</button>
    <span id="modelValue"></span>
    <button id="increment" type="button" aria-label="Increase value">+</button>
    <h4>Nested Data Binding</h4>
    <button id="nestedDecrement" type="button" aria-label="Decrease nested value">-</button>
    <input id="nestedValue" value="" aria-label="Nested value"/>
    <button id="nestedIncrement" type="button" aria-label="Increase nested value">+</button>
    <h4>Two-way Binding</h4>
    <p>Form fields update the model as you type, and every bound element follows.</p>
    <label>Name <input class="name-input" /></label>
    <p>Hello, <strong class="name-output"></strong>!</p>
    <label><input type="checkbox" class="subscribed-input" /> Subscribed</label>
    <span class="subscribed-output"></span>
</div>
`;

export default html;