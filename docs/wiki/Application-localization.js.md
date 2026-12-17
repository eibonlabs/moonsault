The localization.js module exports key-value pairs that can be used by elements in your template that have the `data-localize` attribute. For example, lets say your localization.js module looks like this:

```
const localization = {
    en: {
        "hello": "Hello!",
    },
    es: {
        "hello": "Hola!"
    },
    ja: {
        "hello": "おはようございます"
    }
};

export { localization };
```

In your component, you could have `<span data-localize="hello"></span>`, and depending on what the `lang` attribute is set to in your index.html file, you could have a greeting in different languages. If your index.html file contains `<html lang="en">`, it will output Hello, `lang="es"` would output the Spanish version, and `lang="ja"` would output the japanese version.

The `lang` attribute is matched to a key in your localization object: an exact match first, then a match that ignores upper and lower case, then the base language. For example, `<html lang="en-US">` uses an `"en-US"` key if there is one, and `"en"` if not. If nothing matches, text is left as it is in your templates, and a warning is shown in the console once.

## Only Text, and All of It

`data-localize` replaces everything inside its element with the text. Put it on an element that has nothing else in it; here, the `<input>` would be removed if it were on the `<label>`:

```
<label><span data-localize="name">Name</span> <input name="name"></label>
```

It doesn't set attributes. Set a `placeholder`, `title`, `alt`, or `aria-label` from code, and again when the language changes (see below):

```
this.querySelector('input').placeholder = moonsault.localization[moonsault.language].searchPlaceholder;
```

`node create check` warns about elements that would be removed, and about `data-localize` on elements without text, like `<input>` (`localize-text`).

## Changing the Language

Use `moonsault.setLanguage` to change the language while the app is running, e.g. from a language picker:

```
moonsault.setLanguage('es');
```

This translates everything on the page that has a `data-localize` attribute, sets the `lang` attribute on the `html` element, and updates `moonsault.language`. Components shown afterwards use the new language too. Nothing is reloaded.

If a component shows text that doesn't come from `data-localize` (for example, text it builds itself), listen for the `moonsault:languagechange` event and update it:

```
document.addEventListener('moonsault:languagechange', (event) => {
    this.querySelector('.language').textContent = event.detail.language;
});
```

The language isn't remembered between visits. To remember it, save it (for example in `localStorage`) and set `moonsault.language` in `app.js` before calling `setupApp`:

```
const savedLanguage = localStorage.getItem('my-app-language');
if (savedLanguage) {
    moonsault.language = savedLanguage;
}

setupApp({ ... });
```
