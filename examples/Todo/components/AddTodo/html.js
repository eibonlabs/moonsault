const html = `
<form class="add-todo">
    <label>
        <span data-localize="addLabel">New todo</span>
        <input type="text" name="title" autocomplete="off">
    </label>
    <button type="submit" data-localize="addButton">Add</button>
    <small><span class="chars-left">0</span> <span data-localize="charsLeft">characters left</span></small>
</form>
`;

export default html;
