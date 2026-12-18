import '../../components/LanguagePicker/index.js';

const html = `
<h1 data-localize="settingsTitle">Settings</h1>
<c-language-picker></c-language-picker>
<p><button type="button" class="danger reset" data-localize="resetButton">Reset to the sample todos</button></p>
<p class="alert danger settings-error" role="alert" hidden></p>
<dialog class="confirm-reset" aria-labelledby="confirm-reset-title">
    <form method="dialog">
        <h2 id="confirm-reset-title" data-localize="confirmResetTitle">Reset todos?</h2>
        <p data-localize="confirmResetText">This replaces the current list with the sample todos.</p>
        <div class="dialog-actions">
            <button value="cancel" data-localize="cancelButton" autofocus>Cancel</button>
            <button value="reset" class="danger" data-localize="resetButton">Reset to the sample todos</button>
        </div>
    </form>
</dialog>
<h2 data-localize="configHeading">Configuration</h2>
<pre class="config"></pre>
`;

export default html;
