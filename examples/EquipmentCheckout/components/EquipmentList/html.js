const html = `
<p class="status muted" data-localize="loading">Loading…</p>
<div class="alert danger error" role="alert" hidden>
    <span data-localize="loadError">The equipment couldn't be loaded. What's shown may be out of date.</span>
    <button type="button" class="retry" data-localize="tryAgain">Try again</button>
</div>
<p class="count muted" role="status" hidden></p>
<ul class="items"></ul>
<p class="no-matches panel" hidden data-localize="noMatches">No equipment matches these filters.</p>
<p class="no-equipment panel" hidden data-localize="noEquipment">There's no equipment yet. Add the first item to start.</p>
`;

export default html;
