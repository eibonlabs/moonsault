const html = `
<header class="page-intro">
    <h1 data-localize="formsTitle">Forms</h1>
    <p data-localize="formsIntro"></p>
</header>

<div class="forms-layout">
    <form class="panel sample-form" novalidate>
        <div class="alert danger form-errors" role="alert" hidden>
            <strong data-localize="errorsTitle">Some fields need a look</strong>
            <ul></ul>
        </div>
        <div class="alert success form-saved" role="status" hidden>
            <strong data-localize="savedTitle">Saved</strong>
            <span data-localize="savedNote"></span>
        </div>

        <fieldset>
            <legend data-localize="accountLegend">Account</legend>
            <div class="fields">
                <label class="field">
                    <span><span data-localize="fieldName">Name</span> <abbr class="required" data-localize="requiredMark">*</abbr></span>
                    <input name="name" required autocomplete="name" data-placeholder="placeholderName">
                </label>
                <label class="field">
                    <span><span data-localize="fieldEmail">Email</span> <abbr class="required" data-localize="requiredMark">*</abbr></span>
                    <input name="email" type="email" required autocomplete="email" data-placeholder="placeholderEmail">
                </label>
                <label class="field">
                    <span data-localize="fieldPassword">Password</span>
                    <input name="password" type="password" minlength="8" autocomplete="new-password">
                    <small class="hint" data-localize="hintPassword"></small>
                </label>
                <label class="field">
                    <span data-localize="fieldWebsite">Website</span>
                    <input name="website" type="url" data-placeholder="placeholderWebsite">
                </label>
                <label class="field">
                    <span data-localize="fieldPhone">Phone</span>
                    <input name="phone" type="tel" autocomplete="tel">
                </label>
                <label class="field">
                    <span data-localize="fieldAccountId">Account ID</span>
                    <input name="accountId" value="MS-20481" readonly>
                    <small class="hint" data-localize="hintReadonly"></small>
                </label>
            </div>
        </fieldset>

        <fieldset>
            <legend data-localize="projectLegend">Project</legend>
            <div class="fields">
                <label class="field">
                    <span data-localize="fieldRole">Role</span>
                    <select name="role">
                        <option value="designer" data-localize="roleDesigner">Designer</option>
                        <option value="developer" data-localize="roleDeveloper">Developer</option>
                        <option value="manager" data-localize="roleManager">Manager</option>
                    </select>
                </label>
                <label class="field">
                    <span data-localize="fieldTeam">Team</span>
                    <input name="team" list="teams" data-placeholder="placeholderTeam">
                    <datalist id="teams">
                        <option value="Aurora"></option>
                        <option value="Borealis"></option>
                        <option value="Meridian"></option>
                    </datalist>
                    <small class="hint" data-localize="hintTeam"></small>
                </label>
                <label class="field">
                    <span data-localize="fieldStart">Start date</span>
                    <input name="start" type="date">
                </label>
                <label class="field">
                    <span data-localize="fieldTime">Daily stand-up</span>
                    <input name="time" type="time" value="09:30">
                </label>
                <label class="field">
                    <span data-localize="fieldBudget">Budget</span>
                    <input name="budget" type="number" min="0" step="100" value="2500">
                </label>
                <label class="field">
                    <span data-localize="fieldColor">Label colour</span>
                    <input name="color" type="color" value="#2b95f0">
                </label>
                <label class="field wide" for="priority">
                    <span><span data-localize="fieldPriority">Priority</span>: <output class="priority-value"></output></span>
                    <input id="priority" name="priority" type="range" min="1" max="5" value="3">
                </label>
                <label class="field wide">
                    <span data-localize="fieldSkills">Skills</span>
                    <select name="skills" multiple size="4">
                        <option value="css" selected>CSS</option>
                        <option value="javascript" selected>JavaScript</option>
                        <option value="accessibility" data-localize="skillAccessibility">Accessibility</option>
                        <option value="design" data-localize="skillDesign">Visual design</option>
                    </select>
                    <small class="hint" data-localize="hintSkills"></small>
                </label>
                <label class="field wide">
                    <span data-localize="fieldBrief">Brief</span>
                    <input name="brief" type="file" accept=".pdf,.txt,.md">
                </label>
                <label class="field wide">
                    <span data-localize="fieldNotes">Notes</span>
                    <textarea name="notes" rows="4" maxlength="400" data-placeholder="placeholderNotes"></textarea>
                    <small class="hint notes-count"></small>
                </label>
                <label class="field wide">
                    <span data-localize="fieldDisabled">Not available</span>
                    <input name="disabledField" disabled data-placeholder="placeholderDisabled">
                </label>
            </div>
        </fieldset>

        <fieldset>
            <legend id="plan-legend" data-localize="planLegend">Plan</legend>
            <div class="choices" role="radiogroup" aria-labelledby="plan-legend">
                <label class="choice"><input type="radio" name="plan" value="free"> <span data-localize="planFree">Free</span></label>
                <label class="choice"><input type="radio" name="plan" value="team" checked> <span data-localize="planTeam">Team</span></label>
                <label class="choice"><input type="radio" name="plan" value="enterprise"> <span data-localize="planEnterprise">Enterprise</span></label>
            </div>
            <div class="choices">
                <label class="choice"><input type="checkbox" name="newsletter" checked> <span data-localize="newsletter">Send me the monthly newsletter</span></label>
                <label class="choice"><input type="checkbox" name="terms" required> <span data-localize="terms">I accept the terms</span> <abbr class="required" data-localize="requiredMark">*</abbr></label>
            </div>
        </fieldset>

        <div class="actions">
            <button type="reset" class="quiet" data-localize="reset">Reset</button>
            <span class="spacer"></span>
            <button type="button" class="save-draft" data-localize="saveDraft">Save draft</button>
            <button type="submit" data-localize="submit">Create account</button>
        </div>
    </form>

    <aside class="panel preview">
        <h2 data-localize="previewTitle">Live values</h2>
        <p class="section-note" data-localize="previewNote"></p>
        <pre><code class="preview-json"></code></pre>
    </aside>
</div>
`;

export default html;
