// ===== COMPANY DATA: edit this file to change medicines, dates or prices =====
// Dates are written as "YYYY-MM-DD". Status (expired / soon / good) is worked out automatically.

// Stock every shop already has (shown after login, nothing to type)
const DEFAULT_STOCK = [
  { id: "s01", name: "Paracetamol 500mg",  form: "Tablet",  batch: "PA-2311", qty: 400, ordered: "2024-02-10", mfg: "2023-11-01", exp: "2026-10-31" },
  { id: "s02", name: "Amoxicillin 250mg",  form: "Capsule", batch: "AM-2404", qty: 120, ordered: "2024-06-12", mfg: "2024-04-01", exp: "2026-12-15" },
  { id: "s03", name: "Cetirizine 10mg",    form: "Tablet",  batch: "CE-2408", qty: 250, ordered: "2024-09-05", mfg: "2024-08-01", exp: "2026-12-20" },
  { id: "s04", name: "Cough Syrup 100ml",  form: "Syrup",   batch: "CS-2412", qty: 60,  ordered: "2025-01-20", mfg: "2024-12-10", exp: "2027-01-20" },
  { id: "s05", name: "Omeprazole 20mg",    form: "Capsule", batch: "OM-2502", qty: 180, ordered: "2025-03-08", mfg: "2025-02-01", exp: "2027-02-20" },
  { id: "s06", name: "Metformin 500mg",    form: "Tablet",  batch: "ME-2504", qty: 300, ordered: "2025-05-14", mfg: "2025-04-01", exp: "2027-05-31" },
  { id: "s07", name: "ORS Sachet",         form: "Sachet",  batch: "OR-2507", qty: 500, ordered: "2025-08-18", mfg: "2025-07-01", exp: "2027-12-31" },
  { id: "s08", name: "Ibuprofen 400mg",    form: "Tablet",  batch: "IB-2505", qty: 220, ordered: "2025-06-02", mfg: "2025-05-01", exp: "2028-04-30" },
  { id: "s09", name: "Vitamin C 500mg",    form: "Tablet",  batch: "VC-2509", qty: 350, ordered: "2025-09-25", mfg: "2025-09-01", exp: "2028-08-31" },
  { id: "s10", name: "Azithromycin 500mg", form: "Tablet",  batch: "AZ-2510", qty: 90,  ordered: "2025-11-10", mfg: "2025-10-01", exp: "2028-09-30" },
  { id: "s11", name: "Diclofenac Gel 30g", form: "Gel",     batch: "DG-2602", qty: 75,  ordered: "2026-03-22", mfg: "2026-02-01", exp: "2028-12-31" },
  { id: "s12", name: "Salbutamol Inhaler", form: "Inhaler", batch: "SA-2512", qty: 40,  ordered: "2026-01-15", mfg: "2025-12-01", exp: "2029-11-30" },
];

// Give one particular shop its own stock: "shop@gmail.com": [ ...same format as above... ]
const STOCK_BY_SHOP = {};

// Future batches the shop can pre-order (price = Rs per pack)
const UPCOMING = [
  { id: "u01", name: "Paracetamol 500mg",  form: "Tablet",  batch: "PA-2702", make: "2027-02-01", exp: "2030-01-31", price: 180 },
  { id: "u02", name: "Amoxicillin 250mg",  form: "Capsule", batch: "AM-2703", make: "2027-03-01", exp: "2029-02-28", price: 420 },
  { id: "u03", name: "Cetirizine 10mg",    form: "Tablet",  batch: "CE-2703", make: "2027-03-15", exp: "2030-03-14", price: 150 },
  { id: "u04", name: "Omeprazole 20mg",    form: "Capsule", batch: "OM-2704", make: "2027-04-01", exp: "2029-03-31", price: 380 },
  { id: "u05", name: "Metformin 500mg",    form: "Tablet",  batch: "ME-2705", make: "2027-05-01", exp: "2030-04-30", price: 260 },
  { id: "u06", name: "Cough Syrup 100ml",  form: "Syrup",   batch: "CS-2706", make: "2027-06-01", exp: "2029-05-31", price: 310 },
  { id: "u07", name: "ORS Sachet",         form: "Sachet",  batch: "OR-2707", make: "2027-07-01", exp: "2030-06-30", price: 220 },
  { id: "u08", name: "Azithromycin 500mg", form: "Tablet",  batch: "AZ-2708", make: "2027-08-01", exp: "2030-07-31", price: 540 },
];

function getStock(email) { return STOCK_BY_SHOP[email] || DEFAULT_STOCK; }

module.exports = { getStock, UPCOMING };
