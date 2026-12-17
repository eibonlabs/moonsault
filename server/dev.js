/**
 * @module server/dev
 * @description Runs the build (in watch mode) and the development server
 * together, for `npm run start`. Their output is labelled `[build]` and
 * `[server]`. Stopping this (Ctrl+C) stops both; if either one stops, the
 * other is stopped too.
 */

const { spawn } = require('child_process');
const path = require('path');
// settings from .env.local / .env; the build and server inherit them
require('./env').loadEnv();

const root = path.resolve(__dirname, '..');
const processes = [
    { name: 'build', script: 'build/build.js' },
    { name: 'server', script: 'server/server.js' },
];

let stopping = false;

/**
 * Prefixes each line of a child process's output with its name.
 *
 * @param {string} name - The process name.
 * @param {object} stream - The child's stdout or stderr.
 * @param {object} target - process.stdout or process.stderr.
 */
const label = (name, stream, target) => {
    let rest = '';
    stream.on('data', (chunk) => {
        const lines = (rest + chunk).split('\n');
        rest = lines.pop();
        for (const line of lines) {
            target.write(`[${name}] ${line}\n`);
        }
    });
    stream.on('end', () => {
        if (rest) {
            target.write(`[${name}] ${rest}\n`);
        }
    });
};

const children = processes.map(({ name, script }) => {
    const child = spawn(process.execPath, [script], { cwd: root, env: process.env });
    label(name, child.stdout, process.stdout);
    label(name, child.stderr, process.stderr);
    child.on('exit', (code, signal) => {
        if (stopping) {
            return;
        }
        console.log(`[${name}] stopped (${signal || `exit code ${code}`}), stopping everything.`);
        stop(code || 1);
    });
    return child;
});

/**
 * Stops both processes and exits.
 *
 * @param {number} code - Exit code.
 */
const stop = (code) => {
    stopping = true;
    for (const child of children) {
        if (child.exitCode === null) {
            child.kill();
        }
    }
    process.exitCode = code;
};

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
