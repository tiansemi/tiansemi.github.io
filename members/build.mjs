import { readFile, writeFile, mkdir, readdir, copyFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { seal } from './seal.mjs';
import { homeFiles } from './client/routes.js';

const [site, sourceArg, outputArg] = process.argv.slice(2);
if (!['portal', 'course'].includes(site) || !sourceArg || !outputArg)
  throw Error('build.mjs portal|course source output');
const source = path.resolve(sourceArg),
  output = path.resolve(outputArg);
const here = path.dirname(fileURLToPath(import.meta.url));
await mkdir(output, { recursive: true });
if ((await readdir(output)).length) throw Error('Le dossier de sortie doit être vide.');
const pub = path.join(output, 'public'),
  priv = path.join(output, 'private');
async function save(dir, key, body) {
  const file = path.join(dir, key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
}
const hooks =
  '<link rel="stylesheet" href="/espace-membre/ui.css"><script type="module" src="/espace-membre/ui.js"></script>';
function page(html, privatePage = false) {
  return html
    .replace(
      /connect-src 'self'/g,
      "connect-src 'self' https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com",
    )
    .replace(/<\/head>/i, hooks + '</head>')
    .replace(/<body\b/i, privatePage ? '<body data-member-private' : '<body');
}
const shell = page(await readFile(path.join(here, 'client/shell.html'), 'utf8'));
await save(pub, '404.html', shell);
await save(pub, '.nojekyll', '');
if (site === 'portal') {
  for (const [entry, outfile] of [
    ['ui', 'espace-membre/ui.js'],
    ['worker', 'member-worker.js'],
  ])
    await build({
      entryPoints: [path.join(here, 'client', entry + '.js')],
      outfile: path.join(pub, outfile),
      bundle: true,
      minify: true,
      format: 'iife',
      target: 'es2020',
      legalComments: 'none',
    });
  await save(pub, 'espace-membre/verrou.html', shell);
  await copyFile(path.join(here, 'client/ui.css'), path.join(pub, 'espace-membre/ui.css'));
}

async function* walk(key = '') {
  const entries = await readdir(path.join(source, key), { withFileTypes: true });
  for (const e of entries) {
    const name = key ? key + '/' + e.name : e.name;
    if (
      site === 'portal' &&
      !key &&
      ![
        'index.html',
        '404.html',
        'favicon.svg',
        'club',
        'apprentissage',
        'blog',
        'portfolio',
        'pages',
        'assets',
        'quiz.html',
        'toeic.html',
        'sitemap.xml',
        'robots.txt',
      ].includes(name)
    )
      continue;
    if (e.isDirectory()) yield* walk(name);
    else if (e.isFile()) yield name;
  }
}
// Public translations are restricted to strings used on the landing page or its navigation.
function landingDictionary(js, home) {
  return js
    .split('\n')
    .filter((line) => {
      const m = line.match(/^\s*("(?:[^"\\]|\\.)*")\s*:/);
      return !m || home.includes(JSON.parse(m[1]));
    })
    .join('\n');
}
const keys = {};
for await (const key of walk()) {
  let data = await readFile(path.join(source, key));
  if (key === 'index.html') {
    let home = data.toString();
    if (site === 'portal') {
      const nav = await readFile(path.join(source, 'assets/js/navigation.js'), 'utf8');
      for (const script of ['script', 'i18n']) {
        const js = await readFile(path.join(source, 'assets/js/' + script + '.js'), 'utf8');
        await save(pub, 'espace-membre/' + script + '.js', landingDictionary(js, home + nav));
        home = home.replace(
          './assets/js/' + script + '.min.js',
          '/espace-membre/' + script + '.js',
        );
      }
      home = home.replace(
        '<div class="actions">',
        '<div data-member-tools></div><div class="actions">',
      );
    } else {
      const article = home.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1];
      if (!article) throw Error('Accueil MkDocs introuvable');
      home =
        '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="canonical" href="https://tiansemi.github.io/hcia-datacom-fr/"><title>HCIA-Datacom V2.0 en français · TianSemi</title></head><body class="ts-course"><main class="ts-access"><a href="/">TianSemi</a>' +
        article +
        '<div data-member-tools></div><p><a href="cours/Home/">Ouvrir le parcours de formation</a></p></main></body></html>';
    }
    await save(pub, key, page(home));
    continue;
  }
  if (site === 'portal' && homeFiles.includes('/' + key)) {
    await save(pub, key, data);
    continue;
  }
  if (key.endsWith('.html')) {
    data = page(data.toString(), true);
    if (key !== '404.html') await save(pub, key, shell);
  }
  const asset = seal(site, key, Buffer.from(data));
  keys[asset.id] = asset.record;
  await save(pub, 'contenu-chiffre/' + asset.filename, asset.payload);
  await save(priv, key, data);
}
if (
  !(
    await stat(
      path.join(
        priv,
        site === 'course' ? 'search/search_index.json' : 'apprentissage/quiz/index.html',
      ),
    )
  ).size
)
  throw Error('Contenu privé manquant');

await save(output, 'cles-privees.json', JSON.stringify(keys));
