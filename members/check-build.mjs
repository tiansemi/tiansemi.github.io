import { createDecipheriv } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { digest } from './seal.mjs';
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
const keys = JSON.parse(await readFile(path.join(output, 'cles-privees.json'), 'utf8'));
const sealed = new Set();
let pages = 0,
  assets = 0;
for await (const key of files(publicRoot)) {
  if (/^contenu-chiffre\/[0-9a-f]{64}\.bin$/.test(key)) {
    sealed.add(key);
    continue;
  }
  if (allowed.has(key)) continue;
  assert(key.endsWith('.html'), 'Fichier privé exposé : ' + key);
  assert.equal(await readFile(path.join(publicRoot, key), 'utf8'), shell, key);
}
for await (const key of files(privateRoot)) {
  const identity = (site === 'course' ? '/hcia-datacom-fr/' : '/') + key;
  const location = 'contenu-chiffre/' + digest(identity) + '.bin';
  assert(sealed.delete(location), key);
  const packed = await readFile(path.join(publicRoot, location));
  const record = keys[digest(packed)];
  const decipher = createDecipheriv(
    'aes-256-gcm',
    Buffer.from(record.cle, 'base64'),
    packed.subarray(0, 12),
  );
  decipher.setAAD(Buffer.from(identity));
  decipher.setAuthTag(packed.subarray(-16));
  const raw = Buffer.concat([decipher.update(packed.subarray(12, -16)), decipher.final()]);
  assert(
    (record.gzip ? gunzipSync(raw) : raw).equals(await readFile(path.join(privateRoot, key))),
    key,
  );
  if (key.endsWith('.html')) {
    if (key !== '404.html')
      assert.equal(await readFile(path.join(publicRoot, key), 'utf8'), shell, key);
    pages++;
  } else {
    assets++;
  }
}
assert.equal(sealed.size, 0);
assert.equal(Object.keys(keys).length, pages + assets);
assert(pages > 0 && assets > 0);
console.log(
  site + ' : ' + pages + ' fichiers HTML et ' + assets + ' ressources dans la sortie privée.',
);
