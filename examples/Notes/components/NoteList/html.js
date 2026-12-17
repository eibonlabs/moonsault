const html = `
<div class="note-list-tools">
    <button type="button" class="primary note-list-new">
        <span aria-hidden="true">+</span>
        <span data-localize="newNote">New note</span>
    </button>
    <label class="note-list-search">
        <span class="visually-hidden" data-localize="searchLabel">Search notes</span>
        <input type="search" name="search" autocomplete="off">
    </label>
</div>
<ul class="note-list-items"></ul>
<p class="note-list-empty" hidden></p>
`;

export default html;
