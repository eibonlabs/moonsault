const config = {
    // backend service for items, relative to the app (moonsault.currentAppPath)
    apiPath: 'api/items',
    // currency used for prices and stock value
    currency: 'USD',
    // where the chosen language is remembered
    languageStorageKey: 'moonsault-inventory-language',
    // languages offered in the header (must match the keys in localization.js)
    languages: {
        en: 'English',
        es: 'Español'
    }
    // the reasons for a stock movement come from the backend service
    // (api/items/reasons), which also enforces them
};

export { config };
