import '../../components/ItemForm/index.js';
import '../../components/ItemTable/index.js';

const html = `
<h1 data-localize="itemsTitle">Items</h1>
<form class="filters" role="search">
    <label>
        <span data-localize="searchLabel">Search</span>
        <input type="search" name="q" autocomplete="off">
    </label>
    <label>
        <span data-localize="categoryLabel">Category</span>
        <select name="category">
            <option value="" data-localize="allCategories">All categories</option>
        </select>
    </label>
    <label class="inline">
        <input type="checkbox" name="low" value="1">
        <span data-localize="lowOnlyLabel">Low stock only</span>
    </label>
    <button type="submit" data-localize="applyFilters">Apply</button>
    <button type="button" class="secondary clear" data-localize="clearFilters">Clear</button>
</form>
<c-item-table data-on-hash-change="render"></c-item-table>
<details class="add">
    <summary data-localize="addItemTitle">Add an item</summary>
    <c-item-form></c-item-form>
</details>
`;

export default html;
