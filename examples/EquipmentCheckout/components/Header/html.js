import '../LanguagePicker/index.js';

const html = `
<header>
    <a class="brand" href="#/equipment" data-localize="appTitle">Equipment Checkout</a>
    <nav>
        <a href="#/equipment" data-localize="navEquipment">Equipment</a>
        <a href="#/edit-item" data-localize="navAdd">Add item</a>
    </nav>
    <c-language-picker></c-language-picker>
    <m-theme-switch></m-theme-switch>
</header>
`;

export default html;
