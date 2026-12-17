# create/commands.js

[API reference](Home.md) › Create tool

moonsault create's commands, for scripts and AI assistants:

    node create help
    node create list [APP]
    node create app NAME [--default] [--demo | --desktop [--update]]
    node create install [APP [SOURCE]] [--default] [--trust]
    node create component APP NAME
    node create page APP NAME
    node create default APP
    node create theme NAME [--base THEME]
    node create check [APP]

Each command prints what it did and exits with code 0, or prints why it
couldn't and exits with 1. Running `node create` with no command opens the
interactive menu instead.

## Exports

### `COMMANDS`

The commands, with their arguments and a description (shown by `help`).

<sub>`create/commands.js:31`</sub>

### `run(args, [log])`

Runs a command.

| Parameter | Type | Description |
| --- | --- | --- |
| `args` | `string[]` | The command and its arguments. |
| `log` (optional) | `Function` | Where output goes (console.log by default). |

**Returns** `Promise<number>`: The exit code.

**Throws** `Error`: Errors other than ones the user can fix (which are printed, with exit code 1).

<sub>`create/commands.js:119`</sub>

## Inside the module

### class `CommandError`

Thrown for problems the user can fix; the message is shown as it is.

<sub>`create/commands.js:44`</sub>

### `requireName(value, kind)`

Checks a name given on the command line.

| Parameter | Type | Description |
| --- | --- | --- |
| `value` | `string` | The name as given. |
| `kind` | `string` | What it names, for the message, e.g. `component`. |

**Returns** `string`: The name, tidied by normalizeName.

**Throws** `CommandError`: If there's no name or it isn't valid.

<sub>`create/commands.js:54`</sub>

### `requireApp(value)`

Checks that an app with the name given on the command line exists.

| Parameter | Type | Description |
| --- | --- | --- |
| `value` | `string` | The app's name as given. |

**Returns** `string`: The app's name.

**Throws** `CommandError`: If the name isn't valid or there's no such app (the message lists the apps).

<sub>`create/commands.js:69`</sub>

### `help()`

Gives the help text: how to use the tool and every command.

**Returns** `string`: The help text.

<sub>`create/commands.js:83`</sub>

### `formatInstallable(installable)`

Lists the apps that can be installed, for the terminal.

| Parameter | Type | Description |
| --- | --- | --- |
| `installable` | `object` | From listInstallable. |

**Returns** `string`: The apps, under the source they're in.

<sub>`create/commands.js:99`</sub>
