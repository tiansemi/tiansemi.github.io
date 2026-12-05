export const homeFiles = [
  '/',
  '/index.html',
  '/hcia-datacom-fr/',
  '/hcia-datacom-fr/index.html',
  '/favicon.svg',
  '/assets/css/portal.min.css',
  '/assets/css/navigation.min.css',
  '/assets/css/tokens.min.css',
  '/assets/js/navigation.min.js',
  '/assets/images/og-cover.png',
];
const publicFiles = new Set(homeFiles);
const owned = new Set([
  'club',
  'apprentissage',
  'blog',
  'portfolio',
  'pages',
  'assets',
  'docs',
  'hcia-datacom-fr',
  'quiz.html',
  'toeic.html',
  'sitemap.xml',
  'robots.txt',
  '404.html',
]);
export function isProtected(path) {
  if (/^\/(?:hcia-datacom-fr\/)?contenu-chiffre\/[a-f0-9]{64}\.bin$/.test(path)) return false;
  if (publicFiles.has(path) || path === '/hcia-datacom-fr' || path.startsWith('/espace-membre/'))
    return false;
  return owned.has(path.split('/')[1]);
}
