const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { db, tokenFor, startApi } = require('./helpers');

let api;
before(async () => { api = await startApi(); });
after(() => api.close());

// Véhicule 10 : propriétaire 1, lecture pour 2, écriture pour 3, aucun droit pour 4
const permissions = { 2: 'view', 3: 'edit' };
beforeEach(() => db.reset((sql, params) => {
  if (sql.includes('vs.permission')) {
    const [userId, vehicleId] = params;
    return [vehicleId === 10 ? [{ id: 10, owner_id: 1, permission: permissions[userId] ?? null }] : []];
  }
  if (sql.includes('COUNT(*)')) return [[{ total: 0 }]];
  if (sql.startsWith('INSERT')) return [{ insertId: 5 }];
  if (sql.includes('FROM trips WHERE id')) return [[{ id: 5 }]];
  return [[]];
}));

const trip = { date: '2027-01-01', distance: 12.5, trip_type: 'personnel' };
const cases = [
  // utilisateur, lecture, ajout d'un trajet, suppression du véhicule
  [1, 200, 201, 200],
  [2, 200, 403, 403],
  [3, 200, 201, 403],
  [4, 403, 403, 403],
];

for (const [userId, read, write, remove] of cases) {
  test(`droits de l'utilisateur ${userId}`, async () => {
    const token = tokenFor(userId);
    assert.equal((await api.request('GET', '/api/vehicles/10/trips', { token })).status, read);
    assert.equal((await api.request('POST', '/api/vehicles/10/trips', { token, body: trip })).status, write);
    assert.equal((await api.request('DELETE', '/api/vehicles/10', { token })).status, remove);
    assert.equal(db.calls.some(c => c.sql.startsWith('INSERT INTO trips')), write === 201);
    assert.equal(db.calls.some(c => c.sql.includes('SET is_active = 0')), remove === 200);
  });
}

test('un véhicule inconnu ou supprimé renvoie 404', async () => {
  const res = await api.request('GET', '/api/vehicles/99/trips', { token: tokenFor(1) });
  assert.equal(res.status, 404);
  assert.match(db.calls[0].sql, /is_active = 1/);
});

test('refuse un trajet invalide', async () => {
  const res = await api.request('POST', '/api/vehicles/10/trips', { token: tokenFor(1), body: { ...trip, distance: 0 } });
  assert.equal(res.status, 422);
});
