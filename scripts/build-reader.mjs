// Packs the picture reader into two HTML files, so that it runs offline in a
// WebView: one finds boards and pieces, the other one reads text.
// Usage: npm pack tesseract.js-core@6.1.2 @tesseract.js-data/eng@1.0.0, unpack
//        both outside of the repo, then
//        npm run reader -- path/to/core/package path/to/eng/package
// Without the paths, only the page for the boards is built.
import { Buffer } from 'node:buffer';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';

const SOURCE = join(import.meta.dirname, 'reader');
const OUTPUT = join(import.meta.dirname, '../src/assets/reader');
const CORE = 'tesseract-core-simd-lstm';

/** Puts modules into one script. Their names have to be unique for that. */
function bundle(names) {
  return names
    .map((name) =>
      readFileSync(join(SOURCE, `${name}.mjs`), 'utf8')
        .replace(/^import [^;]+;\n/gm, '')
        .replace(/^export /gm, ''),
    )
    .join('\n');
}

function write(name, comment, data, script) {
  const embedded = Object.entries(data)
    .map(
      ([id, text]) => `<script id="${id}" type="text/plain">${text}</script>`,
    )
    .join('\n');
  const html = `<!doctype html>
<!--${comment}
  Written by scripts/build-reader.mjs, do not edit.
-->
<meta charset="utf-8">
${embedded}
${script}
`;
  mkdirSync(OUTPUT, { recursive: true });
  writeFileSync(join(OUTPUT, name), html);
  console.log(`${name}: ${(html.length / 1e6).toFixed(1)} MB`);
}

/** Removes the word list from a Tesseract model. It does not help with moves. */
function withoutWords(model) {
  const WORDS = 19;
  const count = model.readInt32LE(0);
  const starts = Array.from({ length: count }, (_, i) =>
    Number(model.readBigInt64LE(4 + i * 8)),
  );
  const parts = starts.map((start, i) => {
    if (start < 0 || i === WORDS) return null;
    const next = starts.slice(i + 1).find((other) => other >= 0);
    return model.subarray(start, next ?? model.length);
  });
  const header = Buffer.alloc(4 + count * 8);
  header.writeInt32LE(count, 0);
  let position = header.length;
  parts.forEach((part, i) => {
    header.writeBigInt64LE(BigInt(part ? position : -1), 4 + i * 8);
    position += part?.length ?? 0;
  });
  return Buffer.concat([header, ...parts.filter((part) => part !== null)]);
}

const [corePath, modelPath] = process.argv.slice(2);

write(
  'board.html',
  '',
  { network: readFileSync(join(SOURCE, 'network.json'), 'utf8') },
  `<script>${bundle(['image', 'board', 'network', 'squares', 'page', 'board-page'])}</script>`,
);

if (corePath && modelPath) {
  const { version } = JSON.parse(
    readFileSync(join(corePath, 'package.json'), 'utf8'),
  );
  const core = readFileSync(join(corePath, `${CORE}.js`), 'utf8');
  if (/<\/script|<!--/i.test(core)) {
    throw new Error('The engine would break the script tag');
  }
  const model = gunzipSync(
    readFileSync(join(modelPath, '4.0.0_best_int/eng.traineddata.gz')),
  );
  const zip = (data) => gzipSync(data, { level: 9 }).toString('base64');
  write(
    'text.html',
    `
  Tesseract, Apache-2.0, see LICENSE.txt. From tesseract.js-core ${version}:
  https://github.com/naptha/tesseract.js-core
  The model is eng from https://github.com/tesseract-ocr/tessdata_best,
  Apache-2.0. Changed: made smaller by tesseract.js-data, no word list.`,
    {
      wasm: zip(readFileSync(join(corePath, `${CORE}.wasm`))),
      model: zip(withoutWords(model)),
    },
    `<script>${core}</script>
<script>${bundle(['image', 'page', 'text-page'])}</script>`,
  );
  copyFileSync(join(corePath, 'LICENSE'), join(OUTPUT, 'LICENSE.txt'));
}
