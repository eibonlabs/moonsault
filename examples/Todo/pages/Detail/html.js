const html = `
<h1 data-localize="detailTitle">Todo details</h1>
<p class="loading" data-localize="loadingMessage" hidden>Loading…</p>
<p class="alert danger detail-error" role="alert" hidden></p>
<p class="not-found" data-localize="notFound" hidden>That todo doesn't exist.</p>
<form class="edit" hidden>
    <p>
        <label><span data-localize="titleLabel">Title</span> <input type="text" name="title"></label>
    </p>
    <p>
        <label><input type="checkbox" name="done"> <span data-localize="doneLabel">Done</span></label>
    </p>
    <button type="submit" data-localize="saveButton">Save</button>
    <span class="saved" data-localize="savedMessage" hidden>Saved!</span>
</form>
<p>
    <a href="#/home" data-localize="backLink">Back to the list</a>
    · <a class="next" href="#/detail" data-localize="nextLink">Next todo</a>
</p>
`;

export default html;
