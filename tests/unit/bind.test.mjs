// Data binding (src/lib/bind.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';

// Minimal DOM stand-ins for the form field checks in bind.js
class EventTargetMock {
  constructor() { this.listeners = {}; }
  addEventListener(name, fn) { (this.listeners[name] ||= []).push(fn); }
  fire(name) { (this.listeners[name] || []).forEach((fn) => fn()); }
}
class HTMLInputElement extends EventTargetMock { constructor(type = 'text') { super(); this.type = type; this.value = ''; this.checked = false; } }
class HTMLSelectElement extends EventTargetMock { constructor() { super(); this.value = ''; } }
class HTMLTextAreaElement extends EventTargetMock { constructor() { super(); this.value = ''; } }
globalThis.HTMLInputElement = HTMLInputElement;
globalThis.HTMLSelectElement = HTMLSelectElement;
globalThis.HTMLTextAreaElement = HTMLTextAreaElement;

const { bind } = await import('../../src/lib/bind.js');

test('inputs show the value', () => {
    const context1 = {};
    const inputMock = new HTMLInputElement();
    bind(context1, 'name', 'Alice', inputMock);
    assert.equal(inputMock.value, 'Alice');
    context1.name = 'Bob';
    assert.equal(inputMock.value, 'Bob');
});

test('other elements show the value as text', () => {
    const context2 = {};
    const divMock = { textContent: '' };
    bind(context2, 'title', 'Hello', divMock);
    assert.equal(divMock.textContent, 'Hello');
    context2.title = 'World';
    assert.equal(divMock.textContent, 'World');
});

test('callbacks get the value and the object', () => {
    const context3 = {};
    let calledWith = null;
    let calledContext = null;
    bind(context3, 'count', 1, (v, ctx) => { calledWith = v; calledContext = ctx; });
    assert.equal(calledWith, 1);
    context3.count = 5;
    assert.equal(calledWith, 5);
    assert.equal(calledContext, context3);
});

test('Non-form elements that have a `value` property (like <button> or <li>) get text, not value', () => {
    const buttonMock = { value: 'unchanged', textContent: '' };
    bind({}, 'label', 'Save', buttonMock);
    assert.equal(buttonMock.textContent, 'Save');
    assert.equal(buttonMock.value, 'unchanged');
});

test('No hidden _prop field is added to the object', () => {
    const context4 = {};
    bind(context4, 'x', 1, { textContent: '' });
    assert.deepEqual(Object.keys(context4), ['x']);
});

test('Two-way: typing in an input updates the model and the other targets', () => {
    const context5 = {};
    const nameInput = new HTMLInputElement();
    const nameOutput = { textContent: '' };
    bind(context5, 'name', 'World', nameInput, nameOutput);
    assert.equal(nameOutput.textContent, 'World');
    nameInput.value = 'Moon';
    nameInput.fire('input');
    assert.equal(context5.name, 'Moon');
    assert.equal(nameOutput.textContent, 'Moon');
});

test('Numbers stay numbers when typed into an input', () => {
    const context6 = {};
    const numberInput = new HTMLInputElement();
    bind(context6, 'count', 3, numberInput);
    numberInput.value = '42';
    numberInput.fire('input');
    assert.equal(context6.count, 42);
});

test('Checkboxes are bound to checked, and update the model on change', () => {
    const context7 = {};
    const checkbox = new HTMLInputElement('checkbox');
    bind(context7, 'done', true, checkbox);
    assert.equal(checkbox.checked, true);
    context7.done = false;
    assert.equal(checkbox.checked, false);
    checkbox.checked = true;
    checkbox.fire('change');
    assert.equal(context7.done, true);
});

test('Radio buttons are bound as a group: the property is the chosen one\'s value', () => {
    const radio = (value) => Object.assign(new HTMLInputElement('radio'), { value });
    const choose = (chosen, group) => {
        group.forEach((option) => { option.checked = option === chosen; });
        chosen.fire('change'); // browsers only send it to the chosen one
    };

    const model = {};
    const [free, team] = [radio('free'), radio('team')];
    const output = { textContent: '' };
    bind(model, 'plan', 'free', free, team, output);
    assert.deepEqual([free.checked, team.checked], [true, false]);
    choose(team, [free, team]);
    assert.equal(model.plan, 'team');
    assert.equal(output.textContent, 'team');
    model.plan = 'free';
    assert.deepEqual([free.checked, team.checked], [true, false]);
    model.plan = null;
    assert.deepEqual([free.checked, team.checked], [false, false]);

    // a yes or no question stays a boolean ("false" would be truthy)
    const [yes, no] = [radio('true'), radio('false')];
    bind(model, 'agreed', true, yes, no);
    assert.deepEqual([yes.checked, no.checked], [true, false]);
    choose(no, [yes, no]);
    assert.equal(model.agreed, false);
});

test('Selects update the model on change', () => {
    const context8 = {};
    const select = new HTMLSelectElement();
    bind(context8, 'language', 'en', select);
    select.value = 'es';
    select.fire('change');
    assert.equal(context8.language, 'es');
});

test('Targets can also be passed as an array', () => {
    const context9 = {};
    const a = { textContent: '' };
    const b = { textContent: '' };
    bind(context9, 'v', 'x', [a, b]);
    assert.equal(a.textContent + b.textContent, 'xx');
});

test('Missing targets are an error', () => {
    assert.throws(() => bind({}, 'v', 1, null));
    assert.throws(() => bind({}, 'v', 1));
});
