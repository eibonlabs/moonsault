import { icons } from '../../icons.js';

const html = `
<header class="page-intro">
    <h1 data-localize="buttonsTitle">Buttons</h1>
    <p data-localize="buttonsIntro"></p>
    <p class="pressed" role="status" aria-live="polite" data-localize="pressedNothing"></p>
</header>

<section class="section">
    <h2 data-localize="rolesTitle">Roles</h2>
    <div class="grid roles">
        <div class="panel role">
            <button type="button" data-localize="roleDefault">Default</button>
            <p class="section-note"><code>&lt;button&gt;</code> <span data-localize="roleDefaultNote"></span></p>
        </div>
        <div class="panel role">
            <button type="button" class="primary" data-localize="rolePrimary">Primary</button>
            <p class="section-note"><code>class="primary"</code> <span data-localize="rolePrimaryNote"></span></p>
        </div>
        <div class="panel role">
            <button type="button" class="danger" data-localize="roleDanger">Danger</button>
            <p class="section-note"><code>class="danger"</code> <span data-localize="roleDangerNote"></span></p>
        </div>
        <div class="panel role">
            <button type="button" class="quiet" data-localize="roleQuiet">Quiet</button>
            <p class="section-note"><code>class="quiet"</code> <span data-localize="roleQuietNote"></span></p>
        </div>
    </div>
</section>

<section class="section">
    <h2 data-localize="statesButtonsTitle">States</h2>
    <p class="section-note" data-localize="statesButtonsNote"></p>
    <div class="panel row">
        <button type="button" disabled data-localize="roleDefault">Default</button>
        <button type="button" class="primary" disabled data-localize="rolePrimary">Primary</button>
        <button type="button" class="danger" disabled data-localize="roleDanger">Danger</button>
        <button type="button" class="quiet" disabled data-localize="roleQuiet">Quiet</button>
        <span class="divider" aria-hidden="true"></span>
        <button type="button" class="primary busy-demo">${icons.save}<span data-localize="saveChanges">Save changes</span></button>
    </div>
</section>

<section class="section">
    <h2 data-localize="iconsTitle">With icons</h2>
    <div class="panel row">
        <button type="button" class="primary">${icons.plus}<span data-localize="newItem">New item</span></button>
        <button type="button">${icons.edit}<span data-localize="edit">Edit</span></button>
        <button type="button">${icons.download}<span data-localize="export">Export</span></button>
        <button type="button" class="danger">${icons.trash}<span data-localize="delete">Delete</span></button>
        <button type="button" class="quiet">${icons.copy}<span data-localize="copyLink">Copy link</span></button>
    </div>
</section>

<section class="section">
    <h2 data-localize="toolbarTitle">A toolbar</h2>
    <p class="section-note" data-localize="toolbarNote"></p>
    <div class="toolbar" role="toolbar">
        <button type="button" class="quiet icon" aria-pressed="false">${icons.bold}<span class="visually-hidden" data-localize="bold">Bold</span></button>
        <button type="button" class="quiet icon" aria-pressed="false">${icons.italic}<span class="visually-hidden" data-localize="italic">Italic</span></button>
        <button type="button" class="quiet icon" aria-pressed="false">${icons.list}<span class="visually-hidden" data-localize="bulletList">Bulleted list</span></button>
        <span class="divider" aria-hidden="true"></span>
        <div class="segmented" role="group">
            <button type="button" aria-pressed="true">${icons.alignLeft}<span class="visually-hidden" data-localize="alignLeft">Left</span></button>
            <button type="button" aria-pressed="false">${icons.alignCenter}<span class="visually-hidden" data-localize="alignCenter">Centre</span></button>
            <button type="button" aria-pressed="false">${icons.alignRight}<span class="visually-hidden" data-localize="alignRight">Right</span></button>
        </div>
        <span class="spacer"></span>
        <button type="button" class="quiet icon">${icons.search}<span class="visually-hidden" data-localize="search">Search</span></button>
        <button type="button" class="primary" data-localize="publish">Publish</button>
    </div>
</section>

<section class="section">
    <h2 data-localize="inputButtonsTitle">Input buttons</h2>
    <p class="section-note" data-localize="inputButtonsNote"></p>
    <form class="panel row input-buttons">
        <input type="button" value="input type=button">
        <input type="reset" value="input type=reset">
        <input type="submit" value="input type=submit">
    </form>
</section>
`;

export default html;
