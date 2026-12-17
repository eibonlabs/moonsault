const html = `
<p class="error" role="alert" hidden data-localize="loadError">The inventory couldn't be loaded. Try again in a moment.</p>
<dl class="cards">
    <div class="card">
        <dt data-localize="summaryItems">Items</dt>
        <dd class="items">–</dd>
    </div>
    <div class="card">
        <dt data-localize="summaryUnits">Units in stock</dt>
        <dd class="units">–</dd>
    </div>
    <div class="card">
        <dt data-localize="summaryValue">Stock value</dt>
        <dd class="value">–</dd>
    </div>
    <div class="card attention">
        <dt data-localize="summaryLow">Low or out of stock</dt>
        <dd class="low">–</dd>
    </div>
</dl>
`;

export default html;
