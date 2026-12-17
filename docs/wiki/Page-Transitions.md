When the route changes, moonsault animates the current page out, swaps in the new page, and animates it in. The animations are plain CSS, defined in your application's `assets/css/app.css`, so you can change them however you like, or remove them.

## How It Works

moonsault sets a `data-transition` attribute on the `#page` element as you navigate:

1. When you navigate to a new route, moonsault sets `data-transition="out"` on `#page`.
2. When the `out` animation ends, moonsault scrolls to the top, replaces the page component, and sets `data-transition="in"`.
3. The `in` animation plays on the new page.

The first page shown when the app loads skips the `out` step.

**Transitions are optional.** If `#page[data-transition="out"]` has no animation, the new page is shown straight away. If the animation doesn't finish (for example, it is paused, or the browser tab is in the background), the new page is shown when the animation should have ended, and after 2 seconds at most. Animations on elements inside the page don't affect navigation.

## The Default Animations

New applications include a simple fade in `assets/css/app.css`. `APP_NAME` is your application's name, which is also the class on the `body` tag:

```
/* transition away from a page */
@keyframes out {
    0% {
        opacity: 1;
    }

    100% {
        opacity: 0;
    }
}

.APP_NAME #page[data-transition="out"] {
    animation: out 0.2s forwards;
}

/* transition into a page */
@keyframes in {
    0% {
        opacity: 0;
    }

    100% {
        opacity: 1;
    }
}

.APP_NAME #page[data-transition="in"] {
    animation: in 0.2s forwards;
}
```

## No Transitions

To switch pages without any animation, delete the rules above from `app.css`.

## Customizing

You can use any CSS animation. Keep the `out` animation under 2 seconds. For example, a slide:

```
@keyframes out {
    to { transform: translateX(-40px); opacity: 0; }
}

@keyframes in {
    from { transform: translateX(40px); opacity: 0; }
}

.APP_NAME #page[data-transition="out"] {
    animation: out 0.2s ease-in forwards;
}

.APP_NAME #page[data-transition="in"] {
    animation: in 0.2s ease-out forwards;
}
```

To respect visitors who have asked their system for less motion:

```
@media (prefers-reduced-motion: reduce) {
    .APP_NAME #page[data-transition] {
        animation: none;
    }
}
```
