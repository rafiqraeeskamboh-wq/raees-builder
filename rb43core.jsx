/* Raees Builders App v2 - core: theme, translations, helpers, icons, shared UI */
/* classic script (Babel react preset) - all top level names are global */

var NL = String.fromCharCode(10);

/* ---------- PIN khufiya (hash) shakal mein: cloud par asal PIN kabhi nahi likha jata ----------
   purane saade PIN bhi chalte rahen ge (rbPinEq dono pehchanta hai); cloud tayyar hote hi rbMigratePins un ko hash bana deta hai */
function rbSha256Hex(msg) {
  function rr(n, x) { return (x >>> n) | (x << (32 - n)); }
  var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  var b = unescape(encodeURIComponent(String(msg))), bytes = [], i;
  for (i = 0; i < b.length; i++) bytes.push(b.charCodeAt(i) & 255);
  var bitLen = bytes.length * 8; bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0);
  for (i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bitLen >>> (i * 8)) & 255);
  var W = new Array(64);
  for (var o = 0; o < bytes.length; o += 64) {
    for (i = 0; i < 16; i++) W[i] = (bytes[o + i * 4] << 24) | (bytes[o + i * 4 + 1] << 16) | (bytes[o + i * 4 + 2] << 8) | bytes[o + i * 4 + 3];
    for (i = 16; i < 64; i++) { var s0 = rr(7, W[i - 15]) ^ rr(18, W[i - 15]) ^ (W[i - 15] >>> 3), s1 = rr(17, W[i - 2]) ^ rr(19, W[i - 2]) ^ (W[i - 2] >>> 10); W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0; }
    var a = H[0], c = H[1], d = H[2], e = H[3], f = H[4], g = H[5], h = H[6], k = H[7];
    for (i = 0; i < 64; i++) {
      var t1 = (k + (rr(6, f) ^ rr(11, f) ^ rr(25, f)) + ((f & g) ^ (~f & h)) + K[i] + W[i]) | 0;
      var t2 = ((rr(2, a) ^ rr(13, a) ^ rr(22, a)) + ((a & c) ^ (a & d) ^ (c & d))) | 0;
      k = h; h = g; g = f; f = (e + t1) | 0; e = d; d = c; c = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + c) | 0; H[2] = (H[2] + d) | 0; H[3] = (H[3] + e) | 0; H[4] = (H[4] + f) | 0; H[5] = (H[5] + g) | 0; H[6] = (H[6] + h) | 0; H[7] = (H[7] + k) | 0;
  }
  return H.map(function (x) { return ("00000000" + (x >>> 0).toString(16)).slice(-8); }).join("");
}
var RB_PIN_CACHE = {};
function rbPinHash(pin) {
  pin = String(pin == null ? "" : pin); if (!pin) return "";
  if (RB_PIN_CACHE[pin]) return RB_PIN_CACHE[pin];
  var h = "raees-builders-pin-v1:" + pin;
  for (var i = 0; i < 1500; i++) h = rbSha256Hex(h + ":" + pin);
  return (RB_PIN_CACHE[pin] = "h1:" + h);
}
function rbIsPinHash(v) { return typeof v === "string" && v.indexOf("h1:") === 0; }
function rbPinEq(pin, stored) { if (!pin || !stored) return false; pin = String(pin); stored = String(stored); return rbIsPinHash(stored) ? rbPinHash(pin) === stored : pin === stored; }
function rbPinStore(pin) { return pin ? rbPinHash(pin) : pin; }
/* purane saade PIN ko hash mein badalna - sirf jab cloud ka taaza data aa chuka ho (sync.js "rb-cloud-ready") */
function rbMigratePins() {
  try {
    var raw = localStorage.getItem("rb2:security"); if (!raw) return false;
    var sec = JSON.parse(raw); if (!sec || typeof sec !== "object") return false;
    var changed = false;
    ["adminPin", "userPin", "superPin"].forEach(function (k) { if (sec[k] && !rbIsPinHash(sec[k])) { sec[k] = rbPinHash(sec[k]); changed = true; } });
    if (Array.isArray(sec.people)) sec.people = sec.people.map(function (x) { if (x && x.pin && !rbIsPinHash(x.pin)) { changed = true; return Object.assign({}, x, { pin: rbPinHash(x.pin) }); } return x; });
    if (!changed) return false;
    localStorage.setItem("rb2:security", JSON.stringify(sec));
    return true;
  } catch (e) { return false; }
}
window.addEventListener("rb-cloud-ready", function () { if (rbMigratePins()) setTimeout(function () { location.reload(); }, 3000); });

/* ---------- har tareekh ka khana: pehle din, phir mahina, phir saal (DD/MM/YYYY) ----------
   phone / browser apni marzi se 11/14/2026 (mahina pehle) dikhata hai - is liye har <input type="date">
   ke upar apni likhawat dikhate hain, asal input neeche chhupa rehta hai (tap karne par calendar khulta hai) */
(function () {
  if (!window.React || React.__rbDatePatched) return;
  React.__rbDatePatched = true;
  var ce = React.createElement;
  var OUTER = { flex: 1, flexGrow: 1, flexShrink: 1, flexBasis: 1, width: 1, minWidth: 1, maxWidth: 1, margin: 1, marginTop: 1, marginBottom: 1, marginLeft: 1, marginRight: 1, alignSelf: 1 };
  function fmt(type, v) {
    var s = String(v || "");
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (type === "date" && m) return m[3] + "/" + m[2] + "/" + m[1];
    var n = s.match(/^(\d{4})-(\d{2})/); if (type === "month" && n) return n[2] + "/" + n[1];
    return "";
  }
  function RbDateInput(p) {
    var st = p.style || {}, outer = { position: "relative", display: st.display === "block" || st.width === "100%" ? "block" : "inline-block", boxSizing: "border-box" }, inner = {};
    Object.keys(st).forEach(function (k) { if (OUTER[k]) outer[k] = st[k]; else inner[k] = st[k]; });
    if (outer.width === undefined && outer.flex === undefined) outer.minWidth = outer.minWidth || 120;
    var txt = fmt(p.type, p.value);
    var show = Object.assign({ boxSizing: "border-box", width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, minHeight: 36, whiteSpace: "nowrap", overflow: "hidden" }, inner, { margin: 0 });
    var real = {};
    Object.keys(p).forEach(function (k) { if (k !== "style") real[k] = p[k]; });
    real.style = { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", opacity: 0, margin: 0, padding: 0, border: 0, boxSizing: "border-box", cursor: "pointer", colorScheme: inner.colorScheme || "light" };
    var oc = p.onClick;
    real.onClick = function (e) { try { if (e.currentTarget.showPicker) e.currentTarget.showPicker(); } catch (x) {} if (oc) oc(e); };
    real["data-rbdate"] = "1";
    return ce("span", { style: outer, className: "rb-date-wrap" },
      ce("span", { style: show, className: p.className },
        ce("span", { style: { opacity: txt ? 1 : 0.5 } }, txt || (p.type === "month" ? "MM/YYYY" : "DD/MM/YYYY")),
        ce("span", { style: { fontSize: "0.85em", opacity: 0.6 } }, "\u25BE")),
      ce("input", real));
  }
  React.createElement = function (type, props) {
    if (type === "input" && props && (props.type === "date" || props.type === "month") && !props["data-rbdate"]) {
      var args = Array.prototype.slice.call(arguments);
      args[0] = RbDateInput;
      return ce.apply(React, args);
    }
    return ce.apply(React, arguments);
  };
})();

var TC = {
  appBg: "#211E17",
  appBg2: "#2A2620",
  paper: "#F4EFDE",
  paperDark: "#E9E1C8",
  paperLine: "#D8CDA9",
  ink: "#221F18",
  inkSoft: "#5B5546",
  concrete: "#9C9585",
  stamp: "#A63A2E",
  stampDark: "#7E2A20",
  garden: "#5C7A3F",
  gardenDark: "#44592E",
  slab: "#3E5C68",
  slabDark: "#2C424C",
  amber: "#B8791E",
  success: "#3F7A52",
  cream: "#F9F6EC"
};

var GARDEN_LENGTHS = (function () {
  var arr = [];
  for (var v = 10; v <= 20; v += 0.5) arr.push(Number(v.toFixed(2)));
  return arr;
})();

/* "bacha" slab: andar ka number asal size ke aage "1" laga kar (3.5 -> 3.51) taake normal size se alag rahe; dikhaya asal size jata hai */
var SLAB_BACHA = [3.51, 4.081, 4.251, 4.581, 4.751, 5.01, 5.51, 6.01, 6.51];
var SLAB_SIZES = [3, 3.25, 3.5, 3.75, 4.08, 4.25, 4.58, 4.75, 5, 5.5, 6, 6.5].concat(SLAB_BACHA);
function rbIsDefaultBacha(category, variant) { return category === "slab" && SLAB_BACHA.some(function (x) { return String(x) === String(variant); }); }
function rbVariantNum(category, variant) { return rbIsDefaultBacha(category, variant) ? String(variant).slice(0, -1) : variant; }

function isoOf(d) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function rbToday() { return isoOf(new Date()); }
/* User ek bill sirf ek dafa, aur sirf usi din (bill ki tareekh = aaj) edit kar sakta hai. Admin hamesha. */
function rbUserEditOk(sale, role, permissions) {
  if (!sale || role !== "accountant" || sale.isOpening) return false;
  if (hasPerm(role, permissions, "editSale")) return false; /* poori ijazat alag hai */
  return String(sale.date || "") === rbToday() && !sale.userEdited;
}
function rbSaleSnap(s) {
  if (!s) return null;
  return { date: s.date, customerName: s.customerName, totalBill: Number(s.totalBill) || 0, discount: Number(s.discount) || 0, advance: Number(s.advance) || 0, dues: Number(s.dues) || 0,
    items: (s.items || []).map(function (it) { return { desc: it.desc || "", category: it.category, variant: it.variant, qty: it.qty, length: it.length || "", width: it.width || "", sqft: it.sqft || 0, rate: it.rate, amount: Number(it.amount) || 0 }; }) };
}
function rbGpSnap(gatePasses, saleId) {
  return (gatePasses || []).filter(function (g) { return g && g.saleId === saleId; }).sort(function (a, b) { return (Number(a.trip) || 1) - (Number(b.trip) || 1); })
    .map(function (g) { return { no: rbGpNo(g), date: g.date, items: (g.items || []).map(function (it) { return { desc: it.desc || "", variant: it.variant, qty: it.qty }; }) }; });
}
function rbUid() { return Math.random().toString(36).slice(2, 10); }
function rbDate(d) {
  var s = String(d || "");
  var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return s;
  return m[3] + "/" + m[2] + "/" + m[1];
}
function roleName(t, r) { return r === "accountant" ? t("accountant") : (r === "admin" ? t("admin") : "-"); }
/* bill par: "Admin Rafiq" / "User Sajid" - jis ne banaya us ka naam */
function rbMadeBy(t, r, name) { var n = String(name || "").trim(); var rn = roleName(t, r); return n ? (rn === "-" ? n : rn + " " + n) : rn; }
function rbMoney(n) {
  var v = Number(n) || 0;
  return v.toLocaleString("en-US", { maximumFractionDigits: 0 });
}
function rbWa(mobile, message) {
  var d = String(mobile || "").replace(/[^0-9]/g, "");
  if (d.length === 11 && d.charAt(0) === "0") d = "92" + d.slice(1);
  return "https://wa.me/" + d + "?text=" + encodeURIComponent(message);
}

var RB2_PRE = "rb2:";
/* do store: Himmat (purana data) aur Rangpur - har store ka data alag */
var RB_STORES = [["himmat", "Himmat"], ["rangpur", "Rangpur"]];
var RB_STORE = (function () { try { return localStorage.getItem("raees-store") === "rangpur" ? "rangpur" : "himmat"; } catch (e) { return "himmat"; } })();
var RB_STORE_SHARED = { prefs: 1, permissions: 1, security: 1, deviceLock: 1, "variant-labels": 1, "custom-variants": 1, "hidden-variants": 1, "cat-names": 1, materials: 1, suppliers: 1, purchases: 1, "supplier-payments": 1, "expense-heads": 1, "cash-transfers": 1 };
/* labour rate ab har store ka alag: Himmat purani setting rakhta hai (rb2:labour-config).
   Rangpur ki apni setting pehli dafa na ho to Himmat wale rate se shuru (banda khali - Rangpur ka banda khud chuna jaye ga) */
(function () {
  try {
    if (RB_STORE !== "rangpur") return;
    var rk = RB2_PRE + "rangpur:labour-config";
    if (localStorage.getItem(rk) !== null) return;
    var old = JSON.parse(localStorage.getItem(RB2_PRE + "labour-config") || "null");
    if (!old || typeof old !== "object") return;
    var n = {};
    Object.keys(old).forEach(function (k) { var c = old[k] || {}; n[k] = { labourerId: "", rate: Number(c.rate) || 0 }; });
    localStorage.setItem(rk, JSON.stringify(n));
  } catch (e) {}
})();
/* Laptop screen: is device par app poori chaudi screen par (sirf isi phone / laptop par yaad, cloud par nahi jata) */
var RB_WIDE = (function () { try { return localStorage.getItem("raees-wide") === "1"; } catch (e) { return false; } })();
var RB_W = RB_WIDE ? 1200 : 480;      /* app ki chaudai */
var RB_MW = RB_WIDE ? 760 : 480;      /* popup ki chaudai */
function rbSetWide(on) { try { localStorage.setItem("raees-wide", on ? "1" : "0"); } catch (e) {} location.reload(); }
function rbShowWideBtn() { try { return RB_WIDE || window.innerWidth >= 768; } catch (e) { return RB_WIDE; } }
function rbStoreName() { return RB_STORE === "rangpur" ? "Rangpur" : "Himmat"; }
function rbKey(key) { return (RB_STORE === "himmat" || RB_STORE_SHARED[key]) ? RB2_PRE + key : RB2_PRE + RB_STORE + ":" + key; }
/* English likhte waqt har lafz ka pehla harf bara (Ali khan -> Ali Khan). number/date/PIN/mobile par nahi.
   kisi khane mein na chahiye ho to us par data-nocap laga dein */
(function () {
  try {
    var iset = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    var tset = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
    function ok(el) {
      if (!el || !el.tagName || (el.closest && el.closest("[data-nocap]"))) return false;
      if (el.tagName === "TEXTAREA") return true;
      if (el.tagName !== "INPUT") return false;
      var ty = String(el.getAttribute("type") || "text").toLowerCase();
      return ty === "text" || ty === "search";
    }
    document.addEventListener("focusin", function (e) { if (ok(e.target)) e.target.setAttribute("autocapitalize", "words"); }, true);
    document.addEventListener("input", function (e) {
      var el = e.target; if (!ok(el)) return;
      var v = el.value, nv = v.replace(/(^|\s)([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
      if (nv === v) return;
      var pos = el.selectionStart;
      (el.tagName === "TEXTAREA" ? tset : iset).call(el, nv);
      try { el.setSelectionRange(pos, pos); } catch (x) {}
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }, true);
  } catch (e) {}
})();

/* Login 5 ghante tak yaad: app band / dobara khulne par PIN dobara nahi maangta.
   5 ghante tak koi kaam na ho to khud logout. (sirf isi phone par - cloud par nahi jata) */
var RB_SESS_LS = "rbsess:v1", RB_SESS_MS = 5 * 60 * 60 * 1000;
var rbSS = (function () {
  function load() {
    var d = null; try { d = JSON.parse(localStorage.getItem(RB_SESS_LS) || "null"); } catch (e) {}
    if (!d || typeof d !== "object" || !d.vals) d = { vals: {}, last: 0 };
    if (d.last && Date.now() - d.last > RB_SESS_MS) { d = { vals: {}, last: 0 }; try { localStorage.removeItem(RB_SESS_LS); } catch (e) {} }
    return d;
  }
  function save(d) { try { if (Object.keys(d.vals).length) localStorage.setItem(RB_SESS_LS, JSON.stringify(d)); else localStorage.removeItem(RB_SESS_LS); } catch (e) {} }
  var api = {
    getItem: function (k) { var d = load(); return Object.prototype.hasOwnProperty.call(d.vals, k) ? d.vals[k] : null; },
    setItem: function (k, v) { var d = load(); d.vals[k] = String(v); d.last = Date.now(); save(d); try { sessionStorage.setItem(k, String(v)); } catch (e) {} },
    removeItem: function (k) { var d = load(); delete d.vals[k]; save(d); try { sessionStorage.removeItem(k); } catch (e) {} },
    touch: function () { var d = load(); if (!Object.keys(d.vals).length) return; d.last = Date.now(); save(d); },
    expired: function () { var d = null; try { d = JSON.parse(localStorage.getItem(RB_SESS_LS) || "null"); } catch (e) {} return !!(d && d.last && Date.now() - d.last > RB_SESS_MS); }
  };
  /* pehle se login (purana tareeqa) ho to usay yaad rakh lo */
  try { var d0 = load(); if (!Object.keys(d0.vals).length) { ["rb2-session-role", "rb2-session-super", "rb2-session-name"].forEach(function (k) { var v = sessionStorage.getItem(k); if (v !== null) d0.vals[k] = v; }); if (Object.keys(d0.vals).length) { d0.last = Date.now(); save(d0); } } } catch (e) {}
  try {
    var lastT = 0;
    var act = function () { var n = Date.now(); if (n - lastT > 30000) { lastT = n; api.touch(); } };
    window.addEventListener("pointerdown", act, true);
    window.addEventListener("keydown", act, true);
    var chk = function () { if (api.expired()) { try { localStorage.removeItem(RB_SESS_LS); } catch (e) {} location.reload(); } };
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") chk(); });
    setInterval(chk, 60000);
  } catch (e) {}
  return api;
})();

/* Super Admin ka naam */
var RB_SUPER_NAME = "Rafiq Raees";
function rbSessionName() { try { var n = rbSS.getItem("rb2-session-name") || ""; if (!n && rbSS.getItem("rb2-session-super") === "1") n = RB_SUPER_NAME; return n; } catch (e) { return ""; } }
function rbIsSuper() { try { return rbSS.getItem("rb2-session-super") === "1"; } catch (e) { return false; } }
/* har Admin (aur Super Admin) Himmat aur Rangpur dono store khol sakta hai; User sirf apna store */
function rbCanSwitchStore(role) { return role === "admin"; }
/* fingerprint / face login - sirf isi phone par (cloud par nahi jata) */
var RB_BIO_KEY = "raees-bio";
function rbBioSupported() { try { return !!(window.PublicKeyCredential && navigator.credentials && window.isSecureContext); } catch (e) { return false; } }
function rbBioGet() { try { var r = localStorage.getItem(RB_BIO_KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
function rbBioClear() { try { localStorage.removeItem(RB_BIO_KEY); } catch (e) {} }
function rbB64(buf) { var s = ""; var b = new Uint8Array(buf); for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); }
function rbUnB64(str) { var s = atob(str); var b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
function rbRand(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return a; }
function rbBioRegister(role, isSuper) {
  var nm = role === "admin" ? (isSuper ? RB_SUPER_NAME : "Admin") : "User";
  return navigator.credentials.create({ publicKey: { challenge: rbRand(32), rp: { name: "Raees Builders" }, user: { id: rbRand(16), name: "raees-" + nm.toLowerCase().replace(" ", "-"), displayName: "Raees Builders " + nm },
    pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" }, timeout: 60000, attestation: "none" } })
    .then(function (cred) { var b = { id: rbB64(cred.rawId), role: role, super: !!isSuper, name: rbSessionName() }; localStorage.setItem(RB_BIO_KEY, JSON.stringify(b)); return b; });
}
/* Admin (aur Super Admin) PIN se login kare to isi phone par fingerprint khud on - Settings mein alag option nahi */
function rbAutoBioForAdmin() {
  try {
    if (!rbBioSupported()) return;
    var role = rbSS.getItem("rb2-session-role"); if (role !== "admin") return;
    var cur = rbBioGet(), nm = rbSessionName(), sup = rbIsSuper();
    if (cur && cur.role === "admin" && !!cur.super === sup && (cur.name || "") === (nm || "")) return; /* pehle se on */
    rbBioRegister("admin", sup).catch(function () {});
  } catch (e) {}
}
function rbBioVerify() {
  var b = rbBioGet(); if (!b) return Promise.reject(new Error("none"));
  return navigator.credentials.get({ publicKey: { challenge: rbRand(32), allowCredentials: [{ type: "public-key", id: rbUnB64(b.id) }], userVerification: "required", timeout: 60000 } }).then(function () { return b; });
}
function rbKeyFor(st, key) { return (st === "himmat" || RB_STORE_SHARED[key]) ? RB2_PRE + key : RB2_PRE + st + ":" + key; }
function rbSwitchStore(st) { try { localStorage.setItem("raees-store", st); } catch (e) {} location.reload(); }
/* per-login-session role marker (sessionStorage, not localStorage) - cleared when the
   browser tab / installed app is closed, so every fresh open re-asks for a PIN */
var RB_SESSION_ROLE_KEY = "rb2-session-role";
/* aik bill ke kai gate pass (trolley / chakkar): 2nd = #serial-2 */
/* gate pass number: agar pehla gate pass sirf bill ka extra garder / slab ho (bill bante hi khud bana) to woh "Extra" kehlata hai,
   aur chhat ka pehla asal gate pass bill number hi rehta hai (-2 nahi), agla -2, phir -3 */
var rbGpXOnly = {};
/* bill ya gate pass - sirf wahi kaghaz print karo (signature tak), poori chaurai mein, baqi page / khali safhe nahi */
function rbPrintNode(node) {
  if (!node) { window.print(); return; }
  var old = document.getElementById("rb-print-root"); if (old && old.parentNode) old.parentNode.removeChild(old);
  var box = document.createElement("div"); box.id = "rb-print-root";
  var c = node.cloneNode(true);
  Array.prototype.forEach.call(c.querySelectorAll(".no-print"), function (e) { if (e.parentNode) e.parentNode.removeChild(e); });
  c.style.maxWidth = "none"; c.style.width = "100%"; c.style.boxSizing = "border-box"; c.style.margin = "0"; c.style.borderRadius = "0"; c.style.boxShadow = "none";
  box.appendChild(c); document.body.appendChild(box); document.body.classList.add("rb-pr-on");
  var done = function () { document.body.classList.remove("rb-pr-on"); var bx = document.getElementById("rb-print-root"); if (bx && bx.parentNode) bx.parentNode.removeChild(bx); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  setTimeout(function () { window.print(); }, 60);
}
function rbGpNo(g, fallback) {
  var sr = String((g && g.serial) || fallback || ""), n = (g && Number(g.trip)) || 1;
  if (g && g.saleId && rbGpXOnly[g.saleId]) { if (n === 1) return sr + " Extra"; n -= 1; }
  return sr + (n > 1 ? "-" + n : "");
}
function rbGpsFor(gatePasses, saleId) { return (gatePasses || []).filter(function (g) { return g && g.saleId === saleId; }).sort(function (a, b) { return (Number(a.trip) || 1) - (Number(b.trip) || 1); }); }
function rbGpCombined(list) { if (!list || !list.length) return null; var items = []; var ver = true; list.forEach(function (g) { items = items.concat(g.items || []); if (!g.verified) ver = false; }); return Object.assign({}, list[0], { items: items, verified: ver, date: list[list.length - 1].date }); }
/* bill ka kitna garder / slab abhi gate pass se nahi gaya */
function rbGpPending(sale, list) { var bill = {}, sent = {}, vv = {}; (sale.items || []).forEach(function (it) { if (it.category !== "garden" && it.category !== "slab") return; var k = it.category + "|" + it.variant; if (!(k in vv)) vv[k] = it.variant; bill[k] = (bill[k] || 0) + (Number(it.qty) || 0); }); (list || []).forEach(function (g) { (g.items || []).forEach(function (it) { var k = it.category + "|" + it.variant; sent[k] = (sent[k] || 0) + (Number(it.qty) || 0); }); }); var out = []; Object.keys(bill).forEach(function (k) { var left = bill[k] - (sent[k] || 0); if (left > 0) { out.push({ id: rbUid(), category: k.split("|")[0], variant: vv[k], qty: left }); } }); return out; }
/* pemaish bill: room = sqft (qty x lambai x chorai), extra garder = fit (qty x ft), slab = nagg (qty) */
function rbRowCalc(row, mode) {
  var q = Number(row.qty) || 0, r = Number(row.rate) || 0;
  if (mode === "piece") return { kind: "piece", units: q, sqft: 0, amount: q * r };
  /* extra garder: fot hath se badla ho (jaise 10 ft diya, paise 9.5 ft ke) to wohi fot */
  if (row.category === "garden") { var ftO = row.ftOverride; var ft = (ftO !== undefined && ftO !== null && String(ftO).trim() !== "" && !isNaN(Number(ftO))) ? Number(ftO) : q * (Number(row.length) || Number(row.variant) || 0); return { kind: "ft", units: ft, sqft: 0, amount: ft * r }; }
  if (row.category === "slab") return { kind: "nagg", units: q, sqft: 0, amount: q * r };
  var sq = q * (Number(row.length) || 0) * (Number(row.width) || 0);
  return { kind: "sqft", units: sq, sqft: sq, amount: sq * r };
}
/* slab ki fotwari: aam slab lambai x 1.5, bacha lambai x 1 */
function rbSlabFt(c, v, q) { if (c !== "slab") return 0; var L = Number(rbVariantNum(c, v)) || 0; var W = (typeof rbIsBacha === "function" && rbIsBacha(c, v)) ? 1 : 1.5; return L * W * (Number(q) || 0); }
/* pemaish bill: bill ki fotwari (rooms) vs chhat par lagi slab ki fotwari (labour) - labour bill se ziada nahi honi chahiye */
function rbHasChhatFot(sale) { return !!sale && sale.chhatFot !== undefined && sale.chhatFot !== null && sale.chhatFot !== "" && !isNaN(Number(sale.chhatFot)); }
function rbFotCheck(sale, gpList, returnLog, siteWaste) {
  if (!sale || sale.isOpening || sale.type === "cash" || ((!gpList || !gpList.length) && !rbHasChhatFot(sale))) return null;
  gpList = gpList || [];
  var bill = 0, extras = 0, sent = 0, ret = 0, sw = 0;
  (sale.items || []).forEach(function (it) { var cc = rbRowCalc(it, "area"); if (cc.kind === "sqft") bill += cc.sqft; if (it.category === "slab") extras += rbSlabFt(it.category, it.variant, it.qty); });
  if (!(bill > 0)) return null;
  gpList.forEach(function (g) { (g.items || []).forEach(function (it) { sent += rbSlabFt(it.category, it.variant, it.qty); }); });
  (returnLog || []).forEach(function (r) { if (r.saleId !== sale.id) return; (r.items || []).forEach(function (it) { ret += rbSlabFt(it.category, it.variant, it.qty); }); });
  (siteWaste || []).forEach(function (w) { if (w.saleId === sale.id) sw += rbSlabFt(w.category, w.variant, w.qty); });
  var r2 = function (x) { return Math.round(x * 100) / 100; };
  var labour = rbHasChhatFot(sale) ? r2(Number(sale.chhatFot)) : r2(sent - extras - ret - sw); bill = r2(bill);
  return { bill: bill, labour: labour, diff: r2(bill - labour), ok: labour <= bill + 0.001 };
}
/* labour chhat fitting: chhat par lagi slab ki fotwari (bill wali nahi) + extra garder Rs 100 fi garder */
var RB_EXTRA_GARDER_LABOUR = 100;
function rbLabourFit(sale, gpList, returnLog, siteWaste, garderRate) {
  var gRate = (garderRate === undefined || garderRate === null || garderRate === "") ? RB_EXTRA_GARDER_LABOUR : (Number(garderRate) || 0);
  var extras = 0, sent = 0, ret = 0, sw = 0, garders = 0;
  (sale.items || []).forEach(function (it) { if (it.category === "slab") extras += rbSlabFt(it.category, it.variant, it.qty); if (it.category === "garden") garders += Number(it.qty) || 0; });
  (gpList || []).forEach(function (g) { (g.items || []).forEach(function (it) { sent += rbSlabFt(it.category, it.variant, it.qty); }); });
  (returnLog || []).forEach(function (r) { if (r.saleId !== sale.id) return; (r.items || []).forEach(function (it) { ret += rbSlabFt(it.category, it.variant, it.qty); }); });
  (siteWaste || []).forEach(function (w) { if (w.saleId === sale.id) sw += rbSlabFt(w.category, w.variant, w.qty); });
  var ft = Math.max(0, Math.round((sent - extras - ret - sw) * 100) / 100);
  /* User / Admin ne is chhat ki fotwari khud set ki ho to labour ki mazdoori usi par */
  if (rbHasChhatFot(sale)) ft = Math.round(Number(sale.chhatFot) * 100) / 100;
  return { ft: ft, garders: garders, gRate: gRate, extraAmt: garders * gRate };
}
/* pemaish bill: extra garder / slab bill bante hi gate pass mein - ye un ki gate pass lines */
function rbBillExtraGpItems(sale, t) {
  /* bill mein room / kitchen na hon (sirf slab / garder) to "Extra" nahi - apna naam */
  var rooms = (sale.items || []).some(function (it) { return it.category === "custom"; });
  return (sale.items || []).filter(function (it) { return (it.category === "garden" || it.category === "slab") && Number(it.qty) > 0; }).map(function (it) { return { id: rbUid(), category: it.category, variant: it.variant, qty: Number(it.qty) || 0, desc: (rooms ? "Extra " : "") + variantLabel(t, it.category, it.variant), extra: rooms }; });
}
/* pemaish bill mein room / kitchen ho aur un ka (chhat ka) gate pass abhi nahi bana */
function rbChhatGpPending(sale, gpList) {
  if (!sale || sale.isOpening || sale.type === "cash") return false;
  if (!(sale.items || []).some(function (it) { return it.category === "custom"; })) return false;
  return !(gpList || []).some(function (g) { return (g.items || []).some(function (it) { return !it.extra; }); });
}
/* gate pass: ek hi size extra + chhat dono mein ho to ek line - "Extra 2 + Chhat 10 = 12" */
function rbGpGroup(items) {
  var out = [], idx = {};
  (items || []).forEach(function (it) {
    if (it.category !== "garden" && it.category !== "slab") { out.push({ id: it.id, desc: it.desc, qtyText: String(it.qty), extra: false }); return; }
    var k = it.category + "|" + it.variant, isX = !!it.extra || /^extra/i.test(String(it.desc || ""));
    var g = idx[k];
    if (!g) { g = { id: it.id, base: String(it.desc || "").replace(/^extra\s+/i, ""), x: 0, c: 0, grp: 1 }; idx[k] = g; out.push(g); }
    if (isX) g.x += Number(it.qty) || 0; else g.c += Number(it.qty) || 0;
  });
  return out.map(function (g) {
    if (!g.grp) return g;
    var tot = g.x + g.c;
    if (g.x && g.c) return { id: g.id, desc: g.base, qtyText: "Extra " + g.x + " + Chhat " + g.c + " = " + tot, extra: true };
    if (g.x) return { id: g.id, desc: "Extra " + g.base, qtyText: String(g.x), extra: true };
    return { id: g.id, desc: g.base, qtyText: String(g.c), extra: false };
  });
}
/* pemaish bill: chhat (rooms), extra garder aur extra slab ke alag alag total */
function rbAreaSubtotals(items) {
  var s = { room: 0, garder: 0, garderFt: 0, slab: 0, slabNagg: 0, hasX: false };
  (items || []).forEach(function (it) {
    var c = rbRowCalc(it, "area");
    if (it.category === "garden") { s.garder += c.amount; s.garderFt += c.units; s.hasX = true; }
    else if (it.category === "slab") { s.slab += c.amount; s.slabNagg += c.units; s.hasX = true; }
    else s.room += c.amount;
  });
  s.garderFt = Math.round(s.garderFt * 100) / 100;
  return s;
}
function RbAreaSubtotals(p) {
  var s = rbAreaSubtotals(p.items);
  if (!s.hasX) return null;
  return (
    <div style={{ borderBottom: "1px dashed " + TC.paperLine, marginBottom: 6, paddingBottom: 4 }}>
      <TotalRow label="Chhat (pemaish) total" value={rbMoney(s.room)} />
      {s.garder || s.garderFt ? <TotalRow label={"Extra Garder total (" + s.garderFt + " fot)"} value={rbMoney(s.garder)} /> : null}
      {s.slab || s.slabNagg ? <TotalRow label={"Extra Slab total (" + s.slabNagg + " nagg)"} value={rbMoney(s.slab)} /> : null}
    </div>
  );
}
function rbExtraDesc(it) { var d = String((it && it.desc) || ""); if (it && (it.category === "garden" || it.category === "slab") && !/^extra/i.test(d)) return "Extra " + d; return d; }
function rbGet(key, def) {
  try {
    var r = localStorage.getItem(rbKey(key));
    return r === null ? def : JSON.parse(r);
  } catch (e) { return def; }
}
function rbSet(key, val) {
  if (window.rbClearing) return false; /* data saaf ho raha hai - purani halat dobara na likhi jaye */
  try { localStorage.setItem(rbKey(key), JSON.stringify(val)); return true; }
  catch (e) { return false; }
}

function variantCustomLabel(category, variant) {
  var labels = rbGet("variant-labels", {});
  var catLabels = labels[category] || {};
  return catLabels[variant] || (rbIsDefaultBacha(category, variant) ? "Bacha" : "");
}

var ACTION_LABELS = {
  sale_created: "actionSaleCreated",
  sale_edited: "actionSaleEdited",
  stock_added: "actionStockAdded",
  payment_collected: "actionPaymentCollected",
  gatepass_created: "actionGatePassCreated",
  wastage_logged: "actionWastageLogged",
  size_added: "actionSizeAdded",
  stock_converted: "actionStockConverted"
};
var TRANSLATIONS = {
  en: {
    purchasedFrom: "Kis se liya? (factory)", ownFactory: "Apni factory (khud banaya)", ratePerPiece: "Rate (fi piece)", purchaseTotal: "Kul raqam (Rs)", purchaseNote: "Ye maal is supplier ke ledger mein jama ho jayega — cement nahi poochi jayegi.", newSupplierName: "Nayi factory ka naam", stockBought: "Kharida",
    cementPromptTitle: "Cement darj karein", cementPendingBanner: "In stock entries par cement darj nahi hui", cementAskLine: "Ab tak jo stock add hua, us par kitni cement (bag) lagi?", laterBtn: "Baad mein", cementReminderToast: "Yaad dahani: stock ki cement darj karein", cementBlocked: "Reminder ignore ho chuka — cement darj kiye baghair aage kaam nahi ho sakta.", saveCementBtn: "Cement save karein", cementSaved: "Cement darj ho gayi", cementForCat: "Cement (bag)", cementSkipZero: "Agar cement nahi lagi to 0 likhein",
    appName: "Raees Builders", tagline: "جو نام ہے اعتماد کا",
    navSale: "New Sale", navStock: "Stock", navDues: "Baqaya", navSettings: "Settings", navSupplier: "Supplier",
    navBills: "Bills", billsSummary: "Bills record", billsCount: "Bills",
    billsTotal: "Total amount", billsReceived: "Received", billsDue: "Balance (Baqi)", noBills: "No bills yet.",
    saleType: "Sale Type", cashSale: "Cash Sale", customizedSale: "Pemaishe Sale",
    customerName: "Customer name", date: "Date", addItem: "Add item",
    chooseCategory: "Choose category", garden: "Garder", slab: "Slab",
    discount: "Discount", preparedBy: "Prepared by", returnLabel: "Return", gpReturn: "Wapsi (garder / slab)", unitFt: "Fit", unitNagg: "Nagg", ratePerFt: "Rate / fit", ratePerNagg: "Rate / nagg", gpMore: "Aur gate pass (agla chakkar)", gpPendingLbl: "Abhi jana baqi", gpTripLbl: "Gate pass", siteWaste: "Wastage (site par)", siteWasteTitle: "Site par wastage", siteWasteHint: "Gate pass ka jo garder / slab customer ki site par toot gaya / zaya hua wo likhein. Stock aur bill par asar nahi hoga — sirf record aur summary.", siteWasteNone: "Is gate pass mein wastage ke liye garder / slab baqi nahi", siteWasteSave: "Wastage darj karein", siteWasteSaved: "Site wastage darj ho gaya", siteWasteDone: "Site wastage", yardWaste: "Idhar (yard / stock) wastage", siteWasteSum: "Udhar (site / gate pass) wastage", siteWasteOld: "Pehle darj wastage", confirmDelSiteWaste: "Ye wastage entry hata dein?", gpReturnTitle: "Gate pass wapsi", gpReturnHint: "Jitna garder / slab wapas aaya wo likhein — stock mein wapas jama ho jayega.", gpReturnNone: "Is gate pass mein wapsi ke liye garder / slab baqi nahi", gpReturnDone: "Wapas aaya", returnItems: "Return items",
    returnQty: "Return qty", returnReason: "Reason (optional)", returnSaved: "Return saved", returnTotal: "Return total",
    inStock: "in stock", qty: "Qty", length: "Length", width: "Width",
    sqft: "Sqft", rate: "Rate", amount: "Amount", description: "Description",
    noItemsYet: "No items added yet", tapAddItem: "Tap Add item to start the bill",
    roofLabour: "Roof labour", labourRate: "Labour rate", labourAmount: "Labour amount",
    labourNote: "Labour is paid by the factory on customized orders — not charged to customer.",
    priceNote: "Type the price for each item when you sell it — there is no fixed rate list.",
    paidInFull: "Paid in full (cash)", totalBill: "Total bill", advance: "Wasooli / Advance",
    dues: "Baqaya", saveSale: "Save sale", gatePassNo: "Gate Pass No.", billNo: "Bill Number",
    signature: "Signature", print: "Print", newBill: "New bill",
    stock: "Stock", addStock: "Add stock", currentStock: "Current stock",
    setRate: "Rate / sqft", duesList: "Baqaya", allSales: "All sales",
    duesOnly: "Sirf baqaya", searchCustomer: "Search customer...",
    markPaid: "Mark as paid", settings: "Settings", language: "Language",
    role: "Role", admin: "Admin", accountant: "User", permissions: "Permissions", permissionsHint: "Choose which features the User role can access.", userCanStock: "Stock tab", userCanStockAdd: "Stock add karna", userCanSupplier: "Supplier hisab", userCanReports: "Day book / Nafa nuqsan", userCanWastage: "Wastage tab", userCanEditSale: "Edit sales & returns", userCanGatePass: "Create / edit gate pass", userCanBillsSummary: "See Bills totals (Total / Received / Baqi)",
    clearData: "Clear all data",
    clearDataConfirm: "This deletes all stock, sales and payment records saved on this device. Are you sure?",
    noDues: "Koi baqaya nahi — sab clear.", paid: "Paid", due: "Baqaya",
    save: "Save", cancel: "Cancel", remove: "Remove", total: "Total",
    close: "Close", done: "Done", addRow: "Add row", customItem: "Custom item",
    sr: "Sr", items: "Items", saleSaved: "Sale saved", back: "Back",
    stockUpdated: "Stock updated", enterQty: "Enter quantity",
    noStockYet: "No stock recorded yet. Tap + to add some.",
    accountantNoStock: "Stock levels are visible to Admin only.",
    dataShared: "Stock, sales and payments are saved on this device.",
    variant: "Size", pieces: "pcs", searchNoResults: "No matching sales.",
    of: "of", added: "Added", sold: "Sold", remaining: "Remaining",
    collectPayment: "Wasooli payment", rcTotalBaqaya: "Total baqaya", rcWasooli: "Wasooli", rcDiscount: "Discount", rcBaqaya: "Baqaya raqam", amountReceived: "Amount received",
    balanceRemaining: "Balance remaining", fullyPaid: "Fully paid",
    paymentReceiptTitle: "Payment receipt", quantity: "Quantity",
    forVariant: "For", recordPayment: "Record payment", noDuesOnThis: "This bill is fully paid.",
    makeGatePass: "Make gate pass", selectItemsToTake: "Select items being taken now",
    gatePassTitle: "Gate Pass", paymentHistory: "Payment History", stockHistory: "Stock History", confirmDeleteStockEntry: "Delete this stock entry?", edit: "Edit", editingBill: "Editing bill",
    cancelEdit: "Cancel edit", viewGatePass: "View gate pass",
    navGatePass: "Gate Pass", noGatePasses: "No gate passes yet.",
    materials: "Raw Material", materialLabel: "Raw Material", addMaterial: "Naya raw material", unitLabel: "Unit", buyMaterial: "Maal kharid", whatsappImage: "WhatsApp par bill bhejein", shareBusy: "Bill ki tasveer ban rahi hai...", shareFail: "Tasveer nahi ban saki - internet check karein", navBook: "Hisab", dayBook: "Day book", profitLoss: "Nafa / Nuqsan", expenses: "Kharche", addExpense: "Kharcha likhein", expenseDetail: "Tafseel (mazdoori waghera)", income: "Aamdani", expenseTotal: "Kul kharcha", netProfit: "Nafa", netLoss: "Nuqsan", saleAmount: "Sale", receivedAmount: "Wasooli", stockMade: "Stock bana", wastageOut: "Zaya", supplier: "Supplier", suppliers: "Suppliers", addSupplier: "Naya supplier", supplierName: "Supplier ka naam", noSuppliers: "Abhi koi supplier nahi", cement: "Cement", cementBags: "Cement (bag)", bagsAdded: "Aayi", bagsUsed: "Kharch", bagsLeft: "Baqi", buyCement: "Cement kharid", payToSupplier: "Adaigi", purchases: "Kharid", supplierBaqi: "Baqi raqam", cementLowNote: "Cement stock kam ho raha hai", billUpdated: "Bill updated", updateBill: "Update bill", gpMoreThanBill: "Gate pass bill se ziada", gpVsBill: "bill", gpVsGate: "gate pass", verifyGp: "Admin verify", gpVerifiedTag: "Admin verified", zeroBillTag: "Bill Rs 0 — rate nahi dala", byCustomer: "Customer-wise", goodsTaken: "Maal liya gaya", paymentsList: "Adaigi", nextBillNo: "Agla bill number", setBtn: "Set", dupBillNo: "Ye bill number pehle se maujood hai", rateRequired: "Har item ka rate daalein — Rs 0 ka bill save nahi ho sakta.", openingBalance: "Purana baqi", openingAdd: "Purana baqi darj karein", openingTag: "Purana baqi", openingCustDue: "Us ne dena hai (baqi)", openingCustAdv: "Us ka advance jama hai", openingSuppDue: "Hum ne dena hai (baqi)", openingSuppAdv: "Hum ne advance diya hua hai", openingNone: "Abhi koi purana baqi darj nahi", openingSaved: "Purana baqi mehfooz ho gaya", openingHintCust: "App se pehle ka purana hisab. Ye Baqaya aur customer ke khate mein aa jayega, magar sale/nafa mein shumar nahi hoga.", openingHintSupp: "App se pehle ka purana hisab. Supplier ki baqi raqam mein shamil ho jayega.", openingAmount: "Raqam (Rs)", openingDelete: "Hata dein", openingCustomer: "Customer ka naam", navLabour: "Labour", labour: "Labour", labourers: "Labour", addLabourer: "Naya banda", labourerName: "Banday ka naam", noLabourers: "Abhi koi banda nahi", labourWork: "Kaam", addLabourWork: "Kaam likhein", labourAdvance: "Advance / Adaigi", labourBaqi: "Baqi (dena hai)", labourKind: "Kism", labourWorkTotal: "Kul kaam", labourPaidTotal: "Diya gaya", lkGarder: "Garder bharai", lkSlab: "Slab bharai", lkRing: "Ring bandai", lkFitting: "Chhat fitting", unitDay: "Din", unitNagg: "Nagg", unitSqft: "Sq ft", labourNote: "Tafseel (marzi se)", userCanLabour: "Labour folder", noLabourEntries: "Abhi koi entry nahi",
    tapToAddQty: "Tap an item, then enter how many", add: "Add", selected: "Selected",
    mobileNumber: "Mobile number", whatsapp: "Share on WhatsApp",
    stockSummary: "Stock summary", paymentsSummary: "Payments received", today: "Today",
    last7Days: "7 days", last30Days: "30 days", allTime: "All time", customRange: "Custom",
    totalReceived: "Total received", noEntriesRange: "Nothing in this range.",
    addNewSize: "Add new size", enterNewSize: "New size", sizeLabelOptional: "Label (optional)", sizeLabelPlaceholder: "e.g. Grey", invalidSize: "Enter a valid size",
    duplicateSize: "This size already exists", sizeAdded: "Size added",
    navWastage: "Wastage", logWastage: "Log wastage", wastageSummary: "Wastage summary",
    wasted: "Wasted", reason: "Reason (optional)", gatePassSummary: "Gate pass summary",
    activityLog: "Activity log", noActivityYet: "No activity yet.",
    actionSaleCreated: "Sale created", actionSaleEdited: "Bill edited",
    actionStockAdded: "Stock added", actionPaymentCollected: "Payment collected",
    actionGatePassCreated: "Gate pass created", actionWastageLogged: "Wastage logged",
    actionSizeAdded: "New size added", updateGatePass: "Update gate pass",
    convertStock: "Convert size", convertTo: "Convert to",
    convertHint: "Move stock from one size into another (e.g. cut a 10.5 ft piece down to 10 ft).",
    actionStockConverted: "Stock converted"
  },
  ur: {
    purchasedFrom: "کس سے لیا؟ (فیکٹری)", ownFactory: "اپنی فیکٹری (خود بنایا)", ratePerPiece: "ریٹ (فی پیس)", purchaseTotal: "کل رقم (روپے)", purchaseNote: "یہ مال اس سپلائر کے کھاتے میں جمع ہو جائے گا — سیمنٹ نہیں پوچھی جائے گی۔", newSupplierName: "نئی فیکٹری کا نام", stockBought: "خریدا",
    cementPromptTitle: "سیمنٹ درج کریں", cementPendingBanner: "ان اسٹاک انٹریوں پر سیمنٹ درج نہیں ہوئی", cementAskLine: "اب تک جو اسٹاک شامل ہوا، اس پر کتنی سیمنٹ (بوری) لگی؟", laterBtn: "بعد میں", cementReminderToast: "یاد دہانی: اسٹاک کی سیمنٹ درج کریں", cementBlocked: "یاد دہانی نظرانداز ہو چکی — سیمنٹ درج کیے بغیر آگے کام نہیں ہو سکتا۔", saveCementBtn: "سیمنٹ محفوظ کریں", cementSaved: "سیمنٹ درج ہو گئی", cementForCat: "سیمنٹ (بوری)", cementSkipZero: "اگر سیمنٹ نہیں لگی تو 0 لکھیں",
    appName: "رئیس بلڈرز", tagline: "جو نام ہے اعتماد کا",
    navSale: "نئی سیل", navStock: "اسٹاک", navDues: "بقایا", navSettings: "ترتیبات", navSupplier: "سپلائر",
    navBills: "بل", billsSummary: "بلوں کا ریکارڈ", billsCount: "بل",
    billsTotal: "کل رقم", billsReceived: "وصول شدہ", billsDue: "باقی رقم", noBills: "ابھی تک کوئی بل نہیں۔",
    saleType: "سیل کی قسم", cashSale: "نقد سیل", customizedSale: "پیمائشی سیل",
    customerName: "گاہک کا نام", date: "Date", addItem: "آئٹم شامل کریں",
    chooseCategory: "کیٹگری منتخب کریں", garden: "گارڈر", slab: "سلیب",
    discount: "رعایت", preparedBy: "تیار کنندہ", returnLabel: "واپسی", gpReturn: "واپسی (گارڈر / سل)", unitFt: "فٹ", unitNagg: "نگ", ratePerFt: "ریٹ / فٹ", ratePerNagg: "ریٹ / نگ", gpMore: "اور گیٹ پاس (اگلا چکر)", gpPendingLbl: "ابھی جانا باقی", gpTripLbl: "گیٹ پاس", siteWaste: "ویسٹیج (سائٹ پر)", siteWasteTitle: "سائٹ پر ویسٹیج", siteWasteHint: "گیٹ پاس کا جو گارڈر / سل کسٹمر کی سائٹ پر ٹوٹ گیا / ضائع ہوا وہ لکھیں۔ اسٹاک اور بل پر اثر نہیں ہوگا — صرف ریکارڈ اور خلاصہ۔", siteWasteNone: "اس گیٹ پاس میں ویسٹیج کے لیے گارڈر / سل باقی نہیں", siteWasteSave: "ویسٹیج درج کریں", siteWasteSaved: "سائٹ ویسٹیج درج ہو گیا", siteWasteDone: "سائٹ ویسٹیج", yardWaste: "اِدھر (یارڈ / اسٹاک) ویسٹیج", siteWasteSum: "اُدھر (سائٹ / گیٹ پاس) ویسٹیج", siteWasteOld: "پہلے درج ویسٹیج", confirmDelSiteWaste: "یہ ویسٹیج اندراج ہٹا دیں؟", gpReturnTitle: "گیٹ پاس واپسی", gpReturnHint: "جتنا گارڈر / سل واپس آیا وہ لکھیں — اسٹاک میں واپس جمع ہو جائے گا۔", gpReturnNone: "اس گیٹ پاس میں واپسی کے لیے گارڈر / سل باقی نہیں", gpReturnDone: "واپس آیا", returnItems: "مال واپسی",
    returnQty: "واپسی تعداد", returnReason: "وجہ (اختیاری)", returnSaved: "واپسی محفوظ ہو گئی", returnTotal: "کل واپسی",
    inStock: "اسٹاک میں", qty: "تعداد", length: "لمبائی", width: "چوڑائی",
    sqft: "مربع فٹ", rate: "ریٹ", amount: "رقم", description: "تفصیل",
    noItemsYet: "ابھی کوئی آئٹم شامل نہیں", tapAddItem: "بل شروع کرنے کے لیے آئٹم شامل کریں",
    roofLabour: "چھت مزدوری", labourRate: "مزدوری ریٹ", labourAmount: "مزدوری رقم",
    labourNote: "فرمائش آرڈر پر مزدوری فیکٹری ادا کرتی ہے — گاہک سے وصول نہیں کی جاتی۔",
    priceNote: "ہر آئٹم فروخت کرتے وقت اس کی قیمت خود لکھیں — کوئی مقررہ ریٹ لسٹ نہیں۔",
    paidInFull: "مکمل ادائیگی (نقد)", totalBill: "کل بل", advance: "وصولی / ایڈوانس",
    dues: "بقایا", saveSale: "سیل محفوظ کریں", gatePassNo: "گیٹ پاس نمبر", billNo: "بل نمبر",
    signature: "دستخط", print: "پرنٹ", newBill: "نئی رسید",
    stock: "اسٹاک", addStock: "اسٹاک شامل کریں", currentStock: "موجودہ اسٹاک",
    setRate: "ریٹ / مربع فٹ", duesList: "بقایا جات", allSales: "تمام سیلز",
    duesOnly: "صرف بقایا", searchCustomer: "گاہک تلاش کریں...",
    markPaid: "ادا شدہ نشان زد کریں", settings: "ترتیبات", language: "زبان",
    role: "کردار", admin: "ایڈمن", accountant: "صارف", permissions: "اختیارات", permissionsHint: "منتخب کریں کہ صارف کس فیچر تک رسائی رکھے۔", userCanStock: "اسٹاک ٹیب", userCanStockAdd: "اسٹاک شامل کرنا", userCanSupplier: "سپلائر حساب", userCanReports: "ڈے بک / نفع نقصان", userCanWastage: "ضائع شدہ مال ٹیب", userCanEditSale: "سیل و واپسی میں تبدیلی", userCanGatePass: "گیٹ پاس بنانا / تبدیل کرنا", userCanBillsSummary: "بلوں کے کل اعداد دیکھیں (کل / وصول شدہ / باقی)",
    clearData: "تمام ڈیٹا صاف کریں",
    clearDataConfirm: "اس سے اس ڈیوائس کا تمام اسٹاک، سیلز اور ادائیگی کا ریکارڈ ختم ہو جائے گا۔ کیا آپ مطمئن ہیں؟",
    noDues: "کوئی بقایا نہیں — سب کلیئر۔", paid: "ادا شدہ", due: "بقایا دار",
    save: "محفوظ کریں", cancel: "منسوخ", remove: "ہٹائیں", total: "ٹوٹل",
    close: "بند کریں", done: "ہو گیا", addRow: "رو شامل کریں", customItem: "خصوصی آئٹم",
    sr: "نمبر شمار", items: "آئٹمز", saleSaved: "سیل محفوظ ہو گئی", back: "واپس",
    stockUpdated: "اسٹاک اپ ڈیٹ ہو گیا", enterQty: "تعداد درج کریں",
    noStockYet: "ابھی تک کوئی اسٹاک درج نہیں۔ شامل کرنے کے لیے + دبائیں۔",
    accountantNoStock: "اسٹاک کی تفصیل صرف ایڈمن کو نظر آتی ہے۔",
    dataShared: "اسٹاک، سیلز اور ادائیگیاں اسی ڈیوائس میں محفوظ ہوتی ہیں۔",
    variant: "سائز", pieces: "عدد", searchNoResults: "کوئی سیل نہیں ملی۔",
    of: "میں سے", added: "شامل ہوئی", sold: "فروخت ہوئی", remaining: "باقی",
    collectPayment: "وصولی پیمنٹ", rcTotalBaqaya: "کل بقایا", rcWasooli: "وصولی", rcDiscount: "رعایت", rcBaqaya: "بقایا رقم", amountReceived: "موصولہ رقم",
    balanceRemaining: "باقی بیلنس", fullyPaid: "مکمل ادا",
    paymentReceiptTitle: "ادائیگی کی رسید", quantity: "مقدار",
    forVariant: "برائے", recordPayment: "ادائیگی درج کریں", noDuesOnThis: "یہ بل مکمل ادا ہو چکا ہے۔",
    makeGatePass: "گیٹ پاس بنائیں", selectItemsToTake: "ابھی لے جانے والا مال منتخب کریں",
    gatePassTitle: "گیٹ پاس", paymentHistory: "ادائیگیوں کی تفصیل", stockHistory: "اسٹاک کی تاریخ", confirmDeleteStockEntry: "کیا یہ اسٹاک اندراج حذف کریں؟", edit: "ترمیم", editingBill: "بل میں ترمیم",
    cancelEdit: "ترمیم منسوخ کریں", viewGatePass: "گیٹ پاس دیکھیں",
    navGatePass: "گیٹ پاس", noGatePasses: "ابھی تک کوئی گیٹ پاس نہیں۔",
    materials: "را میٹیریل", materialLabel: "را میٹیریل", addMaterial: "نیا را میٹیریل", unitLabel: "یونٹ", buyMaterial: "مال خرید", whatsappImage: "واٹس ایپ پر بل بھیجیں", shareBusy: "بل کی تصویر بن رہی ہے...", shareFail: "تصویر نہیں بن سکی - انٹرنیٹ چیک کریں", navBook: "حساب", dayBook: "ڈے بک", profitLoss: "نفع / نقصان", expenses: "خرچے", addExpense: "خرچہ لکھیں", expenseDetail: "تفصیل (مزدوری وغیرہ)", income: "آمدنی", expenseTotal: "کل خرچہ", netProfit: "نفع", netLoss: "نقصان", saleAmount: "سیل", receivedAmount: "وصولی", stockMade: "اسٹاک بنا", wastageOut: "ضائع", supplier: "سپلائر", suppliers: "سپلائرز", addSupplier: "نیا سپلائر", supplierName: "سپلائر کا نام", noSuppliers: "ابھی کوئی سپلائر نہیں", cement: "سیمنٹ", cementBags: "سیمنٹ (بوری)", bagsAdded: "آئی", bagsUsed: "خرچ", bagsLeft: "باقی", buyCement: "سیمنٹ خرید", payToSupplier: "ادائیگی", purchases: "خرید", supplierBaqi: "باقی رقم", cementLowNote: "سیمنٹ اسٹاک کم ہو رہا ہے", billUpdated: "بل اپ ڈیٹ ہو گیا", updateBill: "بل اپ ڈیٹ کریں", gpMoreThanBill: "گیٹ پاس بل سے زیادہ", gpVsBill: "بل", gpVsGate: "گیٹ پاس", verifyGp: "ایڈمن تصدیق", gpVerifiedTag: "ایڈمن نے تصدیق کر دی", zeroBillTag: "بل صفر روپے — ریٹ درج نہیں", byCustomer: "گاہک کے حساب سے", goodsTaken: "لیا گیا مال", paymentsList: "ادائیگی", nextBillNo: "اگلا بل نمبر", setBtn: "سیٹ", dupBillNo: "یہ بل نمبر پہلے سے موجود ہے", rateRequired: "ہر آئٹم کا ریٹ درج کریں — صفر روپے کا بل محفوظ نہیں ہو سکتا۔", openingBalance: "پرانا باقی", openingAdd: "پرانا باقی درج کریں", openingTag: "پرانا باقی", openingCustDue: "اس نے دینا ہے (باقی)", openingCustAdv: "اس کا ایڈوانس جمع ہے", openingSuppDue: "ہم نے دینا ہے (باقی)", openingSuppAdv: "ہم نے ایڈوانس دیا ہوا ہے", openingNone: "ابھی کوئی پرانا باقی درج نہیں", openingSaved: "پرانا باقی محفوظ ہو گیا", openingHintCust: "ایپ سے پہلے کا پرانا حساب۔ یہ ڈیوز اور گاہک کے کھاتے میں آ جائے گا، مگر سیل/نفع میں شمار نہیں ہو گا۔", openingHintSupp: "ایپ سے پہلے کا پرانا حساب۔ سپلائر کی باقی رقم میں شامل ہو جائے گا۔", openingAmount: "رقم (Rs)", openingDelete: "ہٹا دیں", openingCustomer: "گاہک کا نام", navLabour: "لیبر", labour: "لیبر", labourers: "لیبر", addLabourer: "نیا بندہ", labourerName: "بندے کا نام", noLabourers: "ابھی کوئی بندہ نہیں", labourWork: "کام", addLabourWork: "کام درج کریں", labourAdvance: "ایڈوانس / ادائیگی", labourBaqi: "باقی (دینا ہے)", labourKind: "قسم", labourWorkTotal: "کل کام", labourPaidTotal: "دیا گیا", lkGarder: "گارڈر بھرائی", lkSlab: "سلیب بھرائی", lkRing: "رنگ بندائی", lkFitting: "چھت فٹنگ", unitDay: "دن", unitNagg: "نگ", unitSqft: "مربع فٹ", labourNote: "تفصیل (مرضی سے)", userCanLabour: "لیبر فولڈر", noLabourEntries: "ابھی کوئی اندراج نہیں",
    tapToAddQty: "کوئی آئٹم دبائیں، پھر تعداد درج کریں", add: "شامل کریں", selected: "منتخب شدہ",
    mobileNumber: "موبائل نمبر", whatsapp: "واٹس ایپ پر بھیجیں",
    stockSummary: "اسٹاک کا خلاصہ", paymentsSummary: "ادائیگیوں کا خلاصہ", today: "آج",
    last7Days: "7 دن", last30Days: "30 دن", allTime: "تمام وقت", customRange: "مخصوص",
    totalReceived: "کل موصول شدہ", noEntriesRange: "اس مدت میں کچھ نہیں۔",
    addNewSize: "نیا سائز شامل کریں", enterNewSize: "نیا سائز", sizeLabelOptional: "لیبل (اختیاری)", sizeLabelPlaceholder: "مثلاً Grey", invalidSize: "درست سائز درج کریں",
    duplicateSize: "یہ سائز پہلے سے موجود ہے", sizeAdded: "سائز شامل ہو گیا",
    navWastage: "خراب مال", logWastage: "خراب مال درج کریں", wastageSummary: "خراب مال کا خلاصہ",
    wasted: "خراب", reason: "وجہ (اختیاری)", gatePassSummary: "گیٹ پاس کا خلاصہ",
    activityLog: "سرگرمی کا ریکارڈ", noActivityYet: "ابھی تک کوئی سرگرمی نہیں۔",
    actionSaleCreated: "سیل بنائی گئی", actionSaleEdited: "بل میں ترمیم ہوئی",
    actionStockAdded: "اسٹاک شامل ہوا", actionPaymentCollected: "ادائیگی وصول ہوئی",
    actionGatePassCreated: "گیٹ پاس بنا", actionWastageLogged: "خراب مال درج ہوا",
    actionSizeAdded: "نیا سائز شامل ہوا", updateGatePass: "گیٹ پاس اپ ڈیٹ کریں",
    convertStock: "سائز تبدیل کریں", convertTo: "کس سائز میں تبدیل کریں",
    convertHint: "ایک سائز کا اسٹاک دوسرے سائز میں منتقل کریں، جیسے 10.5 فٹ کو کاٹ کر 10 فٹ بنانا۔",
    actionStockConverted: "اسٹاک سائز تبدیل ہوا"
  }
};

/* ---- v43: labour auto-posting / verify / summary ke naye lafz ---- */
(function () {
  var EN = {
    lkCustom: "Doosra kaam", unitAdad: "Adad",
    labourKindsLabel: "Kaam", labourPickKinds: "Ye banda kya kaam karta hai?",
    labourAutoTag: "Khud-ba-khud", labourFromStock: "Stock se", labourFromSale: "Bill se",
    labourSettings: "Labour: banda aur rate",
    labourSettingsHint: "Har kism ka banda aur rate ek dafa set karein. Phir Slab stock add karte hi slab bharai + ring bandai, Garder par garder bharai, aur har paimaishi bill par chhat fitting khud darj ho jayegi.",
    labourWorker: "Banda", labourRatePer: "Rate", labourNotSet: "Set nahi", labourNoOne: "\u2014 koi nahi \u2014",
    labourVerify: "Admin verify", labourVerified: "Verified", labourUnverified: "Verify baqi",
    labourEditEntry: "Entry edit karein", labourExtra: "Extra raqam (Rs)",
    labourSummaryTitle: "Labour ka khulasa", labourAllWork: "Kul kaam", labourAllPaid: "Kul diya", labourAllDues: "Kul baqi",
    labourPendingBanner: "In par mazdoori darj nahi hui", labourPendingOne: "Mazdoori darj karein",
    labourAutoToast: "Mazdoori khud darj ho gayi", labourSetFirst: "Settings mein is kaam ka banda aur rate set karein",
    labourPromptTitle: "Mazdoori darj karein", labourAskLine: "In kaamon par abhi tak mazdoori darj nahi hui.",
    labourReminderToast: "Yaad dahani: mazdoori darj karein", labourBlocked: "Reminder ignore ho chuka \u2014 mazdoori darj kiye baghair aage kaam nahi ho sakta.",
    labourBillSqft: "Bill ke sq ft", labourSaved: "Mazdoori darj ho gayi", labourConfigSaved: "Labour setting mehfooz ho gayi",
    labourCustomLabel: "Kaam ki tafseel", labourVerifyAll: "Sab verify karein", labourNoKind: "Kaam muqarrar nahi"
  };
  var UR = {
    lkCustom: "\u062f\u0648\u0633\u0631\u0627 \u06a9\u0627\u0645", unitAdad: "\u0639\u062f\u062f",
    labourKindsLabel: "\u06a9\u0627\u0645", labourPickKinds: "\u06cc\u06c1 \u0628\u0646\u062f\u06c1 \u06a9\u06cc\u0627 \u06a9\u0627\u0645 \u06a9\u0631\u062a\u0627 \u06c1\u06d2\u061f",
    labourAutoTag: "\u062e\u0648\u062f\u06a9\u0627\u0631", labourFromStock: "\u0627\u0633\u0679\u0627\u06a9 \u0633\u06d2", labourFromSale: "\u0628\u0644 \u0633\u06d2",
    labourSettings: "\u0644\u06cc\u0628\u0631: \u0628\u0646\u062f\u06c1 \u0627\u0648\u0631 \u0631\u06cc\u0679",
    labourSettingsHint: "\u06c1\u0631 \u0642\u0633\u0645 \u06a9\u0627 \u0628\u0646\u062f\u06c1 \u0627\u0648\u0631 \u0631\u06cc\u0679 \u0627\u06cc\u06a9 \u062f\u0641\u0639\u06c1 \u0633\u06cc\u0679 \u06a9\u0631\u06cc\u06ba\u06d4 \u067e\u0641\u0631 \u0633\u0644\u06cc\u0628 \u0627\u0633\u0679\u0627\u06a9 \u0634\u0627\u0645\u0644 \u06a9\u0631\u062a\u06c1\u06cc \u0633\u0644\u06cc\u0628 \u0628\u06be\u0631\u0627\u0626\u06cc + \u0631\u0646\u06af \u0628\u0646\u062f\u0627\u0626\u06cc\u060c \u06af\u0627\u0631\u0688\u0631 \u067e\u0631 \u06af\u0627\u0631\u0688\u0631 \u0628\u06be\u0631\u0627\u0626\u06cc\u060c \u0627\u0648\u0631 \u06c1\u0631 \u067e\u06cc\u0645\u0627\u0626\u0634\u06cc \u0628\u0644 \u067e\u0631 \u0686\u06be\u062a \u0641\u0679\u0646\u06af \u062e\u0648\u062f \u062f\u0631\u062c \u06c1\u0648 \u062c\u0627\u0626\u06d2 \u06af\u06cc\u06d4",
    labourWorker: "\u0628\u0646\u062f\u06c1", labourRatePer: "\u0631\u06cc\u0679", labourNotSet: "\u0633\u06cc\u0679 \u0646\u06c1\u06cc\u06ba", labourNoOne: "\u2014 \u06a9\u0648\u0626\u06cc \u0646\u06c1\u06cc\u06ba \u2014",
    labourVerify: "\u0627\u06cc\u0688\u0645\u0646 \u062a\u0635\u062f\u06cc\u0642", labourVerified: "\u062a\u0635\u062f\u06cc\u0642 \u0634\u062f\u06c1", labourUnverified: "\u062a\u0635\u062f\u06cc\u0642 \u0628\u0627\u0642\u06cc",
    labourEditEntry: "\u0627\u0646\u062f\u0631\u0627\u062c \u0645\u06cc\u06ba \u062a\u0631\u0645\u06cc\u0645", labourExtra: "\u0627\u0636\u0627\u0641\u06cc \u0631\u0642\u0645 (\u0631\u0648\u067e\u06d2)",
    labourSummaryTitle: "\u0644\u06cc\u0628\u0631 \u06a9\u0627 \u062e\u0644\u0627\u0635\u06c1", labourAllWork: "\u06a9\u0644 \u06a9\u0627\u0645", labourAllPaid: "\u06a9\u0644 \u062f\u06cc\u0627", labourAllDues: "\u06a9\u0644 \u0628\u0627\u0642\u06cc",
    labourPendingBanner: "\u0627\u0646 \u067e\u0631 \u0645\u0632\u062f\u0648\u0631\u06cc \u062f\u0631\u062c \u0646\u06c1\u06cc\u06ba \u06c1\u0648\u0626\u06cc", labourPendingOne: "\u0645\u0632\u062f\u0648\u0631\u06cc \u062f\u0631\u062c \u06a9\u0631\u06cc\u06ba",
    labourAutoToast: "\u0645\u0632\u062f\u0648\u0631\u06cc \u062e\u0648\u062f \u062f\u0631\u062c \u06c1\u0648 \u06af\u0626\u06cc", labourSetFirst: "\u0633\u06cc\u0679\u0646\u06af\u0632 \u0645\u06cc\u06ba \u0627\u0633 \u06a9\u0627\u0645 \u06a9\u0627 \u0628\u0646\u062f\u06c1 \u0627\u0648\u0631 \u0631\u06cc\u0679 \u0633\u06cc\u0679 \u06a9\u0631\u06cc\u06ba",
    labourPromptTitle: "\u0645\u0632\u062f\u0648\u0631\u06cc \u062f\u0631\u062c \u06a9\u0631\u06cc\u06ba", labourAskLine: "\u0627\u0646 \u06a9\u0627\u0645\u0648\u06ba \u067e\u0631 \u0627\u0628\u06be\u06cc \u062a\u06a9 \u0645\u0632\u062f\u0648\u0631\u06cc \u062f\u0631\u062c \u0646\u06c1\u06cc\u06ba \u06c1\u0648\u0626\u06cc\u06d4",
    labourReminderToast: "\u06cc\u0627\u062f \u062f\u06c1\u0627\u0646\u06cc: \u0645\u0632\u062f\u0648\u0631\u06cc \u062f\u0631\u062c \u06a9\u0631\u06cc\u06ba", labourBlocked: "\u06cc\u0627\u062f \u062f\u06c1\u0627\u0646\u06cc \u0646\u0638\u0631\u0627\u0646\u062f\u0627\u0632 \u06c1\u0648 \u0686\u06a9\u06cc \u2014 \u0645\u0632\u062f\u0648\u0631\u06cc \u062f\u0631\u062c \u06a9\u06cc\u06d2 \u0628\u063a\u06cc\u0631 \u0622\u06af\u06d2 \u06a9\u0627\u0645 \u0646\u06c1\u06cc\u06ba \u06c1\u0648 \u0633\u06a9\u062a\u0627\u06d4",
    labourBillSqft: "\u0628\u0644 \u06a9\u06d2 \u0645\u0631\u0628\u0639 \u0641\u0679", labourSaved: "\u0645\u0632\u062f\u0648\u0631\u06cc \u062f\u0631\u062c \u06c1\u0648 \u06af\u0626\u06cc", labourConfigSaved: "\u0644\u06cc\u0628\u0631 \u0633\u06cc\u0679\u0646\u06af \u0645\u062d\u0641\u0648\u0638 \u06c1\u0648 \u06af\u0626\u06cc",
    labourCustomLabel: "\u06a9\u0627\u0645 \u06a9\u06cc \u062a\u0641\u0635\u06cc\u0644", labourVerifyAll: "\u0633\u0628 \u062a\u0635\u062f\u06cc\u0642 \u06a9\u0631\u06cc\u06ba", labourNoKind: "\u06a9\u0627\u0645 \u0645\u0642\u0631\u0631 \u0646\u06c1\u06cc\u06ba"
  };
  Object.keys(EN).forEach(function (k) { TRANSLATIONS.en[k] = EN[k]; });
  Object.keys(UR).forEach(function (k) { TRANSLATIONS.ur[k] = UR[k]; });
  /* cement ka khulasa */
  var EN2 = {
    cementSummary: "Cement ka khulasa", cementOnGarder: "Garder par", cementOnSlab: "Slab par",
    cementPurchased: "Cement kharid", cementPerPiece: "Fi nagg", cementNoBuy: "Is muddat mein cement nahi aayi",
    cementUsedRange: "Is muddat mein kharch", cementBag: "bag", cementNoUse: "Cement darj nahi"
  };
  var UR2 = {
    cementSummary: "\u0633\u06cc\u0645\u0646\u0679 \u06a9\u0627 \u062e\u0644\u0627\u0635\u06c1", cementOnGarder: "\u06af\u0627\u0631\u0688\u0631 \u067e\u0631", cementOnSlab: "\u0633\u0644\u06cc\u0628 \u067e\u0631",
    cementPurchased: "\u0633\u06cc\u0645\u0646\u0679 \u062e\u0631\u06cc\u062f", cementPerPiece: "\u0641\u06cc \u0646\u06af", cementNoBuy: "\u0627\u0633 \u0645\u062f\u062a \u0645\u06cc\u06ba \u0633\u06cc\u0645\u0646\u0679 \u0646\u06c1\u06cc\u06ba \u0622\u0626\u06cc",
    cementUsedRange: "\u0627\u0633 \u0645\u062f\u062a \u0645\u06cc\u06ba \u062e\u0631\u0686", cementBag: "\u0628\u0648\u0631\u06cc", cementNoUse: "\u0633\u06cc\u0645\u0646\u0679 \u062f\u0631\u062c \u0646\u06c1\u06cc\u06ba"
  };
  Object.keys(EN2).forEach(function (k) { TRANSLATIONS.en[k] = EN2[k]; });
  Object.keys(UR2).forEach(function (k) { TRANSLATIONS.ur[k] = UR2[k]; });
  /* stock ke naam aur size ki tarmeem */
  var EN3 = {
    editSize: "Size edit karein", sizeValue: "Size (number)", deleteSize: "Size hata dein",
    sizeInUse: "Is size ka record maujood hai \u2014 pehle uska hisab khali karein",
    sizeUpdated: "Size update ho gaya", sizeDeleted: "Size hat gaya",
    catNamesTitle: "Stock ke naam", catNamesHint: "Garder aur Slab ki jagah apna naam likh sakte hain \u2014 poori app mein wohi naam chalega.",
    catNameFirst: "Pehli category (Garder)", catNameSecond: "Doosri category (Slab)",
    resetName: "Default naam", namesSaved: "Naam mehfooz ho gaye", sizeMoved: "Purane record naye size par muntaqil ho gaye"
  };
  var UR3 = {
    editSize: "\u0633\u0627\u0626\u0632 \u0645\u06cc\u06ba \u062a\u0631\u0645\u06cc\u0645", sizeValue: "\u0633\u0627\u0626\u0632 (\u0646\u0645\u0628\u0631)", deleteSize: "\u0633\u0627\u0626\u0632 \u06c1\u0679\u0627 \u062f\u06cc\u06ba",
    sizeInUse: "\u0627\u0633 \u0633\u0627\u0626\u0632 \u06a9\u0627 \u0631\u06cc\u06a9\u0627\u0631\u0688 \u0645\u0648\u062c\u0648\u062f \u06c1\u06d2 \u2014 \u067e\u06c1\u0644\u06d2 \u0627\u0633 \u06a9\u0627 \u062d\u0633\u0627\u0628 \u062e\u0627\u0644\u06cc \u06a9\u0631\u06cc\u06ba",
    sizeUpdated: "\u0633\u0627\u0626\u0632 \u0627\u067e \u0688\u06cc\u0679 \u06c1\u0648 \u06af\u06cc\u0627", sizeDeleted: "\u0633\u0627\u0626\u0632 \u06c1\u0679 \u06af\u06cc\u0627",
    catNamesTitle: "\u0627\u0633\u0679\u0627\u06a9 \u06a9\u06d2 \u0646\u0627\u0645", catNamesHint: "\u06af\u0627\u0631\u0688\u0631 \u0627\u0648\u0631 \u0633\u0644\u06cc\u0628 \u06a9\u06cc \u062c\u06af\u06c1 \u0627\u067e\u0646\u0627 \u0646\u0627\u0645 \u0644\u06a9\u06be \u0633\u06a9\u062a\u06d2 \u06c1\u06cc\u06ba \u2014 \u067e\u0648\u0631\u06cc \u0627\u06cc\u067e \u0645\u06cc\u06ba \u0648\u06c1\u06cc \u0646\u0627\u0645 \u0686\u0644\u06d2 \u06af\u0627\u06d4",
    catNameFirst: "\u067e\u06c1\u0644\u06cc \u06a9\u06cc\u0679\u06af\u0631\u06cc (\u06af\u0627\u0631\u0688\u0631)", catNameSecond: "\u062f\u0648\u0633\u0631\u06cc \u06a9\u06cc\u0679\u06af\u0631\u06cc (\u0633\u0644\u06cc\u0628)",
    resetName: "\u0688\u06cc\u0641\u0627\u0644\u0679 \u0646\u0627\u0645", namesSaved: "\u0646\u0627\u0645 \u0645\u062d\u0641\u0648\u0638 \u06c1\u0648 \u06af\u0626\u06d2", sizeMoved: "\u067e\u0631\u0627\u0646\u06d2 \u0631\u06cc\u06a9\u0627\u0631\u0688 \u0646\u0626\u06d2 \u0633\u0627\u0626\u0632 \u067e\u0631 \u0645\u0646\u062a\u0642\u0644 \u06c1\u0648 \u06af\u0626\u06d2"
  };
  Object.keys(EN3).forEach(function (k) { TRANSLATIONS.en[k] = EN3[k]; });
  Object.keys(UR3).forEach(function (k) { TRANSLATIONS.ur[k] = UR3[k]; });
  var EN4 = {
    userCanTabSale: "New Sale", userCanTabBills: "Bills", userCanTabGatePass: "Gate Pass", userCanTabDues: "Baqaya",
    settleLabour: "Hisab saaf karein", settleHint: "Is banday ka mojooda hisab band ho jayega aur naya khata sifar se shuru hoga. Purani entries record mein rahengi.",
    settleDone: "Hisab saaf ho gaya \u2014 naya khata shuru", lastSettled: "Pichla hisab saaf", settledTag: "Saaf shuda",
    settleNothing: "Is waqt koi hisab baqi nahi", oldLedger: "Purana hisab",
    supplierSummary: "Supplier ka khulasa", supAllBuy: "Kul kharid", supAllPaid: "Kul adaigi", supAllDues: "Kul baqi"
  };
  var UR4 = {
    userCanTabSale: "\u0646\u0626\u06cc \u0633\u06cc\u0644", userCanTabBills: "\u0628\u0644", userCanTabGatePass: "\u06af\u06cc\u0679 \u067e\u0627\u0633", userCanTabDues: "\u0688\u06cc\u0648\u0632",
    settleLabour: "\u062d\u0633\u0627\u0628 \u0635\u0627\u0641 \u06a9\u0631\u06cc\u06ba", settleHint: "\u0627\u0633 \u0628\u0646\u062f\u06d2 \u06a9\u0627 \u0645\u0648\u062c\u0648\u062f\u06c1 \u062d\u0633\u0627\u0628 \u0628\u0646\u062f \u06c1\u0648 \u062c\u0627\u0626\u06d2 \u06af\u0627 \u0627\u0648\u0631 \u0646\u06cc\u0627 \u06a9\u06be\u0627\u062a\u06c1 \u0635\u0641\u0631 \u0633\u06d2 \u0634\u0631\u0648\u0639 \u06c1\u0648 \u06af\u0627\u06d4 \u067e\u0631\u0627\u0646\u06cc \u0627\u0646\u062f\u0631\u0627\u062c\u0627\u062a \u0631\u06cc\u06a9\u0627\u0631\u0688 \u0645\u06cc\u06ba \u0631\u06c1\u06cc\u06ba \u06af\u06cc\u06d4",
    settleDone: "\u062d\u0633\u0627\u0628 \u0635\u0627\u0641 \u06c1\u0648 \u06af\u06cc\u0627 \u2014 \u0646\u06cc\u0627 \u06a9\u06be\u0627\u062a\u06c1 \u0634\u0631\u0648\u0639", lastSettled: "\u067e\u0686\u06be\u0644\u0627 \u062d\u0633\u0627\u0628 \u0635\u0627\u0641", settledTag: "\u0635\u0627\u0641 \u0634\u062f\u06c1",
    settleNothing: "\u0627\u0633 \u0648\u0642\u062a \u06a9\u0648\u0626\u06cc \u062d\u0633\u0627\u0628 \u0628\u0627\u0642\u06cc \u0646\u06c1\u06cc\u06ba", oldLedger: "\u067e\u0631\u0627\u0646\u0627 \u062d\u0633\u0627\u0628",
    supplierSummary: "\u0633\u067e\u0644\u0627\u0626\u0631 \u06a9\u0627 \u062e\u0644\u0627\u0635\u06c1", supAllBuy: "\u06a9\u0644 \u062e\u0631\u06cc\u062f", supAllPaid: "\u06a9\u0644 \u0627\u062f\u0627\u0626\u06cc\u06af\u06cc", supAllDues: "\u06a9\u0644 \u0628\u0627\u0642\u06cc"
  };
  Object.keys(EN4).forEach(function (k) { TRANSLATIONS.en[k] = EN4[k]; });
  Object.keys(UR4).forEach(function (k) { TRANSLATIONS.ur[k] = UR4[k]; });
  var EN5 = {
    saveImage: "Tasveer save karein",
    imageSaved: "Tasveer download ho gayi \u2014 ab WhatsApp mein attach kar dein",
    shareFail2: "Tasveer nahi ban saki \u2014 ek dafa internet ke sath app kholein, phir dobara koshish karein"
  };
  var UR5 = {
    saveImage: "\u062a\u0635\u0648\u06cc\u0631 \u0645\u062d\u0641\u0648\u0638 \u06a9\u0631\u06cc\u06ba",
    imageSaved: "\u062a\u0635\u0648\u06cc\u0631 \u0688\u0627\u0624\u0646 \u0644\u0648\u0688 \u06c1\u0648 \u06af\u0626\u06cc \u2014 \u0627\u0628 \u0648\u0627\u0679\u0633 \u0627\u06cc\u067e \u0645\u06cc\u06ba \u0644\u06af\u0627 \u062f\u06cc\u06ba",
    shareFail2: "\u062a\u0635\u0648\u06cc\u0631 \u0646\u06c1\u06cc\u06ba \u0628\u0646 \u0633\u06a9\u06cc \u2014 \u0627\u06cc\u06a9 \u062f\u0641\u0639\u06c1 \u0627\u0646\u0679\u0631\u0646\u06cc\u0679 \u06a9\u06d2 \u0633\u0627\u062a\u06be \u0627\u06cc\u067e \u06a9\u06be\u0648\u0644\u06cc\u06ba\u060c \u067e\u06be\u0631 \u062f\u0648\u0628\u0627\u0631\u06c1 \u06a9\u0648\u0634\u0634 \u06a9\u0631\u06cc\u06ba"
  };
  Object.keys(EN5).forEach(function (k) { TRANSLATIONS.en[k] = EN5[k]; });
  Object.keys(UR5).forEach(function (k) { TRANSLATIONS.ur[k] = UR5[k]; });
  var EN6 = {
    khataOpen: "Khata bhejein / print karein", khataTitle: "Mazdoori ka khata",
    khataShare: "WhatsApp par khata bhejein", khataDetail: "Tafseel", khataAmount: "Raqam",
    khataAdvance: "Advance", khataNoRows: "Koi entry nahi"
  };
  var UR6 = {
    khataOpen: "\u06a9\u06be\u0627\u062a\u06c1 \u0628\u06be\u06cc\u062c\u06cc\u06ba / \u067e\u0631\u0646\u0679 \u06a9\u0631\u06cc\u06ba", khataTitle: "\u0645\u0632\u062f\u0648\u0631\u06cc \u06a9\u0627 \u06a9\u06be\u0627\u062a\u06c1",
    khataShare: "\u0648\u0627\u0679\u0633 \u0627\u06cc\u067e \u067e\u0631 \u06a9\u06be\u0627\u062a\u06c1 \u0628\u06be\u06cc\u062c\u06cc\u06ba", khataDetail: "\u062a\u0641\u0635\u06cc\u0644", khataAmount: "\u0631\u0642\u0645",
    khataAdvance: "\u0627\u06cc\u0688\u0648\u0627\u0646\u0633", khataNoRows: "\u06a9\u0648\u0626\u06cc \u0627\u0646\u062f\u0631\u0627\u062c \u0646\u06c1\u06cc\u06ba"
  };
  Object.keys(EN6).forEach(function (k) { TRANSLATIONS.en[k] = EN6[k]; });
  Object.keys(UR6).forEach(function (k) { TRANSLATIONS.ur[k] = UR6[k]; });
  TRANSLATIONS.en.stockShort = "Itna stock maujood nahi";
  TRANSLATIONS.en.onlyLeft = "Sirf itna baqi hai";
  TRANSLATIONS.en.stockShortSave = "Stock se ziada maal bill mein hai - pehle theek karein";
  TRANSLATIONS.en.available = "Maujood";
  TRANSLATIONS.ur.stockShort = "اتنا اسٹاک موجود نہیں";
  TRANSLATIONS.ur.onlyLeft = "صرف اتنا باقی ہے";
  TRANSLATIONS.ur.stockShortSave = "اسٹاک سے زیادہ مال بل میں ہے - پہلے درست کریں";
  TRANSLATIONS.ur.available = "موجود";
})();

function getRangeBounds(preset) {
  var today = rbToday();
  if (preset === "today") return { from: today, to: today };
  if (preset === "7d") { var a = new Date(); a.setDate(a.getDate() - 6); return { from: isoOf(a), to: today }; }
  if (preset === "30d") { var b = new Date(); b.setDate(b.getDate() - 29); return { from: isoOf(b), to: today }; }
  return { from: null, to: null };
}
function rbMonthEnd(ym) { var m = String(ym || "").match(/^(\d{4})-(\d{2})/); if (!m) return null; var d = new Date(Number(m[1]), Number(m[2]), 0); return m[1] + "-" + m[2] + "-" + String(d.getDate()).padStart(2, "0"); }
function resolveRange(range) {
  if (range.preset === "custom") return { from: range.from || null, to: range.to || null };
  if (range.preset === "day") { var dd = range.day || rbToday(); return { from: dd, to: dd }; }
  if (range.preset === "month") { var mm = range.month || rbToday().slice(0, 7); return { from: mm + "-01", to: rbMonthEnd(mm) }; }
  return getRangeBounds(range.preset);
}
function inDateRange(d, from, to) {
  return (!from || d >= from) && (!to || d <= to);
}
var DEFAULT_MATERIALS = [
  { id: "cement", name: "Cement", unit: "Bag" },
  { id: "ret", name: "Ret", unit: "Trolley" },
  { id: "crush", name: "Crush", unit: "Trolley" },
  { id: "sariya", name: "Sariya", unit: "Kg" }
];
function rbMaterialOf(x) { return (x && x.material) ? x.material : "cement"; }
function rbQtyOf(x) { return Number((x && (x.qty !== undefined && x.qty !== null ? x.qty : x.bags)) || 0); }
var DEFAULT_PERMISSIONS = { stock: true, stockAdd: false, supplier: false, labour: false, reports: false, wastage: false, editSale: false, gatePass: true, billsSummary: false, tabSale: true, tabBills: true, tabGatePass: true, tabDues: true }; /* Stock tab har role ko dikhta hai (User bhi) */ var ALWAYS_ALLOWED = { stock: true }; function hasPerm(role, permissions, feature) { if (role === "admin") return true; if (ALWAYS_ALLOWED[feature]) return true; var p = permissions || DEFAULT_PERMISSIONS; return !!p[feature]; }
/* ---- gate pass vs bill check: gate pass mein bill se ziada maal to nahi ja raha ---- */
function rbItemKey(it) { return String(it.category || "") + "|" + String(it.variant || ""); }
function gpExtraOverBill(sale, gp) {
  if (!sale || !gp || !gp.items || !gp.items.length) return [];
  /* pemaish bill: chhat ka maal sq ft se hai, size-wise nahi - is ka check "Bill fotwari vs labour fotwari" se hota hai */
  if (sale.type !== "cash" && (sale.items || []).some(function (it) { return it.category === "custom"; })) return [];
  var bill = {}; (sale.items || []).forEach(function (it) { var k = rbItemKey(it); bill[k] = (bill[k] || 0) + (Number(it.qty) || 0); });
  var pass = {}; gp.items.forEach(function (it) { var k = rbItemKey(it); pass[k] = (pass[k] || 0) + (Number(it.qty) || 0); });
  var out = [];
  Object.keys(pass).forEach(function (k) {
    var b = bill[k] || 0;
    if (pass[k] > b) { var pr = k.split("|"); out.push({ category: pr[0], variant: pr[1], bill: b, gp: pass[k] }); }
  });
  return out;
} /* ---------------- icons ---------------- */
/* labour ki 4 kismein - har kism ka apna unit */
var LABOUR_KINDS = [
  { id: "garder", labelKey: "lkGarder", unitKey: "unitDay" },
  { id: "slab", labelKey: "lkSlab", unitKey: "unitNagg" },
  { id: "ring", labelKey: "lkRing", unitKey: "unitNagg" },
  { id: "fitting", labelKey: "lkFitting", unitKey: "unitSqft" },
  { id: "custom", labelKey: "lkCustom", unitKey: "unitAdad" }
];
function labourKind(id) { var k = LABOUR_KINDS[0]; LABOUR_KINDS.forEach(function (x) { if (x.id === id) k = x; }); return k; }
/* kaunsi stock category par kaunsi mazdoori khud-ba-khud darj hogi */
function labourKindsForCategory(cat) { return String(cat) === "slab" ? ["slab", "ring"] : ["garder"]; }
/* labour config: har kism ka ek muqarrar banda aur rate (settings mein ek dafa set hota hai) */
function labourCfgOf(config, kind) {
  var c = (config || {})[kind] || {};
  return { labourerId: c.labourerId || "", rate: Number(c.rate) || 0 };
}
function labourEntryAmount(qty, rate, extra, direct) {
  var d = Number(direct) || 0;
  var base = d > 0 ? d : (Number(qty) || 0) * (Number(rate) || 0);
  return base + (Number(extra) || 0);
}
function labourKindsOf(lb) {
  var k = (lb && lb.kinds) || [];
  return Array.isArray(k) ? k : [];
}
var ICON_PATHS = {
  receipt: <g><path d="M5 3h14v18l-3-2-3 2-3-2-3 2Z" /><path d="M8 8h8" /><path d="M8 12h8" /></g>,
  pkg: <g><path d="M21 8v8l-9 5-9-5V8l9-5 9 5Z" /><path d="M3.3 7.5 12 12l8.7-4.5" /><path d="M12 12v9" /></g>,
  trash: <g><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 14h10l1-14" /><path d="M10 11v7" /><path d="M14 11v7" /></g>,
  truck: <g><path d="M3 6h11v10H3z" /><path d="M14 9h4l3 3v4h-7z" /><circle cx="7" cy="18" r="1.8" /><circle cx="17.5" cy="18" r="1.8" /></g>,
  wallet: <g><path d="M3 7h15a3 3 0 0 1 3 3v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" /><path d="M3 7V6a2 2 0 0 1 2-2h11" /><circle cx="17" cy="13.5" r="1.1" /></g>,
  gear: <g><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></g>,
  plus: <path d="M12 5v14M5 12h14" />,
  x: <g><path d="M6 6l12 12" /><path d="M18 6 6 18" /></g>,
  check: <path d="m4 12 5 5L20 6" />,
  search: <g><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></g>,
  printer: <g><path d="M7 9V3h10v6" /><path d="M5 9h14a2 2 0 0 1 2 2v6h-4v4H7v-4H3v-6a2 2 0 0 1 2-2Z" /></g>,
  chev: <path d="m9 6 6 6-6 6" />,
  globe: <g><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3c2.5 3 2.5 15 0 18" /><path d="M12 3c-2.5 3-2.5 15 0 18" /></g>,
  users: <g><circle cx="8.5" cy="8" r="3.2" /><path d="M2.5 20c0-3.2 2.7-5.8 6-5.8s6 2.6 6 5.8" /><circle cx="17.5" cy="9.5" r="2.4" /><path d="M16 14.5c3 .3 5.5 2.6 5.5 5.5" /></g>,
  usercog: <g><circle cx="9" cy="8" r="3.5" /><path d="M3 20c0-3.3 2.7-6 6-6h1" /><circle cx="17.5" cy="16.5" r="2.4" /><path d="M17.5 12.9v1M17.5 20.1v1M13.9 16.5h1M20.1 16.5h1" /></g>,
  loader: <path d="M12 3a9 9 0 1 0 9 9" />,
  alert: <g><circle cx="12" cy="12" r="9" /><path d="M12 7v6" /><path d="M12 16.3v.4" /></g>,
  arrowleft: <g><path d="M19 12H5" /><path d="M11 6l-6 6 6 6" /></g>,
  sprout: <g><path d="M12 21v-8" /><path d="M12 13c0-4 3-6 8-6 0 5-3 7-8 6Z" /><path d="M12 13c0-3.5-2.5-5-7-5 0 4.5 2.5 6 7 5Z" /></g>,
  grid: <g><rect x="3" y="3" width="7.5" height="7.5" rx="1" /><rect x="13.5" y="3" width="7.5" height="7.5" rx="1" /><rect x="3" y="13.5" width="7.5" height="7.5" rx="1" /><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1" /></g>,
  pencil: <g><path d="M4 20h4l10-10-4-4L4 16v4Z" /><path d="m14 6 4 4" /></g>,
  chat: <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 8.9 8.9 0 0 1-3.8-.8L3 21l1.9-5.2A8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5Z" />,
  history: <g><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 8v5l4 2" /></g>,
  swap: <g><path d="M3 8h14l-3-3" /><path d="M21 16H7l3 3" /></g>
};

/* bill/gate pass ko tasveer bana kar WhatsApp (ya kisi bhi app) par bhejna */
function rbShareNode(node, filename, text, phone, onNote, onlySave, saveToo) {
  if (!node) return;
  if (!window.html2canvas) { if (onNote) onNote("fail"); return; }
  if (onNote) onNote("busy");
  /* tasveer mein alfaaz neeche na khiskein: website ka "img {display:block}" html2canvas ki font naap bigaar deta hai - tasveer bante waqt band */
  var fixSt = document.createElement("style"); fixSt.textContent = "img{display:inline !important}"; document.head.appendChild(fixSt);
  function unfix() { try { if (fixSt.parentNode) fixSt.parentNode.removeChild(fixSt); } catch (e) {} }
  /* Urdu (اعتماد) tasveer mein huroof alag na hon - letter-spacing 0 */
  window.html2canvas(node, { backgroundColor: "#F4EFDE", scale: 2, useCORS: true, logging: false, onclone: function (doc) { try { Array.prototype.forEach.call(doc.querySelectorAll(".rb-urdu, [dir=rtl]"), function (el) { el.style.letterSpacing = "0px"; el.style.wordSpacing = "normal"; }); Array.prototype.forEach.call(doc.querySelectorAll("[data-supfix]"), function (el) { el.parentNode.removeChild(el); }); Array.prototype.forEach.call(doc.querySelectorAll("[data-shot]"), function (el) { el.style.overflow = "visible"; }); } catch (e) {} } }).then(function (canvas) {
    unfix();
    canvas.toBlob(function (blob) {
      if (!blob) { if (onNote) onNote("fail"); return; }
      var file = null;
      try { file = new File([blob], filename, { type: "image/png" }); } catch (e) { file = null; }
      if (!onlySave && file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        if (saveToo) { try { var su = URL.createObjectURL(blob), sa = document.createElement("a"); sa.href = su; sa.download = filename; document.body.appendChild(sa); sa.click(); document.body.removeChild(sa); setTimeout(function () { URL.revokeObjectURL(su); }, 5000); } catch (e) {} }
        navigator.share(text ? { files: [file], text: text } : { files: [file] }).catch(function () {});
        return;
      }
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
      if (onNote) onNote("saved");
      if (!onlySave) window.open(rbWa(phone, text), "_blank");
    }, "image/png");
  }).catch(function () { unfix(); if (onNote) onNote("fail"); });
}

/* sirf tasveer save karni ho (WhatsApp khole baghair) */
function rbSaveNode(node, filename, onNote) {
  rbShareNode(node, filename, "", "", onNote, true);
}

function Ico(p) {
  var size = p.size || 18;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={p.color || "currentColor"}
      strokeWidth={p.strokeWidth || 2} strokeLinecap="round" strokeLinejoin="round"
      className={p.className} style={Object.assign({ flexShrink: 0 }, p.style || {})}>
      {ICON_PATHS[p.name] || null}
    </svg>
  );
}

/* ---------------- fonts + print css ---------------- */
function FontLoader() {
  var css = "@import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Courier+Prime:wght@400;700&family=Inter:wght@400;500;600;700&family=Noto+Nastaliq+Urdu:wght@500;700&display=swap');"
    + ".rb-display{font-family:'Oswald',sans-serif;letter-spacing:.02em;text-transform:uppercase}"
    + ".rb-mono{font-family:'Courier Prime',monospace}"
    + ".rb-urdu{font-family:'Noto Nastaliq Urdu',serif;line-height:2.1}"
    + "[dir=rtl] .rb-mono{direction:ltr;unicode-bidi:embed}"
    + "@keyframes rb2spin{to{transform:rotate(360deg)}}"
    + ".rb2-spin{animation:rb2spin 1s linear infinite}"
    + "#rb-root input,#rb-root select,#rb-root textarea,#rb-root button{font-family:inherit}"
    + "#rb-root button{box-shadow:none}"
    + "#rb-root .rb-nav::-webkit-scrollbar{display:none}"
    + "@media print{body *{visibility:hidden}.print-area,.print-area *{visibility:visible}"
    + ".print-area{position:absolute;top:0;left:0;width:100%}.no-print{display:none!important}"
    + "body.rb-pr-on>*:not(#rb-print-root){display:none!important}"
    + "body.rb-pr-on #rb-print-root{display:block!important;width:100%}"
    + "body.rb-pr-on #rb-print-root,body.rb-pr-on #rb-print-root *{visibility:visible!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}"
    + "@page{margin:8mm}}"
    + "#rb-print-root{display:none;font-family:'Inter',sans-serif;color:#1F1B14}#rb-print-root *{box-sizing:border-box}";
  return <style>{css}</style>;
}

/* ---------------- shared bits ---------------- */
function rbInput() {
  return {
    width: "100%", padding: "9px 10px", borderRadius: 6, border: "1.5px solid " + TC.paperLine,
    background: TC.cream, color: TC.ink, fontSize: 13.5, outline: "none", boxSizing: "border-box"
  };
}
function rbBtnOutline(color) {
  return {
    flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
    padding: "9px 8px", borderRadius: 7, border: "1.5px solid " + color, background: "transparent",
    color: color, fontSize: 12.5, fontWeight: 600, cursor: "pointer"
  };
}
function Field(p) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontSize: 11, color: TC.inkSoft, marginBottom: 4, fontWeight: 600 }} className={p.className}>{p.label}</div>
      {p.children}
    </div>
  );
}
function TotalRow(p) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 0" }}>
      <span style={{ fontSize: p.bold ? 13.5 : 12.5, color: p.accent || TC.ink, fontWeight: p.bold ? 700 : 600 }}>{p.label}</span>
      <span className="rb-mono" style={{ fontSize: p.bold ? 16 : 14, color: p.accent || TC.ink, fontWeight: 700 }}>Rs {p.value}</span>
    </div>
  );
}
function StatBlock(p) {
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: 9, color: TC.inkSoft }}>{p.label}</div>
      <div className="rb-mono" style={{ fontSize: 13.5, fontWeight: p.bold ? 700 : 600, color: p.color || TC.ink }}>{p.value}</div>
    </div>
  );
}
function EmptyState(p) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 30px", textAlign: "center", gap: 10 }}>
      {p.icon}
      <div style={{ color: TC.concrete, fontSize: 13.5, maxWidth: 260 }}>{p.text}</div>
      {p.sub ? <div style={{ color: "#6B6656", fontSize: 12 }}>{p.sub}</div> : null}
    </div>
  );
}
/* ---------- Mobile back button + jahan chhora wahin se shuru ---------- */
/* har khula modal apni ek "back" entry rakhta hai; back dabane par sab se upar wala band hota hai,
   koi modal na ho to pichla tab, aur Sale tab par dobara dabane se app band */
var RB_NAV = { stack: [], pushed: 0, ignore: 0, root: null, onExitHint: null };
function rbNavPush() { try { history.pushState({ rbnav: 1 }, ""); RB_NAV.pushed++; } catch (e) {} }
function rbNavSync() { var n = 0; while (RB_NAV.pushed < RB_NAV.stack.length + 1 && n < 20) { rbNavPush(); n++; } }
(function () {
  try {
    window.addEventListener("popstate", function () {
      if (RB_NAV.ignore > 0) { RB_NAV.ignore--; return; }
      RB_NAV.pushed = Math.max(0, RB_NAV.pushed - 1);
      if (RB_NAV.stack.length) { var top = RB_NAV.stack[RB_NAV.stack.length - 1]; try { top.fn(); } catch (e) {} setTimeout(rbNavSync, 60); return; }
      var handled = false; try { handled = RB_NAV.root ? !!RB_NAV.root() : false; } catch (e) {}
      if (handled) { rbNavSync(); return; }
      if (RB_NAV.pushed > 0) { RB_NAV.ignore++; var k = RB_NAV.pushed; RB_NAV.pushed = 0; try { history.go(-k); } catch (e) {} }
      if (RB_NAV.onExitHint) RB_NAV.onExitHint();
    });
    var first = function () { rbNavSync(); window.removeEventListener("pointerdown", first, true); };
    window.addEventListener("pointerdown", first, true);
  } catch (e) {}
})();
function rbUseBack(active, fn) {
  var ref = React.useRef(fn); ref.current = fn;
  React.useEffect(function () {
    if (!active) return;
    var en = { fn: function () { if (ref.current) ref.current(); } };
    RB_NAV.stack.push(en); rbNavSync();
    return function () { var i = RB_NAV.stack.indexOf(en); if (i >= 0) RB_NAV.stack.splice(i, 1); };
  }, [active]);
}
/* adhoora likha hua kaam isi phone par mehfooz (cloud par nahi jata) */
function rbUiGet(k, def) { try { var v = localStorage.getItem("rbui:" + RB_STORE + ":" + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } }
function rbUiSet(k, v) { try { if (v === null || v === undefined) localStorage.removeItem("rbui:" + RB_STORE + ":" + k); else localStorage.setItem("rbui:" + RB_STORE + ":" + k, JSON.stringify(v)); } catch (e) {} }
function rbDraftClear(scope) { rbUiSet("d:" + scope, null); }
function rbUseDraft(scope, name, init) {
  var st = React.useState(function () {
    var d = scope ? rbUiGet("d:" + scope, null) : null;
    if (d && Object.prototype.hasOwnProperty.call(d, name)) return d[name];
    return typeof init === "function" ? init() : init;
  });
  var val = st[0];
  React.useEffect(function () {
    if (!scope) return;
    var d = rbUiGet("d:" + scope, {}) || {}; d[name] = val; rbUiSet("d:" + scope, d);
  }, [scope, val]);
  return st;
}

function ModalShell(p) {
  rbUseBack(true, p.onClose);
  return (
    <div onClick={p.noBackdropClose ? undefined : p.onClose} className="no-print" style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 9070,
      display: "flex", alignItems: "flex-end", justifyContent: "center"
    }}>
      <div onClick={function (e) { e.stopPropagation(); }} style={{
        width: "100%", maxWidth: RB_MW, background: TC.appBg, borderRadius: "16px 16px 0 0",
        padding: 18, maxHeight: "85vh", overflowY: "auto"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div className="rb-display" style={{ color: TC.cream, fontSize: 15, fontWeight: 600 }}>{p.title}</div>
          <button onClick={p.onClose} style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}>
            <Ico name="x" size={20} color="#A39C8A" />
          </button>
        </div>
        {p.children}
      </div>
    </div>
  );
}
function RangeFilter(p) {
  var t = p.t, range = p.range, onChange = p.onChange;
  var presets = [["today", t("today")], ["day", "Din"], ["month", "Mahina"], ["7d", t("last7Days")], ["30d", t("last30Days")], ["all", t("allTime")], ["custom", t("customRange")]];
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
        {presets.map(function (pr) {
          var id = pr[0], label = pr[1], on = range.preset === id;
          return (
            <button key={id} onClick={function () { onChange(Object.assign({}, range, { preset: id })); }} style={{
              padding: "5px 11px", borderRadius: 16, border: "1.5px solid " + (on ? TC.amber : "#3A362C"),
              background: on ? TC.amber : "transparent", color: on ? TC.ink : "#A39C8A",
              fontSize: 11.5, fontWeight: 600, cursor: "pointer"
            }}>{label}</button>
          );
        })}
      </div>
      {range.preset === "day" ? (
        <input type="date" value={range.day || rbToday()} onChange={function (e) { onChange(Object.assign({}, range, { day: e.target.value })); }} style={Object.assign({}, rbInput(), { fontSize: 13, padding: "6px 8px" })} />
      ) : null}
      {range.preset === "month" ? (
        <input type="month" value={range.month || rbToday().slice(0, 7)} onChange={function (e) { onChange(Object.assign({}, range, { month: e.target.value })); }} style={Object.assign({}, rbInput(), { fontSize: 13, padding: "6px 8px" })} />
      ) : null}
      {range.preset === "custom" ? (
        <div style={{ display: "flex", gap: 8 }}>
          <input type="date" value={range.from || ""} onChange={function (e) { onChange(Object.assign({}, range, { from: e.target.value })); }}
            style={Object.assign({}, rbInput(), { fontSize: 12, padding: "6px 8px" })} />
          <input type="date" value={range.to || ""} onChange={function (e) { onChange(Object.assign({}, range, { to: e.target.value })); }}
            style={Object.assign({}, rbInput(), { fontSize: 12, padding: "6px 8px" })} />
        </div>
      ) : null}
    </div>
  );
}

/* "جو نام ہے اعتماد کا" - naam ke neeche khoobsurat tagline (dono taraf sunehri lakeer aur sitare) */
function RbTagline(p) {
  var c = p.color || "#D9A441", sz = p.size || 15;
  var line = function (dir) { return <span style={{ display: "inline-block", height: 1.5, width: p.lineW || 26, background: "linear-gradient(" + (dir ? "90deg" : "270deg") + ", transparent, " + c + ")", borderRadius: 2 }} />; };
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginTop: p.mt == null ? 0 : p.mt }}>
      {line(true)}<span style={{ color: c, fontSize: sz * 0.6 }}>&#10022;</span>
      <span className="rb-urdu" dir="rtl" style={{ color: c, fontSize: sz, fontWeight: 700, lineHeight: 2.1, whiteSpace: "nowrap", fontFamily: "'Noto Nastaliq Urdu', serif", letterSpacing: 0 }}>{"جو نام ہے اعتماد کا"}</span>
      <span style={{ color: c, fontSize: sz * 0.6 }}>&#10022;</span>{line(false)}
    </div>
  );
}

function AppHeader(p) {
  var t = p.t, role = p.role;
  return (
    <div style={{ background: TC.appBg2, borderBottom: "3px solid " + TC.stamp, padding: "16px 18px 14px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ display: "inline-block", textAlign: "center" }}>
            <div className="rb-display" style={{ color: TC.cream, fontSize: 23, fontWeight: 700, letterSpacing: 1.5 }}>{t("appName")}</div>
            <RbTagline color="#D9A441" size={15} mt={-2} />
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
            {RB_STORES.map(function (st) {
              var on = RB_STORE === st[0];
              if (!on && !rbCanSwitchStore(role)) return null;
              return <button key={st[0]} onClick={function () { if (!on && window.confirm(st[1] + " store kholein?")) rbSwitchStore(st[0]); }} style={{ padding: "4px 12px", borderRadius: 14, border: "1.5px solid " + (on ? "#D9A441" : "#6B6656"), background: on ? "#D9A441" : "transparent", color: on ? "#1C1A15" : "#D8CDA9", fontSize: 11, fontWeight: 700, cursor: on ? "default" : "pointer" }}>{st[1]} Store</button>;
            })}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {rbShowWideBtn() ? (
            <button onClick={function () { rbSetWide(!RB_WIDE); }} style={{
              background: RB_WIDE ? "#D9A441" : "transparent", border: "1.5px solid #D9A441", color: RB_WIDE ? "#1C1A15" : "#D9A441",
              fontSize: 10, fontWeight: 700, padding: "5px 9px", borderRadius: 5, cursor: "pointer"
            }}>{RB_WIDE ? "Mobile screen" : "Laptop screen"}</button>
          ) : null}
          <div style={{
            background: role === "admin" ? TC.stamp : TC.slab, color: TC.cream,
            fontSize: 10.5, fontWeight: 700, padding: "5px 10px", borderRadius: 5,
            textTransform: "uppercase", letterSpacing: "0.05em"
          }}>{(rbSessionName() ? rbSessionName() + " · " : "") + (role === "admin" ? (rbIsSuper() ? "Super Admin" : t("admin")) : t("accountant"))}</div>
          {p.onLogout ? (
            <button onClick={p.onLogout} style={{
              background: "transparent", border: "1.5px solid #6B6656", color: "#D8CDA9",
              fontSize: 10, fontWeight: 700, padding: "5px 9px", borderRadius: 5, cursor: "pointer"
            }}>Logout</button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function TabBar(p) {
  var t = p.t, tab = p.tab, setTab = p.setTab, role = p.role, duesCount = p.duesCount, permissions = p.permissions;
  var tabs = [];
  if (hasPerm(role, permissions, "tabSale")) { tabs.push({ id: "sale", label: t("navSale"), icon: "receipt" }); }
  if (hasPerm(role, permissions, "tabBills")) { tabs.push({ id: "bills", label: t("navBills"), icon: "history" }); }
  if (hasPerm(role, permissions, "stock")) {
    tabs.push({ id: "stock", label: t("navStock"), icon: "pkg" });
    } if (hasPerm(role, permissions, "wastage")) { tabs.push({ id: "wastage", label: t("navWastage"), icon: "trash" });
  }
  if (hasPerm(role, permissions, "supplier")) { tabs.push({ id: "supplier", label: t("navSupplier"), icon: "usercog" }); }
  if (hasPerm(role, permissions, "labour")) { tabs.push({ id: "labour", label: t("navLabour"), icon: "users" }); }
  if (hasPerm(role, permissions, "tabGatePass")) { tabs.push({ id: "gatepass", label: t("navGatePass"), icon: "truck" }); }
  if (hasPerm(role, permissions, "reports")) { tabs.push({ id: "book", label: t("navBook"), icon: "grid" }); }
  if (hasPerm(role, permissions, "tabDues")) { tabs.push({ id: "dues", label: t("navDues"), icon: "wallet", badge: duesCount }); }
  if (role === "admin") { tabs.push({ id: "ledger", label: "Ledger", icon: "history" }); }
  tabs.push({ id: "settings", label: t("navSettings"), icon: "gear" });
  return (
    <div className="no-print rb-nav" style={{
      position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
      width: "100%", maxWidth: RB_W, background: TC.appBg2, borderTop: "1px solid #3A362C",
      display: "flex", padding: "8px 6px 8px", zIndex: 9040,
      overflowX: "auto", scrollbarWidth: "none"
    }} >
      {tabs.map(function (it) {
        var active = tab === it.id;
        return (
          <button key={it.id} onClick={function () { setTab(it.id); }} style={{
            flex: "1 0 auto", minWidth: 50, background: "none", border: "none", display: "flex",
            flexDirection: "column", alignItems: "center", gap: 3, padding: "6px 2px",
            cursor: "pointer", position: "relative"
          }}>
            <Ico name={it.icon} size={19} color={active ? TC.stamp : "#8B8577"} strokeWidth={active ? 2.4 : 2} />
            <span style={{ fontSize: 9.5, color: active ? TC.cream : "#8B8577", fontWeight: active ? 600 : 500, whiteSpace: "nowrap" }}>{it.label}</span>
            {it.badge ? (
              <span style={{
                position: "absolute", top: 0, right: "26%", background: TC.amber, color: TC.ink,
                fontSize: 9, fontWeight: 700, borderRadius: 8, minWidth: 15, height: 15,
                display: "flex", alignItems: "center", justifyContent: "center", padding: "0 3px"
              }}>{it.badge}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
