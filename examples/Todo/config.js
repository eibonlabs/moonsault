const config = {
    // backend service for todos, relative to the app (moonsault.currentAppPath)
    apiPath: 'api/todos',
    // longest allowed todo title
    maxTitleLength: 80,
    // where the chosen language is remembered
    languageStorageKey: 'moonsault-todo-language',
    // languages offered in settings (must match the keys in localization.js)
    languages: {
        en: 'English',
        es: 'Español'
    }
};

export { config };
