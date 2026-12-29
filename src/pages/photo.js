import { h } from '../dom.js';

const images = import.meta.glob('../img/*.jpg', { eager: true, import: 'default' });

/** A lab screenshot in a cropped frame; the image drifts inside it as the page scrolls. */
export const photo = (name) => h('div', { class: 'photo' },
  h('img', { src: images[`../img/${name}.jpg`], alt: '', width: '880', height: '550', loading: 'lazy', 'data-speed': '-0.08', 'data-limit': '0.115' }));
