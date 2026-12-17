const html = `
<form role="search">
    <label class="field search">
        <span data-localize="searchLabel">Search</span>
        <input type="search" name="q" autocomplete="off" maxlength="80">
    </label>
    <label class="field">
        <span data-localize="categoryLabel">Category</span>
        <select name="category">
            <option value="" data-localize="allCategories">All categories</option>
        </select>
    </label>
    <label class="field">
        <span data-localize="statusLabel">Status</span>
        <select name="status">
            <option value="" data-localize="allStatuses">All statuses</option>
        </select>
    </label>
    <button type="button" class="clear" data-localize="clearFilters">Clear filters</button>
</form>
`;

export default html;
