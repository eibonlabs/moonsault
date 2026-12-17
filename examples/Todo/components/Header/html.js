const html = `
<header>
    <h1 data-localize="appTitle">Todo</h1>
    <h2>Navigation</h2>
    <nav>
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
