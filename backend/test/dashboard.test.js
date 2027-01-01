const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { db, tokenFor, startApi } = require('./helpers');

let api;
before(async () => { api = await startApi(); });
after(() => api.close());

test('chaque requête du tableau de bord filtre les véhicules actifs, possédés ou partagés', async () => {
  db.reset((sql) => {
    if (sql.includes('AS vehicle_count')) return [[{ vehicle_count: 2 }]];
    if (sql.includes('AS month_expenses')) return [[{ month_expenses: '80.00' }]];
    if (sql.includes('AS month_km')) return [[{ month_km: '120.00' }]];
    return [[]];
  });
  const res = await api.request('GET', '/api/stats/dashboard', { token: tokenFor(7) });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).vehicle_count, 2);

  const count = (sql, pattern) => (sql.match(pattern) || []).length;
  assert.equal(db.calls.length, 5);
  for (const { sql, params } of db.calls) {
    const filters = count(sql, /v\.is_active = 1/g);
    assert.equal(filters, sql.includes('UNION ALL') ? 2 : 1);
    assert.equal(count(sql, /vs\.shared_with_id = \?/g), filters);
    assert.equal(count(sql, /\?/g), params.length);
    assert.ok(params.every(p => p === 7));
  }
});
