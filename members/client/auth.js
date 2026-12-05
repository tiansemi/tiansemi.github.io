import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence } from 'firebase/auth';

const config = {
  apiKey: 'AIzaSyCEvW7MV0c9Vku85qGF4Lk0Gf9WywVD5W4',
  authDomain: 'tiansemi-github-io-ef0f9.firebaseapp.com',
  projectId: 'tiansemi-github-io-ef0f9',
  appId: '1:254920499973:web:5ed3a16b9366408e514d6c',
};
export const auth = initializeAuth(initializeApp(config, 'tiansemi-membres'), {
  persistence: indexedDBLocalPersistence,
});
const documents =
  'https://firestore.googleapis.com/v1/projects/' +
  config.projectId +
  '/databases/(default)/documents/';
export async function getDocument(path) {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) return new Response(null, { status: 401 });
  return fetch(documents + path, {
    headers: { Authorization: 'Bearer ' + (await user.getIdToken()) },
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
  });
}
export async function hasAccess(user) {
  if (!user) return false;
  const response = await getDocument('membres/' + encodeURIComponent(user.uid));
  if (response.ok) return true;
  if ([401, 403, 404].includes(response.status)) return false;
  throw new Error(
    'La vérification de votre accès est momentanément indisponible. Réessayez plus tard.',
  );
}
