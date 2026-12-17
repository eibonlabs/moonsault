## Links

The simplest way to navigate is a normal link. Parameters go after the route:

```
<a href="#/about">About</a>
<a href="#/detail?id=3">Todo 3</a>
```

## `moonsault.navigate`

To navigate from JavaScript, use `moonsault.navigate(route, params)`. The URL gets exactly the parameters you pass in (encoded for you):

```
moonsault.navigate('#/detail', { id: 3 });            // #/detail?id=3
moonsault.navigate('#/search', { q: 'moon & stars' }); // #/search?q=moon%20%26%20stars
moonsault.navigate('#/home');                          // #/home, no parameters
```

Each call adds a step to the browser's history. To change the current step instead, for example for a search that follows typing, add `{ replace: true }`:

```
moonsault.navigate('#/search', { q: 'moon' }, { replace: true });
```

## Keeping the Current Parameters

`moonsault.params` holds the current parameters. To change one and keep the rest, spread them into the new ones (see [Setting Route Parameters](Setting-Route-Parameters.md)):

```
moonsault.navigate(moonsault.currentRoute, { ...moonsault.params, page: '2' });
```

## Reading Parameters

When a route is shown, its parameters are in `moonsault.params`, e.g. `moonsault.params.id`. Values are always strings, and `moonsault.params` is read-only.

Navigating to the route you're already on (for example, with different parameters, or with the back button) doesn't reload the page. Instead, the parameters are updated and components can react; see [Calling a Method on a Component When Route Parameters are Applied](Calling-a-Method-on-a-Component-When-Route-Parameters-are-Applied.md).
