import '../../components/CheckInDialog/index.js';
import '../../components/CheckOutDialog/index.js';
import '../../components/CheckoutHistory/index.js';

const html = `
<p class="back"><a href="#/equipment" data-localize="backToEquipment">All equipment</a></p>
<p class="loading" data-localize="loading">Loading…</p>
<p class="alert danger" role="alert" hidden></p>

<article hidden>
    <div class="top">
        <img class="photo">
        <div class="about">
            <h1></h1>
            <p class="state"><span class="badge"></span> <span class="holder"></span></p>
            <div class="actions">
                <button type="button" class="primary check-out" data-localize="checkOutButton">Check out</button>
                <button type="button" class="primary check-in" data-localize="checkInButton">Check in</button>
                <button type="button" class="edit" data-localize="editButton">Edit</button>
                <button type="button" class="danger delete" data-localize="deleteButton">Delete item</button>
            </div>
            <h2 data-localize="detailsTitle">Details</h2>
            <dl>
                <dt data-localize="categoryFieldLabel">Category</dt>
                <dd class="category"></dd>
                <dt data-localize="tagLabel">Asset tag</dt>
                <dd class="tag"></dd>
                <dt data-localize="locationLabel">Location</dt>
                <dd class="location"></dd>
                <dt data-localize="conditionLabel">Condition</dt>
                <dd><span class="condition"></span></dd>
                <dt data-localize="descriptionLabel">Description</dt>
                <dd class="description"></dd>
            </dl>
        </div>
    </div>
    <h2 data-localize="historyTitle">Checkout history</h2>
    <c-checkout-history></c-checkout-history>
</article>

<c-check-out-dialog></c-check-out-dialog>
<c-check-in-dialog></c-check-in-dialog>
<dialog class="confirm-delete" aria-labelledby="confirm-delete-title">
    <form method="dialog">
        <h2 id="confirm-delete-title" data-localize="confirmDelete">Delete this item?</h2>
        <p class="alert warning still-out" hidden></p>
        <p class="what"></p>
        <div class="dialog-actions">
            <button value="cancel" data-localize="cancel" autofocus>Cancel</button>
            <button value="delete" class="danger" data-localize="deleteButton">Delete item</button>
        </div>
    </form>
</dialog>
`;

export default html;
