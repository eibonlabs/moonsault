/**
 * @module Welcome
 * @description The page shown when the site has no default app yet (a new
 * copy of moonsault). It says how to make an app, and has buttons that open
 * moonsault create and that open moonsault create ready to make a desktop app.
 * Both use moonsault create, which only the development server has; on any
 * other server the page says how to do it with `node create` instead.
 *
 * moonsault.js loads this module only when there's no app to show.
 */
import { buildTemplateNodes } from './parser.js';

const HTML = `
<div class="noAppErrorMessage">
    <div class="noAppErrorMessagePanel">
        <h1>Welcome to moonsault</h1>
        <p>There's no app to show here yet. To make one:</p>
        <ol>
            <li>Open <a href="/create">moonsault create</a>, or run <code>node create app MyApp --default</code> in a terminal.</li>
            <li>Reload this page.</li>
        </ol>
        <div class="noAppErrorMessageActions">
            <button type="button" class="primary noAppErrorMessageDesktop">Create a desktop</button>
            <a class="noAppErrorMessageButton" href="/create">Open moonsault create</a>
        </div>
        <p class="noAppErrorMessageNote">A desktop shows all of the site's apps together, each in its own window, with a taskbar and a launcher. "Create a desktop" opens moonsault create ready to make a Desktop app.</p>
        <p class="noAppErrorMessageNote">To try a finished app first, <a href="/create#install">install one of the examples</a>, or run <code>node create install</code> in a terminal to see them. <a href="/apps/">/apps/</a> lists the apps you have.</p>
    </div>
</div>`;

/**
 * Shows the welcome page.
 *
 * @param {string} stylesheet - URL of its CSS (noAppError.css).
 */
const showWelcome = (stylesheet) => {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = stylesheet;
    document.head.appendChild(style);
    buildTemplateNodes(HTML, document.body);
    const button = document.querySelector('.noAppErrorMessageDesktop');
    button.addEventListener('click', () => location.assign('/create#desktop'));
};

export { showWelcome };
