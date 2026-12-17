// settings for the app, passed to setupApp and available as moonsault.config
const config = {
    // where the globe looks when it opens, and with "Home view"
    // (on the 3D globe looking north from the south; on the 2D map from above)
    home: { longitude: -122.7, latitude: 30.4, height: 1500000, pitch: -60 },
    home2D: { longitude: -122.6, latitude: 37.1, height: 2800000 },

    // the simulation: how often the tracks move, and how much faster than
    // real time (so they move visibly), and where it seeds its random numbers
    simulation: { tickMilliseconds: 500, timeScale: 40, seed: 7 },
};

export { config };
