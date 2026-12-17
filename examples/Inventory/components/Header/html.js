import '../LanguagePicker/index.js';

const html = `
<header>
    <a class="brand" href="#/dashboard" data-localize="appTitle">Inventory</a>
    <nav>
        <a href="#/dashboard" data-localize="navDashboard">Dashboard</a>
        <a href="#/items" data-localize="navItems">Items</a>
    </nav>
    <c-language-picker></c-language-picker>
    <m-theme-switch></m-theme-switch>
</header>`;

export default html;
