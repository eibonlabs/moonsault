const html = `
<button type="button" class="primary launcher-button" aria-haspopup="true" aria-expanded="false" aria-controls="launcher-menu"><span class="launcher-label" data-localize="launcherButton">Apps</span></button>
<div class="launcher-menu" id="launcher-menu" hidden>
    <h2 class="launcher-title" data-localize="launcherTitle">Apps</h2>
    <ul class="launcher-apps"></ul>
    <p class="launcher-empty" hidden data-localize="launcherEmpty">There are no other apps yet.</p>
    <p class="launcher-error" hidden data-localize="launcherError">The list of apps couldn't be loaded.</p>
</div>
`;

export default html;
