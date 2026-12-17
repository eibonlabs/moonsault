const html = `
<dialog aria-labelledby="check-in-title">
    <form>
        <h2 id="check-in-title"></h2>
        <fieldset>
            <legend data-localize="conditionLabel">Condition</legend>
            <label><input type="radio" name="condition" value="good" required> <span data-localize="condition_good">Good</span></label>
            <label><input type="radio" name="condition" value="repair"> <span data-localize="condition_repair">Needs repair</span></label>
            <label><input type="radio" name="condition" value="damaged"> <span data-localize="condition_damaged">Damaged</span></label>
        </fieldset>
        <label class="field">
            <span data-localize="noteLabel">Note (optional)</span>
            <textarea name="note" rows="3" maxlength="500"></textarea>
        </label>
        <p class="alert danger" role="alert" hidden></p>
        <div class="dialog-actions">
            <button type="button" class="cancel" data-localize="cancel">Cancel</button>
            <button type="submit" data-localize="checkInButton">Check in</button>
        </div>
    </form>
</dialog>
`;

export default html;
