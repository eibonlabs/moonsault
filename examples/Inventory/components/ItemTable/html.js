const html = `
<p class="status muted" data-localize="loading">Loading…</p>
<p class="error" role="alert" hidden data-localize="loadError">The inventory couldn't be loaded. Try again in a moment.</p>
<div class="table-wrap panel" hidden>
    <table>
        <thead>
            <tr>
                <th scope="col" data-localize="colSku">SKU</th>
                <th scope="col" data-localize="colName">Name</th>
                <th scope="col" data-localize="colCategory">Category</th>
                <th scope="col" data-localize="colLocation">Location</th>
                <th scope="col" class="number" data-localize="colQuantity">Quantity</th>
                <th scope="col" class="number" data-localize="colValue">Value</th>
            </tr>
        </thead>
        <tbody></tbody>
    </table>
</div>
<p class="empty muted" hidden data-localize="noItems">No items match.</p>
`;

export default html;
