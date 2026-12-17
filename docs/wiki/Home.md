Moonsault is a super lightweight framework for building applications with native web components and ES6 modules. 

Moonsault has a few goals:  

1. Use native web technologies to create a framework for building applications. Nothing proprietary. Nothing special.
2. Allow individual applications within the framework to set up public APIs to allow for data sharing. Moonsault does not have restrictions on how data can be shared since any public method could be used to send data to another public method.
3. Pages and components are simple web components with their own public and private APIs.
4. ES6 modules and imports can be leveraged to split up the codebase into easy to manage parts.
5. Build processes are supported, but not required in order to facilitate deployment to any environment.

### How the Goals Work in Practice

- **Sharing data (goal 2):** components share data through their public methods. Find a component with `moonsault.getComponent('c-todo-list')` and call its methods, or send a [custom event](https://developer.mozilla.org/en-US/docs/Web/Events/Creating_and_triggering_events) that other components listen for. See [Finding Components and Calling Their Methods](Application-Components-and-Pages.md#finding-components-and-calling-their-methods). Each app can also have [backend services](Backend-Services.md) while you develop.
- **No build required (goal 5):** apps are plain ES modules, so `src/` runs as it is from any static file server. `npm run build` copies everything to `public/` for deployment (leaving out backend service code, and adding tags that make apps load faster), but it isn't needed for your code to work.
- **Restricted environments:** the framework has no dependencies, and neither do the development tools: they use only Node.js. Nothing connects to the internet, and apps can run under a strict Content Security Policy. See [Restricted and Offline Environments](Restricted-and-Offline-Environments.md).

This wiki is in progress, so there might be sections that are incomplete.