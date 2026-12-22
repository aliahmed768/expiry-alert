// Bridge: serves the website, runs the C program for accounts, and gives data to the pages.
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execFile } = require("child_process");
const { getStock, UPCOMING } = require("./data");

const PORT = 3000;
const PUBLIC_DIR = path.join(__dirname, "public");
const AUTH_BIN = path.join(__dirname, process.platform === "win32" ? "auth.exe" : "auth");
const ORDERS_FILE = path.join(__dirname, "orders.json");
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8" };

const sessions = new Map(); // token -> { email, shop }

function send(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
}
function readJson(req, res, cb) {
  let body = "";
  req.on("data", (c) => { body += c; if (body.length > 5000) req.destroy(); });
  req.on("end", () => {
    try { cb(JSON.parse(body || "{}")); }
    catch { send(res, 400, { ok: false, message: "Bad request." }); }
  });
}
function loadOrders() { try { return JSON.parse(fs.readFileSync(ORDERS_FILE, "utf8")); } catch { return {}; } }
function saveOrders(all) { fs.writeFileSync(ORDERS_FILE, JSON.stringify(all, null, 2)); }

/* ---- Sign up / log in: handled by the C program ---- */
function auth(action, req, res) {
  readJson(req, res, (d) => {
    const email = String(d.email || "").trim().toLowerCase();
    const pass = String(d.password || "");
    const shop = String(d.shop || "").trim();

    if (!/^[^\s@|]+@[^\s@|]+\.[^\s@|]+$/.test(email) || email.length > 59)
      return send(res, 400, { ok: false, message: "Enter a valid email address." });
    if (!/^\S{1,29}$/.test(pass))
      return send(res, 400, { ok: false, message: "Password: 1–29 characters, no spaces." });
    if (action === "signup" && !/^[^|"\\\x00-\x1f]{2,40}$/.test(shop))
      return send(res, 400, { ok: false, message: "Shop name: 2–40 characters." });

    const args = action === "signup" ? ["signup", email, pass, shop] : ["login", email, pass];
    execFile(AUTH_BIN, args, { cwd: __dirname }, (err, stdout) => {
      if (err) return send(res, 500, { ok: false, message: "Server could not run the C program. Did you compile it?" });
      let r;
      try { r = JSON.parse(stdout); } catch { return send(res, 500, { ok: false, message: "Unexpected reply from the C program." }); }
      if (action === "login" && r.ok) {
        const token = crypto.randomUUID();
        sessions.set(token, { email, shop: r.shop });
        r.token = token;
      }
      send(res, 200, r);
    });
  });
}

/* ---- Data for logged-in shops ---- */
function api(url, req, res) {
  const user = sessions.get((req.headers.authorization || "").replace("Bearer ", ""));
  if (!user) return send(res, 401, { ok: false, message: "Please log in again." });

  if (req.method === "GET" && url === "/api/stock") return send(res, 200, { ok: true, stock: getStock(user.email) });
  if (req.method === "GET" && url === "/api/upcoming") return send(res, 200, { ok: true, upcoming: UPCOMING });
  if (req.method === "GET" && url === "/api/orders") return send(res, 200, { ok: true, orders: loadOrders()[user.email] || [] });

  if (req.method === "POST" && url === "/api/orders") {
    return readJson(req, res, (d) => {
      const item = UPCOMING.find((u) => u.id === d.id);
      const qty = Number(d.qty);
      if (!item || !Number.isInteger(qty) || qty < 1 || qty > 1000)
        return send(res, 400, { ok: false, message: "Choose 1 to 1000 packs." });
      const order = { id: item.id, name: item.name, batch: item.batch, make: item.make, exp: item.exp,
                      price: item.price, qty, placed: new Date().toISOString().slice(0, 10) };
      const all = loadOrders();
      (all[user.email] = all[user.email] || []).unshift(order);
      saveOrders(all);
      send(res, 200, { ok: true, order });
    });
  }
  send(res, 404, { ok: false, message: "Not found." });
}

http.createServer((req, res) => {
  const url = req.url.split("?")[0];
  if (req.method === "POST" && (url === "/api/signup" || url === "/api/login")) return auth(url.slice(5), req, res);
  if (url.startsWith("/api/")) return api(url, req, res);

  const filePath = path.join(PUBLIC_DIR, path.normalize(url === "/" ? "/index.html" : url));
  if (!filePath.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end(); }
  fs.readFile(filePath, (err, content) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(filePath)] || "application/octet-stream" });
    res.end(content);
  });
}).listen(PORT, () => console.log("Open http://localhost:" + PORT));
