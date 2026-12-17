/**
 * Starts the development server on a throwaway copy of moonsault, for the
 * browser tests (playwright.config.mjs runs this as its webServer).
 *
 * The repository has no apps in src/apps, so the tests make their own, the
 * same way a person would:
 *
 * - TestApp: `node create app TestApp --demo --default` (a new app with the
 *   demo, and the site's default app), set to open in only one window on a
 *   desktop (`moonsault-instances` in its index.html), with an icon of its own
 * - Todo, Notes, EquipmentCheckout, and ThemeGallery: copied from examples/
 * - Desk: `node create app Desk --desktop` (a desktop that opens the others in windows)
 *
 * moonsault create can install Todo from examples/ (already there), and TeamApp
 * from a folder in APP_SOURCES.
 *
 * A second server on the next port serves the same site, so the desktop can
 * also show an app from another origin ("Remote Todo"), as it would from
 * another system on the network.
 *
 * Apps in your own src/apps aren't copied, so the tests see only these.
 *
 * Everything happens in a temporary folder (moonsault-browser-tests in the
 * system's temporary directory), so the tests never change the repository.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT) || 8080;
// the "other system": the same site on the next port, a different origin
const remotePort = port + 1;
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
// one fixed folder, emptied first: Playwright may stop the server without
// giving this script a chance to clean up, so the next run does it
const site = path.join(os.tmpdir(), 'moonsault-browser-tests');
const removeSite = () => fs.rmSync(site, { recursive: true, force: true });
removeSite();
fs.mkdirSync(site, { recursive: true });

try {
    // what the server needs: the site, the server, the create tool, and the wiki
    // apps you have in src/apps are left out: the tests make their own
    const ownApps = path.join(repo, 'src', 'apps');
    const notALocalApp = (file) => path.dirname(file) !== ownApps || path.basename(file) === 'apps.txt';
    for (const dir of ['src', 'server', 'create', 'build', 'docs/wiki']) {
        fs.cpSync(path.join(repo, dir), path.join(site, dir), { recursive: true, filter: notALocalApp });
    }
    fs.copyFileSync(path.join(repo, 'package.json'), path.join(site, 'package.json'));
    // the development packages, if they're installed
    if (fs.existsSync(path.join(repo, 'node_modules'))) {
        fs.symlinkSync(path.join(repo, 'node_modules'), path.join(site, 'node_modules'), 'dir');
    }

    const created = spawnSync(process.execPath, ['create', 'app', 'TestApp', '--demo', '--default'], { cwd: site, encoding: 'utf8' });
    if (created.status !== 0) {
        throw new Error(`Couldn't create TestApp:\n${created.stdout}${created.stderr}`);
    }
    const testAppIndex = path.join(site, 'src', 'apps', 'TestApp', 'index.html');
    fs.writeFileSync(testAppIndex, fs.readFileSync(testAppIndex, 'utf8')
        .replace('<meta name="moonsault-instances" content="multiple">', '<meta name="moonsault-instances" content="single">')
        .replace('<link rel="shortcut icon" href="favicon.png">', '<link rel="icon" href="favicon.svg">'));
    fs.copyFileSync(path.join(repo, 'examples', 'Todo', 'favicon.svg'), path.join(site, 'src', 'apps', 'TestApp', 'favicon.svg'));
    for (const example of ['Todo', 'Notes', 'EquipmentCheckout', 'ThemeGallery']) {
        fs.cpSync(path.join(repo, 'examples', example), path.join(site, 'src', 'apps', example), { recursive: true });
    }
    // for installing apps: one example (already in src/apps), and an app from outside
    fs.cpSync(path.join(repo, 'examples', 'Todo'), path.join(site, 'examples', 'Todo'), { recursive: true });
    const team = spawnSync(process.execPath, ['create', 'app', 'TeamApp'], { cwd: site, encoding: 'utf8' });
    if (team.status !== 0) {
        throw new Error(`Couldn't create TeamApp:\n${team.stdout}${team.stderr}`);
    }
    fs.writeFileSync(path.join(site, 'src', 'apps', 'TeamApp', 'api', 'services.js'),
        'module.exports = { start: (app, appName) => app.get(`/apps/${appName}/api/hello`, (request, response) => response.json({ message: `Hello from ${appName}` })) };\n');
    fs.mkdirSync(path.join(site, 'team-apps'));
    fs.renameSync(path.join(site, 'src', 'apps', 'TeamApp'), path.join(site, 'team-apps', 'TeamApp'));
    process.env.APP_SOURCES = 'team-apps';
    const desk = spawnSync(process.execPath, ['create', 'app', 'Desk', '--desktop'], { cwd: site, encoding: 'utf8' });
    if (desk.status !== 0) {
        throw new Error(`Couldn't create Desk:\n${desk.stdout}${desk.stderr}`);
    }
    const deskConfig = path.join(site, 'src', 'apps', 'Desk', 'config.js');
    fs.writeFileSync(deskConfig, fs.readFileSync(deskConfig, 'utf8').replace('remoteApps: [],',
        `remoteApps: [{ name: 'RemoteTodo', title: 'Remote Todo', url: 'http://${host}:${remotePort}/apps/Todo/' }],`));
} catch (err) {
    removeSite();
    throw err;
}

const servers = [
    spawn(process.execPath, ['server/server.js', '--src'], { cwd: site, stdio: 'inherit', env: process.env }),
    spawn(process.execPath, ['server/server.js', '--src'], { cwd: site, stdio: 'ignore', env: { ...process.env, PORT: String(remotePort) } }),
];
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(signal, () => servers.forEach((server) => server.kill(signal)));
}
// when either server stops, stop the other too and clean up
for (const server of servers) {
    server.on('exit', (code, signal) => {
        servers.forEach((other) => other.kill());
        removeSite();
        process.exit(code ?? (signal ? 1 : 0));
    });
}
