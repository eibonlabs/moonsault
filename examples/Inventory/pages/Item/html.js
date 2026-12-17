import '../../components/StockAdjuster/index.js';
import '../../components/MovementHistory/index.js';

const html = `
<a href="#/items" class="back" data-localize="backToItems">← All items</a>
<p class="status muted" data-localize="loading">Loading…</p>
<p class="not-found error" role="alert" hidden data-localize="notFound">This item doesn't exist. It may have been deleted.</p>
<p class="load-error error" role="alert" hidden data-localize="loadError">The inventory couldn't be loaded. Try again in a moment.</p>

<article class="item" hidden>
    <header>
        <h1 class="title"></h1>
        <p class="stock"><span data-localize="inStock">In stock</span>: <strong class="quantity"></strong><span class="badge" hidden></span></p>
    </header>

    <h2 data-localize="adjustTitle">Adjust stock</h2>
    <c-stock-adjuster></c-stock-adjuster>

    <h2 data-localize="detailsTitle">Details</h2>
    <form class="details panel">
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
                <input name="category" required maxlength="40" autocomplete="off">
            </label>
            <label>
                <span data-localize="fieldLocation">Location</span>
                <input name="location" maxlength="40" autocomplete="off">
            </label>
            <label>
                <span data-localize="fieldReorderLevel">Reorder at</span>
                <input name="reorderLevel" type="number" min="0" step="1" required>
            </label>
            <label>
                <span data-localize="fieldUnitPrice">Unit price</span>
                <input name="unitPrice" type="number" min="0" step="0.01" required>
            </label>
        </div>
        <div class="actions">
            <button type="submit" data-localize="saveButton">Save</button>
            <p class="saved success" role="status" hidden data-localize="saved">Saved.</p>
            <p class="error" role="alert" hidden></p>
            <button type="button" class="danger delete" data-localize="deleteButton">Delete item</button>
        </div>
    </form>

    <h2 data-localize="historyTitle">History</h2>
    <c-movement-history></c-movement-history>
</article>

<dialog class="confirm-delete" aria-labelledby="confirm-delete-title">
    <form method="dialog">
        <h2 id="confirm-delete-title" data-localize="confirmDelete">Delete this item and its history?</h2>
        <p data-localize="confirmDeleteText">This can't be undone.</p>
        <div class="dialog-actions">
            <button value="cancel" data-localize="cancel" autofocus>Cancel</button>
            <button value="delete" class="danger" data-localize="deleteButton">Delete item</button>
        </div>
    </form>
</dialog>
`;

export default html;
