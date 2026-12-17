// settings for the desktop, passed to setupApp and available as moonsault.config
const config = {
    // Apps on other servers to offer in the launcher, besides this site's own
    // apps. Each one needs a name and a url; title, description, and icon (a
    // URL) are optional. sandbox sets the iframe's sandbox attribute, e.g.
    // 'allow-scripts allow-forms' (see the Desktop wiki page), and allow sets
    // its allow attribute (permissions such as 'fullscreen'). instances:
    // 'single' keeps the app in one window (choosing it again brings that
    // window to the front); by default each choice opens a new window. The
    // site's Content Security Policy must allow these servers in frame-src.
    //
    // { name: 'SensorManager', title: 'Sensor Manager', url: 'https://sensors.example.internal/apps/SensorManager/' }
    remoteApps: [],

    // this site's apps not to offer in the launcher (folder names)
    hiddenApps: [],

    // size of a new app window, in pixels (smaller on small screens)
    windowSize: { width: 900, height: 600 },

    // remember the open apps and where their windows were, in this browser
    rememberWindows: true
};

export { config };
