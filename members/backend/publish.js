// Run only after tests, with the publisher identity via Application Default Credentials.
const { initializeApp } = require('firebase-admin/app');
const { getStorage } = require('firebase-admin/storage');
const { getFirestore } = require('firebase-admin/firestore');
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');

async function main() {
  const [site, dir] = process.argv.slice(2);
  if (!['portal', 'course'].includes(site) || !dir)
    throw Error('publish.js portal|course private-directory');
  const project = 'tiansemi-github-io-ef0f9';
  initializeApp({ projectId: project });
  const bucket = getStorage().bucket(project + '-members-private');
  const [info] = await bucket.getMetadata();
  if (
    info.iamConfiguration?.publicAccessPrevention !== 'enforced' ||
    !info.iamConfiguration?.uniformBucketLevelAccess?.enabled
  )
    throw Error('Le bucket doit imposer la prévention des accès publics et les droits uniformes.');
  async function* walk(base) {
    for (const e of await fs.readdir(base, { withFileTypes: true })) {
      const file = path.join(base, e.name);
      if (e.isDirectory()) yield* walk(file);
      else if (e.isFile()) yield file;
    }
  }
  const entries = [];
  for await (const file of walk(dir)) {
    const name = path.relative(dir, file).split(path.sep).join('/');
    const digest = createHash('sha256')
      .update(await fs.readFile(file))
      .digest('hex');
    entries.push([name, digest]);
  }
  if (
    !entries.some(
      ([key]) =>
        key === (site === 'portal' ? 'apprentissage/quiz/index.html' : 'search/search_index.json'),
    )
  )
    throw Error('Version incomplète');
  entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const version = createHash('sha256').update(JSON.stringify(entries)).digest('hex');
  for (let i = 0; i < entries.length; i += 8) {
    await Promise.all(
      entries.slice(i, i + 8).map(async ([name]) => {
        try {
          await bucket.upload(path.join(dir, name), {
            destination: site + '/' + version + '/' + name,
            preconditionOpts: { ifGenerationMatch: 0 },
            metadata: { cacheControl: 'private, no-store' },
          });
        } catch (e) {
          if (Number(e.code) !== 412) throw e;
        }
      }),
    );
  }
  await getFirestore('tiansemi-membres')
    .doc('publications/' + site)
    .set({ version });
  console.log(site, version, entries.length);
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
