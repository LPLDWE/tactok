// Runs in the WebView, in both pages. The app sends a picture in parts, then
// calls a function in window.tasks, and gets its result as a message.
import { toGray } from './image.mjs';

/** More pixels only make it slower. */
const MAX_SIZE = 2000;

const parts = [];

export const embedded = (id) => document.getElementById(id).textContent;

export const decode = (base64) =>
  Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0));

const post = (message) =>
  window.ReactNativeWebView.postMessage(JSON.stringify(message));

window.addPart = (part) => parts.push(part);

window.run = async (id, name, argument) => {
  try {
    const result = await window.tasks[name](argument);
    post({ type: 'result', id, result });
  } catch (error) {
    post({ type: 'error', id, message: String(error) });
  }
};

/** The picture that was sent, in shades of gray. */
export async function receivePicture() {
  const picture = new Image();
  picture.src = `data:image/jpeg;base64,${parts.splice(0).join('')}`;
  await picture.decode();
  const { naturalWidth, naturalHeight } = picture;
  const scale = Math.min(MAX_SIZE / Math.max(naturalWidth, naturalHeight), 1);
  const width = Math.round(naturalWidth * scale);
  const height = Math.round(naturalHeight * scale);
  const canvas = createCanvas(width, height);
  canvas.drawImage(picture, 0, 0, width, height);
  return toGray(canvas.getImageData(0, 0, width, height).data, width, height);
}

/** Turns brightness back into a picture file. */
export function toDataUrl({ data, width, height }, type) {
  const canvas = createCanvas(width, height);
  const pixels = canvas.createImageData(width, height);
  data.forEach((value, i) =>
    pixels.data.set([value, value, value, 255], i * 4),
  );
  canvas.putImageData(pixels, 0, 0);
  return canvas.canvas.toDataURL(type, 0.8);
}

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height });
  return canvas.getContext('2d', { willReadFrequently: true });
}

export const ready = () => post({ type: 'ready' });
