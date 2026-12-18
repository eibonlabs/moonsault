const html = `
<header>
    <p class="app-title" data-localize="appTitle">Todo</p>
    <h2 id="todo-nav-heading" data-localize="navLabel">Navigation</h2>
    <nav aria-labelledby="todo-nav-heading">
        <a href="#/home" data-localize="navAll">All</a>
        <a href="#/active" data-localize="navActive">Active</a>
        <a href="#/completed" data-localize="navCompleted">Completed</a>
        <a href="#/settings" data-localize="navSettings">Settings</a>
        <a href="#/about" data-localize="navAbout">About</a>
        <a href="#/examples" data-localize="navExamples">Examples</a>
        <a href="#/desktop" data-localize="navDesktop">Desktop</a>
        <a href="#/messages" data-localize="navMessages">Messages</a>
    </nav>
    <m-theme-switch></m-theme-switch>
</header>
`;

export default html;
