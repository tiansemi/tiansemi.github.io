const { test } = require('node:test');
const assert = require('node:assert/strict');
const { gateway } = require('./handler');
const origin = 'https://tiansemi.github.io';

function fixture() {
  const members = new Set(['paid']),
    requests = new Map();
  const api = gateway({
    origin,
    verify: async (token) => {
      if (!['paid', 'waiting', 'google'].includes(token)) throw Error('invalid');
      return {
        uid: token,
        firebase: { sign_in_provider: token === 'google' ? 'google.com' : 'password' },
      };
    },
    active: async (uid) => members.has(uid),
    register: async (data) => {
      requests.set(data.email, data);
      return true;
    },
    serve: async (file, req, res) => res.status(200).send(file),
  });
  async function call(path, options = {}) {
    const { token, body, method = 'GET', query = {}, from = origin } = options;
    const req = {
      path,
      method,
      query,
      body,
      ip: 'test',
      is: (t) => t === 'application/json',
      get: (k) => (k === 'Origin' ? from : token ? 'Bearer ' + token : undefined),
    };
    const res = {
      headers: {},
      statusCode: 200,
      set(v) {
        Object.assign(this.headers, v);
        return this;
      },
      status(n) {
        this.statusCode = n;
        return this;
      },
      end() {
        return this;
      },
      send(value) {
        this.body = value;
        return this;
      },
      sendStatus(n) {
        return this.status(n);
      },
    };
    await api(req, res);
    return res;
  }
  return { call, members, requests };
}
test('invité, compte en attente, Google et suspension', async () => {
  const { call, members } = fixture();
  members.add('google');
  for (const [token, code] of [
    [undefined, 401],
    ['invalid', 401],
    ['waiting', 403],
    ['google', 403],
    ['paid', 204],
  ]) {
    assert.equal((await call('/session', { token })).statusCode, code);
  }
  members.delete('paid');
  assert.equal(
    (await call('/fichier', { token: 'paid', query: { path: '/quiz.html' } })).statusCode,
    403,
  );
});
test('routage des deux sites, cache et validation des chemins', async () => {
  const { call } = fixture();
  for (const [path, site, key] of [
    ['/blog/', 'portal', 'blog/index.html'],
    ['/hcia-datacom-fr/cours/Home/', 'course', 'cours/Home/index.html'],
    ['/hcia-datacom-fr/search/search_index.json', 'course', 'search/search_index.json'],
  ]) {
    const res = await call('/fichier', { token: 'paid', query: { path } });
    assert.deepEqual(res.body, { site, key });
    assert.match(res.headers['Cache-Control'], /no-store/);
  }
  for (const path of ['/../private', '/%2f', '.env', '//elsewhere']) {
    assert.equal((await call('/fichier', { token: 'paid', query: { path } })).statusCode, 400);
  }
  assert.equal(
    (await call('/session', { token: 'paid', from: 'https://example.org' })).statusCode,
    403,
  );
});
test('demande normalisée, réponse identique et aucun droit implicite', async () => {
  const { call, requests } = fixture();
  const body = {
    name: ' Awa Koné ',
    email: 'AWA@example.org ',
    whatsapp: '+225 01 02 03 04 05',
    actif: true,
  };
  for (let i = 0; i < 2; i++)
    assert.equal((await call('/demandes', { method: 'POST', body })).statusCode, 202);
  assert.deepEqual(
    [...requests.values()],
    [{ name: 'Awa Koné', email: 'awa@example.org', whatsapp: '+2250102030405' }],
  );
  assert.equal(
    (await call('/demandes', { method: 'POST', body: { ...body, whatsapp: '123' } })).statusCode,
    400,
  );
});
