/**
 * @module build/build-config
 * @description The folders the build reads from and writes to.
 */

const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');

/**
 * Build configuration constants used throughout the build scripts.
 *
 * @typedef {Object} BuildConfig
 * @property {string} SRC_DIR - Root source directory.
 * @property {string} PUBLIC_DIR - Directory where built assets are emitted.
 * @property {string} APPS_SRC - Path to the source apps directory.
 * @property {string} APPS_PUBLIC - Path to the public apps output directory.
 */

/** @type {BuildConfig} */
module.exports = {
  SRC_DIR: path.join(ROOT_DIR, 'src'),
  PUBLIC_DIR: path.join(ROOT_DIR, 'public'),
  APPS_SRC: path.join(ROOT_DIR, 'src', 'apps'),
  APPS_PUBLIC: path.join(ROOT_DIR, 'public', 'apps'),
};