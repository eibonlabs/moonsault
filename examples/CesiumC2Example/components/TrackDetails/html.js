const html = `
<div class="details-empty">
    <p data-localize="noSelection">No track selected.</p>
    <p class="hint" data-localize="noSelectionHint">Choose one on the globe or in the track list.</p>
</div>
<div class="details" hidden>
    <header>
        <h2 class="details-name"></h2>
        <div class="details-badges">
            <span class="details-kind"></span>
            <span class="details-status"></span>
        </div>
    </header>
    <dl>
        <dt data-localize="fieldPosition">Position</dt><dd class="details-position"></dd>
        <dt data-localize="fieldAltitude">Altitude</dt><dd class="details-altitude"></dd>
        <dt data-localize="fieldSpeed">Speed</dt><dd class="details-speed"></dd>
        <dt data-localize="fieldHeading">Heading</dt><dd class="details-heading"></dd>
        <dt data-localize="fieldArea">Area</dt><dd class="details-area"></dd>
        <dt data-localize="fieldContact">Last contact</dt><dd class="details-contact"></dd>
        <dt data-localize="fieldId">Track ID</dt><dd class="details-id"></dd>
    </dl>
    <div class="details-actions">
        <button type="button" class="primary fly-to" data-localize="flyTo">Fly to</button>
        <button type="button" class="clear" data-localize="clearSelection">Clear selection</button>
    </div>
</div>
`;

export default html;
