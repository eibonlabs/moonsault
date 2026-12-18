const componentName = 'c-look-at-cursor';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

// web component
customElements.define(componentName, class extends HTMLElement {

    #cleanup = null;

    // connect component
    connectedCallback() {
        /* example; data-origin-element (optional) is a CSS selector for the
        element the mouse is tracked over, the component's parent by default
        <c-look-at-cursor data-origin-element="body">
            <c-markdown data-src="HelloWorld.md"></c-markdown>
        </c-look-at-cursor>
        */
        console.info('LookAtCursor Component Connected');

        buildComponent(html, css, this);
        this.disconnectedCallback();

        /* based on the examples shown here: https://www.armandocanals.com/posts/CSS-transform-rotating-a-3D-object-perspective-based-on-mouse-position.html */

        const thisComponent = this;
        const constraint = 40;
        let parentContainer = thisComponent.parentElement;

        if (thisComponent.getAttribute('data-origin-element') !== null && thisComponent.getAttribute('data-origin-element') !== '') {
            parentContainer = document.querySelector(thisComponent.getAttribute('data-origin-element'));
        }
        if (!parentContainer) {
            return;
        }

        const transforms = (x, y, el) => {
            const box = el.getBoundingClientRect();
            const calcX = -(y - box.y - (box.height / 2)) / constraint;
            const calcY = (x - box.x - (box.width / 2)) / constraint;

            return `perspective(200px) rotateX(${calcX}deg) rotateY(${calcY}deg)`;
        };

        const transformElement = (el, xyEl) => {
            el.style.transform = transforms(...xyEl);
        };

        let resetTimers = [];
        let frameId = null;
        const onEnter = () => {
            resetTimers.forEach(clearTimeout);
            resetTimers = [];
            thisComponent.classList.remove('mouseleave');
        };
        const onMove = (e) => {
            const xy = [e.clientX, e.clientY];
            const position = xy.concat([thisComponent]);

            if (frameId !== null) {
                window.cancelAnimationFrame(frameId);
            }
            frameId = window.requestAnimationFrame(() => {
                frameId = null;
                transformElement(thisComponent, position);
            });
        };
        const onLeave = () => {
            thisComponent.classList.add('mouseleave');
            resetTimers.push(
                setTimeout(() => {
                    thisComponent.style.transform = `perspective(200px) rotateX(0deg) rotateY(0deg)`;
                }, 0),
                setTimeout(() => {
                    thisComponent.classList.remove('mouseleave');
                }, 250),
            );
        };

        parentContainer.addEventListener('mouseenter', onEnter);
        parentContainer.addEventListener('mousemove', onMove);
        parentContainer.addEventListener('mouseleave', onLeave);

        this.#cleanup = () => {
            parentContainer.removeEventListener('mouseenter', onEnter);
            parentContainer.removeEventListener('mousemove', onMove);
            parentContainer.removeEventListener('mouseleave', onLeave);
            if (frameId !== null) {
                window.cancelAnimationFrame(frameId);
                frameId = null;
            }
            resetTimers.forEach(clearTimeout);
            resetTimers = [];
        };
    }

    disconnectedCallback() {
        this.#cleanup?.();
        this.#cleanup = null;
    }
});
