// settings for the app, passed to setupApp and available as moonsault.config
const config = {
    // the backend service that keeps the notes, relative to the app
    // (moonsault.currentAppPath). On the server, each note is a JSON file in
    // the app's data folder (data/notes/)
    apiPath: 'api/notes',
    // how often to check the server for notes changed in another browser or
    // on another computer (milliseconds). Windows in the same browser tell
    // each other at once
    refreshInterval: 10000,
    // how long to wait after the last keystroke before saving (milliseconds)
    saveDelay: 400,
    // where the chosen language is remembered
    languageStorageKey: 'moonsault-notes-language',
    // languages offered in the header (must match the keys in localization.js)
    languages: {
        en: 'English',
        es: 'Español'
    }
};

export { config };
