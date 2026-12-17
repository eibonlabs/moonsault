import '../../components/PhotoPicker/index.js';

const html = `
<h1></h1>
<p class="loading" hidden data-localize="loading">Loading…</p>
<form class="panel" hidden>
    <div class="fields">
        <label class="field wide">
            <span data-localize="nameLabel">Name</span>
            <input name="name" required maxlength="80" pattern=".*\\S.*" autocomplete="off">
        </label>
        <label class="field">
            <span data-localize="categoryFieldLabel">Category</span>
            <select name="category" required></select>
        </label>
        <label class="field">
            <span data-localize="tagLabel">Asset tag</span>
            <input name="tag" maxlength="40" autocomplete="off">
        </label>
        <label class="field">
            <span data-localize="locationLabel">Location</span>
            <input name="location" maxlength="60" autocomplete="off">
        </label>
        <label class="field">
            <span data-localize="conditionLabel">Condition</span>
            <select name="condition" required></select>
        </label>
        <label class="field wide">
            <span data-localize="descriptionLabel">Description</span>
            <textarea name="description" rows="3" maxlength="500"></textarea>
        </label>
    </div>
    <fieldset>
        <legend data-localize="photoLabel">Photo</legend>
        <c-photo-picker></c-photo-picker>
    </fieldset>
    <div class="actions">
        <button type="submit" data-localize="saveButton">Save</button>
        <button type="button" class="cancel" data-localize="cancel">Cancel</button>
    </div>
</form>
<p class="alert danger" role="alert" hidden></p>
`;

export default html;
