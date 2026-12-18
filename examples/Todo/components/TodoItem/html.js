const html = `
<div class="todo-item">
    <label>
        <input type="checkbox" class="toggle">
        <span class="title"></span>
    </label>
    <a class="details" href="#/detail" data-localize="detailsLink">Details</a>
    <button type="button" class="danger delete" data-localize="deleteButton">Delete</button>
</div>
<p class="alert danger item-error" role="alert" hidden></p>
`;

export default html;
