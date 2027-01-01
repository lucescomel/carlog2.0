const path    = require('node:path');
const express = require('express');
const jwt     = require('jsonwebtoken');

process.env.JWT_ACCESS_SECRET  = 'secret-acces-de-test';
process.env.JWT_REFRESH_SECRET = 'secret-refresh-de-test';

// Remplace le pool MySQL avant le chargement des routes : aucun test ne touche une vraie base.
const db = {
  calls: [],
  handler: () => [[]],
  async execute(sql, params = []) {
    db.calls.push({ sql, params });
    return db.handler(sql, params);
  },
  reset(handler = () => [[]]) {
    db.calls = [];
    db.handler = handler;
  },
};
const dbPath = path.resolve(__dirname, '../src/config/database.js');
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: db };

const tokenFor = (userId, options = {}) =>
  jwt.sign({ userId, email: `u${userId}@test.local` }, process.env.JWT_ACCESS_SECRET, { expiresIn: '15m', ...options });

// Démarre les routes sur un port libre et renvoie une fonction de requête
const startApi = async () => {
  const app = express();
  app.use(express.json());
  app.use(require('cookie-parser')());
  app.use('/api/auth', require('../src/routes/auth'));
  app.use('/api/stats', require('../src/routes/stats'));
  app.use('/api/vehicles', require('../src/routes/vehicles'));
  app.use('/api/vehicles/:vehicleId/trips', require('../src/routes/trips'));
  app.use('/api/vehicles/:vehicleId/maintenance', require('../src/routes/maintenance'));

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const request = (method, url, { token, body, cookie } = {}) =>
    fetch(`http://127.0.0.1:${server.address().port}${url}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(cookie && { Cookie: cookie }),
      },
      body: body && JSON.stringify(body),
    });
  const close = () => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections?.();
  });
  return { request, close };
};

module.exports = { db, tokenFor, startApi };
