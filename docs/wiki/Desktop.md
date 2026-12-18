# The Desktop

A moonsault site can host many apps at once. A desktop app shows them together: each app opens in its own window, with a taskbar to switch between them, a launcher that lists the apps, and a clock. It's built from moonsault's [windows](Windows.md), and it's an ordinary moonsault app, so you can change anything in it, including how it looks.

## Creating a desktop

```
node create app Desktop --desktop --default
```

`--desktop` makes the app a desktop, and `--default` shows it at the site's address (`/`). You can also choose "a desktop" when creating an app in the menu (`node create`) or the GUI (`/create`). On a new copy of moonsault, the welcome screen at `/` has a **Create a desktop** button that opens moonsault create ready to create a Desktop app. The desktop then shows every other app in `src/apps`.

What it contains:

| File | What it does |
| --- | --- |
| `pages/Desktop/` | The desktop and taskbar. Opens apps in windows, remembers which apps were open and where, and passes [messages between the apps](Messages-Between-Apps.md). |
| `components/Launcher/` | The **Apps** button and its menu. Choosing an app fires a `launch-app` event that the page opens. |
| `components/Clock/` | The time, on the taskbar. |
| `apps.js` | Loads the apps to offer: the site's own (`apps/apps.json`) and the ones in `config.js`. |
| `layout.js` | Saves and reads the open windows (in the browser's `localStorage`). |
| `config.js` | The settings below. |
| `assets/css/app.css` | The look: the wallpaper and the launcher's menu, and any change to the site's [theme](Theme.md) for the desktop. |

## How the apps get there

Each app opens in an iframe, at the same address it has on its own (for example `/apps/Todo/`). Apps don't need any changes to run in a desktop, and they keep their own routes, styles, and backend services. Choosing an app that's already open opens another window of it (titled "Todo (2)", and so on), each with its own copy of the app, unless the app is set to open in only one window (see below). The arrange button on the right of the taskbar, next to the theme switch and the clock, arranges the windows: Cascade, Tile Horizontal, Tile Vertical, or Grid.

The launcher reads the list of apps from `apps/apps.json`: each app's name, title (from its `index.html` `<title>`), description (`<meta name="description">`), icon (`<link rel="icon">`), and address. The development server makes this list at `/apps/apps.json`, and the build writes it to `public/apps/apps.json`, so the launcher works on any web server. The desktop itself isn't listed.

To change how an app shows up in the launcher, change its `index.html`:

```html
<title>Sensor Manager</title>
<meta name="description" content="Status and settings of the site's sensors.">
<link rel="icon" href="assets/icon.svg">
```

### One window, or a new one each time

Some apps are useful in several windows at once, such as a notes app with a note in each. Others only make sense once, such as a settings app. Each app says which it is in its `index.html`:

```html
<!-- a new window each time the app is chosen (the default) -->
<meta name="moonsault-instances" content="multiple">

<!-- one window: choosing the app again brings it to the front -->
<meta name="moonsault-instances" content="single">
```

New apps start with `multiple`. Without the tag, apps also open a new window each time. The same rule applies when another app opens it with [`desktop.open(name)`](Messages-Between-Apps.md). `node create check` warns about any other value. Each window runs its own copy of the app, and they all share the app's server and its storage in the browser (`localStorage`), so an app that's open twice should expect its stored data to change under it.

## Settings (`config.js`)

| Setting | What it does |
| --- | --- |
| `remoteApps` | Apps on other servers to offer as well (see below). |
| `hiddenApps` | Names of this site's apps not to offer, e.g. `['Admin']`. |
| `windowSize` | Size of a new app window, `{ width, height }` in pixels. Windows are made smaller on small screens. |
| `rememberWindows` | `true` (the default) to open the same apps in the same places after a reload, in this browser. |

## Apps on other servers

Apps don't have to come from the desktop's own server. On a network with several systems (a sensor manager on one, a network manager on another), each system can serve its own moonsault apps, and one desktop can show them all:

```js
remoteApps: [
    {
        name: 'SensorManager',
        title: 'Sensor Manager',
        description: 'Status and settings of the site\'s sensors.',
        url: 'https://sensors.example.internal/apps/SensorManager/',
        icon: 'https://sensors.example.internal/apps/SensorManager/favicon.png'
    },
    {
        name: 'NetworkManager',
        title: 'Network Manager',
        url: 'https://network.example.internal/apps/NetworkManager/',
        sandbox: 'allow-scripts allow-same-origin allow-forms',
        instances: 'single'
    }
]
```

`name` and `url` are needed; `title`, `description`, `icon`, and `instances` (`'single'` for one window; a new window each time by default) are optional. Each app still runs on its own server, with its own backend services.

Two policies have to allow this:

- **The desktop's site** must allow those servers in iframes, with `frame-src` in its Content Security Policy (and `img-src` for their icons):

  ```
  Content-Security-Policy: default-src 'self'; frame-src 'self' https://sensors.example.internal https://network.example.internal; img-src 'self' https://sensors.example.internal
  ```

- **Each app's server** must allow being shown in the desktop, with `frame-ancestors`. Without it, browsers allow any site to show the app in an iframe; with `frame-ancestors 'none'`, they allow none:

  ```
  Content-Security-Policy: default-src 'self'; frame-ancestors 'self' https://desktop.example.internal
  ```

## Messages between apps

Apps in the desktop can send each other messages, set their window's title, and ask the desktop to open other apps, also between servers. See [Messages Between Apps](Messages-Between-Apps.md).

## Keeping apps apart

Each app runs in its own iframe, with its own page, styles, and code, so apps can't break each other by accident. How far apart they are depends on where they come from:

- **Apps from the desktop's own server** share its origin. The browser treats them as the same site: they share `localStorage`, and code in one could reach into another. That's fine for apps your team builds and reviews together, which is the usual case.
- **Apps from other servers** have their own origin. The browser keeps them fully apart from the desktop and from each other: they can't read each other's pages, storage, or cookies.

For an app you trust less, set `sandbox` in its `remoteApps` entry. It becomes the iframe's [`sandbox` attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/iframe#sandbox), which turns off everything not listed. moonsault apps need `allow-scripts`, and `allow-same-origin` to use their own server's services and storage (that's safe for an app on another server, but not for one from the desktop's own server, where the two together would let the app remove its own sandbox). Add `allow-forms`, `allow-popups`, `allow-downloads`, or others if the app needs them. `allow` sets the iframe's [`allow` attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/iframe#allow), for permissions such as `fullscreen` or `geolocation`.

## Changing the desktop

It's your app: change its files like any other app's.

- **The look:** the desktop, its windows, and the apps in them use the site's [theme](Theme.md), in light or dark mode; the taskbar has the theme switch (a menu of the site's themes, and Light / Dark / System), which changes every window at once. To change the look for the desktop only, use `assets/css/app.css`: the wallpaper is `m-desktop`'s `background` (`var(--m-backdrop)`, or an image of your own in the app's `assets/`); windows and the taskbar use the custom properties listed on the [Windows](Windows.md#changing-the-look) page; the launcher's menu uses `--desktop-menu-background`, `--desktop-menu-color`, `--desktop-menu-border`, and `--desktop-menu-hover`.
- **The taskbar:** add components to `<m-taskbar>` in `pages/Desktop/html.js`, like the launcher and the clock.
- **Opening apps from code:** `moonsault.getComponent('p-desktop').openApp(app)`, with an app from `loadApps()` in `apps.js`.

## Updating a desktop

A desktop app is a copy of `create/Desktop` made when you created it, so it doesn't change when moonsault does. To bring an existing desktop up to date with the current version:

```
node create app Desktop --desktop --update
```

(Or choose "Update a desktop app" in the menu, `node create`, or **Update Desktop** in the app's **…** menu in the GUI, `/create`.)

- **Replaced with the current version:** the desktop's code: `app.js`, `routes.js`, `apps.js`, `layout.js`, and the files of the Desktop page (`pages/Desktop`), the launcher, and the clock. Starter pages a desktop doesn't use (Header, Footer, Home, Error) are removed.
- **Kept:** your `config.js`, `localization.js`, `index.html` (title, description, and icon), and `assets/css/app.css`, and every other file, such as components you added. If one of the four kept files differs from the current version, the update says so; compare it with the one in `create/Desktop` to bring over anything new, such as new settings, text, or styles.
- **A copy first:** before changing anything, the whole app is copied to `backups/Desktop-<date>-<time>/` in the project (ignored by git). If you changed the desktop's code, for example by adding a component to the taskbar in `pages/Desktop/html.js`, bring your change back from there.

If the desktop is already up to date, nothing changes and no copy is made. `--default` also makes it the default app.

