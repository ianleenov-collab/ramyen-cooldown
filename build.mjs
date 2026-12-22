// Join src/ into one file: dist/index.html, or dist/test.html with the test hooks (--test).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const test = process.argv.includes('--test');
// Files of one group share one scope and run in this order.
const ART = ['palette', 'layout', 'pen', 'room', 'noodles', 'boss', 'comic', 'icons', 'ending', 'effects'].map((f) => `art/${f}.js`);
const GAME = ['core', 'sounds', 'sound', 'buzz', 'poses', 'hud', 'start', 'flow', 'grades', 'result', 'share', 'input', 'particles', 'update', 'draw', 'beats', 'ending'].map((f) => `game/${f}.js`);
if (test) GAME.push('test_hooks.js');
GAME.push('game/main.js');

const read = (f) => {
  const source = readFileSync(at('src/' + f), 'utf8').replace(/\r\n/g, '\n');
  return test ? source : source.replace(/\/\* TEST-ONLY START \*\/[\s\S]*?\/\* TEST-ONLY END \*\/\n?/g, '');
};
const group = (files) => `(function (root) {\n'use strict';\n${files.map(read).join('\n')}})(window);`;
const code = [read('model.js'), group(ART), group(GAME)]
  .map((s) => `<script>\n${s.replace(/<\/script/gi, '<\\/script')}\n</script>`).join('\n');
const put = (page, mark, text) => {
  if (!page.includes(mark)) throw new Error(`index.html has no ${mark} line`);
  return page.replace(mark, () => text);
};
const html = put(put(read('index.html'), '<!-- STYLES -->', `<style>\n${read('style.css')}</style>`), '<!-- SCRIPTS -->', code);

mkdirSync(at('dist'), { recursive: true });
const output = test ? 'test.html' : 'index.html';
writeFileSync(at('dist/' + output), html, 'utf8');
console.log('dist/' + output, Buffer.byteLength(html), 'bytes');
