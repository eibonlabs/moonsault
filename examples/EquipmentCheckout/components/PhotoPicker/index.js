const componentName = 'c-photo-picker';

import { buildComponent } from '../../../../lib/moonsault.js';
import { t, photoUrl } from '../../format.js';
import html from './html.js';
import css from './css.js';

/**
 * Reads a file as base64.
 *
 * @param {Blob} blob - The file.
 * @returns {Promise<string>} Its contents, in base64.
 */
const toBase64 = (blob) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
});

/**
 * Draws an image on a canvas, no larger than a size, on white (a JPEG has no
 * transparency).
 *
 * @param {HTMLCanvasElement} canvas - The canvas.
 * @param {ImageBitmap} image - The image.
 * @param {number} maxSide - The longest side, in pixels.
 */
const draw = (canvas, image, maxSide) => {
    const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
};

/**
 * Makes a JPEG of what's on a canvas.
 *
 * @param {HTMLCanvasElement} canvas - The canvas.
 * @returns {Promise<Blob|null>} The JPEG.
 */
const toJpeg = (canvas) => new Promise((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', 0.85);
});

// web component: chooses an item's photo. Start it with show(item), and read
// what was chosen from getPhoto(). The new photo is previewed on a canvas:
// the site's Content Security Policy doesn't allow blob: and data: images.
customElements.define(componentName, class extends HTMLElement {

    #item = { photo: null, category: 'other' };
    #photo = undefined;   // a JPEG in base64, null to remove the photo, or undefined for no change
    #reading = Promise.resolve();
    #choice = 0;
    #onLanguageChange = () => this.translate();

    /**
     * Sets the text that data-localize can't: what the pictures show.
     */
    translate() {
        this.querySelector('img').alt = t('photoPreviewAlt');
        this.querySelector('canvas').setAttribute('aria-label', t('photoPreviewAlt'));
    }

    /**
     * Starts with an item's photo, forgetting any choice made before.
     *
     * @param {object} item - The item, or just its { photo, category }.
     */
    show(item) {
        this.#item = item;
        this.#choice++;
        this.#photo = undefined;
        this.querySelector('input').value = '';
        this.querySelector('.alert').hidden = true;
        this.#render();
    }

    /**
     * Changes the category, whose drawing is shown when there's no photo.
     *
     * @param {string} category - The category.
     */
    setCategory(category) {
        this.#item = { ...this.#item, category };
        this.#render();
    }

    /**
     * Gives the choice made, once the photo chosen has been read.
     *
     * @returns {Promise<string|null|undefined>} A new photo (a JPEG in base64), null to remove the photo, or undefined to leave it as it is.
     */
    async getPhoto() {
        await this.#reading;
        return this.#photo;
    }

    #render() {
        const chosen = typeof this.#photo === 'string';
        const photo = this.#photo === null ? null : this.#item.photo;
        const image = this.querySelector('img');
        image.hidden = chosen;
        image.src = photoUrl({ photo, category: this.#item.category });
        this.querySelector('canvas').hidden = !chosen;
        this.querySelector('.remove').hidden = !chosen && !photo;
    }

    async #choose(file) {
        const choice = ++this.#choice;
        const { photoMaxSide, photoMaxBytes } = moonsault.config;
        const canvas = document.createElement('canvas');
        let content;
        try {
            const image = await createImageBitmap(file);
            let side = photoMaxSide;
            let jpeg;
            do {
                draw(canvas, image, side);
                jpeg = await toJpeg(canvas);
                side = Math.round(side * 0.75);
            } while (jpeg && jpeg.size > photoMaxBytes && side > 100);
            image.close();
            content = await toBase64(jpeg);
        } catch {
            content = null; // not an image, or not one this browser can read
        }
        if (choice !== this.#choice) {
            return; // another photo, or another item, was chosen meanwhile
        }
        this.querySelector('.alert').hidden = content !== null;
        if (content === null) {
            this.querySelector('input').value = '';
            return;
        }
        this.#photo = content;
        const preview = this.querySelector('canvas');
        preview.width = canvas.width;
        preview.height = canvas.height;
        preview.getContext('2d').drawImage(canvas, 0, 0);
        this.#render();
    }

    // connect component
    connectedCallback() {
        if (buildComponent(html, css, this)) {
            const input = this.querySelector('input');
            input.addEventListener('change', () => {
                if (input.files.length > 0) {
                    this.#reading = this.#choose(input.files[0]);
                }
            });
            this.querySelector('.remove').addEventListener('click', () => {
                this.#choice++;
                this.#photo = this.#item.photo ? null : undefined;
                input.value = '';
                this.#render();
                input.focus();
            });
            this.#render();
        }
        // added on every connect, because it's removed in disconnectedCallback
        document.addEventListener('moonsault:languagechange', this.#onLanguageChange);
        this.translate();
    }

    disconnectedCallback() {
        document.removeEventListener('moonsault:languagechange', this.#onLanguageChange);
    }
});
