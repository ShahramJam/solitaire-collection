import { gzipSync } from 'node:zlib';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const manifestPath = resolve('dist/.vite/manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const entry = manifest['index.html']
  ? ['index.html', manifest['index.html']]
  : Object.entries(manifest).find(([, chunk]) => chunk.isEntry && chunk.file.endsWith('.js'));

if (!entry) throw new Error('Could not find the HTML or JavaScript entry in the Vite build manifest.');

const visited = new Set();
const javascript = new Set();
const stylesheets = new Set();

function visit(key) {
  if (visited.has(key)) return;
  visited.add(key);
  const chunk = manifest[key];
  if (!chunk) throw new Error(`Missing manifest chunk: ${key}`);
  if (chunk.file.endsWith('.js')) javascript.add(chunk.file);
  for (const file of chunk.css ?? []) stylesheets.add(file);
  for (const imported of chunk.imports ?? []) visit(imported);
}

visit(entry[0]);

function gzipSize(files) {
  let total = 0;
  for (const file of files) total += gzipSync(readFileSync(resolve('dist', file))).byteLength;
  return total;
}

function rawSize(files) {
  let total = 0;
  for (const file of files) total += statSync(resolve('dist', file)).size;
  return total;
}

const jsGzip = gzipSize(javascript);
const cssGzip = gzipSize(stylesheets);
const jsBudget = 150 * 1024;
const cssBudget = 40 * 1024;

console.log(`Initial JavaScript: ${(jsGzip / 1024).toFixed(1)} KiB gzip (${(rawSize(javascript) / 1024).toFixed(1)} KiB raw) / 150 KiB budget`);
console.log(`Initial CSS: ${(cssGzip / 1024).toFixed(1)} KiB gzip (${(rawSize(stylesheets) / 1024).toFixed(1)} KiB raw) / 40 KiB budget`);

if (jsGzip > jsBudget || cssGzip > cssBudget) {
  throw new Error('Initial-load compressed asset budget exceeded.');
}
