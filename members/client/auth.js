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
export const gateway =
  'https://europe-west1-tiansemi-github-io-ef0f9.cloudfunctions.net/memberGateway';
export async function authorized(path, options = {}) {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) return new Response(null, { status: 401 });
  const headers = { Authorization: 'Bearer ' + (await user.getIdToken()) };
  return fetch(gateway + path, {
    ...options,
    headers,
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
  });
}
