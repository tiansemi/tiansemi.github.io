const { readFile } = require('node:fs/promises');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
async function main() {
  const keys = Object.entries(JSON.parse(await readFile(process.argv[2], 'utf8')));
  if (!keys.length) throw Error('Aucune clé à publier.');
  initializeApp({ projectId: 'tiansemi-github-io-ef0f9' });
  const db = getFirestore();
  for (let i = 0; i < keys.length; i += 200) {
    const batch = db.batch();
    for (const [id, record] of keys.slice(i, i + 200)) {
      if (!/^[a-f0-9]{64}$/.test(id) || Buffer.from(record.cle, 'base64').length !== 32)
        throw Error('Clé incorrecte');
      batch.set(db.collection('clesContenu').doc(id), record);
    }
    await batch.commit();
  }
  console.log(keys.length + ' clés publiées. Les pages peuvent être déployées.');
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
