import '../../components/InventorySummary/index.js';
import '../../components/ItemTable/index.js';

const html = `
<h1 data-localize="dashboardTitle">Dashboard</h1>
<c-inventory-summary></c-inventory-summary>
<div class="heading">
    <h2 data-localize="lowStockTitle">Needs reordering</h2>
    <a href="#/items" data-localize="viewAllItems">View all items</a>
</div>
<c-item-table data-filter="low" data-empty="nothingToReorder"></c-item-table>
`;

export default html;
