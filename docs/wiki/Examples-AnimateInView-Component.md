> This example is part of the demo. Create an app with `node create app NAME --demo` (or choose to include the demo in the menu or GUI) to get it.

The [AnimateInView](../../create/Demo/components/AnimateInView) component allows you to wrap another component and place an animation on it that will play when the element comes into view.

Make sure that you `import` the AnimateInView component in any page (or component) that is using it, like this:

page level import inside your page's html.js file
`import '../../components/AnimateInView/index.js';`

component level import inside your component's html.js file

`import '../AnimateInView/index.js';`

To use the component, wrap another component with the AnimateInView component.

```
<c-animate-in-view data-transition="slideInFromLeft" data-reset="true">
  <c-markdown data-src="HelloWorld.md"></c-markdown>
</c-animate-in-view>
```

The data-transition attribute tells the component which transition to apply. These transitions are defined in the component's css.js file. The following transitions are available by default:

- slideInFromLeft
- slideInFromRight
- slideInFromBottom
- slideInFromTop
- flipOverVertical
- flipOverHorizontal
- zoomIn
- zoomOut
- unblur

The data-reset attribute tells the component to reset the animation when the element is no longer on screen. This allows the component to replay the transition any time the component comes into view.