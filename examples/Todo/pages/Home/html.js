import '../../components/AddTodo/index.js';
import '../../components/TodoList/index.js';

const html = `
<h1 data-localize="homeTitle">All todos</h1>
<c-add-todo></c-add-todo>
<p class="added-message" hidden><span data-localize="addedMessage">Added:</span> <strong class="added-title"></strong></p>
<form class="search">
    <label>
        <span data-localize="searchLabel">Search</span>
        <input type="search" name="q" autocomplete="off">
    </label>
    <button type="submit" data-localize="searchButton">Search</button>
    <button type="button" class="clear-search" data-localize="clearSearch">Clear</button>
</form>
<c-todo-list data-filter="all" data-on-hash-change="refresh"></c-todo-list>
`;

export default html;
