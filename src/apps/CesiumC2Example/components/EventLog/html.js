const html = `
<div class="event-tools">
    <select class="event-filter">
        <option value="all" data-localize="eventsAll">All events</option>
        <option value="important" data-localize="eventsImportant">Warnings and losses</option>
    </select>
    <button type="button" class="quiet event-clear" data-localize="eventsClear">Clear</button>
</div>
<ol class="event-rows" aria-live="polite"></ol>
<p class="event-empty" data-localize="noEvents" hidden>No events yet.</p>
`;

export default html;
