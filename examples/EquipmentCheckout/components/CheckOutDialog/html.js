const html = `
<dialog aria-labelledby="check-out-title">
    <form>
        <h2 id="check-out-title"></h2>
        <p class="alert warning" hidden></p>
        <label class="field">
            <span data-localize="personLabel">Person</span>
            <input name="person" required maxlength="80" pattern=".*\\S.*" autocomplete="off">
        </label>
        <label class="field">
            <span data-localize="dueLabel">Due back</span>
            <input name="due" type="date" required>
        </label>
        <p class="alert danger" role="alert" hidden></p>
        <div class="dialog-actions">
            <button type="button" class="cancel" data-localize="cancel">Cancel</button>
            <button type="submit" data-localize="checkOutButton">Check out</button>
        </div>
    </form>
</dialog>
`;

export default html;
