const html = `
<div class="preview">
    <img hidden>
    <canvas role="img" hidden></canvas>
</div>
<div class="choose">
    <label class="field">
        <span data-localize="choosePhoto">Choose a photo</span>
        <input type="file" accept="image/*">
    </label>
    <p class="help" data-localize="photoHelp">Large photos are made smaller before they're saved.</p>
    <p class="alert danger" role="alert" hidden data-localize="photoError">This file can't be used as a photo. Choose a JPEG, PNG, or WebP image.</p>
    <button type="button" class="remove" data-localize="removePhoto">Remove photo</button>
</div>
`;

export default html;
