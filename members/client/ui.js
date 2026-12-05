import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { auth, hasAccess } from './auth.js';
import { contactUrl, inscriptionUrl } from './whatsapp.js';
import { isProtected } from './routes.js';

const shell = document.body.hasAttribute('data-member-locked');
const locked = shell && isProtected(location.pathname);
if (shell && !locked) {
  document.querySelector('main h1').textContent = 'Page introuvable';
  document.querySelector('main p').textContent =
    'Cette adresse ne correspond à aucune page du site.';
}
const privatePage = document.body.hasAttribute('data-member-private');
const bar = document.createElement('nav');
bar.id = 'ts-member-tools';
bar.setAttribute('aria-label', 'Espace membre');
bar.innerHTML =
  '<button data-login>Se connecter</button><button data-register>Demander mon inscription</button><button data-logout hidden>Se déconnecter</button>';
const target = document.querySelector('[data-member-tools]');
if (target) target.replaceWith(bar);
else document.body.prepend(bar);
const dialog = document.createElement('dialog');
dialog.id = 'ts-member-dialog';
dialog.setAttribute('aria-labelledby', 'ts-member-heading');
dialog.innerHTML =
  '<button type="button" data-close aria-label="Fermer">Fermer</button><h2 id="ts-member-heading"></h2><p data-wave hidden>Le paiement de l’inscription se fait par Wave. Envoyez votre demande à TianSemi sur WhatsApp pour recevoir le montant et les instructions de paiement. Votre accès sera activé après vérification du règlement.</p><form><label data-name>Nom complet<input name="name" autocomplete="name" maxlength="120"></label><label>Adresse e-mail<input name="email" type="email" autocomplete="email" required maxlength="254"></label><label data-phone>WhatsApp avec indicatif du pays<input name="whatsapp" type="tel" autocomplete="tel" placeholder="+225…" maxlength="30"></label><label data-code>Code personnel<input name="code" type="password" autocomplete="current-password"></label><button type="submit"></button></form><p role="status" aria-live="polite"></p>';
document.body.append(dialog);
const contact = document.createElement('a');
contact.href = contactUrl(
  'Bonjour TianSemi, je voudrais des renseignements sur l’inscription et le paiement par Wave.',
);
contact.textContent = 'Contacter directement TianSemi sur WhatsApp';
dialog.querySelector('[data-wave]').append(document.createElement('br'), contact);
const form = dialog.querySelector('form');
const status = dialog.querySelector('[role=status]');
const action = form.querySelector('[type=submit]');
let mode;
function show(next) {
  mode = next;
  form.reset();
  status.textContent = '';
  form.hidden = false;
  const register = next === 'register';
  dialog.querySelector('[data-wave]').hidden = !register;
  for (const [field, needed] of [
    ['name', register],
    ['phone', register],
    ['code', !register],
  ]) {
    const label = form.querySelector('[data-' + field + ']');
    label.hidden = !needed;
    label.querySelector('input').required = needed;
  }
  dialog.querySelector('h2').textContent = register
    ? 'Demander mon inscription'
    : 'Connexion membre';
  action.textContent = register ? 'Continuer sur WhatsApp' : 'Se connecter';
  if (!dialog.open) dialog.showModal();
  form.querySelector('label:not([hidden]) input').focus();
}
const login = bar.querySelector('[data-login]'),
  register = bar.querySelector('[data-register]'),
  logout = bar.querySelector('[data-logout]');
login.onclick = () => show('login');
register.onclick = () => show('register');
dialog.querySelector('[data-close]').onclick = () => dialog.close();

async function control() {
  if (!('serviceWorker' in navigator)) throw new Error('Navigateur incompatible');
  await navigator.serviceWorker.register('/member-worker.js', { scope: '/' });
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller)
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Contrôle indisponible')), 10000);
      navigator.serviceWorker.addEventListener(
        'controllerchange',
        () => {
          clearTimeout(timer);
          resolve();
        },
        { once: true },
      );
    });
}
const workerReady = control().then(
  () => true,
  () => false,
);
async function leave() {
  leaving = true;
  await signOut(auth);
  location.replace(location.pathname.startsWith('/hcia-datacom-fr/') ? '/hcia-datacom-fr/' : '/');
}
logout.onclick = leave;
let leaving = false;
let signingIn = false;
async function refresh(user) {
  const valid = await hasAccess(user);
  login.hidden = register.hidden = valid;
  logout.hidden = !user;
  if (locked && user && !valid)
    status.textContent = 'L’accès membre est en attente ou inactif. Contactez TianSemi.';
  if (valid && locked && (await workerReady)) location.reload();
  if (!valid && privatePage) location.reload();
  return valid;
}
onAuthStateChanged(auth, (user) => {
  if (signingIn || leaving) return;
  refresh(user).catch(() => {
    if (privatePage) location.reload();
  });
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted && privatePage) location.reload();
});
if (locked) show('login');
form.onsubmit = async (event) => {
  event.preventDefault();
  action.disabled = true;
  status.textContent = '';
  const data = new FormData(form);
  try {
    if (mode === 'register') {
      const number = String(data.get('whatsapp')).replace(/[ ()-]/g, '');
      if (!/^\+[1-9]\d{7,14}$/.test(number))
        throw new Error('Indiquez votre numéro WhatsApp avec son indicatif pays.');
      const url = inscriptionUrl({
        name: String(data.get('name')),
        email: String(data.get('email')),
        whatsapp: number,
      });
      location.assign(url);
    } else {
      if (!(await workerReady))
        throw new Error(
          'Le navigateur doit autoriser le service de connexion. Rechargez la page puis réessayez.',
        );
      signingIn = true;
      await signInWithEmailAndPassword(
        auth,
        String(data.get('email')).trim(),
        String(data.get('code')),
      );
      if (!(await refresh(auth.currentUser))) {
        await signOut(auth);
        logout.hidden = true;
        throw new Error('L’accès membre est en attente ou inactif. Contactez TianSemi.');
      }
      form.reset();
      dialog.close();
    }
  } catch (e) {
    status.textContent = e.code
      ? 'Connexion impossible. Vérifiez votre e-mail et votre code.'
      : e.message;
  } finally {
    signingIn = false;
    action.disabled = false;
  }
};
