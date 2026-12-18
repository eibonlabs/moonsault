/**
 * Browser smoke tests: the framework in real browsers, which the unit tests
 * can't cover. They run against src/ with no build and under
 * `Content-Security-Policy: default-src 'self'` (see playwright.config.mjs).
 *
 * They run on a throwaway copy of moonsault (test-site.mjs): TestApp is a new
 * app with the demo, made with `node create app TestApp --demo --default`, and
 * Todo is copied from examples/Todo to exercise the rest of the framework.
 */
import { test, expect } from '@playwright/test';

/**
 * Records problems on a page: Content Security Policy violations (using the
 * standard securitypolicyviolation event, so it's the same in every browser),
 * uncaught errors, and console errors.
 */
const watch = async (page) => {
    const problems = { csp: [], errors: [] };
    await page.addInitScript(() => {
        window.__cspViolations = [];
        document.addEventListener('securitypolicyviolation', (event) => {
            window.__cspViolations.push(`${event.violatedDirective} ${event.blockedURI || 'inline'}`);
        });
    });
    page.on('pageerror', (error) => problems.errors.push(`uncaught: ${error.message}`));
    page.on('console', (message) => {
        if (message.type() === 'error' && !/content.security.policy/i.test(message.text())) {
            problems.errors.push(message.text());
        }
    });
    problems.cspViolations = async () => {
        const frameViolations = [];
        for (const frame of page.frames()) {
            const list = await frame.evaluate(() => window.__cspViolations || []).catch(() => []);
            frameViolations.push(...list);
        }
        return [...problems.csp, ...frameViolations];
    };
    return problems;
};

/** Waits until a page component is shown and its "in" transition has started. */
const showsPage = (page, tag) => expect(page.locator(`#page > ${tag}`)).toBeVisible()
    .then(() => expect(page.locator('#page')).toHaveAttribute('data-transition', 'in'));

const todoItems = (page) => page.locator('#page c-todo-item');

/** Opens an app in the desktop from its launcher, by its exact title. */
const openFromLauncher = async (page, title) => {
    await page.getByRole('button', { name: 'Apps' }).click();
    await page.locator('.launcher-app')
        .filter({ has: page.locator('.launcher-app-title', { hasText: new RegExp(`^${title}$`) }) })
        .click();
};

/** The frame of an app in the desktop, found by its address (it may be on another server). */
const appFrame = async (page, address) => {
    await expect.poll(() => page.frames().some((frame) => frame.url().startsWith(address))).toBe(true);
    const frame = page.frames().find((candidate) => candidate.url().startsWith(address));
    await frame.waitForFunction(() => Boolean(window.moonsault?.routes));
    return frame;
};

test.beforeAll(async ({ request }) => {
    await request.post('/apps/Todo/api/todos/reset');
});

test('backend service code is not served, but data files are', async ({ request }) => {
    expect((await request.get('/apps/Todo/api/services.js')).status()).toBe(403);
    expect((await request.get('/apps/Todo/api/services%2Ejs')).status()).toBe(403);
    expect((await request.get('/apps/Todo/api/seed.json')).status()).toBe(200);
});

test('a new app with the demo (TestApp) works under a strict policy', async ({ page }) => {
    const problems = await watch(page);
    await page.goto('/');
    await showsPage(page, 'p-home');
    await expect(page).toHaveURL(/#\/home$/);
    await expect(page.locator('c-header')).toBeVisible();
    expect(await page.evaluate(() => Boolean(moonsault.getComponent('c-hello-world')))).toBe(true);

    // as the default app, the page is the site's index.html, but the tab is the app's
    await expect(page).toHaveTitle('TestApp');
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /\/apps\/TestApp\/favicon\.svg$/);

    await page.evaluate(() => { location.hash = '#/no-such-page'; });
    await showsPage(page, 'p-error');
    await expect(page).toHaveURL(/#\/no-such-page$/);

    // component CSS is applied (as constructable stylesheets, which the policy allows)
    await expect(page.locator('c-header')).toHaveCSS('border-bottom-style', 'solid');
    expect(await problems.cspViolations()).toEqual([]);
    expect(problems.errors).toEqual([]);
});

test('windows: move, resize, stack, minimize from the taskbar, maximize, close', async ({ page }) => {
    const problems = await watch(page);
    await page.goto('/#/desktop');
    await showsPage(page, 'p-desktop');
    const windows = page.locator('m-window');
    const taskbar = page.locator('m-taskbar .m-taskbar-window');
    const geometry = (win) => win.evaluate((element) => ({ state: element.state, active: element.active, ...element.geometry }));
    // windows written in the page register in order; the last one is in front
    await expect(taskbar).toHaveText(['Hello World', 'About windows']);
    await expect(taskbar.nth(1)).toHaveAttribute('aria-pressed', 'true');

    // dragging the title bar moves the window and brings it to the front
    const first = windows.first();
    const bar = await first.locator('.m-window-titlebar').boundingBox();
    await page.mouse.move(bar.x + 60, bar.y + 10);
    await page.mouse.down();
    await page.mouse.move(bar.x + 160, bar.y + 60, { steps: 5 });
    await page.mouse.up();
    expect(await geometry(first)).toMatchObject({ active: true, x: 124, y: 74, width: 360, height: 180 });
    await expect(taskbar.first()).toHaveAttribute('aria-pressed', 'true');

    // dragging a corner resizes it
    const corner = await first.locator('.m-window-resize[data-edge="se"]').boundingBox();
    await page.mouse.move(corner.x + 6, corner.y + 6);
    await page.mouse.down();
    await page.mouse.move(corner.x + 66, corner.y + 46, { steps: 5 });
    await page.mouse.up();
    expect(await geometry(first)).toMatchObject({ width: 420, height: 220 });

    // minimize hides it, its taskbar button brings it back
    await first.getByRole('button', { name: 'Minimize' }).click();
    await expect(first).toBeHidden();
    expect(await geometry(windows.nth(1))).toMatchObject({ active: true });
    await taskbar.first().click();
    await expect(first).toBeVisible();
    expect(await geometry(first)).toMatchObject({ state: 'normal', active: true, x: 124, y: 74 });

    // maximize fills the desktop, tweened; restore gives the size back
    const desktop = await page.locator('m-desktop').boundingBox();
    const size = async () => {
        const box = await first.boundingBox();
        return [Math.round(box.width), Math.round(box.height)];
    };
    await first.getByRole('button', { name: 'Maximize' }).click();
    await expect(first).toHaveClass(/m-window-animating/);
    await expect.poll(size).toEqual([Math.round(desktop.width), Math.round(desktop.height)]);
    await expect(first).not.toHaveClass(/m-window-animating/);
    await first.getByRole('button', { name: 'Restore' }).click();
    expect(await geometry(first)).toMatchObject({ state: 'normal', width: 420, height: 220 });

    // the taskbar's menu arranges the windows (tweened), with --m-window-arrange-gap (8px) around and
    // between them: tile horizontal, tile vertical, grid, cascade
    const arrange = async (name) => {
        await page.getByRole('button', { name: 'Arrange windows' }).click();
        await page.getByRole('menuitem', { name }).click();
        await expect(page.locator('.m-taskbar-arrange-menu')).toBeHidden();
    };
    const boxes = () => page.$$eval('m-window:not(.m-window-minimized)', (list) => list.map((win) => {
        const { x, y, width, height } = win.geometry;
        return [x, y, width, height];
    }));
    const { clientWidth: w, clientHeight: h } = await page.locator('m-desktop').evaluate((el) => ({ clientWidth: el.clientWidth, clientHeight: el.clientHeight }));
    const count = (await boxes()).length;
    await arrange('Tile Horizontal');
    await expect(page.locator('m-window').first()).toHaveClass(/m-window-animating/);
    const gap = 8;
    expect((await boxes()).every(([x, , width]) => x === gap && width === w - gap * 2)).toBe(true);
    await arrange('Tile Vertical');
    expect((await boxes()).every(([, y, , height]) => y === gap && height === h - gap * 2)).toBe(true);
    await arrange('Grid');
    expect((await boxes()).every(([x, y, width, height]) => x >= gap && y >= gap && x + width <= w - gap && y + height <= h - gap)).toBe(true);
    // tiled and grid windows follow the desktop when it changes size
    const fills = async () => {
        const size = await page.locator('m-desktop').evaluate((el) => [el.clientWidth, el.clientHeight]);
        const list = await boxes();
        return [Math.max(...list.map(([x, , width]) => x + width)), Math.max(...list.map(([, y, , height]) => y + height))]
            .every((edge, index) => Math.abs(edge - (size[index] - gap)) <= 1);
    };
    const viewport = page.viewportSize();
    await page.setViewportSize({ width: viewport.width - 200, height: viewport.height - 100 });
    await expect.poll(fills).toBe(true);
    await page.setViewportSize(viewport);
    await expect.poll(fills).toBe(true);
    // dragging a window out of the grid gives back the size it had before it was arranged (420 × 220),
    // still under the pointer
    const drag = async (win, toX, toY) => {
        const box = await win.locator('.m-window-title').boundingBox();
        await page.mouse.move(box.x + 20, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(toX, toY, { steps: 6 });
        await page.mouse.up();
    };
    await drag(first, desktop.x + 300, desktop.y + 200);
    expect(await geometry(first)).toMatchObject({ state: 'normal', width: 420, height: 220 });
    const grabbed = await first.locator('.m-window-titlebar').boundingBox();
    expect(grabbed.x <= desktop.x + 300 && desktop.x + 300 <= grabbed.x + grabbed.width).toBe(true);
    // snapping to a side leaves the same gap as the arrangements; dragging it out gives the size back too
    await drag(first, desktop.x + 1, desktop.y + 200);
    await expect(first).not.toHaveClass(/m-window-animating/);
    expect(await geometry(first)).toMatchObject({ x: gap, y: gap, width: Math.round((w - gap * 3) / 2), height: h - gap * 2 });
    await drag(first, desktop.x + 400, desktop.y + 200);
    expect(await geometry(first)).toMatchObject({ width: 420, height: 220 });
    // minimizing a window that isn't in front doesn't bring it forward first
    await page.locator('m-desktop').evaluate((el) => {
        window.activeTitles = [];
        el.addEventListener('m-desktop-change', () => window.activeTitles.push(el.activeWindow?.title));
    });
    const behind = page.locator('m-window:not(.m-window-active)').first();
    const behindTitle = await behind.evaluate((win) => win.title);
    await behind.getByRole('button', { name: 'Minimize' }).click();
    await expect(behind).toBeHidden();
    expect(await page.evaluate(() => window.activeTitles)).not.toContain(behindTitle);
    await taskbar.filter({ hasText: behindTitle }).click();
    await expect(behind).toBeVisible();
    await arrange('Cascade');
    expect((await boxes())[0].slice(0, 2)).toEqual([gap, gap]);
    expect(new Set((await boxes()).map(([x]) => x)).size).toBe(count);
    // the keyboard: Enter opens the menu, the arrow keys move, Escape closes it
    await page.getByRole('button', { name: 'Arrange windows' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Cascade' })).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(page.getByRole('menuitem', { name: 'Grid' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('.m-taskbar-arrange-menu')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Arrange windows' })).toBeFocused();
    // back where it was, for the rest of the test
    await first.evaluate((win) => win.setGeometry({ x: 124, y: 74, width: 420, height: 220 }));
    await first.evaluate((win) => win.activate());

    // clicking or dragging the title bar of a maximized window leaves it
    // maximized; a double-click restores it
    const titleOf = async () => first.locator('.m-window-title').boundingBox();
    const full = [Math.round(desktop.width), Math.round(desktop.height)];
    await first.getByRole('button', { name: 'Maximize' }).click();
    await expect.poll(size).toEqual(full);
    let title = await titleOf();
    await page.mouse.click(title.x + 20, title.y + title.height / 2);
    expect(await geometry(first)).toMatchObject({ state: 'maximized' });
    await page.mouse.dblclick(title.x + 20, title.y + title.height / 2);
    expect(await geometry(first)).toMatchObject({ state: 'normal', width: 420, height: 220 });
    await first.getByRole('button', { name: 'Maximize' }).click();
    await expect.poll(size).toEqual(full);
    title = await titleOf();
    await page.mouse.move(title.x + 20, title.y + title.height / 2);
    await page.mouse.down();
    await page.mouse.move(title.x + 60, title.y + 120, { steps: 5 });
    await page.mouse.up();
    expect(await geometry(first)).toMatchObject({ state: 'maximized' });
    await expect.poll(size).toEqual(full);
    await first.getByRole('button', { name: 'Restore' }).click();
    expect(await geometry(first)).toMatchObject({ state: 'normal', width: 420, height: 220 });

    // windows opened from code; closing removes them from the taskbar
    await page.getByRole('button', { name: 'New window' }).click();
    await expect(taskbar).toHaveCount(3);
    // closing: off the taskbar at once, the next window active, then it shrinks, fades, and is removed
    const closing = windows.last();
    await page.locator('m-desktop').evaluate((el) => {
        el.addEventListener('m-window-close', (event) => {
            setTimeout(() => {
                window.closingState = { faded: event.target.classList.contains('m-window-closing'), inPage: event.target.isConnected, listed: el.windows.includes(event.target) };
            });
        }, { once: true });
    });
    await closing.getByRole('button', { name: 'Close' }).click();
    await expect.poll(() => page.evaluate(() => window.closingState)).toEqual({ faded: true, inPage: true, listed: false });
    await expect(taskbar).toHaveCount(2);
    await expect(windows).toHaveCount(2);
    await expect(page.locator('m-window.m-window-active')).toHaveCount(1);
    expect(await problems.cspViolations()).toEqual([]);
    expect(problems.errors).toEqual([]);
});

test('desktop app: launcher, apps in windows, clicking into an app, and remembered windows', async ({ page }) => {
    const problems = await watch(page);
    await page.goto('/apps/Desk/');
    await showsPage(page, 'p-desktop');
    const open = (title) => openFromLauncher(page, title);

    // the launcher lists the site's apps from apps/apps.json, but not itself
    await page.getByRole('button', { name: 'Apps' }).click();
    await expect(page.locator('.launcher-app-title')).toContainText(['TestApp', 'Todo']);
    await expect(page.locator('.launcher-app-title', { hasText: 'Desk' })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.locator('.launcher-menu')).toBeHidden();

    // a route the desktop doesn't have (e.g. left over from another app) shows the desktop
    await page.goto('/apps/Desk/#/home');
    await showsPage(page, 'p-desktop');

    // each app opens in a window, in an iframe; choosing it again opens another
    // window of it, or brings its window to the front if it's set to single
    await open('Todo');
    await open('TestApp');
    const windows = page.locator('m-window');
    await expect(windows).toHaveCount(2);
    await expect(page.frameLocator('m-window[data-app="Todo"] iframe').locator('c-todo-list')).toBeVisible();
    await expect(page.frameLocator('m-window[data-app="TestApp"] iframe').locator('p-home')).toBeVisible();
    await open('Todo');
    await expect(windows).toHaveCount(3);
    const second = page.locator('m-window[data-instance="2"]');
    await expect(second).toHaveAttribute('data-title', 'Todo (2)');
    await expect(second).toHaveClass(/m-window-active/);
    await second.getByRole('button', { name: 'Close' }).click();
    await expect(windows).toHaveCount(2);
    await open('TestApp');
    await expect(windows).toHaveCount(2);
    await expect(page.locator('m-window[data-app="TestApp"]')).toHaveClass(/m-window-active/);

    // clicking inside an app's iframe brings its window to the front
    const testApp = await page.locator('m-window[data-app="TestApp"]').boundingBox();
    await page.mouse.click(testApp.x + testApp.width - 20, testApp.y + testApp.height - 40);
    await expect(page.locator('m-window[data-app="TestApp"]')).toHaveClass(/m-window-active/);

    // the windows come back after a reload, where they were
    const where = () => page.$$eval('m-window', (list) => list.map((win) => ({ app: win.dataset.app, active: win.active, ...win.geometry })));
    await page.locator('m-window[data-app="Todo"]').getByRole('button', { name: 'Minimize' }).click();
    const before = await where();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('moonsault:desktop:Desk') || '[]').map((saved) => saved.state)))
        .toEqual(['minimized', 'normal']);
    await page.reload();
    await showsPage(page, 'p-desktop');
    await expect(windows).toHaveCount(2);
    expect(await where()).toEqual(before);
    await expect(page.locator('m-window[data-app="Todo"]')).toBeHidden();
    expect(await problems.cspViolations()).toEqual([]);
    expect(problems.errors).toEqual([]);
});

test('messages between apps in a desktop, including an app from another server', async ({ page, baseURL }) => {
    const problems = await watch(page);
    const remote = baseURL.replace(/:(\d+)$/, (_, port) => `:${Number(port) + 1}`);
    await page.goto('/apps/Desk/');
    await showsPage(page, 'p-desktop');
    for (const title of ['TestApp', 'Todo', 'Remote Todo']) {
        await openFromLauncher(page, title);
    }
    await page.evaluate(() => document.querySelector('m-desktop').grid());

    // each app shows its Messages page (from inside its own frame: the remote
    // one is on another origin, so the desktop's page can't reach into it)
    const frames = {
        TestApp: await appFrame(page, `${baseURL}/apps/TestApp/`),
        Todo: await appFrame(page, `${baseURL}/apps/Todo/`),
        RemoteTodo: await appFrame(page, `${remote}/apps/Todo/`),
    };
    expect(await page.locator('m-window[data-app-name="RemoteTodo"] iframe').evaluate((frame) => frame.contentDocument)).toBeNull();
    for (const frame of Object.values(frames)) {
        await frame.evaluate(() => { location.hash = '#/messages'; });
        await expect(frame.locator('.messages-form')).toBeVisible();
    }
    await expect(frames.RemoteTodo.locator('.messages-status')).toContainText(`in a desktop at ${baseURL}`);

    // publish: every other app that subscribes gets it, with who sent it
    await frames.TestApp.locator('input[name="text"]').fill('hello');
    await frames.TestApp.getByRole('button', { name: 'Send to the other apps' }).click();
    for (const app of ['Todo', 'RemoteTodo']) {
        await expect(frames[app].locator('.messages-list li').first()).toHaveText('TestApphello');
    }
    await expect(frames.TestApp.locator('.messages-list li')).toHaveText(['Youhello']);

    // request: the first other app that answers the topic replies
    await frames.RemoteTodo.getByRole('button', { name: 'Ask another app who it is' }).click();
    await expect(frames.RemoteTodo.locator('.messages-list li').first()).toHaveText('AnswerTestApp (language: en)');

    // the window's title, the desktop's own answers, and opening apps
    await frames.RemoteTodo.getByRole('button', { name: 'Put the last message in this window\'s title' }).click();
    await expect(page.locator('m-window[data-app-name="RemoteTodo"] .m-window-title')).toHaveText('Todo: hello');
    const fromRemote = (code) => frames.RemoteTodo.evaluate(code);
    expect(await fromRemote(async () => (await (await import('/lib/messages.js')).desktop.request('desktop:apps')).map((app) => app.name)))
        .toEqual(expect.arrayContaining(['TestApp', 'Todo', 'RemoteTodo']));
    expect(await fromRemote(async () => (await import('/lib/messages.js')).desktop.request('nobody:here').catch((err) => err.message)))
        .toBe('Nothing in the desktop answers "nobody:here".');
    await page.locator('m-window[data-app-name="TestApp"]').getByRole('button', { name: 'Close' }).click();
    await expect(page.locator('m-window[data-app-name="TestApp"]')).toHaveCount(0);
    await fromRemote(async () => (await import('/lib/messages.js')).desktop.open('TestApp'));
    await expect(page.locator('m-window[data-app-name="TestApp"]')).toHaveCount(1);
    expect(await problems.cspViolations()).toEqual([]);
    expect(problems.errors).toEqual([]);
});

test('Notes in two windows of a desktop: saved on the server as you type, and kept in step', async ({ page }) => {
    const problems = await watch(page);
    await page.goto('/apps/Desk/');
    await showsPage(page, 'p-desktop');
    // start with no notes (the tests share one server)
    await page.evaluate(async () => {
        const { notes } = await (await fetch('/apps/Notes/api/notes')).json();
        await Promise.all(notes.map((note) => fetch(`/apps/Notes/api/notes/${note.id}`, { method: 'DELETE' })));
    });
    await openFromLauncher(page, 'Notes');
    await openFromLauncher(page, 'Notes');
    await expect(page.locator('m-window[data-app="Notes"]')).toHaveCount(2);
    await page.getByRole('button', { name: 'Arrange windows' }).click();
    await page.getByRole('menuitem', { name: 'Tile Vertical' }).click();
    const one = page.frameLocator('m-window[data-instance="1"] iframe');
    const two = page.frameLocator('m-window[data-instance="2"] iframe');

    // a new note: typing starts in the title at once, and the window's title follows it
    await one.getByRole('button', { name: 'New note' }).click();
    await one.locator('.note-editor-title').pressSequentially('Shopping');
    await one.locator('.note-editor-title').press('Enter');
    await one.locator('.note-editor-body').pressSequentially('Milk');
    await expect(one.locator('.note-editor-status')).toHaveText('Saved');
    await expect(page.locator('m-window[data-instance="1"] .m-window-title')).toHaveText('Shopping – Notes');

    // the other window lists it, and sees changes to it as they're saved
    await two.locator('.note-list-item', { hasText: 'Shopping' }).click();
    await expect(two.locator('.note-editor-body')).toHaveValue('Milk');
    await one.locator('.note-editor-body').pressSequentially(', eggs');
    await expect(two.locator('.note-editor-body')).toHaveValue('Milk, eggs');

    // deleting it in one window empties the other
    await one.getByRole('button', { name: 'Delete' }).click();
    await one.locator('dialog').getByRole('button', { name: 'Delete' }).click();
    await expect(two.locator('.note-editor-empty')).toHaveText('This note was deleted in another window.');
    await expect(two.locator('.note-list-item')).toHaveCount(0);
    expect(await problems.cspViolations()).toEqual([]);
    expect(problems.errors).toEqual([]);
});

test('mode: light, dark, or the system\'s, for the whole site and every window at once', async ({ page }) => {
    const problems = await watch(page);
    const background = (target) => target.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const theme = (target) => target.evaluate(() => document.documentElement.getAttribute('data-mode'));
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/apps/Desk/');
    await showsPage(page, 'p-desktop');
    await openFromLauncher(page, 'Todo');
    const todo = await appFrame(page, new URL('/apps/Todo/', page.url()).href);
    const lightBackground = await background(todo);

    // the taskbar's switch; an app in a window hides its own, since this one changes every window
    const taskbarSwitch = page.locator('m-taskbar m-theme-switch');
    await expect(taskbarSwitch.getByRole('button', { name: 'System' })).toHaveAttribute('aria-pressed', 'true');
    await expect(todo.locator('m-theme-switch')).toBeHidden();

    await taskbarSwitch.getByRole('button', { name: 'Dark' }).click();
    expect(await theme(page)).toBe('dark');
    await expect.poll(() => theme(todo)).toBe('dark');
    expect(await background(todo)).not.toBe(lightBackground);
    await expect(taskbarSwitch.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true');

    // remembered for the site: an app opened on its own uses it, and shows its switch
    await page.goto('/apps/Todo/');
    await showsPage(page, 'p-home');
    expect(await theme(page)).toBe('dark');
    expect(await page.evaluate(() => window.moonsault.mode)).toBe('dark');
    expect(await page.evaluate(() => window.moonsault.scheme)).toBe('dark');
    await expect(page.locator('c-header m-theme-switch')).toBeVisible();

    // System follows the browser's colour scheme
    await page.locator('c-header m-theme-switch').getByRole('button', { name: 'System' }).click();
    expect(await theme(page)).toBe(null);
    expect(await background(page)).toBe(lightBackground);
    await page.emulateMedia({ colorScheme: 'dark' });
    expect(await background(page)).not.toBe(lightBackground);

    expect(await problems.cspViolations()).toEqual([]);
    expect(problems.errors).toEqual([]);
});

test('themes: chosen in the switch for the whole site, in every window, with an app\'s own styles still winning', async ({ page }) => {
    const problems = await watch(page);
    const rootValue = (target, name) => target.evaluate((property) => getComputedStyle(document.documentElement).getPropertyValue(property).trim(), name);
    const themeOf = (target) => target.evaluate(() => document.documentElement.getAttribute('data-theme'));
    await page.emulateMedia({ colorScheme: 'light' });

    // a mode remembered before themes had names is kept as the mode
    await page.goto('/apps/Desk/');
    await page.evaluate(() => localStorage.setItem('moonsault:theme', 'dark'));
    await page.reload();
    await showsPage(page, 'p-desktop');
    expect(await page.evaluate(() => [window.moonsault.theme, window.moonsault.mode])).toEqual(['default', 'dark']);
    await page.locator('m-taskbar m-theme-switch').getByRole('button', { name: 'Light' }).click();

    await openFromLauncher(page, 'Todo');
    const todo = await appFrame(page, new URL('/apps/Todo/', page.url()).href);
    const defaultAccent = await rootValue(todo, '--m-accent');
    const defaultBackdrop = await rootValue(page, '--m-backdrop');

    // the taskbar's menu lists the site's themes
    const menu = page.locator('m-taskbar m-theme-switch').getByRole('combobox', { name: 'Theme' });
    await expect(menu.locator('option')).toHaveText(['Default', 'Slate', 'Forest', 'Night ops']);
    await menu.selectOption('forest');
    expect(await themeOf(page)).toBe('forest');
    await expect.poll(() => themeOf(todo)).toBe('forest');
    expect(await rootValue(todo, '--m-accent')).not.toBe(defaultAccent);
    expect(await rootValue(page, '--m-backdrop')).not.toBe(defaultBackdrop);
    expect(await rootValue(page, '--m-radius')).toBe('10px');

    // each mode of a theme has its own colours
    const forestLight = await rootValue(page, '--m-bg');
    await page.locator('m-taskbar m-theme-switch').getByRole('button', { name: 'Dark' }).click();
    expect(await rootValue(page, '--m-bg')).not.toBe(forestLight);
    await page.locator('m-taskbar m-theme-switch').getByRole('button', { name: 'System' }).click();

    // remembered for the site: an app opened on its own uses it
    await page.goto('/apps/Todo/');
    await showsPage(page, 'p-home');
    expect(await page.evaluate(() => window.moonsault.theme)).toBe('forest');
    await expect(page.locator('c-header m-theme-switch').getByRole('combobox', { name: 'Theme' })).toHaveValue('forest');

    // an app's own :root setting wins over any theme (the themes are in a cascade layer)
    await page.evaluate(() => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(':root { --m-accent: rgb(1, 2, 3); }');
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    });
    expect(await rootValue(page, '--m-accent')).toBe('rgb(1, 2, 3)');

    // Default takes the attribute away, and other pages of the site follow
    await page.evaluate(() => window.moonsault.setTheme('default'));
    expect(await themeOf(page)).toBe(null);
    await page.goto('/apps/');
    expect(await themeOf(page)).toBe(null);

    expect(await problems.cspViolations()).toEqual([]);
    expect(problems.errors).toEqual([]);
});

test('Theme Gallery: live colour values, form validation, a sortable table, and a dialog', async ({ page }) => {
    const problems = await watch(page);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/apps/ThemeGallery/');
    await showsPage(page, 'p-colors');

    // the swatches show the values in use, and read them again when the theme changes
    const background = page.locator('c-swatches[data-group="surfaces"] .value').first();
    await expect(background).not.toHaveText('');
    const light = await background.textContent();
    await page.locator('c-header m-theme-switch').getByRole('button', { name: 'Dark' }).click();
    await expect(background).not.toHaveText(light);
    await expect(page.locator('.mode-note')).toContainText('dark');

    // validation: errors under the fields and in a list; then a sample save, with the values bound
    await page.goto('/apps/ThemeGallery/#/forms');
    await showsPage(page, 'p-forms');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.locator('.form-errors')).toBeVisible();
    await expect(page.locator('input[name="email"]')).toHaveAttribute('aria-invalid', 'true');
    await page.locator('input[name="name"]').fill('Ada');
    await page.locator('input[name="email"]').fill('ada@example.org');
    await page.locator('input[name="terms"]').check();
    await expect(page.locator('.preview-json')).toContainText('"name": "Ada"');
    await expect(page.locator('.preview-json')).toContainText('"terms": true');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.locator('.form-errors')).toBeHidden();
    await expect(page.locator('.form-saved')).toBeVisible();

    // the table sorts by a column, and the dialog reports its choice
    await page.goto('/apps/ThemeGallery/#/components');
    await showsPage(page, 'p-components');
    await page.getByRole('button', { name: 'Progress' }).click();
    await expect(page.locator('tbody tr').first()).toContainText('Zenith');
    await page.getByRole('button', { name: 'Delete project…' }).click();
    await page.locator('dialog').getByRole('button', { name: 'Cancel' }).click();
    await expect(page.locator('.dialog-result')).toHaveText('You kept the project.');

    for (const name of ['typography', 'buttons']) {
        await page.goto(`/apps/ThemeGallery/#/${name}`);
        await showsPage(page, `p-${name}`);
    }
    expect(await problems.cspViolations()).toEqual([]);
    expect(problems.errors).toEqual([]);
});

test('Equipment Checkout: a photo, dialogs with fields, a refused save, and search as you type', async ({ page, request }) => {
    const problems = await watch(page);
    await page.goto('/apps/EquipmentCheckout/');
    await expect(page.locator('c-equipment-list .items > li')).toHaveCount(8);

    // typing changes one history entry, so Back leaves the search in one step
    const steps = await page.evaluate(() => history.length);
    for (const text of ['osc', 'oscillo']) {
        await page.locator('[name=q]').fill(text);
        await expect(page).toHaveURL(new RegExp(`q=${text}$`));
    }
    await expect(page.locator('c-equipment-list .items > li')).toHaveCount(1);
    expect(await page.evaluate(() => history.length)).toBe(steps);

    // a new item, with a photo larger than the server accepts
    await page.goto('/apps/EquipmentCheckout/#/edit-item');
    await page.locator('p-edit-item [name=name]').fill('Drone');
    const photo = await page.evaluate(async () => {
        const canvas = document.createElement('canvas');
        [canvas.width, canvas.height] = [1200, 900];
        const context = canvas.getContext('2d');
        const noise = context.createImageData(1200, 900);
        noise.data.forEach((_, i) => { noise.data[i] = i % 4 === 3 ? 255 : Math.random() * 255; });
        context.putImageData(noise, 0, 0);
        const bytes = new Uint8Array(await (await new Promise((resolve) => { canvas.toBlob(resolve); })).arrayBuffer());
        return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    });
    const buffer = Buffer.from(photo, 'hex');
    expect(buffer.length).toBeGreaterThan(1024 * 1024);
    await page.locator('input[type=file]').setInputFiles({ name: 'drone.png', mimeType: 'image/png', buffer });
    await expect(page.locator('c-photo-picker canvas')).toBeVisible();
    await page.locator('p-edit-item [type=submit]').click();
    await expect(page.locator('p-item h1')).toHaveText('Drone');
    const id = new URL(page.url()).hash.split('id=')[1];
    try {
        await expect.poll(() => page.locator('p-item .photo').evaluate((image) => image.src.includes('/photo?') && image.naturalWidth > 0)).toBe(true);

        // Cancel closes a dialog whose required fields are empty
        const dialog = page.locator('c-check-out-dialog dialog');
        await page.locator('p-item .check-out').click();
        await dialog.locator('.cancel').click();
        await expect(dialog).toBeHidden();

        // someone else is quicker: the save is refused, and what was typed stays. Enter saves
        await page.locator('p-item .check-out').click();
        await dialog.locator('[name=due]').fill('2099-01-01');
        await dialog.locator('[name=person]').fill('Ana');
        expect((await request.post(`/apps/EquipmentCheckout/api/equipment/${id}/checkout`, { data: { person: 'Bo', due: '2099-01-01' } })).status()).toBe(201);
        await dialog.locator('[name=person]').press('Enter');
        await expect(dialog.locator('.alert.danger')).toBeVisible();
        await expect(dialog.locator('[name=person]')).toHaveValue('Ana');
        await dialog.locator('.cancel').click();
    } finally {
        if (id) {
            expect((await request.delete(`/apps/EquipmentCheckout/api/equipment/${id}`)).status()).toBe(204);
        }
    }

    expect(await problems.cspViolations()).toEqual([]);
    // the browser reports the refused request (409) itself
    expect(problems.errors.filter((error) => !error.includes('409'))).toEqual([]);
});

test('/apps/ lists the apps, under a strict policy', async ({ page }) => {
    const problems = await watch(page);
    await page.goto('/apps');
    await expect(page).toHaveURL(/\/apps\/$/);
    await expect(page.locator('.apps a[href="/apps/Todo/"]')).toBeVisible();
    await expect(page.locator('.apps li').filter({ hasText: 'TestApp' }).locator('.default')).toBeVisible();
    // its stylesheet is applied
    await expect(page.locator('.apps li').first()).toHaveCSS('border-top-style', 'solid');
    // the bar across moonsault's own pages: it marks where you are and stays at the top
    const bar = page.locator('m-site-bar');
    const current = bar.locator('a[aria-current="page"]');
    await expect(current).toHaveText('Apps');
    await bar.getByRole('link', { name: 'Wiki' }).click();
    await expect(current).toHaveText('Wiki');
    await expect(page.locator('#content h1')).toBeVisible();
    await page.mouse.wheel(0, 1500);
    await expect.poll(async () => (await bar.boundingBox()).y).toBe(0);
    await bar.getByRole('link', { name: 'API reference' }).click();
    await expect(current).toHaveText('API reference');
    await expect(page.locator('#content h1')).toHaveText('API Reference');
    await bar.getByRole('link', { name: 'API explorer' }).click();
    await expect(page).toHaveURL(/\/api\/docs\//);
    await expect(current).toHaveText('API explorer');
    await bar.getByRole('link', { name: 'Apps' }).click();
    await expect(current).toHaveText('Apps');
    await expect(bar.getByRole('link', { name: 'View site' })).toHaveAttribute('href', '/');
    await page.locator('.apps a[href="/apps/Todo/"]').click();
    await showsPage(page, 'p-home');
    expect(await problems.cspViolations()).toEqual([]);
    expect(problems.errors).toEqual([]);
});

test('the API explorer lists the documented endpoints and sends requests, under a strict policy', async ({ page }) => {
    const problems = await watch(page);
    await page.goto('/api/docs');
    await expect(page).toHaveURL(/\/api\/docs\/#/);
    // the demo's and Todo's endpoints, from their @endpoint comments, one app at a time
    await page.locator('#app-picker').selectOption('TestApp');
    await expect(page).toHaveURL(/#TestApp\/GET\/api\//); // its first endpoint
    await expect(page.locator('#list a[href="#TestApp/GET/api/helloWorld"]')).toBeVisible();
    await expect(page.locator('#list a[href^="#Todo/"]')).toHaveCount(0);
    await page.locator('#app-picker').selectOption('Todo');
    await expect(page.locator('#list a[href^="#TestApp/"]')).toHaveCount(0);
    await page.locator('#list a[href="#Todo/GET/api/todos/:id"]').click();
    await expect(page.locator('#detail .title code')).toHaveText('/apps/Todo/api/todos/:id');
    // its stylesheet is applied
    await expect(page.locator('#detail .method')).toHaveCSS('font-family', /mono/i);
    await page.locator('#path-id').fill('1');
    await page.getByRole('button', { name: 'Send request' }).click();
    await expect(page.locator('.result .status')).toContainText('200');
    await expect(page.locator('.result .response-body')).toContainText('"id": 1');
    // with all the apps listed, the filter searches every app
    await page.locator('#app-picker').selectOption('*');
    await page.locator('#filter').fill('hello');
    await expect(page.locator('#list li:visible')).toHaveCount(4); // TestApp's and Todo's two each
    await expect(page).toHaveURL(/#Todo\/GET\/api\/todos\/:id$/);
    await page.locator('#list a[href="#TestApp/POST/api/helloWorldWithParams"]').click();
    await expect(page.locator('#request-body')).toHaveValue(/"newMessage"/);
    await page.locator('#request-body').fill('{ "newMessage": "Hi there!" }');
    await page.getByRole('button', { name: 'Send request' }).click();
    await expect(page.locator('.result .response-body')).toContainText('Hi there!');
    expect(await problems.cspViolations()).toEqual([]);
    expect(problems.errors).toEqual([]);
});

test('the wiki shows the API reference, under a strict policy', async ({ page }) => {
    const problems = await watch(page);
    await page.goto('/docs/');
    await expect(page).toHaveURL(/\/wiki\/#api\/Home$/);
    await expect(page.locator('#content h1')).toHaveText('API Reference');
    // on the site's theme, with its switch
    await expect(page.locator('html')).not.toHaveClass(/no-theme/);
    await expect(page.locator('m-site-bar m-theme-switch button')).toHaveCount(3);
    await page.locator('#content a', { hasText: 'src/lib/router.js' }).click();
    await expect(page.locator('#content h1')).toHaveText('src/lib/router.js');
    await expect(page.locator('#content h3', { hasText: 'navigate(' })).toBeVisible();
    // links between the reference and the rest of the wiki
    await page.locator('#content a', { hasText: 'API reference' }).click();
    await page.locator('#content a', { hasText: 'Documenting Code' }).click();
    await expect(page).toHaveURL(/#Documenting-Code$/);
    // the sidebar: only the current page's group is open, and "Find a page" filters it
    await expect(page.locator('#sidebar details[open] > summary')).toHaveText(['Building Apps']);
    await expect(page.locator('#sidebar a[aria-current="page"]')).toHaveText('Documenting Code');
    await page.locator('#page-filter').fill('desktop');
    await expect(page.locator('#sidebar li:not([hidden]) > a')).toHaveText(['The Desktop']);
    await page.locator('#page-filter').press('Enter');
    await expect(page).toHaveURL(/#Desktop$/);
    await page.locator('#page-filter').press('Escape');
    await expect(page.locator('#sidebar details[open] > summary')).toHaveText(['Windows and the Desktop']);
    expect(await problems.cspViolations()).toEqual([]);
    expect(problems.errors).toEqual([]);
});

const createBase = (() => {
    const port = Number(process.env.TEST_PORT) || 8181;
    const createPort = Number(process.env.CREATE_PORT) || (port === 8080 ? 8081 : port + 2);
    return `http://127.0.0.1:${createPort}`;
})();

test('the create tool checks apps', async ({ request }) => {
    const response = await (await request.get(`${createBase}/create/api/Todo/check`)).json();
    expect(response.data.problems).toEqual([]);
    expect((await request.get(`${createBase}/create/api/NoSuchApp/check`)).status()).toBe(404);
    // /create/api/* is not exposed on the site port
    expect((await request.get('/create/api/Todo/check')).status()).toBe(404);
});

test('moonsault create tests an app\'s accessibility: a new app passes, and problems are found on the page as it\'s shown', async ({ page }) => {
    await page.goto('/create/');
    await page.locator('#apps button[value="TestApp"]').click();
    await page.getByRole('tab', { name: 'Validation' }).click();
    const panel = page.locator('#accessibility-check');
    await panel.getByRole('button', { name: 'Test Accessibility' }).click();
    await expect(panel.getByRole('button', { name: 'Test Again' })).toBeVisible({ timeout: 25000 });
    await expect(panel.locator('.summary')).toContainText('6 pages tested');
    await expect(panel.locator('.summary')).toContainText('No accessibility problems found');
    await expect(page.locator('iframe[title="Accessibility test"]')).toHaveCount(0);

    // choosing another app clears the results, and Stop ends a test
    await page.locator('#apps button[value="Todo"]').click();
    await expect(panel.locator('.summary')).toHaveText('');
    await panel.getByRole('button', { name: 'Test Accessibility' }).click();
    await panel.getByRole('button', { name: 'Stop' }).click();
    await expect(page.locator('iframe[title="Accessibility test"]')).toHaveCount(0);
    await expect(panel.locator('.summary')).toHaveText('');

    const result = await page.evaluate(async () => {
        const { testStructure, testContrast } = await import('/create/accessibility.js');
        const frame = document.createElement('iframe');
        frame.width = frame.height = 800;
        frame.srcdoc = `<!doctype html><html lang="en"><title>Page</title><style>
            body { background: #fff; color: #000; }
            .grey, .large { color: #888; } .large { font-size: 24px; }
            .fade { opacity: 0.4; } .dark { background: #222; } .glass { background: rgb(255 255 255 / 0.9); }
            .picture { background: url(x.png); }
            .reader { position: absolute; width: 1px; height: 1px; overflow: hidden; color: #eee; }
            .click { cursor: pointer; }
            </style><body>
            <p class="ok">Fine</p><p class="grey">Low</p><p class="large">Large</p><div class="fade"><p class="faded">Faded</p></div>
            <div class="dark"><div class="glass"><p class="on-glass">Fine</p></div><p class="on-dark">Low</p></div>
            <div class="picture"><p class="over">Look</p></div><p class="reader">Hidden</p><button class="off" disabled>Off</button>
            <button class="icon"><svg></svg></button><button class="named" aria-label="Close"><svg></svg></button>
            <label>Name <input class="labelled"></label><input class="bare"><label>Size <output>1</output><input class="stolen"></label>
            <img class="photo" src="x.png"><img class="decoration" src="x.png" alt=""><div class="click">Open</div>
            <div aria-hidden="true"><button class="lost">Lost</button></div><p class="wrong" role="buton" aria-labelledby="gone">Wrong</p>`;
        document.body.append(frame);
        await new Promise((resolve) => frame.addEventListener('load', resolve));
        const short = ({ rule, where }) => `${rule} ${where}`;
        const contrast = testContrast(frame.contentDocument, 'light');
        return { structure: testStructure(frame.contentDocument).map(short).sort(), contrast: contrast.problems.map(short).sort(), unsure: contrast.unsure };
    });
    expect(result).toEqual({
        structure: ['aria-reference p.wrong', 'aria-role p.wrong', 'click-only div.click', 'control-name button.icon',
            'field-label input.bare', 'field-label input.stolen', 'hidden-focus button.lost', 'image-alt img.photo'],
        contrast: ['contrast p.faded', 'contrast p.grey', 'contrast p.on-dark'],
        unsure: ['p.over'],
    });
});

test('moonsault create shows previews of themes, pages, and components, from opening the app once', async ({ page }) => {
    await page.goto('/create/');
    await page.locator('#themes-container summary').click();
    await expect(page.locator('#themes .theme-sample')).toHaveCount(8);
    // each sample has its own theme's and mode's colours
    const backgrounds = await page.locator('#themes .theme-sample .panel').evaluateAll((panels) => panels.map((panel) => getComputedStyle(panel).backgroundColor));
    expect(backgrounds.slice(0, 2)).toEqual(['rgb(255, 255, 255)', 'rgb(11, 21, 34)']);
    expect(new Set(backgrounds.filter((color, i) => i % 2)).size).toBe(4);

    await page.locator('#apps button[value="Todo"]').click();
    await page.getByRole('tab', { name: 'Components' }).click();
    const component = (tag) => page.locator('#components li', { hasText: `<${tag}>` }).locator('.thumbnail');
    const running = page.locator('iframe[title="Previews"]');
    const ready = async () => {
        await expect(page.locator('.thumbnail:not([data-state])')).toHaveCount(0, { timeout: 25000 });
        await expect(running).toHaveCount(0);
    };
    await ready();
    // one by itself, without the rest of the app, and one that only another page shows, with what that page gives it
    await expect(component('c-add-todo').frameLocator('iframe').locator('c-add-todo input')).toBeVisible();
    await expect(component('c-add-todo').frameLocator('iframe').locator('#page')).toHaveCount(0);
    await expect(component('c-markdown').frameLocator('iframe').locator('c-markdown')).toContainText(/\w/);
    // looking through them runs nothing
    const requests = [];
    const note = (request) => requests.push(request.url());
    page.on('request', note);
    await component('c-todo-stats').scrollIntoViewIfNeeded();
    await component('c-add-todo').scrollIntoViewIfNeeded();
    await page.getByRole('tab', { name: 'Pages' }).click();
    await expect(page.locator('#pages .thumbnail').first()).toHaveAttribute('data-state', 'shown');
    page.off('request', note);
    expect(requests).toEqual([]);
    // they follow the site's mode
    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    await expect(page.locator('#pages .thumbnail').first().frameLocator('iframe').locator('html')).toHaveAttribute('data-mode', 'dark');

    // a page opens in the Preview tab
    await page.getByRole('button', { name: 'About', exact: true }).click();
    await expect(page.frameLocator('#preview').frameLocator('#app').locator('p-about')).toBeVisible();

    // a desktop's remembered windows (on the site origin) stay as they were
    const layout = JSON.stringify([{ id: 'Todo', geometry: { x: 900, y: 500, width: 1000, height: 700 }, state: 'normal', active: true }]);
    await page.locator('#apps button[value="Desk"]').click();
    await expect(page.locator('#pages li')).toHaveCount(1);
    await expect(page.frameLocator('#preview').frameLocator('#app').locator('m-desktop')).toBeVisible();
    // the app in the Preview tab is for using, so it does save: leave it out of this
    await page.locator('#preview').evaluate((frame) => frame.remove());
    const sitePage = await page.context().newPage();
    await sitePage.goto('/apps/');
    await sitePage.evaluate((value) => localStorage.setItem('moonsault:desktop:Desk', value), layout);
    await page.getByRole('tab', { name: 'Pages' }).click();
    await ready();
    await expect(page.locator('#pages .thumbnail').frameLocator('iframe').locator('m-window')).toHaveCount(1);
    expect(await sitePage.evaluate(() => localStorage.getItem('moonsault:desktop:Desk'))).toBe(layout);
    await sitePage.close();
});

test('moonsault create installs an app once it\'s trusted, runs its service without a restart, and deletes it', async ({ page, request }) => {
    // the browsers share the site: if the one before stopped halfway, its TeamApp is still there
    await request.delete(`${createBase}/create/api/TeamApp`);
    await page.goto('/create/#install');
    const dialog = page.locator('.create-dialog');
    await expect(dialog.getByRole('radio', { name: /Already in src\/apps/ })).toBeDisabled();
    const teamApp = dialog.getByRole('radio', { name: /TeamApp/ });
    await teamApp.check();
    await expect(dialog.locator('.install-details')).toContainText('Only install it if you trust');
    // the box has to be ticked first
    await dialog.getByRole('button', { name: 'Install' }).click();
    await expect(dialog.getByRole('checkbox')).toBeVisible();
    expect((await request.post(`${createBase}/create/api/install`, { data: { source: 'team-apps', name: 'TeamApp' } })).status()).toBe(400);
    // Cross-origin install from the site port is refused with 403
    expect((await request.post(`${createBase}/create/api/install`, {
        headers: { Origin: `http://127.0.0.1:${Number(process.env.TEST_PORT) || 8181}` },
        data: { source: 'team-apps', name: 'TeamApp', trusted: true },
    })).status()).toBe(403);
    await dialog.getByRole('checkbox').check();
    await dialog.getByRole('button', { name: 'Install' }).click();
    await expect(dialog).toContainText('Installed TeamApp from team-apps');
    await dialog.getByRole('button', { name: 'OK' }).click();
    await expect(page.locator('#apps [aria-current="true"]')).toHaveText('TeamApp');
    await expect(page.frameLocator('#preview').frameLocator('#app').locator('p-home')).toBeVisible();
    const [view] = await Promise.all([page.waitForEvent('popup'), page.getByRole('link', { name: 'View App' }).click()]);
    await expect(view).toHaveURL(/\/apps\/TeamApp\//);
    await view.close();

    // its service runs without a restart, and can be stopped and started
    const ask = async () => {
        const response = await request.get('/apps/TeamApp/api/hello');
        return [response.status(), (await response.json()).message];
    };
    const state = page.locator('#service-badge');
    await page.getByRole('tab', { name: 'Services' }).click();
    await expect(state).toHaveText('running');
    expect(await ask()).toEqual([200, 'Hello from TeamApp']);
    await page.getByRole('button', { name: 'Stop Service' }).click();
    await expect(state).toHaveText('stopped');
    expect((await ask())[0]).toBe(503);
    await page.getByRole('button', { name: 'Start Service' }).click();
    await expect(state).toHaveText('running');
    expect((await ask())[0]).toBe(200);

    // deleting it asks first, with Cancel focused, and stops its service
    await page.locator('#app-menu summary').click();
    await page.getByRole('button', { name: 'Delete App' }).click();
    await page.keyboard.press('Enter');
    await expect(dialog).toHaveCount(0);
    expect((await ask())[0]).toBe(200);
    await page.locator('#app-menu summary').click();
    await page.getByRole('button', { name: 'Delete App' }).click();
    await dialog.getByRole('button', { name: 'Delete TeamApp' }).click();
    await expect(dialog).toContainText(/A copy, with its data, is in backups\/TeamApp-/);
    await dialog.getByRole('button', { name: 'OK' }).click();
    await expect(page.locator('#apps button', { hasText: 'TeamApp' })).toHaveCount(0);
    expect((await request.get('/apps/TeamApp/api/hello')).status()).toBe(404);
});

test('moonsault create\'s preview goes back, forward, and reloads, within the chosen app', async ({ page }) => {
    await page.goto('/create/');
    const preview = page.frameLocator('#preview').frameLocator('#app');
    const [back, forward, reload] = ['Back', 'Forward', 'Reload'].map((name) => page.getByRole('button', { name, exact: true }));
    const hash = () => page.evaluate(() => document.querySelector('#preview').dataset.hash || '');
    // the app's parts are tabs, which the arrow keys move between
    await expect(page.locator('#createComponent')).toBeHidden();
    await page.getByRole('tab', { name: 'Preview' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#createComponent')).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#createComponent')).toBeHidden();
    await page.locator('#apps button[value="ThemeGallery"]').click();
    await expect(preview.locator('body.ThemeGallery #page > *').first()).toBeVisible();
    await page.locator('#apps button[value="Todo"]').click();
    await expect(preview.locator('body.Todo #page > *').first()).toBeVisible();
    await expect(page.locator('#viewApp')).toHaveAttribute('href', /http:\/\/(127\.0\.0\.1|localhost):\d+\/apps\/Todo\//);
    // a new app starts with no history: Back can't reach the last app, or leave this page
    await expect(back).toBeDisabled();
    const first = await hash();
    await preview.locator('a[href="#/about"]').first().click();
    await expect.poll(hash).toBe('#/about');
    await reload.click();
    await expect(preview.locator('p-about')).toBeVisible();
    await back.click();
    await expect.poll(hash).toBe(first);
    await expect(back).toBeDisabled();
    await forward.click();
    await expect.poll(hash).toBe('#/about');
    await expect(forward).toBeDisabled();
    expect(new URL(page.url()).pathname).toBe('/create/');
});

test('moonsault create opens pre-filled Desktop dialog at /create#desktop', async ({ page }) => {
    await page.goto('/create/#desktop');
    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('input[name="name"]')).toHaveValue('Desktop');
    await expect(dialog.locator('input[name="kind"][value="desktop"]')).toBeChecked();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
});

test('moonsault create Theme Editor: creates from a base, edits light/dark/shared tokens, checks contrast, saves, and applies the theme', async ({ page }) => {
    await page.goto('/create/');
    await page.locator('#themes-container summary').click();

    // 1. Built-in themes are read-only and can be branched via "Save as New Theme"
    const slateRow = page.locator('#themes li', { hasText: 'Slate (slate)' });
    await slateRow.getByRole('button', { name: 'Customize' }).click();

    const editor = page.locator('#theme-editor');
    await expect(editor).toBeVisible();
    await expect(editor.locator('#theme-editor-badge')).toHaveText('Built-in (read-only)');
    await expect(editor.locator('#te-save')).toBeHidden();

    await editor.getByRole('button', { name: 'Save as New Theme' }).click();
    await page.locator('dialog[open] input[type="text"]').fill('CustomSlate');
    await page.locator('dialog[open]').getByRole('button', { name: 'Create' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).click();

    await expect(editor.locator('#theme-editor-title')).toHaveText('Custom Slate (custom-slate)');
    await expect(editor.locator('#theme-editor-badge')).toHaveText('Custom theme');
    await expect(editor.locator('#te-save')).toBeVisible();
    await editor.locator('#te-close').click();
    await expect(editor).toBeHidden();

    // 2. "Create a New Theme" dialog lets the user pick a base theme and opens the editor
    await page.locator('#createTheme').click();
    const createDialog = page.locator('dialog[open]');
    await createDialog.locator('input[type="text"]').fill('OceanTint');
    await createDialog.locator('select').selectOption('forest');
    await createDialog.getByRole('button', { name: 'Create' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).click();

    await expect(editor).toBeVisible();
    await expect(editor.locator('#theme-editor-title')).toHaveText('Ocean Tint (ocean-tint)');

    // 3. Edit light colour, check live contrast warning, edit dark colour & shared radius
    const lightText = editor.locator('input[aria-label="--m-text (light)"]');
    const originalLightText = await lightText.inputValue();
    await lightText.fill('#cccccc');
    await expect(editor.locator('#te-contrast')).toContainText('contrast warning');
    await lightText.fill(originalLightText);
    await expect(editor.locator('#te-contrast')).toContainText('Contrast checks pass');

    await editor.locator('input[aria-label="--m-accent (light)"]').fill('#085490');
    await expect(editor.locator('.te-preview-canvas')).toHaveCSS('--m-accent', '#085490');

    await editor.locator('#te-mode-dark').click();
    await editor.locator('input[aria-label="--m-accent (dark)"]').fill('#6ec1ff');
    await expect(editor.locator('.te-preview-canvas')).toHaveCSS('--m-accent', '#6ec1ff');

    await editor.locator('details.te-group', { hasText: 'Shapes & Type' }).locator('summary').click();
    await editor.locator('input[aria-label="--m-radius (both modes)"]').fill('14px');
    await expect(editor.locator('.te-preview-canvas')).toHaveCSS('--m-radius', '14px');

    // 4. Save changes to disk and verify persistence across reload
    await editor.locator('#te-save').click();
    await expect(page.locator('dialog[open]')).toContainText('Saved ocean-tint');
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).click();

    await page.reload();
    await page.locator('#themes-container summary').click();
    await expect(page.locator('#themes-container .summary')).toContainText('follow the moonsault rules');
    await page.locator('#themes li', { hasText: 'Ocean Tint (ocean-tint)' }).getByRole('button', { name: 'Edit' }).click();
    await expect(editor.locator('input[aria-label="--m-accent (light)"]')).toHaveValue('#085490');

    // 5. Test the new theme in an app via <m-theme-switch> in both light and dark mode
    await page.goto('/apps/ThemeGallery/');
    const themeSwitch = page.locator('c-header m-theme-switch');
    const themeSelect = themeSwitch.getByRole('combobox', { name: 'Theme' });
    await themeSelect.selectOption('ocean-tint');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'ocean-tint');
    await themeSwitch.getByRole('button', { name: 'Light' }).click();
    await expect(page.locator('html')).toHaveCSS('--m-accent', '#085490');
    await expect(page.locator('html')).toHaveCSS('--m-radius', '14px');
    await themeSwitch.getByRole('button', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveCSS('--m-accent', '#6ec1ff');
    // Reset theme/mode so subsequent tests start clean
    await themeSelect.selectOption('default');
    await themeSwitch.getByRole('button', { name: 'System' }).click();
});

test('todo app: services, events, parameters, two-way binding, and the back button', async ({ page, request }) => {
    const problems = await watch(page);
    await page.goto('/apps/Todo/');
    await showsPage(page, 'p-home');

    await test.step('the list loads from the backend services', async () => {
        await expect(todoItems(page).first()).toBeVisible();
    });
    const startCount = await todoItems(page).count();

    await test.step('adding a todo updates the list', async () => {
        await page.locator('c-add-todo input[name="title"]').fill('Smoke test todo');
        await page.locator('c-add-todo form').evaluate((form) => form.requestSubmit());
        await expect(todoItems(page)).toHaveCount(startCount + 1);
    });

    const item = todoItems(page).filter({ hasText: 'Smoke test todo' });
    const id = await item.getAttribute('data-id');

    await test.step('navigate() passes URL parameters to the next page', async () => {
        await item.locator('a.details').click();
        await showsPage(page, 'p-detail');
        await expect(page).toHaveURL(new RegExp(`#/detail\\?id=${id}$`));
        await expect(page.locator('p-detail input[name="title"]')).toHaveValue('Smoke test todo');
    });

    await test.step('two-way binding: what is typed is what is saved', async () => {
        await page.locator('p-detail input[name="title"]').fill('Edited in the browser');
        await page.locator('p-detail button[type="submit"]').click();
        await expect(page.locator('p-detail .saved')).toBeVisible();
        expect((await (await request.get(`/apps/Todo/api/todos/${id}`)).json()).title).toBe('Edited in the browser');
    });

    await test.step('a link that only changes parameters updates the page in place', async () => {
        const nextHref = await page.locator('p-detail a.next').getAttribute('href');
        await page.locator('p-detail a.next').click();
        await expect(page).toHaveURL(new RegExp(`${nextHref.replace(/[?]/g, '\\?')}$`));
        await expect(page.locator('p-detail input[name="title"]')).not.toHaveValue('Edited in the browser');
        await expect(page.locator('#page > p-detail')).toHaveCount(1);
    });

    await test.step('the back button restores the previous parameters', async () => {
        await page.goBack();
        await expect.poll(() => page.evaluate(() => moonsault.params.id)).toBe(id);
        await expect(page.locator('p-detail input[name="title"]')).toHaveValue('Edited in the browser');
    });

    expect(await problems.cspViolations()).toEqual([]);
    expect(problems.errors).toEqual([]);
});

test('todo app: language, moved components, and optional transitions', async ({ page }) => {
    const problems = await watch(page);
    await page.goto('/apps/Todo/#/home');
    await showsPage(page, 'p-home');
    await expect(todoItems(page).first()).toBeVisible();

    await test.step('setLanguage translates the page without reloading', async () => {
        await page.evaluate(() => { window.__notReloaded = true; });
        await page.evaluate(() => moonsault.setLanguage('es'));
        await expect(page.locator('html')).toHaveAttribute('lang', 'es');
        await expect(page.locator('c-header nav a').first()).toHaveText('Todas');
        expect(await page.evaluate(() => window.__notReloaded)).toBe(true);
        await page.evaluate(() => moonsault.setLanguage('en'));
    });

    await test.step('moving a component does not duplicate its contents', async () => {
        await page.evaluate(() => {
            const items = document.querySelectorAll('#page c-todo-item');
            items[0].before(items[items.length - 1]);
        });
        const counts = await todoItems(page).evaluateAll((items) => items.map((item) => item.querySelectorAll('.todo-item').length));
        expect(counts.every((count) => count === 1)).toBe(true);
    });

    await test.step('pages change without any transition CSS', async () => {
        await page.evaluate(() => {
            const sheet = new CSSStyleSheet();
            sheet.replaceSync('#page[data-transition] { animation: none !important; }');
            document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
            location.hash = '#/about';
        });
        await showsPage(page, 'p-about');
    });

    expect(await problems.cspViolations()).toEqual([]);
    expect(problems.errors).toEqual([]);
});

test.afterAll(async ({ request }) => {
    await request.post('/apps/Todo/api/todos/reset');
});
