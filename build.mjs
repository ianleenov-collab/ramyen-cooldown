// Inline the game into dist/index.html, or keep test hooks in dist/test.html.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const test = process.argv.includes('--test');
const read = (f) => {
  const source = readFileSync(join(dir, 'src', f), 'utf8');
  if (test) return source;
  return source
    .replace(/<!-- TEST-ONLY START -->[\s\S]*?<!-- TEST-ONLY END -->/g, '')
    .replace(/\/\* TEST-ONLY START \*\/[\s\S]*?\/\* TEST-ONLY END \*\//g, '');
};
let html = read('index.html');
for (const f of ['model.js', 'art.js', 'game.js']) {
  const tag = `<script src="${f}"></script>`;
  if (!html.includes(tag)) throw new Error(`missing tag: ${tag}`);
  const code = read(f).replace(/<\/script/gi, '<\\/script');
  html = html.replace(tag, () => `<script>\n${code}\n</script>`);
}
mkdirSync(join(dir, 'dist'), { recursive: true });
const output = test ? 'test.html' : 'index.html';
writeFileSync(join(dir, 'dist', output), html, 'utf8');
console.log('dist/' + output, Buffer.byteLength(html), 'bytes');
