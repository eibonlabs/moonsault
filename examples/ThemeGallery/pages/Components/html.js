const html = `
<header class="page-intro">
    <h1 data-localize="componentsTitle">Components</h1>
    <p data-localize="componentsIntro"></p>
</header>

<section class="section">
    <h2 data-localize="alertsTitle">Alerts</h2>
    <div class="stack">
        <div class="alert info" role="note"><strong data-localize="alertInfoTitle"></strong> <span data-localize="alertInfo"></span></div>
        <div class="alert success" role="note"><strong data-localize="alertSuccessTitle"></strong> <span data-localize="alertSuccess"></span></div>
        <div class="alert warning" role="note"><strong data-localize="alertWarningTitle"></strong> <span data-localize="alertWarning"></span></div>
        <div class="alert danger" role="note"><strong data-localize="alertDangerTitle"></strong> <span data-localize="alertDanger"></span></div>
    </div>
</section>

<section class="section">
    <h2 data-localize="badgesTitle">Badges</h2>
    <div class="panel row">
        <span class="badge" data-localize="badgeDraft">Draft</span>
        <span class="badge accent" data-localize="badgeNew">New</span>
        <span class="badge teal" data-localize="badgeShared">Shared</span>
        <span class="badge violet" data-localize="badgeBeta">Beta</span>
        <span class="badge success" data-localize="statusActive">Active</span>
        <span class="badge warning" data-localize="statusReview">In review</span>
        <span class="badge danger" data-localize="statusBlocked">Blocked</span>
    </div>
</section>

<section class="section">
    <h2 data-localize="cardsTitle">Cards</h2>
    <div class="grid stats">
        <div class="panel stat">
            <span class="stat-label" data-localize="statProjects">Projects</span>
            <span class="stat-value">24</span>
            <span class="stat-change up" data-localize="statProjectsChange"></span>
        </div>
        <div class="panel stat">
            <span class="stat-label" data-localize="statHours">Hours this week</span>
            <span class="stat-value">186</span>
            <span class="stat-change" data-localize="statHoursChange"></span>
        </div>
        <div class="panel stat">
            <span class="stat-label" data-localize="statOverdue">Overdue tasks</span>
            <span class="stat-value danger">3</span>
            <span class="stat-change down" data-localize="statOverdueChange"></span>
        </div>
        <div class="panel stat feature">
            <span class="stat-label" data-localize="statFeature">On the aurora</span>
            <span class="stat-value">--m-backdrop</span>
            <span class="stat-change" data-localize="statFeatureNote"></span>
        </div>
    </div>
</section>

<section class="section">
    <h2 data-localize="tableTitle">A table</h2>
    <div class="panel table-panel">
        <table>
            <caption class="visually-hidden" data-localize="tableCaption">Projects</caption>
            <thead>
                <tr>
                    <th scope="col"><button type="button" class="sort" data-sort="name" data-localize="columnProject">Project</button></th>
                    <th scope="col"><button type="button" class="sort" data-sort="owner" data-localize="columnOwner">Owner</button></th>
                    <th scope="col"><button type="button" class="sort" data-sort="status" data-localize="columnStatus">Status</button></th>
                    <th scope="col" class="number"><button type="button" class="sort" data-sort="progress" data-localize="columnProgress">Progress</button></th>
                </tr>
            </thead>
            <tbody></tbody>
        </table>
    </div>
</section>

<section class="section">
    <h2 data-localize="progressTitle">Progress and meters</h2>
    <div class="panel progress-list">
        <label><span data-localize="progressUpload">Uploading</span> <progress max="100" value="64">64%</progress></label>
        <label><span data-localize="progressWaiting">Waiting</span> <progress></progress></label>
        <label><span data-localize="meterStorage">Storage used</span> <meter min="0" max="100" low="60" high="85" optimum="20" value="42">42%</meter></label>
        <label><span data-localize="meterFull">Almost full</span> <meter min="0" max="100" low="60" high="85" optimum="20" value="92">92%</meter></label>
    </div>
</section>

<section class="section">
    <h2 data-localize="disclosureTitle">Details</h2>
    <div class="stack">
        <details open>
            <summary data-localize="faqThemeQuestion"></summary>
            <p data-localize="faqThemeAnswer"></p>
        </details>
        <details>
            <summary data-localize="faqOverrideQuestion"></summary>
            <p data-localize="faqOverrideAnswer"></p>
        </details>
    </div>
</section>

<section class="section">
    <h2 data-localize="dialogTitle">Dialog</h2>
    <div class="panel row">
        <button type="button" class="danger open-dialog" data-localize="dialogOpen">Delete project…</button>
        <span class="dialog-result" role="status" aria-live="polite"></span>
    </div>
    <dialog class="confirm" aria-labelledby="confirm-title">
        <form method="dialog">
            <h2 id="confirm-title" data-localize="dialogHeading">Delete this project?</h2>
            <p data-localize="dialogText"></p>
            <div class="dialog-actions">
                <button value="cancel" data-localize="cancel">Cancel</button>
                <button value="delete" class="danger" data-localize="delete">Delete</button>
            </div>
        </form>
    </dialog>
</section>

<section class="section">
    <h2 data-localize="emptyTitle">An empty state</h2>
    <div class="panel empty">
        <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="12" width="32" height="26" rx="3"/><path d="M8 20h32M18 12V8h12v4"/></svg>
        <h3 data-localize="emptyHeading">No projects yet</h3>
        <p data-localize="emptyText"></p>
        <button type="button" class="primary" data-localize="emptyAction">Create a project</button>
    </div>
</section>
`;

export default html;
