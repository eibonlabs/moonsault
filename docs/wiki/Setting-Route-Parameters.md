Route parameters are the part of the URL after `?`, e.g. `#/search?term=moon`. They're set by navigating, and read from `moonsault.params`.

### Reading Parameters

`moonsault.params` holds the current route's parameters, e.g. `moonsault.params.term`. Values are always strings. It's read-only: change the parameters by navigating.

### Setting Parameters

```
moonsault.navigate('#/search', { term: 'moon' });   // #/search?term=moon
```

### Changing One Parameter and Keeping the Others

Spread the current parameters into the new ones:

```
moonsault.navigate(moonsault.currentRoute, { ...moonsault.params, page: '2' });
```

### Deleting Parameters

Leave them out:

```
// remove "page", keep the rest
const { page, ...rest } = moonsault.params;
moonsault.navigate(moonsault.currentRoute, rest);

// remove them all
moonsault.navigate(moonsault.currentRoute);
```

### Special Characters

Parameter names and values are URL encoded for you by `moonsault.navigate`, and decoded when they're read into `moonsault.params`, so values can contain spaces, `&`, `=`, and other special characters.

To react when only the parameters change, see [Calling a Method on a Component When Route Parameters are Applied](Calling-a-Method-on-a-Component-When-Route-Parameters-are-Applied.md).
