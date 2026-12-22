const $ = (id) => document.getElementById(id);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let mode = "signup";
let token = sessionStorage.getItem("token");
let stock = [], upcoming = [], orders = [];

/* ---------- Dates ---------- */
const DAY = 86400000;
const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const today = () => { const t = new Date(); t.setHours(0, 0, 0, 0); return t; };
const daysLeft = (s) => Math.round((parse(s) - today()) / DAY);
const fmt = (s) => parse(s).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
const fmtM = (s) => parse(s).toLocaleDateString("en-GB", { month: "short", year: "numeric" });

function statusOf(it) {
  const d = daysLeft(it.exp);
  const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  if (d < 0) return { cls: "expired", d, text: "Expired " + plural(-d, "day") + " ago" };
  if (d === 0) return { cls: "soon", d, text: "Expires today" };
  if (d <= 90) return { cls: "soon", d, text: plural(d, "day") + " left" };
  if (d > 365) return { cls: "good", d, text: (d / 365).toFixed(1) + " years left" };
  return { cls: "good", d, text: plural(Math.round(d / 30), "month") + " left" };
}

/* ---------- Server calls ---------- */
async function api(path, method = "GET", body) {
  const res = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) { logout(); throw new Error("auth"); }
  return res.json();
}

/* ---------- Sign up / log in ---------- */
function msg(text, type) { const el = $("message"); el.textContent = text; el.className = "message " + type; }

function setMode(m) {
  mode = m;
  $("tabSignup").setAttribute("aria-selected", m === "signup");
  $("tabLogin").setAttribute("aria-selected", m === "login");
  $("shopField").hidden = m !== "signup";
  $("submitBtn").textContent = m === "signup" ? "Create account" : "Log in";
  $("password").autocomplete = m === "signup" ? "new-password" : "current-password";
  msg("", "");
}
$("tabSignup").addEventListener("click", () => setMode("signup"));
$("tabLogin").addEventListener("click", () => setMode("login"));

$("authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const body = { email: $("email").value.trim(), password: $("password").value };
  if (mode === "signup") {
    body.shop = $("shop").value.trim();
    if (body.shop.length < 2) return msg("Enter your shop name.", "error");
  }
  $("submitBtn").disabled = true;
  try {
    const r = await fetch("/api/" + mode, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((x) => x.json());
    if (!r.ok) return msg(r.message, "error");
    if (mode === "signup") {
      setMode("login");
      $("password").value = "";
      msg(r.message, "success");
    } else {
      token = r.token;
      sessionStorage.setItem("token", token);
      sessionStorage.setItem("shop", r.shop);
      sessionStorage.setItem("email", body.email.toLowerCase());
      await enterApp();
    }
  } catch { msg("Can’t reach the server. Is it running?", "error"); }
  finally { $("submitBtn").disabled = false; }
});

function logout() {
  sessionStorage.clear();
  token = null;
  $("appView").hidden = true;
  $("authView").hidden = false;
  setMode("login");
}
$("logoutBtn").addEventListener("click", logout);

/* ---------- Pages ---------- */
async function enterApp() {
  $("shopName").textContent = sessionStorage.getItem("shop");
  $("shopEmail").textContent = sessionStorage.getItem("email");
  try {
    const [s, u, o] = await Promise.all([api("stock"), api("upcoming"), api("orders")]);
    stock = s.stock; upcoming = u.upcoming; orders = o.orders;
  } catch (e) {
    if (e.message !== "auth") msg("Can’t reach the server. Is it running?", "error");
    return;
  }
  $("authView").hidden = true;
  $("appView").hidden = false;
  $("password").value = "";
  showView("stock");
}

function showView(name) {
  document.querySelectorAll(".nav button").forEach((b) => b.setAttribute("aria-selected", b.dataset.view === name));
  ["stock", "soon", "order"].forEach((v) => ($("view-" + v).hidden = v !== name));
  if (name === "stock") { renderSummary(); renderStock(true); }
  if (name === "soon") renderSoon();
  if (name === "order") { renderDeals(); renderOrders(); }
}
document.querySelectorAll(".nav button").forEach((b) => b.addEventListener("click", () => showView(b.dataset.view)));

function countUp(el, n) {
  if (reduce || n === 0) { el.textContent = n; return; }
  const start = performance.now();
  (function step(now) {
    const p = Math.min(1, (now - start) / 700);
    el.textContent = Math.round(n * p);
    if (p < 1) requestAnimationFrame(step);
  })(start);
}

function rowHTML(it, i) {
  const st = statusOf(it);
  const life = Math.max(0, Math.min(1, (parse(it.exp) - today()) / (parse(it.exp) - parse(it.mfg))));
  return `<li class="row ${st.cls}" style="--i:${i}">
    <div><strong>${it.name}</strong>
      <span class="meta">${it.form}, batch ${it.batch}, ${it.qty} units in stock</span>
      <span class="meta">Ordered ${fmt(it.ordered)}, made ${fmt(it.mfg)}</span></div>
    <div class="r-exp"><span class="date">Expires ${fmt(it.exp)}</span><b class="status">${st.text}</b></div>
    <div class="bar" aria-hidden="true"><i style="--w:${Math.round(life * 100)}%"></i></div>
  </li>`;
}

function renderSummary() {
  const c = { expired: 0, soon: 0, good: 0 };
  stock.forEach((it) => c[statusOf(it).cls]++);
  countUp($("cExpired"), c.expired);
  countUp($("cSoon"), c.soon);
  countUp($("cGood"), c.good);
}

function renderStock(animate) {
  const q = $("search").value.trim().toLowerCase(), f = $("filter").value;
  const list = stock.filter((it) => it.name.toLowerCase().includes(q) && (f === "all" || statusOf(it).cls === f));
  $("stockList").classList.toggle("in", animate);
  $("stockList").innerHTML = list.map(rowHTML).join("");
  $("stockEmpty").hidden = list.length > 0;
}
$("search").addEventListener("input", () => renderStock(false));
$("filter").addEventListener("change", () => renderStock(false));

function renderSoon() {
  const list = stock.filter((it) => daysLeft(it.exp) <= 90).sort((a, b) => a.exp.localeCompare(b.exp));
  $("soonIntro").textContent = list.length ? list.length + " medicines are expired or expire within 90 days. Sell or return these first." : "";
  $("soonList").classList.remove("in");
  void $("soonList").offsetWidth;
  $("soonList").classList.add("in");
  $("soonList").innerHTML = list.map(rowHTML).join("");
  $("soonEmpty").hidden = list.length > 0;
}

function renderDeals() {
  $("deals").classList.remove("in");
  void $("deals").offsetWidth;
  $("deals").classList.add("in");
  $("deals").innerHTML = upcoming.map((u, i) => `
    <article class="deal" style="--i:${i}">
      <h3>${u.name}</h3>
      <span class="meta">${u.form}, batch ${u.batch}</span>
      <dl>
        <div><dt>Will be made</dt><dd>${fmtM(u.make)}</dd></div>
        <div><dt>Expires</dt><dd>${fmt(u.exp)}</dd></div>
        <div><dt>Shelf life</dt><dd>${Math.round((parse(u.exp) - parse(u.make)) / DAY / 30.44)} months</dd></div>
        <div><dt>Price</dt><dd>Rs ${u.price} per pack</dd></div>
      </dl>
      <div class="buy">
        <input type="number" min="1" max="1000" value="10" id="q-${u.id}" aria-label="Packs of ${u.name}">
        <button type="button" class="primary" data-order="${u.id}">Confirm order</button>
      </div>
    </article>`).join("");
}

function renderOrders() {
  $("orderList").innerHTML = orders.map((o) => `
    <li class="row order-row good">
      <div><strong>${o.name}</strong><span class="meta">Batch ${o.batch}, ${o.qty} packs, Rs ${(o.qty * o.price).toLocaleString("en-US")}</span></div>
      <div class="r-exp"><span class="date">Placed ${fmt(o.placed)}</span><b class="status">Expires ${fmt(o.exp)}</b></div>
    </li>`).join("");
  $("orderEmpty").hidden = orders.length > 0;
}

let toastTimer;
function toast(text) {
  const t = $("toast");
  t.textContent = text;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
}

$("deals").addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-order]");
  if (!btn) return;
  const qty = parseInt($("q-" + btn.dataset.order).value, 10);
  if (!(qty >= 1 && qty <= 1000)) return toast("Enter 1 to 1000 packs.");
  btn.disabled = true;
  try {
    const r = await api("orders", "POST", { id: btn.dataset.order, qty });
    if (r.ok) { orders.unshift(r.order); renderOrders(); toast("Order confirmed: " + qty + " packs of " + r.order.name); }
    else toast(r.message);
  } catch {} finally { btn.disabled = false; }
});

/* Stay logged in on refresh (until the server restarts) */
if (token && sessionStorage.getItem("shop")) enterApp();
else setMode("signup");
