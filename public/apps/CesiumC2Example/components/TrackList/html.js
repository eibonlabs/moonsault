const html = `
<div class="track-filters">
    <input type="search" class="track-search">
    <select class="track-status">
        <option value="all" data-localize="filterAll">All</option>
        <option value="alert" data-localize="filterAlert">In an area</option>
        <option value="lost" data-localize="filterLost">Lost contact</option>
        <option value="ok" data-localize="filterOk">Normal</option>
    </select>
</div>
<p class="track-count" aria-live="polite"></p>
<ul class="track-rows"></ul>
<p class="track-empty" data-localize="noTracks" hidden>No tracks match.</p>
`;

export default html;
