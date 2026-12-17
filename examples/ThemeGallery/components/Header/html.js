const html = `
<header>
    <a class="brand" href="#/colors">
        <img src="${moonsault.currentAppPath}favicon.svg" alt="" width="22" height="22">
        <span data-localize="appTitle">Theme Gallery</span>
    </a>
    <h2 class="visually-hidden" data-localize="navLabel">Parts of the theme</h2>
    <nav>
        <a href="#/colors" data-localize="navColors">Colours</a>
        <a href="#/typography" data-localize="navTypography">Typography</a>
        <a href="#/buttons" data-localize="navButtons">Buttons</a>
        <a href="#/forms" data-localize="navForms">Forms</a>
        <a href="#/components" data-localize="navComponents">Components</a>
    </nav>
    <m-theme-switch></m-theme-switch>
</header>`;

export default html;
