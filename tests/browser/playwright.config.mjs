/**
 * Playwright configuration for the browser tests (`npm run test:browser`).
 *
 * The tests run against the development server with no build (serving src/)
 * and with a strict Content Security Policy (`default-src 'self'`, plus
 * `frame-src` for the second test server that the desktop test uses).
 *
 * Settings (environment variables, or in .env.local):
 * - BROWSERS: which browsers to test, e.g. "chromium,firefox,webkit".
 *   Defaults to "chromium,firefox". Install them with `npx playwright install`.
 * - BROWSER_CHANNEL: use an installed browser for the chromium tests instead of
 *   Playwright's download, e.g. "chrome" or "msedge".
 * - TEST_PORT: the port for the test server (default 8181).
 */
import { createRequire } from 'node:module';
import { defineConfig, devices } from '@playwright/test';

// settings from .env.local / .env (see .env.example)
createRequire(import.meta.url)('../../server/env.js').loadEnv();

const port = Number(process.env.TEST_PORT) || 8181;
const browsers = (process.env.BROWSERS || 'chromium,firefox').split(',').map((name) => name.trim()).filter(Boolean);

const browserSettings = {
    chromium: { ...devices['Desktop Chrome'], ...(process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {}) },
    firefox: devices['Desktop Firefox'],
    webkit: devices['Desktop Safari'],
};

for (const name of browsers) {
    if (!browserSettings[name]) {
        throw new Error(`Unknown browser "${name}" in BROWSERS. Use chromium, firefox, and/or webkit.`);
    }
}

export default defineConfig({
    testDir: '.',
    testMatch: '*.spec.mjs',
    // failure details (screenshots, error context) go here, not in the project root
    outputDir: './test-results',
    // the tests share one server (and the Todo app's data), so run them one at a time
    workers: 1,
    fullyParallel: false,
    reporter: 'list',
    timeout: 30000,
    use: {
        baseURL: `http://127.0.0.1:${port}`,
    },
    webServer: {
        // a throwaway copy of moonsault with TestApp and the Todo example (see test-site.mjs)
        command: 'node tests/browser/test-site.mjs',
        cwd: '../..',
        url: `http://127.0.0.1:${port}/`,
        // strict, except that the desktop may show the app on the second test server (see test-site.mjs)
        env: { PORT: String(port), HOST: '127.0.0.1', CSP: `default-src 'self'; frame-src 'self' http://127.0.0.1:${port + 1}` },
        reuseExistingServer: false,
    },
    projects: browsers.map((name) => ({ name, use: browserSettings[name] })),
});
