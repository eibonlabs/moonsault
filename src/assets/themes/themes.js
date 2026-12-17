/*
 * The site's themes: the looks people can choose in the theme switch
 * (<m-theme-switch>), in the order it lists them. Each theme but Default has
 * a CSS file in this folder, named after it (forest.css) and imported by
 * themes.css; Default is assets/css/theme.css, which sets every property the
 * others change. Create a theme with `node create theme NAME`, which adds it
 * here and to themes.css.
 *
 * A label is a string, or one for each language the site's apps use:
 *     { name: 'forest', label: { en: 'Forest', es: 'Bosque' } }
 */

/** The themes people can choose, in the order the theme switch lists them. */
const themes = [
    { name: 'default', label: 'Default' },
    { name: 'slate', label: 'Slate' },
    { name: 'forest', label: 'Forest' },
    { name: 'night-ops', label: 'Night ops' },
];

/** The theme used until someone chooses one: the site's own look. */
const defaultTheme = 'default';

export { themes, defaultTheme };
