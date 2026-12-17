The `assets` directory contains assets that can be used by your application: style sheets that apply to the entire application (`css/app.css`), fonts, images, and third-party libraries (`lib/`, listed in `lib/libraries.json`; see [Using Third-Party Libraries](Using-Third-Party-Libraries.md)).

## Using Images and Other Files

Start the path with `moonsault.currentAppPath`, the address of the app's folder:

```
const html = `
<img src="${moonsault.currentAppPath}assets/images/plan.png" alt="">
`;
```

Do the same for `url(...)` in a component's `css.js`, and for `fetch` and `image.src` in code. A relative path like `assets/images/plan.png` works at `http://localhost:8080/apps/APP_NAME/`, but not when the app is the site's default app: the page is then the site's own `index.html` at `http://localhost:8080/`, so the browser looks for the file there. `node create check` warns about these paths (`asset-path`).

`assets/css/app.css` is a file of its own, so paths in it are relative to it, whichever way the app is opened. It's the place for fonts:

```
@font-face {
    font-family: "Plex";
    src: url("../fonts/plex.woff2") format("woff2");
}
```

Relative paths are also fine in the app's own `index.html`.
