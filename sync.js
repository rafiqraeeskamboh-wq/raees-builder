/* sync.js - Raees Builders
   Aik hi login (Firebase). Dono phone hamesha aik hi data dekhte hain.
   Purana PIN wala lock.js ab load nahi hota. */
(function () {
  "use strict";

  var root = document.getElementById("rb-root");
  if (!root) return;

  var CFG = {
    apiKey: "AIzaSyCfHmLTv04A7eogFgTV9x6oPtuZfoSrPqo",
    authDomain: "raees-builder.firebaseapp.com",
    projectId: "raees-builder",
    storageBucket: "raees-builder.firebasestorage.app",
    messagingSenderId: "344962195185",
    appId: "1:344962195185:web:6f12bf2f289d95c99b9350"
  };

  var SDK = "https://www.gstatic.com/firebasejs/10.12.5/";

  /* ye keys sirf isi phone ki hain - cloud pe nahi jatin */
  var SKIP = {
    "rb2:prefs": 1,
    "rb2:device-id": 1,
    "rb2:session-role": 1,
    "rb2:pin:admin": 1,
    "rb2:pin:accountant": 1,
    "rb2:lockHash": 1,
    "rb:draft": 1
  };

  var rawSet = localStorage.setItem.bind(localStorage);
  var rawDel = localStorage.removeItem.bind(localStorage);

  var DEV = localStorage.getItem("rb2:device-id");
  if (!DEV) {
    DEV = Math.random().toString(36).slice(2) + Date.now().toString(36);
    rawSet("rb2:device-id", DEV);
  }

  var lastTouch = 0;
  window.addEventListener("keydown", function () { lastTouch = Date.now(); }, true);
  window.addEventListener("pointerdown", function () { lastTouch = Date.now(); }, true);

  function isShared(k) {
    if (!k || SKIP[k]) return false;
    return k.indexOf("rb2:") === 0 || k.indexOf("rb:") === 0;
  }
  function toId(k) { return k.split(":").join("__"); }
  function toKey(id) { return id.split("__").join(":"); }

  /* ---------- PENDING: internet na ho to entry isi phone par mehfooz, internet aate hi cloud par ----------
     har badli hui key "pending" mein likhi jati hai (sath us ki pichli cloud wali halat = base).
     cloud par pahunch jaye to pending khatam. beech mein dusre phone ka data aaye to dono mila diye jate hain. */
  var PKEY = "rbsync:pending";
  function pRead() { try { return JSON.parse(localStorage.getItem(PKEY) || "{}") || {}; } catch (e) { return {}; } }
  function pWrite(m) { try { rawSet(PKEY, JSON.stringify(m)); } catch (e) {} }
  function pCount() { return Object.keys(pRead()).length; }
  function isPending(k) { return !!pRead()[k]; }
  function markPending(k, prev) {
    var m = pRead();
    if (!m[k]) { m[k] = { at: Date.now() }; try { rawSet("rbsync:base:" + k, prev === null ? "\u0000" : prev); } catch (e) {} }
    pWrite(m);
  }
  function getBase(k) { var b = localStorage.getItem("rbsync:base:" + k); return b === null || b === "\u0000" ? null : b; }
  function setBase(k, v) { try { rawSet("rbsync:base:" + k, v === null ? "\u0000" : v); } catch (e) {} }
  function clearPending(k) { var m = pRead(); delete m[k]; pWrite(m); rawDel("rbsync:base:" + k); }

  /* 3-tarfa milana: base (pehle), local (is phone), remote (cloud) */
  function jp(x) { try { return x === null || x === undefined || x === "" ? null : JSON.parse(x); } catch (e) { return undefined; } }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  /* aik hi bill do phone par ek saath badla (jaise ek par wasooli, dusre par advance laga) - dono ki wasooli rahe */
  function mergeItem(b, x, r) {
    if (!x || !r || typeof x !== "object" || typeof r !== "object") return x;
    if (Array.isArray(x.returns) || Array.isArray(x.uses)) return mergeAdv(b, x, r);
    if (!Array.isArray(x.payments) || !Array.isArray(r.payments)) return x;
    var bp = {}; ((b && Array.isArray(b.payments)) ? b.payments : []).forEach(function (p) { if (p && p.id != null) bp[p.id] = 1; });
    var have = {}; x.payments.forEach(function (p) { if (p && p.id != null) have[p.id] = 1; });
    var extra = r.payments.filter(function (p) { return p && p.id != null && !have[p.id] && !bp[p.id]; });
    if (!extra.length) return x;
    var add = 0, disc = 0, fromAdv = 0;
    extra.forEach(function (p) { add += Number(p.amount) || 0; disc += Number(p.discount) || 0; if (p.fromAdvance) fromAdv += Number(p.amount) || 0; });
    var tb = Math.max(0, (Number(x.totalBill) || 0) - disc);
    var na = Math.min(tb, (Number(x.advance) || 0) + add);
    var o = {}; Object.keys(x).forEach(function (k) { o[k] = x[k]; });
    o.payments = x.payments.concat(extra);
    o.totalBill = tb; o.discount = (Number(x.discount) || 0) + disc;
    o.advance = na; o.dues = Math.max(0, tb - na); o.paidInFull = o.dues <= 0;
    if (fromAdv) o.advanceUsed = (Number(x.advanceUsed) || 0) + fromAdv;
    return o;
  }
  /* advance receipt: ek phone par wapsi, dusre par bill mein laga - dono rahein */
  function mergeAdv(b, x, r) {
    var o = {}; Object.keys(x).forEach(function (k) { o[k] = x[k]; });
    var changed = false;
    ["returns", "uses"].forEach(function (f) {
      var bx = {}; ((b && Array.isArray(b[f])) ? b[f] : []).forEach(function (e) { bx[JSON.stringify(e)] = 1; });
      var have = {}; (Array.isArray(x[f]) ? x[f] : []).forEach(function (e) { have[JSON.stringify(e)] = 1; });
      var extra = (Array.isArray(r[f]) ? r[f] : []).filter(function (e) { var k = JSON.stringify(e); return !have[k] && !bx[k]; });
      if (!extra.length) return;
      changed = true;
      o[f] = (Array.isArray(x[f]) ? x[f] : []).concat(extra);
      var add = extra.reduce(function (n, e) { return n + (Number(e && e.amount) || 0); }, 0);
      if (f === "returns") o.returnedAmt = (Number(x.returnedAmt) || 0) + add; else o.used = (Number(x.used) || 0) + add;
    });
    return changed ? o : x;
  }
  function merge3(baseS, localS, remoteS) {
    var B = jp(baseS), L = jp(localS), Rm = jp(remoteS);
    if (L === undefined || Rm === undefined) return localS;
    if (Rm === null) return localS;
    if (L === null) return remoteS;
    if (typeof L === "number" && typeof Rm === "number") return JSON.stringify(Math.max(L, Rm));
    if (Array.isArray(L) && Array.isArray(Rm)) {
      var hasId = L.concat(Rm).every(function (x) { return x && typeof x === "object" && x.id != null; });
      if (!hasId) return localS;
      var bm = {}; (Array.isArray(B) ? B : []).forEach(function (x) { if (x && x.id != null) bm[x.id] = x; });
      var lm = {}; L.forEach(function (x) { lm[x.id] = x; });
      var rm = {}; Rm.forEach(function (x) { rm[x.id] = x; });
      var out = L.map(function (x) {
        var r = rm[x.id], b = bm[x.id];
        if (r && b && same(x, b) && !same(r, b)) return r; /* yahan nahi badla, wahan badla */
        if (!r && b && same(x, b)) return null;          /* wahan delete hua, yahan nahi badla */
        if (r && !same(x, r)) return mergeItem(b, x, r); /* dono jaga badla - dusre phone ki wasooli bhi rahe */
        return x;
      }).filter(function (x) { return x !== null; });
      var add = Rm.filter(function (x) { return !lm[x.id] && !bm[x.id]; }); /* wahan naya bana */
      return JSON.stringify(add.concat(out));
    }
    if (L && Rm && typeof L === "object" && typeof Rm === "object" && !Array.isArray(L) && !Array.isArray(Rm)) {
      var Bo = (B && typeof B === "object" && !Array.isArray(B)) ? B : {};
      var o = {};
      Object.keys(Rm).forEach(function (k) { o[k] = Rm[k]; });
      Object.keys(L).forEach(function (k) { if (!(k in Bo) || !same(L[k], Bo[k])) o[k] = L[k]; });
      Object.keys(Bo).forEach(function (k) { if (!(k in L) && (k in Rm) && same(Rm[k], Bo[k])) delete o[k]; });
      return JSON.stringify(o);
    }
    return localS;
  }

  var pushFn = null; /* cloud tayyar ho to set hota hai */
  /* ENTRY GHAIB HONE KA ILAJ:
     dusre phone (jaise Sajid) ki nayi entry cloud se is phone ke storage mein aa jati hai, magar khula hua
     app (jaise Rafiq ka) abhi purani list yaad rakhta hai. Rafiq koi bhi nayi entry kare to app apni puraani
     list likhta - Sajid ki entry mit jati thi. Ab: app jo list jaanta hai (appSeen) us se milan kar ke
     dusre phone ki entries hamesha bachi rehti hain. */
  var appSeen = {};
  function hasSeen(k) { return Object.prototype.hasOwnProperty.call(appSeen, k); }
  function remember(k, loc) { if (!hasSeen(k)) appSeen[k] = loc; }

  /* ---------- ENTRY HIFAZAT: jo entry ek dafa aa gayi woh kabhi gum na ho ----------
     har list (bill, kharcha, wasooli, advance, stock, labour, supplier...) se jo entry hatti hai
     us ki poori copy "gone-log" mein mehfooz hoti hai (cloud par bhi).
     - app se jaan boojh kar delete ki gayi  -> "delete" (Super Admin wapas la sakta hai)
     - bina delete ke ghaib hui (dusre phone / sync se) -> 20 second baad khud wapas list mein aa jati hai */
  var GONE = "rb2:gone-log";
  var WATCH = /^rb2:(?:rangpur:)?(advances|cash-adjust|cash-transfers|conversion-log|expenses|gate-passes|labour-payments|labour-work|labourers|parties|party-log|purchases|returns|sales|site-wastage|stock-log|supplier-payments|suppliers|wastage-log)$/;
  function idMap(str) { var a = jp(str), m = {}; if (Array.isArray(a)) a.forEach(function (x) { if (x && typeof x === "object" && x.id != null) m[String(x.id)] = x; }); return m; }
  function removedItems(oldS, newS) {
    if (oldS === newS || !oldS) return [];
    var o = idMap(oldS), n = idMap(newS), out = [];
    Object.keys(o).forEach(function (id) { if (!(id in n)) out.push(o[id]); });
    return out;
  }
  function gid() { return "g" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function goneRead() { var a = jp(localStorage.getItem(GONE)); return Array.isArray(a) ? a : []; }
  function goneWrite(a) {
    /* cloud ki aik file 1MB tak - purani hal shuda (theek / delete) pehle hatao, phir sab se purani */
    var str = JSON.stringify(a);
    while (str.length > 650000 && a.length) {
      var i = -1; for (var j = 0; j < a.length; j++) { if (a[j].st !== "check") { i = j; break; } }
      a.splice(i < 0 ? 0 : i, 1); str = JSON.stringify(a);
    }
    localStorage.setItem(GONE, str);
  }
  var checkTimer = null, onRestored = function () {};
  function logGone(k, oldS, newS, how) {
    if (!WATCH.test(k)) return;
    var gone = removedItems(oldS, newS);
    if (!gone.length) return;
    var a = goneRead(), at = Date.now();
    if (how === "delete" && gone.length > 30) {
      /* data saaf (clear) - sirf ids yaad rakho, taake ye khud wapas na aayen */
      a.push({ id: gid(), key: k, how: "clear", ids: gone.map(function (x) { return String(x.id); }), at: at, dev: DEV });
    } else {
      gone.forEach(function (x) { a.push({ id: gid(), key: k, how: how, item: x, at: at, dev: DEV, st: how === "cloud" ? "check" : "" }); });
    }
    goneWrite(a);
    if (how === "cloud") { if (checkTimer) clearTimeout(checkTimer); checkTimer = setTimeout(checkGone, 25000); }
  }
  function wasDeleted(a, k, id, since) {
    return a.some(function (r) {
      if (r.key !== k || (r.at || 0) < since - 600000) return false;
      if (r.how === "delete" && r.item && String(r.item.id) === id) return true;
      if (r.how === "clear" && r.ids && r.ids.indexOf(id) >= 0) return true;
      return false;
    });
  }
  function putBack(k, item) {
    var cur = localStorage.getItem(k), arr = jp(cur);
    if (!Array.isArray(arr)) arr = [];
    if (arr.some(function (x) { return x && String(x.id) === String(item.id); })) return false;
    remember(k, cur); /* khula app jo list jaanta hai us mein ye nahi - agli entry par bhi bachi rahe */
    rawSet(k, JSON.stringify(arr.concat([item])));
    markPending(k, cur);
    if (pushFn) pushFn(k); else pendingBadge();
    return true;
  }
  function checkGone() {
    checkTimer = null;
    if (!pushFn) return;
    var a = goneRead(), now = Date.now(), dirty = false, back = 0, tomb = tombSet();
    a.forEach(function (r) {
      if (r.how !== "cloud" || r.st !== "check" || !r.item) return;
      if (tomb[tName(r.key) + "|" + r.item.id]) { r.st = "deleted"; dirty = true; return; } /* Recycle Bin mein delete - wapas nahi */
      if (r.dev !== DEV && now - (r.at || 0) < 600000) return; /* pehle wohi phone dekhe jis par hua; 10 minute baad koi bhi */
      if (now - (r.at || 0) < 20000) return;
      var id = String(r.item.id);
      if (wasDeleted(a, r.key, id, r.at || 0)) { r.st = "deleted"; dirty = true; return; }
      if (idMap(localStorage.getItem(r.key))[id]) { r.st = "ok"; dirty = true; return; }
      if (putBack(r.key, r.item)) { r.st = "wapas"; r.back = now; back++; } else r.st = "ok";
      dirty = true;
    });
    if (dirty) goneWrite(a);
    if (back) { note(back + " gum hui entry wapas aa gayi"); onRestored(); }
  }
  /* ---------- EK DAFA: Sajid ki 06-09 Dec 2026 ki gum hui entries wapas (gone-log + Recycle Bin se) ----------
     sirf wohi entry jo ab list mein nahi; har phone par ek hi id - do dafa nahi aati */
  var RECOVER = "rbsync:recover-sajid-0609b"; /* har phone apna - har phone apni copy (backup / Recycle Bin) mein dhoonde */
  function recoverOnce() {
    if (localStorage.getItem(RECOVER)) return;
    var FROM = "2026-12-06", TO = "2026-12-09", WHO = "sajid";
    function nm(v) { return String(v || "").trim().toLowerCase(); }
    function isWho(x) { return !!x && [x.byName, x.name, x.createdByName, x.userEditedBy].some(function (n) { return nm(n) === WHO; }); }
    function inR(d) { d = String(d || "").slice(0, 10); return d >= FROM && d <= TO; }
    var n = 0;
    /* 1) puri entry jo list se hat gayi (gone-log mein poori copy) */
    goneRead().forEach(function (r) {
      if (!r || !r.item || !r.key || !WATCH.test(r.key)) return;
      if (!inR(r.item.date) || !isWho(r.item)) return;
      if (idMap(localStorage.getItem(r.key))[String(r.item.id)]) return;
      if (putBack(r.key, r.item)) n++;
    });
    /* 2) Recycle Bin ki purani halat se: entry ya bill ki wasooli jo ab nahi */
    var CK = { sales: "sales", expenses: "expenses", advances: "advances", labourPayments: "labour-payments", supplierPayments: "supplier-payments", transfers: "cash-transfers", cashAdjust: "cash-adjust", returnLog: "returns" };
    var SHARED = { "supplier-payments": 1, "cash-transfers": 1 };
    [["rb2:trash", "rb2:"], ["rb2:rangpur:trash", "rb2:rangpur:"]].forEach(function (tk) {
      var tl = jp(localStorage.getItem(tk[0])); if (!Array.isArray(tl)) return;
      tl.forEach(function (t) {
        if (!t || !t.item || !CK[t.coll]) return;
        if (/super/i.test(String(t.by || "")) || nm(t.by) === "rafiq raees") return; /* Super Admin ne jaan boojh kar hataya */
        var key = (SHARED[CK[t.coll]] ? "rb2:" : tk[1]) + CK[t.coll];
        var cur = localStorage.getItem(key), arr = jp(cur); if (!Array.isArray(arr)) return;
        var now = null; arr.forEach(function (x) { if (x && String(x.id) === String(t.item.id)) now = x; });
        if (!now) {
          if (inR(t.item.date) && isWho(t.item) && putBack(key, t.item)) n++;
          return;
        }
        if (t.coll !== "sales" || !Array.isArray(t.item.payments)) return;
        var have = {}; (now.payments || []).forEach(function (py) { if (py && py.id != null) have[py.id] = 1; });
        var miss = t.item.payments.filter(function (py) { return py && py.id != null && !have[py.id] && !py.fromAdvance && inR(py.date) && (nm(py.byName) === WHO || (!py.byName && py.by === "accountant" && nm(t.item.createdByName) === WHO)); });
        if (!miss.length) return;
        var base0 = {}; Object.keys(now).forEach(function (k) { base0[k] = now[k]; }); base0.payments = Array.isArray(now.payments) ? now.payments : [];
        var fixed = mergeItem(null, base0, { payments: miss });
        remember(key, cur);
        rawSet(key, JSON.stringify(arr.map(function (x) { return x === now ? fixed : x; })));
        markPending(key, cur);
        if (pushFn) pushFn(key);
        n += miss.length;
      });
    });
    /* 3) is phone par pade backup (data saaf karne se pehle wala) */
    var BK = { sales: 1, expenses: 1, advances: 1, "labour-payments": 1, "supplier-payments": 1, "cash-transfers": 1, "cash-adjust": 1, returns: 1 };
    try {
      Object.keys(localStorage).forEach(function (bkKey) {
        if (bkKey.indexOf("raees-backup-") !== 0) return;
        var b = jp(localStorage.getItem(bkKey)); if (!b || typeof b !== "object") return;
        var sets = [];
        if (b.data && b.store) sets.push([b.store, b.data]);
        if (b.stores) Object.keys(b.stores).forEach(function (st) { sets.push([st, b.stores[st]]); });
        sets.forEach(function (sd) {
          var pre = sd[0] === "rangpur" ? "rb2:rangpur:" : "rb2:", d = sd[1] || {};
          Object.keys(BK).forEach(function (k) {
            var old = d[k]; if (typeof old === "string") old = jp(old); if (!Array.isArray(old)) return;
            var key = (k === "supplier-payments" || k === "cash-transfers" ? "rb2:" : pre) + k;
            old.forEach(function (it) {
              if (!it || it.id == null) return;
              var cur = localStorage.getItem(key), arr = jp(cur); if (!Array.isArray(arr)) arr = [];
              var now = null; arr.forEach(function (x) { if (x && String(x.id) === String(it.id)) now = x; });
              if (!now) { if (inR(it.date) && isWho(it) && putBack(key, it)) n++; return; }
              if (k !== "sales" || !Array.isArray(it.payments)) return;
              var have = {}; (now.payments || []).forEach(function (py) { if (py && py.id != null) have[py.id] = 1; });
              var miss = it.payments.filter(function (py) { return py && py.id != null && !have[py.id] && !py.fromAdvance && inR(py.date) && (nm(py.byName) === WHO || (!py.byName && py.by === "accountant" && nm(it.createdByName) === WHO)); });
              if (!miss.length) return;
              var b0 = {}; Object.keys(now).forEach(function (q) { b0[q] = now[q]; }); b0.payments = Array.isArray(now.payments) ? now.payments : [];
              var fx = mergeItem(null, b0, { payments: miss });
              remember(key, cur); rawSet(key, JSON.stringify(arr.map(function (x) { return x === now ? fx : x; }))); markPending(key, cur); if (pushFn) pushFn(key);
              n += miss.length;
            });
          });
        });
      });
    } catch (e) {}
    try { rawSet(RECOVER, JSON.stringify({ at: Date.now(), restored: n })); } catch (e) {}
    note(n ? ("Sajid ki " + n + " gum hui entry (06-09 Dec) wapas aa gayi") : "Sajid 06-09 Dec: is phone par koi gum hui entry nahi mili", function () { var b = document.getElementById("rbNote"); if (b) b.style.display = "none"; });
    if (n) setTimeout(function () { onRestored(); }, 1500);
  }

  /* Super Admin ke liye (Settings) */
  /* DATA WAPSI (Version 274-275): 3-tarfa milan aur seedha likhna (tomb saaf, pending, cloud par) */
  window.rbMerge3 = merge3;
  window.rbWapsiPut = function (writes, tombAddIds, tombDelIds) {
    tombDel(tombDelIds || []);
    tombAdd(tombAddIds || []);
    Object.keys(writes).forEach(function (k) {
      var prev = localStorage.getItem(k), v = writes[k];
      if (prev === v) return;
      delete appSeen[k];
      logGone(k, prev, v, "delete");
      rawSet(k, v);
      watchWrite(k, v, prev, false);
      markPending(k, prev);
      if (pushFn) pushFn(k); else pendingBadge();
    });
  };
  window.rbGone = {
    list: function () { return goneRead(); },
    present: function (k, id) { return !!idMap(localStorage.getItem(k))[String(id)]; },
    restore: function (recId) {
      var a = goneRead(), r = null;
      a.forEach(function (x) { if (x.id === recId) r = x; });
      if (!r || !r.item) return false;
      var ok = putBack(r.key, r.item);
      r.st = "wapas"; r.back = Date.now(); r.byHand = 1; goneWrite(a);
      return ok;
    }
  };
  /* ---------- TIJORI (Version 273): har phone ki apni mehfooz copy - kabhi khud se nahi mitti ----------
     jo entry is phone par ek dafa aa gayi us ki copy "rbsafe:vault" mein (sirf isi phone par, cloud ki
     list ise mita nahi sakti). agar koi entry bina "Delete" dabaye list se ghaib ho jaye (purana phone,
     purana version, kamzor internet) to ~2 minute baad khud wapas aa jati hai.
     jaan boojh kar delete (Recycle Bin mein "delete", ya Super Admin ka data saaf) -> "rb2:tomb" mein
     likha jata hai (sab phones ko pata chalta hai) aur woh entry wapas nahi aati. */
  var VAULT = "rbsafe:vault", VFLAG = "rbsafe:v1", TOMB = "rb2:tomb", LEGACY_FROM = "2026-12-06";
  var COLL2KEY = { sales: "sales", stockLog: "stock-log", suppliers: "suppliers", purchases: "purchases", supplierPayments: "supplier-payments", advances: "advances", expenses: "expenses", transfers: "cash-transfers", cashAdjust: "cash-adjust", parties: "parties", partyLog: "party-log", labourers: "labourers", labourWork: "labour-work", labourPayments: "labour-payments", gatePasses: "gate-passes", wastageLog: "wastage-log", conversionLog: "conversion-log", returnLog: "returns", siteWaste: "site-wastage" };
  function tName(k) { return String(k).replace(/^rb2:(?:rangpur:)?/, ""); }
  function dayStr(off) { var d = new Date(Date.now() + (off || 0) * 86400000); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function itemDay(x) { return x && typeof x === "object" ? String(x.date || x.createdAt || "").slice(0, 10) : ""; }
  var vault = null, vTimer = null;
  function vRead() {
    if (vault) return vault;
    var v = jp(localStorage.getItem(VAULT));
    vault = (v && typeof v === "object" && !Array.isArray(v)) ? v : {};
    return vault;
  }
  function vFlush() {
    var v = vRead(), cut = dayStr(-45);
    Object.keys(v).forEach(function (k) {
      Object.keys(v[k] || {}).forEach(function (id) { var d = itemDay(v[k][id] && v[k][id].i); if (d && d < cut) delete v[k][id]; });
    });
    try { rawSet(VAULT, JSON.stringify(v)); }
    catch (e) {
      /* phone mein jagah kam - sirf pichle 15 din rakho */
      var cut2 = dayStr(-15);
      Object.keys(v).forEach(function (k) { Object.keys(v[k] || {}).forEach(function (id) { var d = itemDay(v[k][id] && v[k][id].i); if (!d || d < cut2) delete v[k][id]; }); });
      try { rawSet(VAULT, JSON.stringify(v)); } catch (e2) {}
    }
  }
  function vSave() { if (vTimer) return; vTimer = setTimeout(function () { vTimer = null; vFlush(); }, 1500); }
  function vAdd(k, str, legacy) {
    var arr = jp(str); if (!Array.isArray(arr)) return;
    var v = vRead(), m = v[k] = v[k] || {};
    arr.forEach(function (x) {
      if (!x || typeof x !== "object" || x.id == null) return;
      var id = String(x.id), e = m[id];
      m[id] = { i: x, L: (legacy && (!e || e.L)) ? 1 : 0 };
    });
    vSave();
  }
  function tombSet() {
    var s = {};
    var a = jp(localStorage.getItem(TOMB)); if (Array.isArray(a)) a.forEach(function (t) { if (t && t.id) s[t.id] = 1; });
    ["rb2:trash", "rb2:rangpur:trash"].forEach(function (tk) {
      var tl = jp(localStorage.getItem(tk)); if (!Array.isArray(tl)) return;
      tl.forEach(function (t) { if (t && t.kind === "delete" && t.item && t.item.id != null && COLL2KEY[t.coll]) s[COLL2KEY[t.coll] + "|" + t.item.id] = 1; });
    });
    return s;
  }
  function tombAdd(ids) {
    if (!ids.length) return;
    var a = jp(localStorage.getItem(TOMB)); if (!Array.isArray(a)) a = [];
    var have = {}; a.forEach(function (t) { if (t && t.id) have[t.id] = 1; });
    var at = Date.now(), add = ids.filter(function (id) { return !have[id]; }).map(function (id) { return { id: id, at: at }; });
    if (!add.length) return;
    var old = at - 50 * 86400000;
    a = a.concat(add).filter(function (t) { return t && (t.at || 0) > old; });
    if (a.length > 6000) a = a.slice(a.length - 6000);
    localStorage.setItem(TOMB, JSON.stringify(a));
  }
  function tombDel(ids) {
    var a = jp(localStorage.getItem(TOMB)); if (!Array.isArray(a) || !ids.length) return;
    var del = {}; ids.forEach(function (id) { del[id] = 1; });
    var b = a.filter(function (t) { return !(t && del[t.id]); });
    if (b.length !== a.length) localStorage.setItem(TOMB, JSON.stringify(b));
  }
  /* ---------- WASOOLI TIJORI (Version 352) ----------
     pehle sirf poori entry (bill) ki hifazat thi - bill ke andar ki wasooli (jaise #488 ki Sajid wali)
     gum ho jati to wapas nahi aati thi. ab har bill ki har wasooli ki copy is phone mein; agar bill mojood ho
     aur wasooli bina "Delete" ke ghaib ho jaye to ~2 minute baad khud wapas. jaan boojh kar delete -> tomb "pay|id". */
  var PV = "rbsafe:payvault", pv = null, pvTimer = null;
  function isSalesKey(k) { return /^rb2:(?:rangpur:)?sales$/.test(k); }
  function pvRead() { if (pv) return pv; var x = jp(localStorage.getItem(PV)); pv = (x && typeof x === "object" && !Array.isArray(x)) ? x : {}; return pv; }
  function pvFlush() {
    var v = pvRead(), cut = dayStr(-60);
    Object.keys(v).forEach(function (key) { var p = v[key] && v[key].p; var d = String((p && p.date) || "").slice(0, 10); if (!p || (d && d < cut)) delete v[key]; });
    try { rawSet(PV, JSON.stringify(v)); } catch (e) {}
  }
  function pvSave() { if (pvTimer) return; pvTimer = setTimeout(function () { pvTimer = null; pvFlush(); }, 1500); }
  function payList(str) {
    var out = [], a = jp(str); if (!Array.isArray(a)) return out;
    a.forEach(function (b) { if (b && b.id != null && Array.isArray(b.payments)) b.payments.forEach(function (p) { if (p && p.id != null) out.push({ s: String(b.id), p: p }); }); });
    return out;
  }
  function pvAdd(k, str) {
    var v = pvRead(), cut = dayStr(-60), n = 0;
    payList(str).forEach(function (x) { var d = String(x.p.date || "").slice(0, 10); if (d && d < cut) return; v[k + "|" + x.s + "|" + x.p.id] = { s: x.s, p: x.p }; n++; });
    if (n) pvSave();
  }
  function removedPays(prevS, newS) {
    var nb = idMap(newS), have = {}, out = [];
    Object.keys(nb).forEach(function (id) { (nb[id].payments || []).forEach(function (p) { if (p && p.id != null) have[String(p.id)] = 1; }); });
    payList(prevS).forEach(function (x) { if (nb[x.s] && !have[String(x.p.id)]) out.push(String(x.p.id)); });
    return out;
  }
  window.rbPayTomb = function (ids) { try { tombAdd((ids || []).filter(function (id) { return id != null; }).map(function (id) { return "pay|" + id; })); } catch (e) {} };
  function addPays(x, list) {
    var have = {}; (x.payments || []).forEach(function (p) { if (p && p.id != null) have[p.id] = 1; });
    var extra = list.filter(function (p) { return p && p.id != null && !have[p.id]; });
    if (!extra.length) return x;
    var add = 0, disc = 0, fromAdv = 0;
    extra.forEach(function (p) { add += Number(p.amount) || 0; disc += Number(p.discount) || 0; if (p.fromAdvance) fromAdv += Number(p.amount) || 0; });
    var o = {}; Object.keys(x).forEach(function (k) { o[k] = x[k]; });
    var tb = Math.max(0, (Number(x.totalBill) || 0) - disc), na = Math.min(tb, (Number(x.advance) || 0) + add);
    o.payments = (x.payments || []).concat(extra);
    o.totalBill = tb; o.discount = (Number(x.discount) || 0) + disc;
    o.advance = na; o.dues = Math.max(0, tb - na); o.paidInFull = o.dues <= 0;
    if (fromAdv) o.advanceUsed = (Number(x.advanceUsed) || 0) + fromAdv;
    return o;
  }
  function pCheck() {
    if (!pushFn) return 0;
    var v = pvRead(), tomb = tombSet(), now = Date.now(), fix = {}, dirty = false, cache = {};
    Object.keys(v).forEach(function (key) {
      var e = v[key], i1 = key.indexOf("|"), i2 = key.indexOf("|", i1 + 1);
      if (!e || !e.p || i1 < 0 || i2 < 0) { delete v[key]; dirty = true; return; }
      var k = key.slice(0, i1), sid = key.slice(i1 + 1, i2), pid = key.slice(i2 + 1);
      if (!isSalesKey(k)) return;
      if (tomb["pay|" + pid]) { delete v[key]; dirty = true; return; }
      var cur = cache[k] || (cache[k] = idMap(localStorage.getItem(k)));
      var bill = cur[sid];
      if (!bill) { if (e.miss) { delete e.miss; dirty = true; } return; } /* poora bill hi nahi - us ka hisab alag (Recycle Bin) */
      var there = (bill.payments || []).some(function (p) { return p && String(p.id) === pid; });
      if (there) { if (e.miss) { delete e.miss; dirty = true; } return; }
      if (!e.miss) { e.miss = now; dirty = true; return; }
      if (now - e.miss < 90000) return;
      ((fix[k] = fix[k] || {})[sid] = fix[k][sid] || []).push(e.p);
      delete e.miss; dirty = true;
    });
    if (dirty) pvSave();
    var back = 0, bills = [];
    Object.keys(fix).forEach(function (k) {
      var arr = jp(localStorage.getItem(k)); if (!Array.isArray(arr)) return;
      var out = arr.map(function (b) {
        if (!b || !fix[k][String(b.id)]) return b;
        var nb = addPays(b, fix[k][String(b.id)]);
        if (nb !== b) { back += nb.payments.length - (b.payments || []).length; bills.push("#" + (b.serial || "")); }
        return nb;
      });
      if (back) localStorage.setItem(k, JSON.stringify(out));
    });
    if (back) { note("Bill " + bills.join(", ") + " ki " + back + " gum hui wasooli wapas aa gayi"); onRestored(); }
    return back;
  }
  /* har likhai par: tijori mein copy; jaan boojh kar delete ho to tomb */
  function watchWrite(k, v, prev, local) {
    try {
      if (/^rb2:(?:rangpur:)?trash$/.test(k)) {
        var tl = jp(v), ids = [];
        if (Array.isArray(tl)) tl.forEach(function (t) { if (t && t.kind === "delete" && t.item && t.item.id != null && COLL2KEY[t.coll]) ids.push(COLL2KEY[t.coll] + "|" + t.item.id); });
        if (local) tombAdd(ids);
        return;
      }
      if (!WATCH.test(k)) return;
      if (isSalesKey(k)) {
        /* data saaf (Super Admin) - us mein hati wasooli wapas na aaye */
        if (local && prev && window.rbClearing) { var rp = removedPays(prev, v); if (rp.length) window.rbPayTomb(rp); }
        pvAdd(k, v);
      }
      if (local && prev && (window.rbClearing || Date.now() - lastTouch < 15000)) {
        var gone = removedItems(prev, v), now = jp(v);
        if (gone.length && (window.rbClearing || gone.length > 30 || (Array.isArray(now) && now.length === 0))) {
          tombAdd(gone.map(function (x) { return tName(k) + "|" + x.id; })); /* data saaf - wapas na aaye */
        }
      }
      if (local && Date.now() - lastTouch < 15000) {
        /* Recycle Bin se wapas laayi gayi entry - tomb se nikalo taake dobara na mite */
        var back = removedItems(v, prev || "[]");
        if (back.length) tombDel(back.map(function (x) { return tName(k) + "|" + x.id; }));
      }
      vAdd(k, v, false);
    } catch (e) {}
  }
  /* ghaib entry wapas: list mein nahi, tomb mein nahi, aur 90 second se ghaib */
  function vCheck() {
    if (!pushFn) return;
    var v = vRead(), tomb = tombSet(), now = Date.now(), back = 0, dirty = false;
    Object.keys(v).forEach(function (k) {
      if (!WATCH.test(k)) return;
      var m = v[k] || {}, cur = idMap(localStorage.getItem(k)), nm = tName(k);
      Object.keys(m).forEach(function (id) {
        var e = m[id];
        if (!e || !e.i) { delete m[id]; dirty = true; return; }
        if (cur[id]) { if (e.miss) { delete e.miss; dirty = true; } return; }
        if (tomb[nm + "|" + id]) { delete m[id]; dirty = true; return; }
        if (e.L && itemDay(e.i) < LEGACY_FROM) return; /* purani (06 Dec se pehle) - khud se nahi */
        if (!e.miss) { e.miss = now; dirty = true; return; }
        if (now - e.miss < 90000) return;
        if (putBack(k, e.i)) back++;
        delete e.miss; dirty = true;
      });
    });
    if (dirty) vSave();
    if (back) { note(back + " ghaib entry wapas aa gayi"); onRestored(); }
  }
  /* app khulte hi, cloud ka data aane se PEHLE: is phone par jo kuch para hai sab tijori mein */
  (function vBoot() {
    try {
      var legacy = !localStorage.getItem(VFLAG);
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && WATCH.test(k)) { vAdd(k, localStorage.getItem(k), legacy); if (isSalesKey(k)) pvAdd(k, localStorage.getItem(k)); }
      }
      vFlush();
      if (legacy) rawSet(VFLAG, String(Date.now()));
    } catch (e) {}
  })();

  var onStale = function () {};
  localStorage.setItem = function (k, v) {
    var prev = localStorage.getItem(k);
    if (isShared(k) && hasSeen(k) && prev !== appSeen[k]) {
      var mg = merge3(appSeen[k], v, prev);
      if (mg !== v) { appSeen[k] = v; v = mg; onStale(); } else delete appSeen[k];
    }
    if (isShared(k) && prev !== v) logGone(k, prev, v, "delete");
    rawSet(k, v);
    if (isShared(k) && prev !== v) watchWrite(k, v, prev, true);
    if (!isShared(k) || prev === v) return;
    /* app khulte waqt apni khali halat likhti hai - wo pending nahi; asal entry (touch ke baad) pending */
    if (pushFn || lastTouch > 0) markPending(k, prev);
    if (pushFn) pushFn(k); else pendingBadge();
  };
  localStorage.removeItem = function (k) {
    var prev = localStorage.getItem(k);
    if (isShared(k) && prev !== null) logGone(k, prev, null, "delete");
    rawDel(k);
    if (isShared(k) && prev !== null) watchWrite(k, "[]", prev, true);
    if (!isShared(k) || prev === null) return;
    if (pushFn || lastTouch > 0) markPending(k, prev);
    if (pushFn) pushFn(k); else pendingBadge();
  };
  function pendingBadge() {
    var n = pCount(), b = document.getElementById("rbPend");
    if (!n) { if (b) b.style.display = "none"; return; }
    if (!b) {
      b = document.createElement("div"); b.id = "rbPend";
      b.style.cssText = "position:fixed;right:10px;bottom:76px;z-index:9999;font-family:system-ui,sans-serif;padding:7px 12px;border-radius:8px;background:#7A4E12;color:#fff;font-size:12px;font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,.45)";
      document.body.appendChild(b);
      b.onclick = function () { b.style.display = "none"; }; /* dabane se chhup jaye, entry pending hi rahe gi */
    }
    b.textContent = "Internet ka intezar: " + n + " cheez pending - internet aate hi khud chali jaye gi";
    b.style.display = "block";
  }

  /* ---------- chhoti si UI ---------- */
  var CARD = "max-width:400px;margin:40px auto;padding:24px;border-radius:14px;background:#1c1c1c;color:#f3ede4;font-family:system-ui,sans-serif;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.4)";
  var IN = "width:100%;box-sizing:border-box;padding:12px;margin-bottom:10px;border-radius:8px;border:1px solid #444;background:#111;color:#fff;text-align:center;font-size:16px";
  var B1 = "width:100%;padding:12px;border:0;border-radius:8px;background:#c0392b;color:#fff;font-weight:700;font-size:15px;cursor:pointer";
  var PILL = "padding:7px 12px;border:1px solid #666;border-radius:8px;background:#242424;color:#eee;font-size:12px;font-weight:600;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.45)";

  function card(html) {
    clearCard();
    var w = document.createElement("div");
    w.id = "rbSyncCard";
    w.style.cssText = CARD;
    w.innerHTML = '<div style="font-size:20px;font-weight:800;letter-spacing:1px;margin-bottom:14px">RAEES BUILDERS</div>'
      + html
      + '<div id="rbErr" style="margin-top:8px;color:#ff8a80;font-size:13px;min-height:18px"></div>';
    root.parentNode.insertBefore(w, root);
    return w;
  }
  function clearCard() {
    var e = document.getElementById("rbSyncCard");
    if (e) e.remove();
  }
  function showApp() { root.style.display = ""; hideWait(); }

  /* intezar wali screen: beech mein ghoomta nishan + "thora intezar karein" (koi button nahi, khud update) */
  function waitScreen(msg) {
    var w = document.getElementById("rbWait");
    if (!w) {
      w = document.createElement("div");
      w.id = "rbWait";
      w.style.cssText = "position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:rgba(20,18,14,.88);font-family:system-ui,sans-serif;text-align:center;padding:20px";
      w.innerHTML = '<style>@keyframes rbSpin{to{transform:rotate(360deg)}}</style>'
        + '<div style="width:54px;height:54px;border-radius:50%;border:5px solid rgba(255,255,255,.18);border-top-color:#F2A23A;animation:rbSpin .8s linear infinite"></div>'
        + '<div id="rbWaitMsg" style="color:#fff;font-size:17px;font-weight:800;line-height:1.4"></div>'
        + '<div style="color:#E6C875;font-size:14px;font-weight:700">Thora intezar karein...</div>';
      document.body.appendChild(w);
    }
    w.querySelector("#rbWaitMsg").textContent = msg || "Aap ka mobile update ho raha hai";
    w.style.display = "flex";
  }
  function hideWait() { var w = document.getElementById("rbWait"); if (w) w.style.display = "none"; }
  function reloadWait(msg) { waitScreen(msg); setTimeout(function () { location.reload(); }, 300); }
  window.rbWaitScreen = waitScreen;

  var noteTimer = null;
  function note(txt, onTap) {
    var b = document.getElementById("rbNote");
    if (!b) {
      b = document.createElement("div");
      b.id = "rbNote";
      b.style.cssText = "position:fixed;left:10px;bottom:76px;z-index:9999;font-family:system-ui,sans-serif;" + PILL;
      document.body.appendChild(b);
    }
    b.textContent = txt;
    b.onclick = onTap || null;
    b.style.display = "block";
    if (noteTimer) clearTimeout(noteTimer);
    if (!onTap) noteTimer = setTimeout(function () { b.style.display = "none"; }, 2500);
  }

  function logoutBtn(auth) {
    return; /* side wala Logout button hata diya (app ke andar upar Logout mojood hai) */
    if (document.getElementById("rbBar")) return;
    var d = document.createElement("div");
    d.id = "rbBar";
    d.style.cssText = "position:fixed;right:10px;bottom:76px;z-index:9999;font-family:system-ui,sans-serif";
    d.innerHTML = '<button id="rbOut" style="' + PILL + '">Logout</button>';
    document.body.appendChild(d);
    d.querySelector("#rbOut").onclick = function () {
      auth.signOut().then(function () { location.reload(); });
    };
  }

  /* ---------- login screen ---------- */
  function loginCard(auth) {
    root.style.display = "none";
    hideWait();
    var w = card('<div style="margin:0 0 16px;opacity:.8;font-size:14px">Login karein</div>'
      + '<input id="rbEm" type="email" autocomplete="username" placeholder="Email" style="' + IN + '">'
      + '<input id="rbPw" type="password" autocomplete="current-password" placeholder="Password" style="' + IN + '">'
      + '<button id="rbGo" style="' + B1 + '">Login</button>');
    var e = w.querySelector("#rbErr");
    var go = w.querySelector("#rbGo");
    go.onclick = function () {
      e.textContent = "";
      go.disabled = true;
      auth.signInWithEmailAndPassword(w.querySelector("#rbEm").value.trim(), w.querySelector("#rbPw").value)
        .catch(function (err) {
          go.disabled = false;
          var c = err.code || "";
          if (c.indexOf("invalid-credential") > -1 || c.indexOf("wrong-password") > -1 || c.indexOf("user-not-found") > -1) {
            e.textContent = "Email ya password ghalat hai";
          } else if (c.indexOf("network") > -1) {
            e.textContent = "Internet nahi mil raha";
          } else {
            e.textContent = "Error: " + c;
          }
        });
    };
    w.addEventListener("keydown", function (ev) { if (ev.key === "Enter") go.click(); });
    w.querySelector("#rbEm").focus();
  }

  /* ---------- data sync ---------- */
  function begin(db, auth) {
    var col = db.collection("rb");
    /* DATA WAPSI (Version 274-275): cloud ki rozana copy (~bk__0/1/2) parho - Super Admin ka "Data wapsi" */
    window.rbCloudCopies = function () {
      var jobs = [];
      /* Version 346: bara data kai hisson (n) mein - pehla hissa purani jagah, baqi "__p__1, __p__2..." mein */
      function getDoc(s, id) { return col.doc(id).get().then(function (d) { return { s: s, d: d.exists ? (d.data() || {}) : null }; }).catch(function () { return { s: s, d: null }; }); }
      [0, 1, 2].forEach(function (s) {
        ["a", "b"].forEach(function (p) {
          jobs.push(getDoc(s, "~bk__" + s + "__" + p).then(function (m) {
            var n = m.d ? Number(m.d.n) || 1 : 1;
            if (n <= 1) return [m];
            var more = [];
            for (var i = 1; i < n; i++) more.push(getDoc(s, "~bk__" + s + "__" + p + "__" + i));
            return Promise.all(more).then(function (xs) {
              /* koi hissa na mile ya dusre din ka ho to ye copy adhoori - chhor do (galat purana data na aaye) */
              var ok = xs.every(function (x) { return x.d && x.d.day === m.d.day && x.d.at === m.d.at; });
              return ok ? [m].concat(xs) : [];
            });
          }));
        });
      });
      return Promise.all(jobs).then(function (groups) {
        var rs = [].concat.apply([], groups);
        var by = {};
        rs.forEach(function (r) {
          if (!r.d || typeof r.d.v !== "string") return;
          var o = jp(r.d.v); if (!o || typeof o !== "object") return;
          var c = by[r.s] = by[r.s] || { slot: r.s, day: r.d.day, at: 0, data: {} };
          if ((r.d.at || 0) > c.at) c.at = r.d.at || 0;
          if (r.d.day && (!c.day || r.d.day > c.day)) c.day = r.d.day;
          Object.keys(o).forEach(function (k) { c.data[k] = o[k]; });
        });
        /* bohat lambi list ke tukre (k + "\u0001" + i + "/" + n) wapas jor do */
        Object.keys(by).forEach(function (sk) {
          var dd = by[sk].data, bits = {};
          Object.keys(dd).forEach(function (k) {
            var mm = k.match(/^(.*)\u0001(\d+)\/(\d+)$/); if (!mm) return;
            (bits[mm[1]] = bits[mm[1]] || { n: Number(mm[3]), p: {} }).p[mm[2]] = dd[k]; delete dd[k];
          });
          Object.keys(bits).forEach(function (k) {
            var b = bits[k], str = "";
            for (var i = 0; i < b.n; i++) { if (typeof b.p[i] !== "string") return; str += b.p[i]; }
            dd[k] = str;
          });
        });
        return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
      });
    };
    var timers = {};
    var first = true;
    /* Guards against a real data-loss bug: the app can render (and write its
       empty starting state to localStorage) before this function's very
       first Firestore snapshot has come back and corrected local storage
       with the real cloud data. Until that first snapshot has been
       processed, local writes must NOT be pushed up - otherwise a fresh
       device/tab can silently overwrite everyone's real data with an empty
       one. Flips to true once, right after the first snapshot is handled. */
    var readyToPush = false;

    function dropTomb(k, str) {
      var a = jp(str); if (!Array.isArray(a)) return str;
      var t = tombSet(), nm = tName(k);
      var b = a.filter(function (x) { return !(x && x.id != null && t[nm + "|" + x.id]); });
      return b.length === a.length ? str : JSON.stringify(b);
    }
    /* ROZANA BACKUP (cloud par): har din ka pehla khulne wala phone poori list ki copy rakhta hai -
       pichle 3 din ki copy hamesha mojood (~bk__0/1/2). app ke data mein nahi aati, sirf bachao ke liye. */
    function dailyBackup() {
      var today = dayStr(0), slot = Math.floor(Date.now() / 86400000) % 3;
      var parts = { a: {}, b: {} }, any = false;
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || !WATCH.test(k)) continue;
        parts[k.indexOf("rb2:rangpur:") === 0 ? "b" : "a"][k] = localStorage.getItem(k); any = true;
      }
      if (!any) return;
      /* Version 346: pehle data 950,000 se bara hota to rozana copy chupke se ban'ti hi nahi thi.
         ab bara data kai hisson mein (har hissa chhota) - copy hamesha poori banti hai */
      var LIM = 280000;
      function chunks(obj) {
        var list = [], cur = {}, len = 2;
        function put(k, v) {
          var sz = k.length + JSON.stringify(v).length + 8;
          if (len + sz > LIM && Object.keys(cur).length) { list.push(cur); cur = {}; len = 2; }
          cur[k] = v; len += sz;
        }
        Object.keys(obj).forEach(function (k) {
          var v = obj[k] == null ? "" : String(obj[k]);
          if (JSON.stringify(v).length + k.length < LIM - 100) { put(k, v); return; }
          /* aik hi list bohat lambi - tukron mein */
          var PIECE = Math.floor(LIM / 3), n = Math.ceil(v.length / PIECE);
          for (var i = 0; i < n; i++) {
            if (Object.keys(cur).length) { list.push(cur); cur = {}; len = 2; }
            cur[k + "\u0001" + i + "/" + n] = v.slice(i * PIECE, (i + 1) * PIECE); len = LIM;
          }
        });
        if (Object.keys(cur).length) list.push(cur);
        return list;
      }
      Object.keys(parts).forEach(function (p) {
        var base = "~bk__" + slot + "__" + p, ref = col.doc(base);
        ref.get().then(function (doc) {
          if (doc.exists && (doc.data() || {}).day === today) return;
          var list = chunks(parts[p]), n = list.length, at = Date.now();
          if (!n) return;
          var extra = [];
          for (var i = 1; i < n; i++) extra.push(col.doc(base + "__" + i).set({ day: today, v: JSON.stringify(list[i]), n: n, i: i, dev: DEV, at: at }));
          /* pehle baqi hisse, aakhir mein pehla - pehle par aaj ki date tabhi jab sab hisse pahunch gaye */
          return Promise.all(extra).then(function () { return ref.set({ day: today, v: JSON.stringify(list[0]), n: n, dev: DEV, at: at }); });
        }).catch(function () {});
      });
    }

    function sendNow(k) {
      /* cloud par bhejne se pehle cloud ki taaza halat parho; agar beech mein kisi aur phone ne
         isi list mein entry ki ho to dono mila kar bhejo - kisi ki entry na mite (pehle seedha likh deta tha) */
      var ref = col.doc(toId(k)), orig = null, sent = null;
      return db.runTransaction(function (tx) {
        return tx.get(ref).then(function (doc) {
          orig = localStorage.getItem(k); sent = orig;
          var d = doc.exists ? (doc.data() || {}) : {};
          var remote = typeof d.v === "string" && d.v !== "" ? d.v : null;
          var hasBase = localStorage.getItem("rbsync:base:" + k) !== null;
          if (hasBase && remote !== null && remote !== orig && remote !== getBase(k)) sent = WATCH.test(k) ? dropTomb(k, merge3(getBase(k), orig, remote)) : merge3(getBase(k), orig, remote);
          /* base na ho (phone mein jagah kam / purana phone) to pehle seedha likh deta tha - cloud ki entries mit jati thin.
             ab hamesha dono mila kar (sirf jaan boojh kar delete ki hui bahar) */
          else if (!hasBase && remote !== null && remote !== orig && WATCH.test(k)) sent = dropTomb(k, merge3(null, orig, remote));
          tx.set(ref, { v: sent === null ? "" : sent, dev: DEV, at: Date.now() });
        });
      })
        .then(function () {
          var cur = localStorage.getItem(k);
          if (sent !== orig) {
            /* cloud wali dusri entries bhi is phone par le aao */
            remember(k, cur);
            if (cur === orig) { logGone(k, cur, sent, "cloud"); rawSet(k, sent); watchWrite(k, sent, cur, false); clearPending(k); }
            else { var m2 = WATCH.test(k) ? dropTomb(k, merge3(orig, cur, sent)) : merge3(orig, cur, sent); logGone(k, cur, m2, "cloud"); rawSet(k, m2); watchWrite(k, m2, cur, false); setBase(k, sent); push(k); }
            setTimeout(refresh, 2000);
          } else {
            /* cloud tak pahunch gaya - agar beech mein dobara nahi badla to pending khatam */
            if (cur === sent) clearPending(k); else setBase(k, sent);
          }
          pendingBadge();
          if (!pCount()) note("Cloud pe mehfooz");
        })
        .catch(function (err) { pendingBadge(); note("Cloud save abhi nahi hua - pending hai (" + (err.code || "") + ")"); });
    }
    function push(k) {
      if (!readyToPush) return; /* pehla cloud data aane tak ruko - pending mein mehfooz hai */
      if (timers[k]) clearTimeout(timers[k]);
      timers[k] = setTimeout(function () { timers[k] = null; sendNow(k); }, 900);
    }
    function flushPending() {
      if (!readyToPush) return Promise.resolve(); /* cloud ka pehla data aaye baghair kuch na bhejo */
      var ks = Object.keys(pRead());
      return Promise.all(ks.map(function (k) { return sendNow(k); }));
    }
    onStale = function () { setTimeout(refresh, 2000); };
    onRestored = function () { setTimeout(refresh, 2000); };
    setInterval(checkGone, 60000);
    window.addEventListener("online", function () { pendingBadge(); flushPending(); });
    setInterval(function () { if (pCount() && navigator.onLine) flushPending(); }, 60000);

    function uploadAll() {
      var keys = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (isShared(k)) keys.push(k);
      }
      keys.forEach(function (k) {
        col.doc(toId(k)).set({ v: localStorage.getItem(k), dev: DEV, at: Date.now() });
      });
    }

    /* Version 305: naya data aaya magar banda us waqt kaam kar raha tha to pehle sirf "yahan dabayein" aata tha -
       na dabaye (ya agla note us ko chhupa de) to phone purana data hi dikhata rehta (jaise Sajid ka 1,000).
       ab yaad rakha jata hai, aur jab banda 15 second ruk jaye ya app dobara khole to khud taaza ho jata hai.
       ENTRY KI HIFAZAT: save hui entry phone mein (aur pending) mehfooz rehti hai - reload se kuch nahi jata.
       jab tak kisi khane mein adhoori likhi raqam / naam para ho (abhi save nahi hua) tab tak reload nahi hota. */
    var needReload = false;
    function halfTyped() {
      var els = document.querySelectorAll("#rb-root input, #rb-root textarea");
      for (var i = 0; i < els.length; i++) {
        var e = els[i], tp = String(e.type || "").toLowerCase();
        if (tp === "date" || tp === "checkbox" || tp === "radio" || tp === "hidden" || tp === "file" || tp === "button") continue;
        if (String(e.value || "").trim() !== "") return true;
      }
      return false;
    }
    /* Version 342: "yahan dabayein" khatam - naya data aaye to khud update, beech mein "Naya data aaya hua hai, thora intezar karein".
       sirf jab koi khane mein likh raha ho (adhoori entry) tab ruk kar likhna poora hone deta hai, phir khud update. */
    function idleNow() { return !document.querySelector("input:focus, textarea:focus, select:focus") && Date.now() - lastTouch >= 3000 && !halfTyped(); }
    var NEW_MSG = "Naya data aaya hua hai";
    function refresh() {
      if (!idleNow()) {
        needReload = true;
        note("Naya data aaya hai - entry poori karein, phir khud update ho jaye ga");
        return;
      }
      reloadWait(NEW_MSG);
    }
    setInterval(function () { if (needReload && idleNow()) reloadWait(NEW_MSG); }, 3000);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible" && needReload && !document.querySelector("input:focus, textarea:focus, select:focus") && !halfTyped()) reloadWait(NEW_MSG);
    });

    /* internet kamzor ho aur cloud ka jawab na aaye to app phir bhi khul jaye - entry pending rahe gi */
    var shownEarly = false;
    setTimeout(function () { if (first) { shownEarly = true; showApp(); pendingBadge(); note("Internet kamzor - entry pending rahe gi, internet aate hi chali jaye gi"); } }, 8000);
    col.where(firebase.firestore.FieldPath.documentId(), "<", "~").onSnapshot(function (snap) {
      var changed = 0;
      snap.docChanges().forEach(function (ch) {
        if (ch.type === "removed") return;
        if (ch.doc.id.indexOf("rescue__") === 0 || ch.doc.id.charAt(0) === "~") return; /* copy / rozana backup - app ka data nahi */
        var d = ch.doc.data() || {};
        if (d.dev === DEV) return;
        if (typeof d.v !== "string") return;
        var k = toKey(ch.doc.id);
        var loc = localStorage.getItem(k);
        if (loc === d.v) { if (isPending(k)) clearPending(k); return; }
        if (isPending(k)) {
          /* is phone ki pending entry + cloud ka naya data - dono mila do, kuch zaya na ho */
          var mg = merge3(getBase(k), loc, d.v);
          if (WATCH.test(k)) mg = dropTomb(k, mg); /* Recycle Bin mein delete ki hui wapas na aaye */
          setBase(k, d.v);
          if (mg !== loc) { remember(k, loc); logGone(k, loc, mg, "cloud"); rawSet(k, mg); watchWrite(k, mg, loc, false); changed++; }
          return;
        }
        remember(k, loc);
        logGone(k, loc, d.v, "cloud");
        rawSet(k, d.v);
        watchWrite(k, d.v, loc, false);
        changed++;
      });
      if (first) {
        first = false;
        if (snap.empty) uploadAll();
        readyToPush = true;
        pushFn = push;
        window.rbCloudReady = true; /* Version 355: app ki khud-ba-khud marammat (jaise advance wasooli) sirf ab chale */
        logoutBtn(auth);
        showApp();
        var fl = flushPending();
        pendingBadge();
        setTimeout(checkGone, 25000);
        setTimeout(function () { try { recoverOnce(); } catch (e) {} }, 6000);
        setTimeout(function () { try { vCheck(); } catch (e) {} }, 40000);
        setInterval(function () { try { vCheck(); } catch (e) {} try { pCheck(); } catch (e) {} }, 60000);
        setTimeout(function () { try { dailyBackup(); } catch (e) {} }, 60000);
        setTimeout(function () { try { if (window.rbAutoWapsi) window.rbAutoWapsi(note); } catch (e) {} }, 12000);
        setTimeout(function () { try { if (window.rbAutoWapsi) window.rbAutoWapsi(note); } catch (e) {} }, 40000); /* Version 276: Himmat ka clear hua data khud wapas (ek dafa) */
        if (changed) {
          /* pending cloud par bhej kar phir reload (zyada se zyada 5 second intezar) */
          Promise.race([fl, new Promise(function (ok) { setTimeout(ok, 5000); })]).then(function () { if (shownEarly) refresh(); else reloadWait("Aap ka mobile update ho raha hai"); });
        }
        return;
      }
      if (changed) { Object.keys(pRead()).forEach(function (k) { push(k); }); refresh(); }
    }, function (err) {
      note("Cloud error: " + (err.code || ""));
      logoutBtn(auth);
      showApp();
    });
  }

  /* ---------- shuru ---------- */
  function loadScript(src) {
    return new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = ok;
      s.onerror = function () { bad(new Error(src)); };
      document.head.appendChild(s);
    });
  }

  root.style.display = "none";
  waitScreen("Aap ka mobile update ho raha hai");
  setTimeout(hideWait, 25000); /* kisi wajah se atak jaye to bhi screen hamesha ke liye na rahe */

  loadScript(SDK + "firebase-app-compat.js")
    .then(function () {
      return Promise.all([
        loadScript(SDK + "firebase-auth-compat.js"),
        loadScript(SDK + "firebase-firestore-compat.js")
      ]);
    })
    .then(function () {
      firebase.initializeApp(CFG);
      var auth = firebase.auth();
      var db = firebase.firestore();
      var running = false;
      auth.onAuthStateChanged(function (u) {
        if (u) {
          if (running) return;
          running = true;
          clearCard();
          begin(db, auth);
        } else {
          running = false;
          auth.signInWithEmailAndPassword("raees@raees.local", "161064").catch(function () { loginCard(auth); });
        }
      });
    })
    .catch(function () {
      note("Internet nahi - offline chal raha hai. Entry pending rahe gi");
      showApp();
      pendingBadge();
      /* internet wapas aaye to app dobara khul kar pending entry cloud par bhej de */
      var tried = false;
      function retry() {
        if (tried || !navigator.onLine) return;
        var busy = document.querySelector("input:focus, textarea:focus, select:focus");
        if (busy || Date.now() - lastTouch < 8000) { note("Internet aa gaya - entry poori karein, phir khud update ho jaye ga"); return; }
        tried = true; reloadWait("Naya data aa raha hai");
      }
      window.addEventListener("online", retry);
      setInterval(retry, 30000);
    });
})();
