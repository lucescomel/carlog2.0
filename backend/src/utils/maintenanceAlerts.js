// Un entretien est à prévoir 30 jours avant sa date ou 1 000 km avant son kilométrage d'échéance
const ALERT_DAYS = 30;
const ALERT_KM   = 1000;

// Condition SQL commune : attend les alias m (maintenance) et v (vehicles)
const MAINTENANCE_DUE = `(
         (m.next_date IS NOT NULL AND m.next_date <= DATE_ADD(NOW(), INTERVAL ${ALERT_DAYS} DAY))
         OR (m.next_mileage IS NOT NULL AND m.next_mileage <= v.mileage + ${ALERT_KM})
       )`;

// Échéances datées d'abord, MySQL plaçant sinon les NULL en tête
const MAINTENANCE_DUE_ORDER = 'm.next_date IS NULL, m.next_date ASC, m.next_mileage ASC';

module.exports = { MAINTENANCE_DUE, MAINTENANCE_DUE_ORDER };
