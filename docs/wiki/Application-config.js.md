`config.js` is a simple module that exports key/value pairs that can be used to configure your application. An example use case for this module would be placing all of your application endpoints here.

You can access the config through JavaScript with `moonsault.config`.

```
const config = {
    example: 'This is an example value in a configuration file.'
};

export { config };
```
## Settings moonsault reads

- `desktopOrigins`: for an app shown in a [desktop](Desktop.md), the origins of the desktops it may exchange [messages](Messages-Between-Apps.md) with, e.g. `['https://desktop.example.internal']`. Without it, the app talks to any desktop that shows it.

A [desktop app](Desktop.md#settings-configjs) has its own settings (`remoteApps`, `hiddenApps`, `windowSize`, `rememberWindows`).
