// Point d'entrée Passenger (cPanel → Setup Node.js App).
// Passenger intercepte listen() et attribue lui-même le port : PORT est ignoré.
require('./backend/src/app.js');
