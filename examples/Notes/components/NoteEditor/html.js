const html = `
<p class="note-editor-empty"></p>
<form class="note-editor-form" hidden>
    <div class="note-editor-bar">
        <button type="button" class="note-editor-back">
            <span aria-hidden="true">‹</span>
            <span data-localize="backToList">All notes</span>
        </button>
        <span class="note-editor-status" role="status" aria-live="polite"></span>
        <button type="button" class="danger note-editor-delete" data-localize="deleteNote">Delete</button>
    </div>
    <p class="note-editor-notice" hidden>
        <span class="note-editor-notice-text"></span>
        <button type="button" class="note-editor-reload" data-localize="showChanges">Show the changes</button>
        <button type="button" class="note-editor-keep" data-localize="keepMine">Keep mine</button>
    </p>
    <label>
        <span class="visually-hidden" data-localize="titleLabel">Title</span>
        <input class="note-editor-title" name="title" autocomplete="off">
    </label>
    <label class="note-editor-body-label">
        <span class="visually-hidden" data-localize="bodyLabel">Note</span>
        <textarea class="note-editor-body" name="body"></textarea>
    </label>
    <p class="note-editor-meta"></p>
</form>
<dialog class="note-editor-confirm" aria-labelledby="note-editor-confirm-title">
    <form method="dialog">
        <h2 id="note-editor-confirm-title" data-localize="deleteNoteTitle">Delete note?</h2>
        <p class="note-editor-confirm-text"></p>
        <div class="note-editor-confirm-buttons">
            <button value="cancel" data-localize="cancel" autofocus>Cancel</button>
            <button value="delete" class="danger" data-localize="deleteNote">Delete</button>
        </div>
    </form>
</dialog>
`;

export default html;
