const html = `
<nav>
    <a href="#/equipment?status=available"><strong class="available">–</strong> <span data-localize="status_available">Available</span></a>
    <a href="#/equipment?status=out"><strong class="out">–</strong> <span data-localize="status_out">Checked out</span></a>
    <a href="#/equipment?status=overdue"><strong class="overdue">–</strong> <span data-localize="status_overdue">Overdue</span></a>
</nav>
`;

export default html;
