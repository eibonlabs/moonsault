// The simulated picture: tracks (aircraft, ships, and ground units) that move
// every tick, areas they can enter, the event log, the selected track, and
// which layers are shown. Everything is made up here, with nothing from the
// internet. In a real system, a service would send the tracks (see the
// Backend Services wiki page) and this module would keep the latest of each.
//
// Components listen to `store` for:
//   'tick'    the tracks moved
//   'select'  another track was selected (detail: { id })
//   'event'   something happened (detail: the event, or null when the log was cleared)
//   'layers'  a layer was shown or hidden (detail: { name, shown })
//   'running' the simulation was paused or resumed

const store = new EventTarget();

const KINDS = ['air', 'sea', 'ground'];

// areas of interest, as [longitude, latitude] corners
const AREAS = [
    {
        id: 'alpha',
        nameKey: 'areaAlpha',
        corners: [[-126.6, 37.0], [-124.6, 37.35], [-124.45, 35.9], [-126.3, 35.5]],
    },
    {
        id: 'bravo',
        nameKey: 'areaBravo',
        corners: [[-123.4, 39.95], [-120.6, 39.95], [-120.6, 39.1], [-123.4, 39.1]],
    },
    {
        id: 'charlie',
        nameKey: 'areaCharlie',
        corners: [[-120.9, 37.4], [-119.55, 37.85], [-119.25, 36.8], [-120.5, 36.4]],
    },
];

// where each kind of track is made, and keeps to
const REGIONS = {
    air: { west: -128.5, east: -117.5, south: 32.8, north: 41.5 },
    sea: { west: -128.0, east: -124.4, south: 33.6, north: 39.8 },
    ground: { west: -121.8, east: -119.3, south: 35.6, north: 39.4 },
};

const NAMES = {
    air: ['RAVEN 11', 'RAVEN 12', 'ATLAS 31', 'HAWK 05', 'COBALT 22', 'SWIFT 40', 'ORBIT 17', 'MESA 08'],
    sea: ['Pacific Dawn', 'Northern Light', 'Coral Bay', 'Sea Lark', 'Iron Gull', 'Blue Heron'],
    ground: ['Patrol 1', 'Patrol 2', 'Convoy 3', 'Patrol 4', 'Survey 5', 'Convoy 6'],
};

// speeds in knots, altitudes in feet
const SPEEDS = { air: [240, 480], sea: [8, 22], ground: [12, 38] };
const ALTITUDES = { air: [12000, 36000], sea: [0, 0], ground: [0, 0] };
const TURN = { air: 5, sea: 2, ground: 9 };

const TRAIL_LENGTH = 40;
const EVENT_LIMIT = 200;

/**
 * Makes a small random number generator with a seed, so the picture starts
 * the same each time.
 *
 * @param {number} seed - The seed.
 * @returns {function(): number} Gives the next number, from 0 up to (not including) 1.
 */
const randomFrom = (seed) => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
let random = randomFrom(1);
/**
 * Gives a random number in a range.
 *
 * @param {number[]} range - The lowest and highest numbers, [low, high].
 * @returns {number} The number.
 */
const between = ([low, high]) => low + random() * (high - low);

/**
 * Puts a heading in the range 0 up to (not including) 360 degrees.
 *
 * @param {number} degrees - The heading.
 * @returns {number} The same heading, from 0 to 360.
 */
const normalizeHeading = (degrees) => ((degrees % 360) + 360) % 360;

/**
 * Tells whether a point is inside an area (by ray casting).
 *
 * @param {number[]} point - The point, [longitude, latitude].
 * @param {number[][]} corners - The area's corners, each [longitude, latitude].
 * @returns {boolean} True if it's inside.
 */
const inside = ([x, y], corners) => {
    let result = false;
    for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
        const [xi, yi] = corners[i];
        const [xj, yj] = corners[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
            result = !result;
        }
    }
    return result;
};
/**
 * Gives the area of interest a track is in.
 *
 * @param {object} track - The track.
 * @returns {?object} The area, or null if it's in none.
 */
const areaAt = (track) => AREAS.find((area) => inside([track.longitude, track.latitude], area.corners)) ?? null;

const state = {
    tracks: [],
    events: [],
    selectedId: null,
    layers: { air: true, sea: true, ground: true, labels: true, trails: true, areas: true },
    running: false,
    timer: null,
    nextEventId: 1,
};

/**
 * Fires an event on the store.
 *
 * @param {string} type - The event's type, e.g. 'tick'.
 * @param {*} [detail] - The event's detail.
 * @returns {boolean} The result of dispatchEvent.
 */
const emit = (type, detail) => store.dispatchEvent(new CustomEvent(type, { detail }));

/**
 * Adds an event to the log (newest first, keeping the newest EVENT_LIMIT)
 * and fires `event` on the store with it.
 *
 * @param {string} severity - 'info', 'success', 'warning', or 'danger'.
 * @param {string} key - The localization key of its text.
 * @param {?object} track - The track it's about, or null.
 * @param {object} [values={}] - Values for the text's {name} parts (the track's name is added).
 */
const addEvent = (severity, key, track, values = {}) => {
    const event = {
        id: state.nextEventId++,
        time: new Date(),
        severity, // 'info', 'success', 'warning', or 'danger'
        key, // the localization key of its text
        trackId: track?.id ?? null,
        values: { name: track?.name ?? '', ...values },
    };
    state.events.unshift(event);
    state.events.length = Math.min(state.events.length, EVENT_LIMIT);
    emit('event', event);
};

/**
 * Makes the tracks, one for each name of each kind, at random places in
 * their kind's region.
 *
 * @returns {object[]} The tracks.
 */
const makeTracks = () => {
    const tracks = [];
    for (const kind of KINDS) {
        const region = REGIONS[kind];
        NAMES[kind].forEach((name, index) => {
            const track = {
                id: `${kind}-${index + 1}`,
                name,
                kind,
                longitude: between([region.west, region.east]),
                latitude: between([region.south, region.north]),
                altitude: Math.round(between(ALTITUDES[kind]) / 500) * 500,
                speed: between(SPEEDS[kind]),
                // ships mostly sail up and down the coast
                heading: kind === 'sea' ? normalizeHeading((random() < 0.5 ? 0 : 180) + between([-25, 25])) : random() * 360,
                status: 'ok', // 'ok', 'alert' (in an area), or 'lost' (no contact)
                area: null,
                lostTicks: 0,
                lastContact: new Date(),
                trail: [],
            };
            track.area = areaAt(track);
            track.status = track.area ? 'alert' : 'ok';
            tracks.push(track);
        });
    }
    return tracks;
};

/**
 * Moves a track for some simulated time, turning it back toward its region
 * if it's outside, and changing its heading, speed, and altitude a little.
 *
 * @param {object} track - The track.
 * @param {number} seconds - The simulated time.
 */
const move = (track, seconds) => {
    const region = REGIONS[track.kind];
    const outside = track.longitude < region.west || track.longitude > region.east
        || track.latitude < region.south || track.latitude > region.north;
    if (outside) {
        // turn back toward the middle of its region
        const toward = Math.atan2(
            ((region.west + region.east) / 2 - track.longitude) * Math.cos(track.latitude * Math.PI / 180),
            (region.south + region.north) / 2 - track.latitude) * 180 / Math.PI;
        const difference = ((toward - track.heading + 540) % 360) - 180;
        track.heading = normalizeHeading(track.heading + Math.sign(difference) * Math.min(Math.abs(difference), TURN[track.kind] * 3));
    } else {
        track.heading = normalizeHeading(track.heading + (random() - 0.5) * 2 * TURN[track.kind]);
    }
    track.speed = Math.min(SPEEDS[track.kind][1], Math.max(SPEEDS[track.kind][0], track.speed + (random() - 0.5) * SPEEDS[track.kind][1] * 0.02));
    if (track.kind === 'air') {
        track.altitude = Math.min(ALTITUDES.air[1], Math.max(ALTITUDES.air[0], track.altitude + Math.round((random() - 0.5) * 4) * 100));
    }
    const degrees = (track.speed * seconds / 3600) / 60; // nautical miles to degrees of latitude
    const heading = track.heading * Math.PI / 180;
    track.latitude += Math.cos(heading) * degrees;
    track.longitude += Math.sin(heading) * degrees / Math.cos(track.latitude * Math.PI / 180);
};

/**
 * Moves the simulation on one step: moves the tracks, adds events for
 * tracks that enter or leave areas, lose or regain contact, and fires
 * `tick` on the store.
 */
const tick = () => {
    const { tickMilliseconds, timeScale } = moonsault.config.simulation;
    const seconds = (tickMilliseconds / 1000) * timeScale;
    for (const track of state.tracks) {
        if (track.status === 'lost') {
            // a lost track stays where it was last seen, until contact comes back
            track.lostTicks -= 1;
            if (track.lostTicks <= 0) {
                track.area = areaAt(track);
                track.status = track.area ? 'alert' : 'ok';
                track.lastContact = new Date();
                addEvent('success', 'eventRegained', track);
            }
            continue;
        }
        move(track, seconds);
        track.lastContact = new Date();
        track.trail.push([track.longitude, track.latitude, track.altitude]);
        if (track.trail.length > TRAIL_LENGTH) {
            track.trail.shift();
        }
        const area = areaAt(track);
        if (area !== track.area) {
            if (track.area) {
                addEvent('info', 'eventLeftArea', track, { areaKey: track.area.nameKey });
            }
            if (area) {
                addEvent('warning', 'eventEnteredArea', track, { areaKey: area.nameKey });
            }
            track.area = area;
            track.status = area ? 'alert' : 'ok';
        }
        if (random() < 0.0025) {
            track.status = 'lost';
            track.lostTicks = 12 + Math.floor(random() * 30);
            addEvent('danger', 'eventLost', track);
        }
    }
    emit('tick');
};

/** Starts the simulation (once), making the tracks the first time. */
const start = () => {
    if (state.running) {
        return;
    }
    if (state.tracks.length === 0) {
        random = randomFrom(moonsault.config.simulation.seed);
        state.tracks = makeTracks();
        addEvent('info', 'eventWatchStarted', null, { count: state.tracks.length });
        for (const track of state.tracks.filter((t) => t.area)) {
            addEvent('warning', 'eventEnteredArea', track, { areaKey: track.area.nameKey });
        }
    }
    state.running = true;
    state.timer = setInterval(tick, moonsault.config.simulation.tickMilliseconds);
    emit('running');
};

/** Pauses the simulation. */
const pause = () => {
    clearInterval(state.timer);
    state.timer = null;
    state.running = false;
    emit('running');
};

/**
 * Gives the tracks.
 *
 * @returns {object[]} The tracks.
 */
const tracks = () => state.tracks;
/**
 * Finds a track by its id.
 *
 * @param {string} id - The track's id.
 * @returns {?object} The track, or null.
 */
const getTrack = (id) => state.tracks.find((track) => track.id === id) ?? null;
/**
 * Gives the events in the log, newest first.
 *
 * @returns {object[]} The events.
 */
const events = () => state.events;
/**
 * Tells whether the simulation is running.
 *
 * @returns {boolean} True if it's running.
 */
const isRunning = () => state.running;

/**
 * Gives the selected track.
 *
 * @returns {?object} The track, or null if none is selected.
 */
const selected = () => getTrack(state.selectedId);
/**
 * Selects a track (or none, if there's no track with this id). Fires
 * `select` on the store whenever the id asked for differs from the
 * selected one, even if an unknown id leaves nothing selected.
 *
 * @param {?string} id - The track's id.
 */
const select = (id) => {
    if (id !== state.selectedId) {
        state.selectedId = getTrack(id) ? id : null;
        emit('select', { id: state.selectedId });
    }
};

/**
 * Gives which layers are shown.
 *
 * @returns {object} A copy: each layer's name and true if it's shown.
 */
const layers = () => ({ ...state.layers });
/**
 * Shows or hides a layer, and fires `layers` on the store if that changed it.
 *
 * @param {string} name - The layer: air, sea, ground, labels, trails, or areas.
 * @param {boolean} shown - True to show it.
 */
const setLayer = (name, shown) => {
    if (name in state.layers && state.layers[name] !== shown) {
        state.layers[name] = shown;
        emit('layers', { name, shown });
    }
};

/**
 * Empties the event log and fires `event` on the store with null.
 */
const clearEvents = () => {
    state.events = [];
    emit('event', null);
};

/**
 * Counts the tracks, in all and for each status and kind.
 *
 * @returns {{all: number, ok: number, alert: number, lost: number, air: number, sea: number, ground: number}} The counts.
 */
const counts = () => {
    const result = { all: state.tracks.length, ok: 0, alert: 0, lost: 0, air: 0, sea: 0, ground: 0 };
    for (const track of state.tracks) {
        result[track.status] += 1;
        result[track.kind] += 1;
    }
    return result;
};

/**
 * Gives a text from localization.js in the current language, with {name}
 * parts filled in ({area} is the name of the area in values.areaKey).
 *
 * @param {string} key - The localization key (shown as it is if there's no text for it).
 * @param {object} [values={}] - Values for the {name} parts.
 * @returns {string} The text.
 */
const text = (key, values = {}) => {
    const strings = moonsault.localization[moonsault.language] ?? {};
    return (strings[key] ?? key).replace(/\{(\w+)\}/g, (match, name) => {
        if (name === 'area') {
            return strings[values.areaKey] ?? '';
        }
        return values[name] ?? match;
    });
};

/**
 * Formats a position, e.g. "37.1234° N, 122.4321° W".
 *
 * @param {number} latitude - In degrees.
 * @param {number} longitude - In degrees.
 * @returns {string} The position.
 */
const formatPosition = (latitude, longitude) =>
    `${Math.abs(latitude).toFixed(4)}° ${latitude >= 0 ? 'N' : 'S'}, ${Math.abs(longitude).toFixed(4)}° ${longitude >= 0 ? 'E' : 'W'}`;

/**
 * Formats a time in UTC, e.g. "14:03:22".
 *
 * @param {Date} date - The time.
 * @returns {string} The time.
 */
const formatTime = (date) => date.toISOString().slice(11, 19);

export {
    store, KINDS, AREAS,
    start, pause, isRunning,
    tracks, getTrack, events, clearEvents, counts,
    selected, select, layers, setLayer,
    text, formatPosition, formatTime,
};
