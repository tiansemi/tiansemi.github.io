import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { homeFiles } from './client/routes.js';

const [site, output] = process.argv.slice(2);
assert(['course', 'portal'].includes(site));
const publicRoot = path.join(output, 'public'),
  privateRoot = path.join(output, 'private');
const allowed = new Set(['.nojekyll', 'index.html', '404.html']);
if (site === 'portal') {
  for (const name of homeFiles) allowed.add(name.slice(1));
  for (const name of ['member-worker.js', 'ui.css', 'ui.js', 'script.js', 'i18n.js', 'verrou.html'])
    allowed.add(name === 'member-worker.js' ? name : 'espace-membre/' + name);
}
async function* files(root, base = '') {
  for (const e of await readdir(path.join(root, base), { withFileTypes: true })) {
    const name = base ? base + '/' + e.name : e.name;
    if (e.isDirectory()) yield* files(root, name);
    else yield name;
  }
}
const shell = await readFile(path.join(publicRoot, '404.html'), 'utf8');
assert(shell.includes('data-member-locked'));
let pages = 0,
  assets = 0;
for await (const key of files(publicRoot)) {
  if (allowed.has(key)) continue;
  assert(key.endsWith('.html'), 'Fichier privé exposé : ' + key);
  assert.equal(await readFile(path.join(publicRoot, key), 'utf8'), shell, key);
}
for await (const key of files(privateRoot)) {
  if (key.endsWith('.html')) {
    if (key !== '404.html')
      assert.equal(await readFile(path.join(publicRoot, key), 'utf8'), shell, key);
    pages++;
  } else {
    assets++;
  }
}
assert(pages > 0 && assets > 0);
console.log(
  site + ' : ' + pages + ' fichiers HTML et ' + assets + ' ressources dans la sortie privée.',
);
