const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { db, tokenFor, startApi } = require('./helpers');

// node:sqlite exécute réellement les requêtes ; absent des anciennes versions de Node
let DatabaseSync;
try { ({ DatabaseSync } = require('node:sqlite')); } catch { /* tests ignorés */ }
const options = { skip: !DatabaseSync && 'node:sqlite indisponible' };

const inDays = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

let api;
before(async () => {
  api = await startApi();
  if (!DatabaseSync) return;

  const sqlite = new DatabaseSync(':memory:');
  sqlite.function('NOW', () => inDays(0));
  sqlite.function('YEAR', (d) => Number(d.slice(0, 4)));
  sqlite.function('MONTH', (d) => Number(d.slice(5, 7)));
  sqlite.exec(`
    CREATE TABLE users (id, first_name, last_name);
    CREATE TABLE vehicles (id, owner_id, is_active, mileage, brand, model, registration);
    CREATE TABLE vehicle_shares (vehicle_id, shared_with_id, permission);
    CREATE TABLE trips (vehicle_id, date, distance);
    CREATE TABLE expenses (id, vehicle_id, date, amount, created_at);
    CREATE TABLE maintenance (id, vehicle_id, user_id, date, type, description, cost, next_date, next_mileage, created_at);
    INSERT INTO users VALUES (1, 'Luc', 'Test');
    INSERT INTO vehicles VALUES (10, 1, 1, 50000, 'Marque', 'Modèle', 'AA-000-AA');
  `);
  const add = sqlite.prepare(`INSERT INTO maintenance VALUES (?, 10, 1, '2026-01-01', 'vidange', ?, NULL, ?, ?, '')`);
  add.run(1, 'km lointain', null, 51001);
  add.run(2, 'km au seuil', null, 51000);
  add.run(3, 'km dépassé', null, 48000);
  add.run(4, 'date proche', inDays(20), null);
  add.run(5, 'date lointaine', inDays(60), null);
  add.run(6, 'sans échéance', null, null);
  add.run(7, 'date lointaine, km proche', inDays(60), 50500);

  db.reset((sql, params) => [
    sqlite.prepare(sql.replace(/DATE_ADD\(NOW\(\), INTERVAL (\d+) DAY\)/g, "date(NOW(), '+$1 day')")).all(...params),
  ]);
});
after(() => api.close());

const expected = ['date proche', 'date lointaine, km proche', 'km dépassé', 'km au seuil'];

test('la page d’entretien n’alerte que pour les échéances proches ou dépassées', options, async () => {
  const res = await api.request('GET', '/api/vehicles/10/maintenance', { token: tokenFor(1) });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.total, 7);
  assert.deepEqual(data.alerts.map(a => a.description), expected);
});

test('le tableau de bord applique la même règle', options, async () => {
  const res = await api.request('GET', '/api/stats/dashboard', { token: tokenFor(1) });
  assert.equal(res.status, 200);
  assert.deepEqual((await res.json()).upcomingMaintenance.map(m => m.description), expected);
});
