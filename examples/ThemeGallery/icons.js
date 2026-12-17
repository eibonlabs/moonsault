// line icons, drawn with the text colour (currentColor), for buttons
/**
 * Makes a line icon's SVG markup, drawn with the text colour (currentColor).
 *
 * @param {string} paths - The SVG elements to draw, in a 20 by 20 box.
 * @returns {string} The SVG markup.
 */
const icon = (paths) => `<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;

const icons = {
    plus: icon('<path d="M10 4v12M4 10h12"/>'),
    save: icon('<path d="M4 4h9l3 3v9H4z"/><path d="M7 4v4h6V4M7 16v-5h6v5"/>'),
    trash: icon('<path d="M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10"/>'),
    edit: icon('<path d="M13 4l3 3-8 8H5v-3z"/>'),
    copy: icon('<rect x="7" y="7" width="9" height="9" rx="1.5"/><path d="M4 13V4h9"/>'),
    bold: icon('<path d="M6 4h5a3 3 0 0 1 0 6H6zM6 10h6a3 3 0 0 1 0 6H6z"/>'),
    italic: icon('<path d="M9 4h6M5 16h6M12 4l-4 12"/>'),
    list: icon('<path d="M8 6h8M8 10h8M8 14h8M4 6h.01M4 10h.01M4 14h.01"/>'),
    alignLeft: icon('<path d="M4 5h12M4 9h8M4 13h12M4 17h8"/>'),
    alignCenter: icon('<path d="M4 5h12M6 9h8M4 13h12M6 17h8"/>'),
    alignRight: icon('<path d="M4 5h12M8 9h8M4 13h12M8 17h8"/>'),
    download: icon('<path d="M10 4v9M6 9l4 4 4-4M4 16h12"/>'),
    search: icon('<circle cx="9" cy="9" r="5"/><path d="M13 13l3 3"/>')
};

export { icons };
