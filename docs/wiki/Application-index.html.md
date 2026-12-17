This is the default file loaded by the server, and uses a data-app attribute in the body tag in order to instruct moonsault on which application should be loaded from the apps directory. Here is an example:

```
<body class="ExampleApplication" data-app="ExampleApplication">
```

Note that this same method of application loading is used in `src/index.html`.

You can also go directly to an application through the url using the following pattern `http://localhost:8080/apps/APP_NAME`.

```
<!doctype html>
<html lang="en">

<head>
    <meta charset="utf-8">
    <title>moonsault</title>
    <meta name="description" content="A lightweight, native web component framework.">
    <meta name="author" content="EIBON.labs">
    <meta name="viewport" content="width=device-width">
    <link rel="shortcut icon" href="favicon.png">
    <link rel="apple-touch-icon" href="favicon.png">
    <link rel="stylesheet" href="../../assets/css/framework.css">
    <link rel="stylesheet" href="assets/css/app.css">
</head>

<body class="TestApp" data-app="TestApp">

</body>
<noscript>JavaScript is required in order to run this application.</noscript>
<script type="module" src="../../lib/moonsault.js" defer></script>

</html>
```

## Title, description, and icon

The `<title>`, `<meta name="description">`, and `<link rel="icon">` are what the browser tab, the list of apps at `/apps/`, and a [desktop](Desktop.md)'s launcher and windows show for the app. New apps start with their name as the title, an empty description, and the starter's generic `favicon.png`: replace them with the app's own. An icon can be any image in the app's folder; a small SVG works well (`<link rel="icon" href="favicon.svg">`), since it stays sharp at every size. The examples and new desktops each have one. Until an app has its own icon, `node create check` warns about it (`app-icon`).

When the app is the site's default app, the page at `http://localhost:8080/` is the site's own `src/index.html`. moonsault then reads the title and icon from the app's `index.html` and shows those in the browser tab, so there's nothing to change in the site's file. If the app sets `document.title` itself, its title is kept. Search engines and link previews, which don't run the page's code, still see the site's title and description.

An app that needs a looser Content Security Policy than `default-src 'self'` can say which, with `<meta name="moonsault-csp" content="...">`. It doesn't change the policy: it's shown to people who [install the app](Installing-an-Application.md#sharing-an-app).
