// settings for the app, passed to setupApp and available as moonsault.config
const config = {
    // the backend service, relative to the app (moonsault.currentAppPath)
    apiPath: 'api/equipment',
    // how often to look for changes made by other people, in seconds
    refreshSeconds: 30,
    // where the chosen language is remembered
    languageStorageKey: 'equipment-checkout-language',
    // languages offered in the header (must match the keys in localization.js)
    languages: {
        en: 'English',
        es: 'Español'
    },
    // the same lists as in api/services/equipment.js, which enforces them.
    // Each category has its text (category_NAME) in localization.js, and a
    // drawing for items without a photo (assets/images/NAME.svg)
    categories: ['laptop', 'radio', 'camera', 'testGear', 'other'],
    conditions: ['good', 'repair', 'damaged'],
    // photos are made smaller in the browser before they're sent, since the
    // server takes up to 1 MB at a time: the longest side in pixels, and the
    // size of the file in bytes
    photoMaxSide: 1280,
    photoMaxBytes: 600000
};

export { config };
