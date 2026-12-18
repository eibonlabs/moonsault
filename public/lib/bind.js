/**
 * @module bind
 * @description Data binding: `bind(object, key, initialValue, ...targets)` shows a value
 * in elements or passes it to callbacks whenever it changes. Form fields
 * (inputs, selects, text areas, checkboxes, radio buttons) are kept in step
 * both ways, so typing in one changes the object too. Callbacks get
 * `(value, object)`.
 */

/**
 * Whether a target is a form field, whose value `bind()` keeps in step both ways.
 *
 * @param {*} target - An element or a callback.
 * @returns {boolean} True for <input>, <select> and <textarea> elements.
 */
const isFormField = (target) =>
    (typeof HTMLInputElement !== 'undefined' && target instanceof HTMLInputElement)
    || (typeof HTMLSelectElement !== 'undefined' && target instanceof HTMLSelectElement)
    || (typeof HTMLTextAreaElement !== 'undefined' && target instanceof HTMLTextAreaElement);

/**
 * Whether a target is a checkbox, which `bind()` keeps in step through
 * `checked` instead of `value`.
 *
 * @param {*} target - An element or a callback.
 * @returns {boolean} True for checkboxes.
 */
const isCheckbox = (target) => isFormField(target) && target.type === 'checkbox';

/**
 * Whether a target is a radio button. The radio buttons of a group are bound
 * together: the property holds the `value` of the chosen one.
 *
 * @param {*} target - An element or a callback.
 * @returns {boolean} True for radio buttons.
 */
const isRadio = (target) => isFormField(target) && target.type === 'radio';

/**
 * Shows a value in a target.
 *
 * @param {*} target - Element or callback.
 * @param {*} value - The value.
 * @param {object} context - The object the property belongs to.
 */
const show = (target, value, context) => {
    if (typeof target === 'function') {
        target(value, context);
    } else if (isCheckbox(target)) {
        target.checked = Boolean(value);
    } else if (isRadio(target)) {
        target.checked = target.value === String(value ?? '');
    } else if (isFormField(target)) {
        target.value = value ?? '';
    } else if ('textContent' in target) {
        target.textContent = value ?? '';
    }
};

/**
 * Reads the value a user entered in a form field. Numbers stay numbers when
 * the property holds (or started with) a number, and the radio buttons `true` and
 * `false` give a boolean when it holds (or started with) a boolean.
 *
 * @param {HTMLElement} field - The form field.
 * @param {*} current - The property's current value.
 * @param {object} [hints] - Type hints from the initial value.
 * @param {boolean} [hints.expectNumber=false]
 * @param {boolean} [hints.expectBoolean=false]
 * @returns {*}
 */
const read = (field, current, { expectNumber = false, expectBoolean = false } = {}) => {
    if (isCheckbox(field)) {
        return field.checked;
    }
    if (isRadio(field) && (expectBoolean || typeof current === 'boolean') && ['true', 'false'].includes(field.value)) {
        return field.value === 'true';
    }
    if ((expectNumber || typeof current === 'number') && field.value.trim() !== '' && !Number.isNaN(Number(field.value))) {
        return Number(field.value);
    }
    return field.value;
};

/**
 * Binds a property on an object to elements and/or callbacks.
 * Whenever the property is set, every target is updated:
 *
 * - a callback is called with the new value (and the object),
 * - a checkbox is checked or unchecked,
 * - a radio button is checked when its `value` is the property's value (pass
 *   every radio button of the group),
 * - another form field (`<input>`, `<select>`, `<textarea>`) gets the value,
 * - any other element gets the value as its text.
 *
 * Form fields also work the other way: when the user changes the field, the
 * property is updated (and so are the other targets).
 *
 * @param {object} context - The object that holds the data model.
 * @param {string} propName - Name of the property to bind.
 * @param {*} initialValue - Initial value to set on the model.
 * @param {...(HTMLElement|Function|Array)} targets - One or more elements or
 *   callbacks (or an array of them).
 * @returns {function(): void} A function that detaches the binding's form-field listeners and releases its targets.
 * @throws {TypeError} If context isn't an object, or propName isn't a non-empty string.
 * @throws {Error} If there are no targets, or one of them is null, undefined, or primitive.
 */
const bind = (context, propName, initialValue, ...targets) => {
    // Argument validation
    if (!context || typeof context !== 'object') {
        throw new TypeError('context must be an object');
    }
    if (typeof propName !== 'string' || propName.length === 0) {
        throw new TypeError('propName must be a non-empty string');
    }
    targets = targets.flat();
    if (targets.length === 0 || targets.some((target) => target == null || (typeof target !== 'object' && typeof target !== 'function'))) {
        throw new Error('elementOrCallback cannot be null or undefined');
    }

    // the value lives here, not on the object
    let value;
    let expectNumber = typeof initialValue === 'number';
    let expectBoolean = typeof initialValue === 'boolean';

    // update every target, except the form field the change came from
    const update = (source) => {
        for (const target of targets) {
            if (target !== source) {
                show(target, value, context);
            }
        }
    };

    Object.defineProperty(context, propName, {
        enumerable: true,
        configurable: true,
        set: (newValue) => {
            value = newValue;
            if (typeof newValue === 'number') {
                expectNumber = true;
                expectBoolean = false;
            } else if (typeof newValue === 'boolean') {
                expectBoolean = true;
                expectNumber = false;
            } else if (newValue !== '' && newValue != null) {
                expectNumber = false;
                expectBoolean = false;
            }
            update(null);
        },
        get: () => value,
    });

    // changes made by the user in form fields update the property
    const cleanups = [];
    for (const target of targets) {
        if (isFormField(target) && typeof target.addEventListener === 'function') {
            const isSelect = typeof HTMLSelectElement !== 'undefined' && target instanceof HTMLSelectElement;
            const eventName = isCheckbox(target) || isRadio(target) || isSelect ? 'change' : 'input';
            const onInput = () => {
                value = read(target, value, { expectNumber, expectBoolean });
                update(target);
            };
            target.addEventListener(eventName, onInput);
            if (typeof target.removeEventListener === 'function') {
                cleanups.push(() => target.removeEventListener(eventName, onInput));
            }
        }
    }

    // Initialize with the provided value
    context[propName] = initialValue;

    return () => {
        for (const cleanup of cleanups) {
            cleanup();
        }
        cleanups.length = 0;
        targets.length = 0;
    };
};

export { bind };
