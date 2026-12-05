const { onRequest } = require('firebase-functions/v2/https');
const { defineString } = require('firebase-functions/params');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getStorage } = require('firebase-admin/storage');
const { pipeline } = require('node:stream/promises');
const mime = require('mime-types');
const { gateway, hash } = require('./handler');

initializeApp();
const db = getFirestore('tiansemi-membres');
const project = 'tiansemi-github-io-ef0f9';
const bucketName = project + '-members-private';
const preview = defineString('MEMBERS_PREVIEW_ORIGIN', { default: '' });
async function register(data, client) {
  const now = Date.now();
  const window = Math.floor(now / 3600000);
  const rate = db.doc('limites/' + client);
  const request = db.doc('demandesInscription/' + hash(data.email));
  return db.runTransaction(async (tx) => {
    const [quota, existing] = await tx.getAll(rate, request);
    const count = quota.get('window') === window ? quota.get('count') : 0;
    if (count >= 8) return false;
    tx.set(rate, { window, count: count + 1 });
    if (!existing.exists)
      tx.create(request, { ...data, statut: 'en_attente', creeLe: FieldValue.serverTimestamp() });
    return true;
  });
}
async function serve({ site, key }, req, res) {
  const release = (await db.doc('publications/' + site).get()).get('version');
  if (!/^[a-f0-9]{64}$/.test(release || '')) return res.sendStatus(503);
  const file = getStorage()
    .bucket(bucketName)
    .file(site + '/' + release + '/' + key);
  let meta;
  try {
    [meta] = await file.getMetadata();
  } catch (err) {
    if (Number(err.code) === 404) return res.sendStatus(404);
    throw err;
  }
  res.set('Content-Type', mime.contentType(mime.lookup(key) || 'application/octet-stream'));
  res.set('Content-Length', String(meta.size));
  if (req.method === 'HEAD') return res.status(200).end();
  await pipeline(file.createReadStream(), res);
}
exports.memberGateway = onRequest(
  {
    region: 'europe-west1',
    maxInstances: 5,
    invoker: 'public',
    serviceAccount: 'members-runtime@' + project + '.iam.gserviceaccount.com',
  },
  gateway({
    origin: 'https://tiansemi.github.io',
    previewOrigin: () => preview.value() || null,
    verify: (token) => getAuth().verifyIdToken(token, true),
    active: async (uid) => (await db.doc('membres/' + uid).get()).get('actif') === true,
    register,
    serve,
  }),
);
