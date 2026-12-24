// Packs Stockfish into one HTML file, so that it runs offline in a WebView.
// Usage: npm pack stockfish@19.0.2, unpack it outside of the repo, then
//        npm run engine -- path/to/package
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ENGINE = 'stockfish-19-lite-single';
const OUTPUT = 'src/assets/stockfish';

const source = process.argv[2];
if (!source) {
  console.error('Usage: npm run engine -- path/to/package');
  process.exit(1);
}

const { version } = JSON.parse(
  readFileSync(join(source, 'package.json'), 'utf8'),
);
const script = readFileSync(join(source, 'bin', `${ENGINE}.js`), 'utf8');
const wasm = readFileSync(join(source, 'bin', `${ENGINE}.wasm`), 'base64');
if (/<\/script|<!--/i.test(script)) {
  throw new Error('The engine would break the script tag');
}

// Runs in the WebView. The engine gets its own thread and reports a lot, so
// only the latest line is passed on, ten times a second.
const page = `
  const text = (id) => document.getElementById(id).textContent;
  const toUrl = (data, type) =>
    URL.createObjectURL(new Blob([data], { type }));
  const post = (line) => window.ReactNativeWebView.postMessage(line);

  const wasm = Uint8Array.from(atob(text('wasm')), (c) => c.charCodeAt(0));
  const wasmUrl = toUrl(wasm, 'application/wasm');
  // The engine reads the address of its WASM file from the hash.
  window.engine = new Worker(
    toUrl(text('engine'), 'text/javascript') + '#' + encodeURIComponent(wasmUrl),
  );

  let latestInfo = null;
  function flush() {
    if (latestInfo) post(latestInfo);
    latestInfo = null;
  }
  setInterval(flush, 100);
  window.engine.onmessage = ({ data }) => {
    if (data.startsWith('info')) {
      // Without moves, or with only a limit, there is nothing to show yet.
      const isUseful = data.includes(' pv ') && !data.includes('bound ');
      if (isUseful) latestInfo = data;
      return;
    }
    flush();
    post(data);
  };
  window.engine.onerror = (event) => post('error ' + event.message);
  window.engine.postMessage('uci');
`;

const html = `<!doctype html>
<!--
  Stockfish.js ${version} (${ENGINE}), GPL-3.0, see COPYING.txt.
  Source code: https://github.com/nmrugg/stockfish.js/tree/v${version}
  Written by scripts/build-engine.mjs, do not edit.
-->
<meta charset="utf-8">
<script id="engine" type="text/plain">${script}</script>
<script id="wasm" type="text/plain">${wasm}</script>
<script>${page}</script>
`;

mkdirSync(OUTPUT, { recursive: true });
writeFileSync(join(OUTPUT, 'engine.html'), html);
copyFileSync(join(source, 'Copying.txt'), join(OUTPUT, 'COPYING.txt'));
console.log(`${ENGINE} ${version}: ${(html.length / 1e6).toFixed(1)} MB`);
