const html = `
<form class="panel" novalidate>
    <div class="fields">
        <label>
            <span data-localize="fieldSku">SKU</span>
            <input name="sku" required maxlength="24" pattern="[A-Za-z0-9][A-Za-z0-9\\-]{1,23}" autocomplete="off">
        </label>
        <label class="wide">
            <span data-localize="fieldName">Name</span>
            <input name="name" required maxlength="80" autocomplete="off">
        </label>
        <label>
            <span data-localize="fieldCategory">Category</span>
            <input name="category" required maxlength="40" list="item-form-categories" autocomplete="off">
            <datalist id="item-form-categories"></datalist>
        </label>
        <label>
            <span data-localize="fieldLocation">Location</span>
            <input name="location" maxlength="40" autocomplete="off">
        </label>
        <label>
            <span data-localize="fieldQuantity">Starting quantity</span>
            <input name="quantity" type="number" min="0" step="1" value="0" required>
        </label>
        <label>
            <span data-localize="fieldReorderLevel">Reorder at</span>
            <input name="reorderLevel" type="number" min="0" step="1" value="0" required>
        </label>
        <label>
            <span data-localize="fieldUnitPrice">Unit price</span>
            <input name="unitPrice" type="number" min="0" step="0.01" value="0" required>
        </label>
    </div>
    <div class="actions">
        <button type="submit" data-localize="addButton" disabled>Add item</button>
        <p class="error" role="alert" hidden></p>
        <p class="success" role="status" hidden><span data-localize="itemAdded">Added:</span> <a class="added-link"></a></p>
    </div>
</form>
`;

export default html;
