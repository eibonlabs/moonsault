const html = `
<form class="panel">
    <div class="fields">
        <label>
            <span data-localize="reasonLabel">Reason</span>
            <select name="reason"></select>
        </label>
        <label>
            <span class="amount-label" data-localize="amountLabel">Amount</span>
            <input name="amount" type="number" min="1" step="1" value="1" required>
        </label>
        <label class="wide">
            <span data-localize="noteLabel">Note</span>
            <input name="note" maxlength="120" autocomplete="off">
        </label>
    </div>
    <div class="actions">
        <button type="submit" data-localize="adjustButton">Record</button>
        <p class="success" role="status" hidden data-localize="recorded">Recorded.</p>
        <p class="error" role="alert" hidden></p>
    </div>
</form>
`;

export default html;
