const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { db, tokenFor, startApi } = require('./helpers');
const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');

let api;
before(async () => { api = await startApi(); });
after(() => api.close());
beforeEach(() => db.reset());

const user = { id: 1, email: 'luc@test.local', first_name: 'Luc', last_name: 'Test' };

test('refuse une requête sans jeton', async () => {
  const res = await api.request('GET', '/api/auth/me');
  assert.equal(res.status, 401);
  assert.equal(db.calls.length, 0);
});

test('refuse un jeton signé avec un autre secret', async () => {
  const token = jwt.sign({ userId: 1 }, 'autre-secret');
  const res = await api.request('GET', '/api/auth/me', { token });
  assert.equal(res.status, 401);
  assert.equal((await res.json()).code, undefined);
});

test('signale un jeton expiré avec le code attendu par le frontend', async () => {
  const res = await api.request('GET', '/api/auth/me', { token: tokenFor(1, { expiresIn: -10 }) });
  assert.equal(res.status, 401);
  assert.equal((await res.json()).code, 'TOKEN_EXPIRED');
});

test('connecte un utilisateur sans exposer son mot de passe', async () => {
  const password = bcrypt.hashSync('motdepasse', 4);
  db.reset((sql) => (sql.includes('FROM users') ? [[{ ...user, password }]] : [{}]));
  const res = await api.request('POST', '/api/auth/login', { body: { email: user.email, password: 'motdepasse' } });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.deepEqual(data.user, user);
  assert.equal(jwt.verify(data.accessToken, process.env.JWT_ACCESS_SECRET).userId, 1);
  assert.match(res.headers.get('set-cookie'), /refreshToken=.+HttpOnly/);
});

test('refuse un mauvais mot de passe sans créer de session', async () => {
  const password = bcrypt.hashSync('motdepasse', 4);
  db.reset(() => [[{ ...user, password }]]);
  const res = await api.request('POST', '/api/auth/login', { body: { email: user.email, password: 'incorrect' } });
  assert.equal(res.status, 401);
  assert.ok(!db.calls.some(c => c.sql.includes('INSERT')));
});

test('le renouvellement supprime l’ancien refresh token', async () => {
  const old = jwt.sign({ userId: 1 }, process.env.JWT_REFRESH_SECRET, { expiresIn: '1d' });
  db.reset((sql) => {
    if (sql.includes('SELECT id, user_id')) return [[{ id: 42, user_id: 1 }]];
    if (sql.includes('FROM users')) return [[user]];
    return [{}];
  });
  const res = await api.request('POST', '/api/auth/refresh', { cookie: `refreshToken=${old}` });
  assert.equal(res.status, 200);
  const deletion = db.calls.find(c => c.sql.startsWith('DELETE FROM refresh_tokens'));
  assert.deepEqual(deletion.params, [42]);
});

test('refuse un refresh token révoqué', async () => {
  const old = jwt.sign({ userId: 1 }, process.env.JWT_REFRESH_SECRET);
  const res = await api.request('POST', '/api/auth/refresh', { cookie: `refreshToken=${old}` });
  assert.equal(res.status, 401);
});
