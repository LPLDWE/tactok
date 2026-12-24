// The page that reads the text of a solution, with Tesseract.
import { evenLight } from './image.mjs';
import { decode, embedded, ready, receivePicture, toDataUrl } from './page.mjs';

/** Page segmentation mode of Tesseract: one block of text. */
const SINGLE_BLOCK = '6';
/** Only the engine with the neural network. */
const LSTM_ONLY = 1;

async function unzip(id) {
  const zipped = new Blob([decode(embedded(id))]);
  const stream = zipped.stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

let tesseract = null;

/** Starts with the first picture and stays ready for the next one. */
async function start() {
  const module = await window.TesseractCore({
    wasmBinary: await unzip('wasm'),
  });
  module.FS.writeFile('eng.traineddata', await unzip('model'));
  const api = new module.TessBaseAPI();
  if (api.Init(null, 'eng', LSTM_ONLY)) throw new Error('No text recognition');
  api.SetVariable('tessedit_pageseg_mode', SINGLE_BLOCK);
  return { module, api };
}

window.tasks = {
  async readText() {
    const page = evenLight(await receivePicture());
    tesseract ??= start();
    const { module, api } = await tesseract;
    const [, file] = toDataUrl(page, 'image/png').split(',');
    module.FS.writeFile('/input', decode(file));
    api.SetImageFile(1, 0);
    api.Recognize(null);
    return api.GetUTF8Text();
  },
};
ready();
