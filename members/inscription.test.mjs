import test from 'node:test';
import assert from 'node:assert/strict';
import { inscriptionUrl } from './client/whatsapp.js';
test('Le message Wave contient les coordonnées et utilise le destinataire confirmé', () => {
  const url = new URL(
    inscriptionUrl({ name: 'Awa & Jo', email: 'awa+test@example.org', whatsapp: '+2250102030405' }),
  );
  assert.equal(url.origin + url.pathname, 'https://wa.me/2250777366687');
  const text = url.searchParams.get('text');
  for (const value of [
    'Awa & Jo',
    'awa+test@example.org',
    '+2250102030405',
    'payer mon inscription par Wave',
  ])
    assert(text.includes(value));
  assert(!text.includes('déjà payé'));
});
