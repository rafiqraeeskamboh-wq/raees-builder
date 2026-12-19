/* Raees Builders App v2 - bill / gate pass / receipt modals + app shell */

/* purane pemaish bill: pehle gate pass mein bill ka extra garder / slab "Extra" nishaan ke baghair ho to bill se pehchaan lo */
function rbGpInferExtra(sale, items) {
  items = items || [];
  if (!sale || !(sale.items || []).some(function (c) { return c.category === "custom"; })) return items;
  var isGS = function (it) { return it.category === "garden" || it.category === "slab"; };
  if (items.some(function (it) { return isGS(it) && (it.extra || /^extra/i.test(String(it.desc || ""))); })) return items;
  var want = {};
  sale.items.forEach(function (it) { if (isGS(it)) { var k = it.category + "|" + it.variant; want[k] = (want[k] || 0) + (Number(it.qty) || 0); } });
  var out = [];
  items.forEach(function (it) {
    if (!isGS(it)) { out.push(it); return; }
    var k = it.category + "|" + it.variant, q = Number(it.qty) || 0, take = Math.min(want[k] || 0, q);
    if (take <= 0) { out.push(it); return; }
    want[k] -= take;
    out.push(Object.assign({}, it, { qty: take, extra: true, desc: "Extra " + String(it.desc || "").replace(/^extra\s+/i, "") }));
    if (q - take > 0) out.push(Object.assign({}, it, { id: (it.id || "") + "-c", qty: q - take }));
  });
  return out;
}

/* gate pass rows: pehle garder (neeche Garder total, extra ke zikr ke sath), phir slab (neeche Slab total), aakhir mein Kul total */
function rbGpRows(days) {
  var sr = 0, rows = [], tot = { garden: { x: 0, c: 0 }, slab: { x: 0, c: 0 } };
  var isX = function (it) { return !!it.extra || /^extra/i.test(String(it.desc || "")); };
  var totRow = function (key, label, v, sub, big) { return (
    <tr key={key} style={{ borderTop: "1.5px solid " + TC.ink, borderBottom: big ? "none" : "1.5px solid " + TC.ink }}>
      <td colSpan={2} style={{ padding: "6px 4px", fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: big ? 13 : 12, color: TC.ink }}>
        {label}{sub ? <span style={{ fontWeight: 600, fontSize: 11, color: TC.inkSoft }}>{" (" + sub + ")"}</span> : null}
      </td>
      <td style={{ padding: "6px 4px", fontWeight: 800, fontSize: big ? 13 : 12, color: TC.ink, whiteSpace: "nowrap" }}>{v} nagg</td>
    </tr>
  ); };
  ["garden", "slab", "other"].forEach(function (cat) {
    var any = false;
    days.forEach(function (d, di) {
      var its = (d.items || []).filter(function (it) { return cat === "other" ? (it.category !== "garden" && it.category !== "slab") : it.category === cat; });
      if (!its.length) return;
      if (di > 0) rows.push(
        <tr key={"d" + cat + di} style={{ borderBottom: "1px solid " + TC.ink, borderTop: "1.5px solid " + TC.ink }}>
          <td colSpan={3} style={{ padding: "7px 4px", fontFamily: "Inter, sans-serif", fontWeight: 700, color: TC.slab }}>{rbDate(d.date)}{d.nos && d.nos.length ? " · #" + d.nos.join(", #") : ""}</td>
        </tr>
      );
      rbGpGroup(its).forEach(function (it, i) {
        sr++;
        rows.push(
          <tr key={(it.id || i) + "-" + cat + di} style={{ borderBottom: "1px dashed " + TC.paperLine }}>
            <td style={{ padding: "7px 4px" }}>{sr}</td>
            <td style={{ padding: "7px 4px", fontFamily: "Inter, sans-serif", fontWeight: it.extra ? 700 : 400 }}>{it.desc || "—"}</td>
            <td style={{ padding: "7px 4px", fontWeight: 700 }}>{it.qtyText}</td>
          </tr>
        );
      });
      if (cat !== "other") its.forEach(function (it) { tot[cat][isX(it) ? "x" : "c"] += Number(it.qty) || 0; });
      any = true;
    });
    if (any && cat !== "other") {
      var t = tot[cat], all = t.x + t.c;
      var sub = t.x ? ("Extra " + t.x + (t.c ? " + Chhat " + t.c : "")) : "";
      rows.push(totRow("t" + cat, cat === "garden" ? "Garder total" : "Slab total", all, sub));
    }
  });
  var g = tot.garden.x + tot.garden.c, sl = tot.slab.x + tot.slab.c;
  if (g || sl) rows.push(totRow("tkul", "Kul total", g + sl, "", true));
  return rows;
}

function BillModal(p) {
  rbUseBack(true, p.onClose);
  var showToast = p.showToast || function () {};
  var t = p.t, role = p.role, permissions = p.permissions, sale = p.sale, onClose = p.onClose, onEdit = p.onEdit, onViewGatePass = p.onViewGatePass, gatePassEntry = p.gatePassEntry;
  /* gate pass tareekh-wise: ek hi din ke chakkar ikathe, alag din alag */
  var gpDays = []; (p.gatePassList || []).forEach(function (g, gi) { var d = (gi === 0 ? (g.date || sale.date) : g.date) || sale.date; var gItems = gi === 0 ? rbGpInferExtra(sale, g.items) : (g.items || []); var last = gpDays[gpDays.length - 1]; if (last && last.date === d) { last.items = last.items.concat(gItems); if (gi > 0) last.nos.push(rbGpNo(g, sale.serial)); } else gpDays.push({ date: d, items: gItems.slice(), nos: gi > 0 ? [rbGpNo(g, sale.serial)] : [] }); });
  var shotRef = React.useRef(null), gpRef = React.useRef(null);
  var isPaid = (sale.dues || 0) <= 0;
  var isCash = sale.type === "cash";
  /* pemaish bill mein room / kitchen hon to garder / slab "Extra" - warna slab / garder ka apna naam */
  var hasRooms = (sale.items || []).some(function (it) { return it.category === "custom"; });
  /* sabqa baqaya: is customer ke pichhle bills / purana baqi jo abhi baqi hai */
  var sabqa = (function () {
    if (sale.isOpening || !p.allSales || typeof rbCustKey !== "function") return 0;
    var ck = rbCustKey(sale.customerName); if (!ck) return 0;
    var me = String(sale.createdAt || ""), mySn = Number(sale.serial) || 0;
    return p.allSales.reduce(function (n, x) {
      if (x.id === sale.id || rbCustKey(x.customerName) !== ck) return n;
      var before = x.isOpening || (x.createdAt && me ? String(x.createdAt) < me : (Number(x.serial) || 0) < mySn);
      return before ? n + Math.max(0, Number(x.dues) || 0) : n;
    }, 0);
  })();
  var userOnce = rbUserEditOk(sale, role, permissions);
  var canEdit = hasPerm(role, permissions, "editSale") || userOnce; /* cash bill bhi edit ho sakta hai (Admin); User: usi din ek dafa */
  var headers = isCash
    ? [t("sr"), t("description"), t("qty"), t("rate"), t("amount")]
    : [t("sr"), t("description"), t("qty"), t("length"), t("width"), t("sqft"), t("rate"), t("amount")];
  /* advance receipt se laga paisa: bill par poora advance (jo bill se pehle jama tha) dikhayein */
  var advInfo = (function () {
    var used = Number(sale.advanceUsed) || 0; if (used <= 0) return null;
    var all = []; try { all = rbGet("advances", []) || []; } catch (e) { all = []; }
    var before = 0, nos = [], rows = [];
    (sale.payments || []).forEach(function (pay) {
      if (!pay.fromAdvance) return;
      var x = null; all.forEach(function (a) { if (a.id === pay.fromAdvance) x = a; });
      if (!x) { before += Number(pay.amount) || 0; return; }
      rows.push({ no: x.no, date: x.date, who: rbWhoLabel(x.by, x.byName), amount: Number(x.amount) || 0, used: Number(pay.amount) || 0 });
      var prev = 0, uses = x.uses || [];
      for (var i = 0; i < uses.length; i++) { if (uses[i].saleId === sale.id) break; prev += Number(uses[i].amount) || 0; }
      before += Math.max(0, (Number(x.amount) || 0) - prev);
      if (x.no) nos.push("#" + x.no);
    });
    var cashPaid = Math.max(0, (Number(sale.advance) || 0) - used);
    var shown = cashPaid + before;
    return { shown: shown, used: used, left: Math.max(0, shown - (Number(sale.totalBill) || 0)), nos: nos.join(", "), rows: rows };
  })();
  var shownAdvance = advInfo ? advInfo.shown : sale.advance;
  var waText = t("appName") + NL + t("billNo") + ": #" + sale.serial
    + NL + t("customerName") + ": " + sale.customerName
    + NL + t("totalBill") + ": Rs " + rbMoney(sale.totalBill)
    + (sabqa > 0 ? NL + "Sabqa baqaya: Rs " + rbMoney(sabqa) + NL + "Grand total: Rs " + rbMoney((Number(sale.totalBill) || 0) + sabqa) : "")
    + NL + t("advance") + ": Rs " + rbMoney(shownAdvance)
    + (advInfo && advInfo.left > 0 ? NL + "Advance baqi (jama): Rs " + rbMoney(advInfo.left) : NL + (sabqa > 0 ? "Total Baqaya" : t("dues")) + ": Rs " + rbMoney((Number(sale.dues) || 0) + sabqa))
    + (advInfo && advInfo.rows.length ? advInfo.rows.map(function (r) { return NL + "Advance #" + (r.no || "-") + " (" + rbDate(r.date) + ") - liya: " + r.who + " - is bill mein Rs " + rbMoney(r.used); }).join("") : "");
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 9080, overflowY: "auto" }}>
      <div style={{ maxWidth: 480, margin: "0 auto", minHeight: "100vh", padding: 16 }}>
        <div className="no-print" style={{ display: "flex", justifyContent: "space-between", marginBottom: 12, gap: 8 }}>
          <button onClick={onClose} style={{ background: "none", border: "none", color: TC.cream, display: "flex", alignItems: "center", gap: 5, cursor: "pointer", fontSize: 13 }}>
            <Ico name="arrowleft" size={16} /> {t("back")}
          </button>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
            {(canEdit && p.onReturn) ? (
              <button onClick={function () { p.onReturn(sale); }} style={{ background: "transparent", border: "1.5px solid " + TC.stamp, color: TC.stamp, padding: "6px 12px", borderRadius: 7, display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 12.5, fontWeight: 600 }}>
                {t("returnLabel")}
              </button>
            ) : null}
            {p.onDelete ? (
              <button onClick={function () { p.onDelete(sale); }} style={{ background: "transparent", border: "1.5px solid " + TC.stamp, color: TC.stamp, padding: "6px 12px", borderRadius: 7, display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 12.5, fontWeight: 600 }}>
                <Ico name="trash" size={13} /> Delete
              </button>
            ) : null}
            {canEdit ? (
              <button onClick={function () { onEdit(sale); }} style={{ background: "transparent", border: "1.5px solid " + TC.amber, color: TC.amber, padding: "6px 12px", borderRadius: 7, display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 12.5, fontWeight: 600 }}>
                <Ico name="pencil" size={13} /> {t("edit")}{userOnce ? " (sirf 1 dafa)" : ""}
              </button>
            ) : null}
            <button onClick={function () { rbPrintNode(shotRef.current); }} style={{ background: TC.stamp, border: "none", color: TC.cream, padding: "7px 14px", borderRadius: 7, display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 12.5, fontWeight: 600 }}>
              <Ico name="printer" size={14} /> Bill print
            </button>
            {gatePassEntry ? (
                        <button onClick={function () { rbPrintNode(gpRef.current); }} style={{ background: TC.slab, border: "none", color: TC.cream, padding: "7px 14px", borderRadius: 7, display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 12.5, fontWeight: 600 }}>
              <Ico name="printer" size={14} /> Gate pass print
            </button>
            ) : null}
          </div>
        </div>

        {(!isCash && onViewGatePass) ? (
          <button onClick={function () { onViewGatePass(sale); }} className="no-print" style={{
            width: "100%", marginBottom: 12, padding: "12px", borderRadius: 8, border: "1.5px solid " + TC.slab,
            background: "transparent", color: TC.cream, fontSize: 13, fontWeight: 700, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 7
          }}>
            <Ico name="truck" size={15} /> {t("viewGatePass")}
          </button>
        ) : null}

        {sale.mobile ? (
          <a href={rbWa(sale.mobile, waText)} target="_blank" rel="noopener noreferrer" className="no-print" style={{
            width: "100%", marginBottom: 12, padding: "12px", borderRadius: 8, border: "none",
            background: "#25D366", color: "#0B2013", fontSize: 13, fontWeight: 700, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 7, textDecoration: "none", boxSizing: "border-box"
          }}>
            <Ico name="chat" size={15} /> {t("whatsapp")}
          </a>
        ) : null}

        <button onClick={function () { rbShareNode(shotRef.current, "bill-" + (sale.serial || "") + ".png", "", sale.mobile, function (k) { showToast(k === "busy" ? t("shareBusy") : (k === "saved" ? t("imageSaved") : t("shareFail2"))); }, false, true); }} className="no-print" style={{
          width: "100%", marginBottom: 12, padding: "12px", borderRadius: 8, border: "none",
          background: "#128C7E", color: "#FFFFFF", fontSize: 13, fontWeight: 700, cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 7, boxSizing: "border-box"
        }}>
          <Ico name="chat" size={15} /> {t("whatsappImage")}
        </button>

        <button onClick={function () { rbSaveNode(shotRef.current, "bill-" + (sale.serial || "") + ".png", function (k) { showToast(k === "busy" ? t("shareBusy") : (k === "saved" ? t("imageSaved") : t("shareFail2"))); }); }} className="no-print" style={{
          width: "100%", marginBottom: 12, padding: "10px", borderRadius: 8, border: "1.5px solid " + TC.concrete,
          background: "transparent", color: "#A39C8A", fontSize: 12.5, fontWeight: 700, cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 7, boxSizing: "border-box"
        }}>
          <Ico name="printer" size={14} /> {t("saveImage")}
        </button>

        <div className="print-area">
        <div ref={shotRef} className="rb-sec-bill" style={{
          background: TC.paper, borderRadius: 10, padding: 20, position: "relative", overflow: "hidden",
          backgroundImage: "repeating-linear-gradient(45deg, " + TC.paperDark + " 0, " + TC.paperDark + " 1px, transparent 1px, transparent 14px)"
        }}>
          <div style={{ textAlign: "center", marginTop: 8, marginBottom: 14, borderBottom: "2px solid " + TC.ink, paddingBottom: 10 }}>
            <div className="rb-display" style={{ fontSize: 22, fontWeight: 700, color: TC.ink, letterSpacing: 1 }}>{t("appName")}</div>
            <RbTagline color="#9A6A12" size={13} />
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12, fontSize: 12 }}>
            <div>
              <div style={{ color: TC.inkSoft, fontSize: 10 }}>{t("customerName")}</div>
              {/* bill par customer ka naam bara aur khoobsurat */}
              <div className="rb-display" style={{ fontWeight: 700, color: TC.ink, fontSize: 20, letterSpacing: 0.4, lineHeight: 1.2, marginTop: 1 }}>{sale.customerName}</div>
              {sale.mobile ? <div className="rb-mono" style={{ color: TC.inkSoft, fontSize: 10.5, marginTop: 2 }}>{sale.mobile}</div> : null}
            </div>
            <div style={{ textAlign: "end" }}>
              <div style={{ color: TC.inkSoft, fontSize: 10 }}>{t("billNo")}</div>
              <div className="rb-display" style={{ fontWeight: 700, color: TC.stamp, fontSize: 22, letterSpacing: 0.6, lineHeight: 1.15, display: "inline-block", border: "2px solid " + TC.stamp, borderRadius: 7, padding: "1px 10px", marginTop: 2 }}>#{sale.serial}</div>
              <div style={{ color: TC.inkSoft, fontSize: 10, marginTop: 3 }}>{rbDate(sale.date)}</div>
            </div>
          </div>

          {/* bill ke khanon (Qty, Length, Width ...) ke darmiyan halki dotted lakeer */}
          <style>{".rb-billtbl th, .rb-billtbl td { border-right: 1px dotted #B7AA86; } .rb-billtbl th:last-child, .rb-billtbl td:last-child { border-right: none; }"}</style>
          <table className="rb-billtbl" style={{ width: "100%", borderCollapse: "collapse", fontSize: 10.5 }}>
            <thead>
              <tr style={{ borderBottom: "1.5px solid " + TC.ink, borderTop: "1.5px solid " + TC.ink }}>
                {headers.map(function (h) {
                  return <th key={h} style={{ padding: "5px 3px", textAlign: "start", color: TC.inkSoft, fontWeight: 600 }}>{h}</th>;
                })}
              </tr>
            </thead>
            <tbody className="rb-mono">
              {sale.items.map(function (it, i) {
                return (
                  <tr key={it.id || i} style={{ borderBottom: "1px dashed " + TC.paperLine }}>
                    <td style={{ padding: "5px 3px" }}>{i + 1}</td>
                    <td style={{ padding: "5px 3px", fontFamily: "Inter, sans-serif" }}>{(isCash || !hasRooms) ? (hasRooms || isCash ? it.desc : (it.category === "garden" || it.category === "slab" ? variantLabel(t, it.category, it.variant) : it.desc)) : (it.category === "garden" ? "Extra Garder" : (it.category === "slab" ? "Extra Slab" : it.desc))}</td>
                    <td style={{ padding: "5px 3px" }}>{it.qty}</td>
                    {!isCash ? <td style={{ padding: "5px 3px" }}>{it.category === "slab" ? rbVariantNum("slab", it.variant) + " ft" : (it.category === "garden" ? ((it.ftOverride !== undefined && String(it.ftOverride) !== "" && Number(it.qty) > 0) ? Math.round(Number(it.ftOverride) / Number(it.qty) * 100) / 100 : (it.length || it.variant)) : it.length)}</td> : null}
                    {!isCash ? <td style={{ padding: "5px 3px" }}>{(it.category === "slab" || it.category === "garden") ? "-" : it.width}</td> : null}
                    {!isCash ? <td style={{ padding: "5px 3px" }}>{(function () { var cc = rbRowCalc(it, "area"); return cc.kind === "ft" ? (Math.round(cc.units * 100) / 100) + " ft" : (cc.kind === "nagg" ? "00" : (Number(it.sqft) || 0).toFixed(1)); })()}</td> : null}
                    <td style={{ padding: "5px 3px" }}>{rbMoney(it.rate)}</td>
                    <td style={{ padding: "5px 3px", fontWeight: 700 }}>{rbMoney(it.amount)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {(isCash && sale.labourTotal > 0) ? (
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontSize: 11, color: TC.inkSoft }}>
              <span>{t("roofLabour")}</span>
              <span className="rb-mono" style={{ fontWeight: 700, color: TC.ink }}>Rs {rbMoney(sale.labourTotal)}</span>
            </div>
          ) : null}

          <div style={{ marginTop: 14, borderTop: "2px solid " + TC.ink, paddingTop: 10 }}>
            {sale.discount > 0 ? (<TotalRow label={t("discount")} value={rbMoney(sale.discount)} />) : null}
            <TotalRow label={t("totalBill")} value={rbMoney(sale.totalBill)} bold />
            {sabqa > 0 ? <TotalRow label="Sabqa baqaya" value={rbMoney(sabqa)} accent={TC.stamp} /> : null}
            {sabqa > 0 ? <div style={{ borderTop: "1.5px solid " + TC.ink, marginTop: 2 }}><TotalRow label="Grand total" value={rbMoney((Number(sale.totalBill) || 0) + sabqa)} bold /></div> : null}
            <TotalRow label={t("advance")} value={rbMoney(shownAdvance)} />
            {(advInfo && advInfo.left > 0)
              ? <TotalRow label="Advance baqi (jama)" value={rbMoney(advInfo.left)} accent={TC.success} />
              : <TotalRow label={sabqa > 0 ? "Total Baqaya" : t("dues")} value={rbMoney((Number(sale.dues) || 0) + sabqa)} accent={((Number(sale.dues) || 0) + sabqa) > 0 ? TC.stamp : TC.success} />}
            {advInfo && advInfo.rows.length ? advInfo.rows.map(function (r, i) { return <div key={i} style={{ fontSize: 10.5, color: TC.ink, marginTop: 2 }}>{"Advance #" + (r.no || "-") + " · " + rbDate(r.date) + " · liya: "}<b>{r.who}</b>{" · Rs " + rbMoney(r.amount) + " (is bill mein Rs " + rbMoney(r.used) + ")"}</div>; })
              : (advInfo ? <div style={{ fontSize: 10.5, color: TC.inkSoft, marginTop: 2 }}>{"Advance" + (advInfo.nos ? " receipt " + advInfo.nos : "") + " se Rs " + rbMoney(advInfo.used) + " is bill mein laga"}</div> : null)}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 34 }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 10.5, color: TC.ink, fontWeight: 700, marginBottom: 3 }}>{t("preparedBy")}: {rbMadeBy(t, sale.createdBy, sale.createdByName)}</div>
              <div style={{ width: 130, borderTop: "1.5px solid " + TC.ink, marginBottom: 4 }} />
              <div style={{ fontSize: 10.5, color: TC.inkSoft }}>{t("signature")}</div>
            </div>
          </div>

          <div style={{
            position: "absolute", bottom: 20, left: 20, width: 84, height: 84, borderRadius: "50%",
            border: "3px solid " + (isPaid ? TC.success : TC.amber), display: "flex", alignItems: "center", justifyContent: "center",
            transform: "rotate(-14deg)", opacity: 0.85
          }}>
            <span className="rb-display" style={{ fontSize: 13, fontWeight: 700, color: isPaid ? TC.success : TC.amber }}>{isPaid ? t("paid") : t("due")}</span>
          </div>
        </div>

        {(sale.payments && sale.payments.length > 0) ? (
          <div className="no-print" style={{ textAlign: "center", margin: "16px 0 10px", color: "#8B8577", fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ flex: 1, borderTop: "1px dashed #6B6656" }} />
            <Ico name="history" size={13} /> {t("paymentHistory")}
            <span style={{ flex: 1, borderTop: "1px dashed #6B6656" }} />
          </div>
        ) : null}

        {(sale.payments && sale.payments.length > 0) ? (
          <div className="rb-sec-bill" style={{ background: TC.paper, borderRadius: 10, padding: 16, position: "relative", marginTop: 8 }}>
            {sale.payments.map(function (pay, i) {
              return (
                <div key={pay.id || i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 4px", borderBottom: i < sale.payments.length - 1 ? "1px dashed " + TC.paperLine : "none" }}>
                  <div className="rb-mono" style={{ fontSize: 11, color: TC.inkSoft }}>{rbDate(pay.date)}</div>
                  <div className="rb-mono" style={{ fontSize: 13, fontWeight: 700, color: TC.success }}>Rs {rbMoney(pay.amount)}</div>
                </div>
              );
            })}
          </div>
        ) : null}

        {gatePassEntry ? (
          <div className="no-print" style={{ textAlign: "center", margin: "16px 0 10px", color: "#8B8577", fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ flex: 1, borderTop: "1px dashed #6B6656" }} />
            <Ico name="truck" size={13} /> {t("gatePassTitle")}
            <span style={{ flex: 1, borderTop: "1px dashed #6B6656" }} />
          </div>
        ) : null}

        {gatePassEntry ? (
          <div ref={gpRef} className="rb-sec-gp" style={{ background: TC.paper, borderRadius: 10, padding: 20, position: "relative", marginTop: 8 }}>
            <div style={{ textAlign: "center", marginBottom: 14, borderBottom: "2px solid " + TC.ink, paddingBottom: 10 }}>
              <div className="rb-display" style={{ fontSize: 22, fontWeight: 700, color: TC.ink }}>{t("appName")}</div>
              <div style={{ fontSize: 10.5, color: TC.inkSoft, marginTop: 2 }}>{t("gatePassTitle")}</div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12, fontSize: 12 }}>
              <div>
                <div style={{ color: TC.inkSoft, fontSize: 10 }}>{t("customerName")}</div>
                <div style={{ fontWeight: 700, color: TC.ink }}>{sale.customerName}</div>
                {sale.mobile ? <div className="rb-mono" style={{ color: TC.inkSoft, fontSize: 10.5, marginTop: 2 }}>{sale.mobile}</div> : null}
              </div>
              <div style={{ textAlign: "end" }}>
                <div style={{ color: TC.inkSoft, fontSize: 10 }}>{t("gatePassNo")}</div>
                <div className="rb-mono" style={{ fontWeight: 700, color: TC.slab }}>#{gatePassEntry.serial || sale.serial}</div>
                <div style={{ color: TC.inkSoft, fontSize: 10, marginTop: 3 }}>{rbDate((gpDays.length ? gpDays[0].date : gatePassEntry.date) || sale.date)}</div>
              </div>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: "1.5px solid " + TC.ink, borderTop: "1.5px solid " + TC.ink }}>
                  {[t("sr"), t("description"), t("qty")].map(function (h) {
                    return <th key={h} style={{ padding: "7px 4px", textAlign: "start", color: TC.inkSoft, fontWeight: 600 }}>{h}</th>;
                  })}
                </tr>
              </thead>
              <tbody className="rb-mono">
                {rbGpRows(gpDays.length ? gpDays : [{ date: gatePassEntry.date, items: rbGpInferExtra(sale, gatePassEntry.items), nos: [] }])}
              </tbody>
            </table>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 40 }}>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 10.5, color: TC.ink, fontWeight: 700, marginBottom: 3 }}>{t("preparedBy")}: {gatePassEntry.createdBy ? rbMadeBy(t, gatePassEntry.createdBy, gatePassEntry.createdByName) : rbMadeBy(t, sale.createdBy, sale.createdByName)}</div>
                <div style={{ width: 130, borderTop: "1.5px solid " + TC.ink, marginBottom: 4 }} />
                <div style={{ fontSize: 10.5, color: TC.inkSoft }}>{t("signature")}</div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
      </div>
    </div>
  );
}
function GatePassBuilderModal(p) {
  var t = p.t, lang = p.lang, sale = p.sale, remainingFor = p.remainingFor, variantsFor = p.variantsFor;
  var a = React.useState("garden"), cat = a[0], setCat = a[1];
  var b = React.useState(function () { return (p.initialItems || []).map(function (it) { return Object.assign({}, it); }); });
  var cart = b[0], setCart = b[1];
  var c = React.useState(null), active = c[0], setActive = c[1];
  var d = React.useState(""), qtyInput = d[0], setQtyInput = d[1];
  var urdu = lang === "ur";
  var variants = variantsFor(cat);

  function cartQtyFor(category, variant) {
    return cart.filter(function (x) { return x.category === category && x.variant === variant; })
      .reduce(function (s, x) { return s + Number(x.qty || 0); }, 0);
  }
  function openPrompt(category, variant) { setActive({ category: category, variant: variant }); setQtyInput(""); setGpWarn(""); }
  function confirmAdd() {
    var q = Number(qtyInput);
    if (!q || q <= 0) return;
    var category = active.category, variant = active.variant;
    var desc = variantLabel(t, category, variant);
    setCart(function (prev) {
      var idx = -1;
      prev.forEach(function (x, i) { if (x.category === category && x.variant === variant) idx = i; });
      if (idx >= 0) {
        var next = prev.slice();
        next[idx] = Object.assign({}, next[idx], { qty: Number(next[idx].qty) + q });
        return next;
      }
      return prev.concat([{ id: rbUid(), category: category, variant: variant, qty: q, desc: desc }]);
    });
    setActive(null); setQtyInput("");
  }
  function removeFromCart(id) { setCart(function (x) { return x.filter(function (y) { return y.id !== id; }); }); }
  var totalPieces = cart.reduce(function (s, x) { return s + Number(x.qty || 0); }, 0);
  var title = (p.isEdit ? t("edit") : t("makeGatePass")) + " — " + sale.customerName;

  return (
    <ModalShell onClose={p.onClose} title={title}>
      {active ? (
        <div style={{ textAlign: "center", padding: "10px 4px" }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: TC.cream, marginBottom: 14 }}>{variantLabel(t, active.category, active.variant)}</div>
          <input type="number" inputMode="numeric" autoFocus value={qtyInput}
            onChange={function (e) { setQtyInput(e.target.value); }}
            onKeyDown={function (e) { if (e.key === "Enter") confirmAdd(); }}
            placeholder={t("enterQty")}
            style={Object.assign({}, rbInput(), { fontSize: 22, textAlign: "center", padding: "14px", marginBottom: 14 })} />
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={function () { setActive(null); }} style={{ flex: 1, padding: "12px", borderRadius: 8, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>{t("cancel")}</button>
            <button disabled={!(Number(qtyInput) > 0)} onClick={confirmAdd} style={{ flex: 1, padding: "12px", borderRadius: 8, border: "none", background: Number(qtyInput) > 0 ? TC.garden : "#4A4638", color: TC.cream, fontSize: 13, fontWeight: 700, cursor: Number(qtyInput) > 0 ? "pointer" : "not-allowed" }}>{t("add")}</button>
          </div>
        </div>
      ) : (
        <div>
          <div style={{ fontSize: 11.5, color: "#A39C8A", marginBottom: 12 }} className={urdu ? "rb-urdu" : ""}>{t("selectItemsToTake")}</div>
          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            {[["garden", t("garden"), TC.garden, "sprout"], ["slab", t("slab"), TC.slab, "grid"]].map(function (o) {
              var id = o[0], label = o[1], color = o[2], icon = o[3], on = cat === id;
              return (
                <button key={id} onClick={function () { setCat(id); }} style={{
                  flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                  padding: "10px 8px", borderRadius: 8, border: "2px solid " + (on ? color : "#3A362C"),
                  background: on ? color : "transparent", color: on ? TC.cream : "#A39C8A",
                  fontSize: 13, fontWeight: 600, cursor: "pointer"
                }} className={urdu ? "rb-urdu" : ""}>
                  <Ico name={icon} size={15} /> {label}
                </button>
              );
            })}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, maxHeight: 260, overflowY: "auto", marginBottom: 14 }}>
            {variants.map(function (v) {
              var inCart = cartQtyFor(cat, v);
              var remaining = remainingFor(cat, v) - inCart;
              return (
                <button key={v} onClick={function () { openPrompt(cat, v); }} style={{
                  textAlign: "start", padding: "10px 12px", borderRadius: 8,
                  border: "1.5px solid " + (inCart > 0 ? TC.garden : "#3A362C"), background: TC.appBg2, cursor: "pointer", position: "relative"
                }}>
                  <div className="rb-mono" style={{ color: TC.cream, fontSize: 15, fontWeight: 700 }}>{rbVariantNum(cat, v)}{cat === "garden" ? " ft" : ""}</div>
                  <div style={{ fontSize: 10.5, color: remaining > 0 ? "#9FBE8A" : TC.stamp, marginTop: 2 }}>{remaining} {t("inStock")}</div>
                  {inCart > 0 ? (
                    <span style={{ position: "absolute", top: 6, right: 6, background: TC.garden, color: TC.cream, fontSize: 10, fontWeight: 700, borderRadius: 10, padding: "1px 6px" }}>+{inCart}</span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {cart.length > 0 ? (
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 6, fontWeight: 600 }}>{t("selected")} ({totalPieces})</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {cart.map(function (x) {
                  return (
                    <div key={x.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: TC.appBg2, borderRadius: 7, padding: "7px 10px" }}>
                      <span style={{ fontSize: 12.5, color: TC.cream }}>{x.desc}</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span className="rb-mono" style={{ fontSize: 12.5, color: "#9FBE8A", fontWeight: 700 }}>x{x.qty}</span>
                        <button onClick={function () { removeFromCart(x.id); }} style={{ background: "none", border: "none", cursor: "pointer", color: TC.stamp, padding: 0 }}>
                          <Ico name="x" size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
          <button disabled={cart.length === 0} onClick={function () { p.onCreate(cart); }} style={{
            width: "100%", padding: "13px", borderRadius: 8, border: "none",
            background: cart.length > 0 ? TC.slab : "#4A4638", color: TC.cream, fontSize: 13.5, fontWeight: 700,
            cursor: cart.length > 0 ? "pointer" : "not-allowed"
          }} className={urdu ? "rb-urdu" : ""}>{p.isEdit ? t("updateGatePass") : t("makeGatePass")}</button>
        </div>
      )}
    </ModalShell>
  );
}

function GatePassModal(p) {
  rbUseBack(true, p.onClose);
  var showToast = p.showToast || function () {};
  var t = p.t, role = p.role, permissions = p.permissions, sale = p.sale, onClose = p.onClose, onEdit = p.onEdit;
  var items = (p.entry && Number(p.entry.trip) > 1) ? (p.items || []) : rbGpInferExtra(sale, p.items);
  var shotRef = React.useRef(null);
  var canEdit = hasPerm(role, permissions, "gatePass") && !!onEdit;
  var lines = items.map(function (it, i) { return (i + 1) + ". " + (it.desc || "—") + " — " + t("qty") + ": " + it.qty; }).join(NL);
  var waText = t("appName") + NL + t("gatePassTitle") + NL + t("gatePassNo") + ": #" + (p.entry ? rbGpNo(p.entry, sale.serial) : sale.serial)
    + NL + t("customerName") + ": " + sale.customerName + NL + t("date") + ": " + rbDate((p.entry && p.entry.date) || sale.date) + NL + NL + lines;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 9085, overflowY: "auto" }}>
      <div style={{ maxWidth: 480, margin: "0 auto", minHeight: "100vh", padding: 16 }}>
        <div className="no-print" style={{ display: "flex", justifyContent: "space-between", marginBottom: 12, gap: 8 }}>
          <button onClick={onClose} style={{ background: "none", border: "none", color: TC.cream, display: "flex", alignItems: "center", gap: 5, cursor: "pointer", fontSize: 13 }}>
            <Ico name="arrowleft" size={16} /> {t("back")}
          </button>
          <div style={{ display: "flex", gap: 8 }}>
            {canEdit ? (
              <button onClick={onEdit} style={{ background: "transparent", border: "1.5px solid " + TC.amber, color: TC.amber, padding: "6px 12px", borderRadius: 7, display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 12.5, fontWeight: 600 }}>
                <Ico name="pencil" size={13} /> {t("edit")}
              </button>
            ) : null}
            <button onClick={function () { rbPrintNode(shotRef.current); }} style={{ background: TC.slab, border: "none", color: TC.cream, padding: "7px 14px", borderRadius: 7, display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 12.5, fontWeight: 600 }}>
              <Ico name="printer" size={14} /> {t("print")}
            </button>
          </div>
        </div>

        {sale.mobile ? (
          <a href={rbWa(sale.mobile, waText)} target="_blank" rel="noopener noreferrer" className="no-print" style={{
            width: "100%", marginBottom: 12, padding: "12px", borderRadius: 8, border: "none",
            background: "#25D366", color: "#0B2013", fontSize: 13, fontWeight: 700,
            display: "flex", alignItems: "center", justifyContent: "center", gap: 7, textDecoration: "none", boxSizing: "border-box"
          }}>
            <Ico name="chat" size={15} /> {t("whatsapp")}
          </a>
        ) : null}

        <button onClick={function () { rbShareNode(shotRef.current, "gate-pass.png", waText, sale.mobile, function (k) { showToast(k === "busy" ? t("shareBusy") : (k === "saved" ? t("imageSaved") : t("shareFail2"))); }); }} className="no-print" style={{
          width: "100%", marginBottom: 12, padding: "12px", borderRadius: 8, border: "none",
          background: "#128C7E", color: "#FFFFFF", fontSize: 13, fontWeight: 700, cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 7, boxSizing: "border-box"
        }}>
          <Ico name="chat" size={15} /> {t("whatsappImage")}
        </button>

        <button onClick={function () { rbSaveNode(shotRef.current, "gate-pass.png", function (k) { showToast(k === "busy" ? t("shareBusy") : (k === "saved" ? t("imageSaved") : t("shareFail2"))); }); }} className="no-print" style={{
          width: "100%", marginBottom: 12, padding: "10px", borderRadius: 8, border: "1.5px solid " + TC.concrete,
          background: "transparent", color: "#A39C8A", fontSize: 12.5, fontWeight: 700, cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 7, boxSizing: "border-box"
        }}>
          <Ico name="printer" size={14} /> {t("saveImage")}
        </button>

        <div className="print-area" ref={shotRef} style={{ background: TC.paper, borderRadius: 10, padding: 20, position: "relative" }}>
          <div style={{ textAlign: "center", marginBottom: 14, borderBottom: "2px solid " + TC.ink, paddingBottom: 10 }}>
            <div className="rb-display" style={{ fontSize: 22, fontWeight: 700, color: TC.ink, letterSpacing: 1 }}>{t("appName")}</div>
            <RbTagline color="#9A6A12" size={13} />
            <div style={{ fontSize: 10.5, color: TC.inkSoft, marginTop: 2 }}>{t("gatePassTitle")}</div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12, fontSize: 12 }}>
            <div>
              <div style={{ color: TC.inkSoft, fontSize: 10 }}>{t("customerName")}</div>
              <div style={{ fontWeight: 700, color: TC.ink }}>{sale.customerName}</div>
              {sale.mobile ? <div className="rb-mono" style={{ color: TC.inkSoft, fontSize: 10.5, marginTop: 2 }}>{sale.mobile}</div> : null}
            </div>
            <div style={{ textAlign: "end" }}>
              <div style={{ color: TC.inkSoft, fontSize: 10 }}>{t("gatePassNo")}</div>
              <div className="rb-mono" style={{ fontWeight: 700, color: TC.slab }}>#{p.entry ? rbGpNo(p.entry, sale.serial) : sale.serial}</div>
              <div style={{ color: TC.inkSoft, fontSize: 10, marginTop: 3 }}>{rbDate((p.entry && p.entry.date) || sale.date)}</div>
            </div>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ borderBottom: "1.5px solid " + TC.ink, borderTop: "1.5px solid " + TC.ink }}>
                {[t("sr"), t("description"), t("qty")].map(function (h) {
                  return <th key={h} style={{ padding: "7px 4px", textAlign: "start", color: TC.inkSoft, fontWeight: 600 }}>{h}</th>;
                })}
              </tr>
            </thead>
            <tbody className="rb-mono">
              {rbGpRows([{ date: (p.entry && p.entry.date) || sale.date, items: items, nos: [] }])}
            </tbody>
          </table>
          {(function () {
            if (!sale || sale.type === "cash" || !sale.items || items.some(function (it) { return it.extra; })) return null;
            var ex = sale.items.filter(function (it) { return (it.category === "garden" || it.category === "slab") && Number(it.qty) > 0; });
            if (!ex.length || (p.entry && Number(p.entry.trip) > 1)) return null;
            return (
              <div style={{ marginTop: 8, padding: "6px 8px", border: "1px dashed " + TC.ink, borderRadius: 6, fontSize: 11, color: TC.ink }}>
                <div style={{ fontWeight: 700, marginBottom: 2 }}>Is gate pass mein bill ka extra maal shamil hai:</div>
                {ex.map(function (it, i) { return <div key={i} className="rb-mono">{rbExtraDesc(it)} × {it.qty}</div>; })}
              </div>
            );
          })()}
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 40 }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 10.5, color: TC.ink, fontWeight: 700, marginBottom: 3 }}>{t("preparedBy")}: {(p.entry && p.entry.createdBy) ? rbMadeBy(t, p.entry.createdBy, p.entry.createdByName || p.entry.byName) : rbMadeBy(t, sale.createdBy, sale.createdByName)}</div>
              <div style={{ width: 130, borderTop: "1.5px solid " + TC.ink, marginBottom: 4 }} />
              <div style={{ fontSize: 10.5, color: TC.inkSoft }}>{t("signature")}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReceiptLine(p) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: "1px dashed " + TC.paperLine, paddingBottom: 8 }}>
      <span style={{ fontSize: 12, color: TC.inkSoft, fontWeight: 600 }}>{p.label}</span>
      <span className="rb-mono" style={{ fontSize: p.big ? 18 : 13, fontWeight: 700, color: p.color || TC.ink }}>{p.value}</span>
    </div>
  );
}

function PaymentReceiptModal(p) {
  rbUseBack(true, p.onClose);
  var showToast = p.showToast || function () {};
  var shotRef = React.useRef(null);
  var t = p.t, data = p.data, onClose = p.onClose;
  var sale = data.sale, amount = data.amount, date = data.date;
  var isFullyPaid = (sale.dues || 0) <= 0;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 9090, overflowY: "auto" }}>
      <div style={{ maxWidth: 480, margin: "0 auto", minHeight: "100vh", padding: 16 }}>
        <div className="no-print" style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
          <button onClick={onClose} style={{ background: "none", border: "none", color: TC.cream, display: "flex", alignItems: "center", gap: 5, cursor: "pointer", fontSize: 13 }}>
            <Ico name="arrowleft" size={16} /> {t("back")}
          </button>
          <button onClick={function () { window.print(); }} style={{ background: TC.stamp, border: "none", color: TC.cream, padding: "7px 14px", borderRadius: 7, display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 12.5, fontWeight: 600 }}>
            <Ico name="printer" size={14} /> {t("print")}
          </button>
        </div>
        <button onClick={function () { rbShareNode(shotRef.current, "receipt.png", t("appName"), (p.data && p.data.mobile) || "", function (k) { showToast(k === "busy" ? t("shareBusy") : (k === "saved" ? t("imageSaved") : t("shareFail2"))); }); }} className="no-print" style={{
          width: "100%", marginBottom: 12, padding: "12px", borderRadius: 8, border: "none",
          background: "#128C7E", color: "#FFFFFF", fontSize: 13, fontWeight: 700, cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 7, boxSizing: "border-box"
        }}>
          <Ico name="chat" size={15} /> {t("whatsappImage")}
        </button>

        <button onClick={function () { rbSaveNode(shotRef.current, "receipt.png", function (k) { showToast(k === "busy" ? t("shareBusy") : (k === "saved" ? t("imageSaved") : t("shareFail2"))); }); }} className="no-print" style={{
          width: "100%", marginBottom: 12, padding: "10px", borderRadius: 8, border: "1.5px solid " + TC.concrete,
          background: "transparent", color: "#A39C8A", fontSize: 12.5, fontWeight: 700, cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 7, boxSizing: "border-box"
        }}>
          <Ico name="printer" size={14} /> {t("saveImage")}
        </button>

        <div className="print-area" ref={shotRef} style={{ background: TC.paper, borderRadius: 10, padding: 22, position: "relative" }}>
          <div style={{ textAlign: "center", marginBottom: 16, borderBottom: "2px solid " + TC.ink, paddingBottom: 10 }}>
            <div className="rb-display" style={{ fontSize: 20, fontWeight: 700, color: TC.ink, letterSpacing: 1 }}>{t("appName")}</div>
            <RbTagline color="#9A6A12" size={12} />
            <div style={{ fontSize: 11, color: TC.inkSoft, marginTop: 3 }}>{t("paymentReceiptTitle")}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <ReceiptLine label={t("customerName")} value={sale.customerName} />
            <ReceiptLine label={sale.isOpening ? t("openingBalance") : t("billNo")} value={sale.isOpening ? t("openingTag") : ("#" + sale.serial)} />
            <ReceiptLine label={t("date")} value={rbDate(date)} />
            <ReceiptLine label={t("rcTotalBaqaya")} value={"Rs " + rbMoney((Number(sale.dues) || 0) + (Number(amount) || 0) + (Number(data.discount) || 0))} />
            <ReceiptLine label={t("rcWasooli")} value={"Rs " + rbMoney(amount)} big color={TC.success} />
            <ReceiptLine label={t("rcDiscount")} value={"Rs " + rbMoney(Number(data.discount) || 0)} />
            <ReceiptLine label={t("rcBaqaya")} value={"Rs " + rbMoney(sale.dues)} big color={sale.dues > 0 ? TC.stamp : TC.success} />
          </div>
          {isFullyPaid ? (
            <div style={{ marginTop: 16, textAlign: "center", fontSize: 12, color: TC.success, fontWeight: 700 }}>{t("noDuesOnThis")}</div>
          ) : null}
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 34 }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 10.5, color: TC.ink, fontWeight: 700, marginBottom: 3 }}>{t("preparedBy")}: {rbMadeBy(t, p.by, p.byName)}</div>
              <div style={{ width: 130, borderTop: "1.5px solid " + TC.ink, marginBottom: 4 }} />
              <div style={{ fontSize: 10.5, color: TC.inkSoft }}>{t("signature")}</div>
            </div>
          </div>
          <div style={{
            position: "absolute", bottom: 20, left: 20, width: 78, height: 78, borderRadius: "50%",
            border: "3px solid " + (isFullyPaid ? TC.success : TC.amber), display: "flex", alignItems: "center", justifyContent: "center",
            transform: "rotate(-14deg)", opacity: 0.85
          }}>
            <span className="rb-display" style={{ fontSize: 12, fontWeight: 700, color: isFullyPaid ? TC.success : TC.amber }}>{isFullyPaid ? t("fullyPaid") : t("paid")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
/* ---------------- app shell ---------------- */
function ReturnModal(p) {
  rbUseBack(true, p.onClose);
  var t = p.t, sale = p.sale, onClose = p.onClose, onSave = p.onSave;
  var a = React.useState(function () {
    return (sale.items || []).map(function (it) {
      var q = Number(it.qty || 0);
      return { key: it.id || rbUid(), category: it.category, variant: it.variant,
        desc: it.desc || variantLabel(t, it.category, it.variant),
        unit: q > 0 ? Number(it.amount || 0) / q : 0, max: q, qty: "" };
    });
  }), rows = a[0], setRows = a[1];
  var b = React.useState(""), reason = b[0], setReason = b[1];
  var total = rows.reduce(function (x, r) { return x + (Number(r.qty) || 0) * r.unit; }, 0);
  var picked = rows.reduce(function (x, r) { return x + (Number(r.qty) || 0); }, 0);
  function setQty(key, v) {
    setRows(function (list) {
      return list.map(function (r) {
        if (r.key !== key) return r;
        if (v === "") return Object.assign({}, r, { qty: "" });
        var n = Number(v) || 0;
        if (n < 0) n = 0;
        if (n > r.max) n = r.max;
        return Object.assign({}, r, { qty: n });
      });
    });
  }
  function save() {
    var list = [];
    rows.forEach(function (r) {
      var q = Number(r.qty) || 0;
      if (q > 0) list.push({ category: r.category, variant: r.variant, desc: r.desc, qty: q, amount: q * r.unit });
    });
    if (!list.length) return;
    onSave(sale, list, reason);
  }
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 9090, overflowY: "auto" }}>
      <div style={{ maxWidth: 480, margin: "0 auto", minHeight: "100vh", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <button onClick={onClose} style={{ background: "none", border: "none", color: TC.cream, display: "flex", alignItems: "center", gap: 5, cursor: "pointer", fontSize: 13 }}>
            <Ico name="arrowleft" size={16} /> {t("back")}
          </button>
          <span style={{ color: TC.cream, fontWeight: 700, fontSize: 14 }}>{t("returnItems")}</span>
        </div>
        <div style={{ background: TC.paper, borderRadius: 10, padding: 14 }}>
          <div style={{ fontSize: 12.5, color: TC.inkSoft, marginBottom: 10 }}>{sale.customerName} - #{sale.serial}</div>
          {rows.map(function (r) {
            return (
              <div key={r.key} style={{ display: "flex", alignItems: "center", gap: 8, borderBottom: "1px dashed " + TC.paperLine, padding: "8px 0" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: TC.ink, fontWeight: 600 }}>{r.desc || "-"}</div>
                  <div style={{ fontSize: 11.5, color: TC.inkSoft }}>{t("qty")}: {r.max}</div>
                </div>
                <input type="number" inputMode="numeric" value={r.qty}
                  onChange={function (e) { setQty(r.key, e.target.value); }}
                  placeholder={t("returnQty")} style={Object.assign({}, rbInput(), { width: 92 })} />
              </div>
            );
          })}
          <input value={reason} onChange={function (e) { setReason(e.target.value); }} placeholder={t("returnReason")}
            style={Object.assign({}, rbInput(), { marginTop: 12 })} />
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontWeight: 700, color: TC.ink }}>
            <span>{t("returnTotal")}</span>
            <span className="rb-mono">Rs {rbMoney(total)}</span>
          </div>
          <button onClick={save} disabled={picked <= 0}
            style={{ width: "100%", marginTop: 12, background: picked > 0 ? TC.stamp : TC.concrete, color: "#FFF", border: "none", borderRadius: 8, padding: "11px 0", fontWeight: 700, fontSize: 14, cursor: picked > 0 ? "pointer" : "default" }}>
            {t("returnLabel")}
          </button>
        </div>
      </div>
    </div>
  );
}

/* Bills list se gate pass ki wapsi: sirf garder / slab, jitna gate pass mein gaya (pehle ki wapsi minus) */
function GpReturnModal(p) {
  rbUseBack(true, p.onClose);
  var t = p.t, sale = p.sale, entry = p.entry || {}, onClose = p.onClose, onSave = p.onSave, returnLog = p.returnLog || [];
  var a = React.useState(function () {
    var gone = {}, order = [];
    (entry.items || []).forEach(function (it) {
      if (it.category !== "garden" && it.category !== "slab") return;
      var k = it.category + "|" + it.variant;
      if (!(k in gone)) { gone[k] = 0; order.push({ category: it.category, variant: it.variant }); }
      gone[k] += Number(it.qty) || 0;
    });
    var back = {};
    returnLog.forEach(function (r) { if (r.saleId !== sale.id) return; (r.items || []).forEach(function (it) { var k = it.category + "|" + it.variant; back[k] = (back[k] || 0) + (Number(it.qty) || 0); }); });
    var sw = {}; (p.siteWaste || []).forEach(function (w) { if (w.saleId !== sale.id) return; var k = w.category + "|" + w.variant; sw[k] = (sw[k] || 0) + (Number(w.qty) || 0); });
    return order.map(function (o) {
      var k = o.category + "|" + o.variant, unit = 0;
      (sale.items || []).forEach(function (it) { var q = Number(it.qty) || 0; if (!unit && it.category === o.category && String(it.variant) === String(o.variant) && q > 0) unit = Number(it.amount || 0) / q; });
      return { key: k, category: o.category, variant: o.variant, desc: variantLabel(t, o.category, o.variant), unit: unit, sent: gone[k], back: back[k] || 0, max: Math.max(0, gone[k] - (back[k] || 0) - (sw[k] || 0)), qty: "" };
    });
  }), rows = a[0], setRows = a[1];
  var b = React.useState(""), reason = b[0], setReason = b[1];
  var picked = rows.reduce(function (x, r) { return x + (Number(r.qty) || 0); }, 0);
  var total = rows.reduce(function (x, r) { return x + (Number(r.qty) || 0) * r.unit; }, 0);
  function setQty(key, v) {
    setRows(function (list) { return list.map(function (r) {
      if (r.key !== key) return r;
      if (v === "") return Object.assign({}, r, { qty: "" });
      var n = Math.floor(Number(v) || 0); if (n < 0) n = 0; if (n > r.max) n = r.max;
      return Object.assign({}, r, { qty: n });
    }); });
  }
  function save() {
    var list = [];
    rows.forEach(function (r) { var q = Number(r.qty) || 0; if (q > 0) list.push({ category: r.category, variant: r.variant, desc: r.desc, qty: q, amount: Math.round(q * r.unit) }); });
    if (!list.length) return;
    onSave(sale, list, (reason ? reason + " - " : "") + "Gate pass #" + (entry.serial || sale.serial) + " wapsi");
  }
  var anyLeft = rows.some(function (r) { return r.max > 0; });
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 9090, overflowY: "auto" }}>
      <div style={{ maxWidth: 480, margin: "0 auto", minHeight: "100vh", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <button onClick={onClose} style={{ background: "none", border: "none", color: TC.cream, display: "flex", alignItems: "center", gap: 5, cursor: "pointer", fontSize: 13 }}>
            <Ico name="arrowleft" size={16} /> {t("back")}
          </button>
          <span style={{ color: TC.cream, fontWeight: 700, fontSize: 14 }}>{t("gpReturnTitle")}</span>
        </div>
        <div style={{ background: TC.paper, borderRadius: 10, padding: 14 }}>
          <div style={{ fontSize: 12.5, color: TC.ink, fontWeight: 700 }}>{sale.customerName} - #{sale.serial}</div>
          <div style={{ fontSize: 11, color: TC.inkSoft, margin: "4px 0 10px" }}>{t("gpReturnHint")}</div>
          {!anyLeft ? (<div style={{ fontSize: 12.5, color: TC.stamp, fontWeight: 600, padding: "10px 0" }}>{t("gpReturnNone")}</div>) : null}
          {rows.map(function (r) {
            return (
              <div key={r.key} style={{ display: "flex", alignItems: "center", gap: 8, borderBottom: "1px dashed " + TC.paperLine, padding: "8px 0" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: TC.ink, fontWeight: 600 }}>{r.desc || "-"}</div>
                  <div style={{ fontSize: 11, color: TC.inkSoft }}>{t("gatePassTitle")}: {r.sent}{r.back > 0 ? (" · " + t("gpReturnDone") + ": " + r.back) : ""}</div>
                </div>
                <input type="number" inputMode="numeric" value={r.qty} disabled={r.max <= 0}
                  onChange={function (e) { setQty(r.key, e.target.value); }}
                  placeholder={"0-" + r.max} style={Object.assign({}, rbInput(), { width: 92 })} />
              </div>
            );
          })}
          <input value={reason} onChange={function (e) { setReason(e.target.value); }} placeholder={t("returnReason")}
            style={Object.assign({}, rbInput(), { marginTop: 12 })} />
          {total > 0 ? (
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontWeight: 700, color: TC.ink }}>
              <span>{t("returnTotal")}</span>
              <span className="rb-mono">Rs {rbMoney(Math.round(total))}</span>
            </div>
          ) : null}
          <button onClick={save} disabled={picked <= 0}
            style={{ width: "100%", marginTop: 12, background: picked > 0 ? TC.stamp : TC.concrete, color: "#FFF", border: "none", borderRadius: 8, padding: "11px 0", fontWeight: 700, fontSize: 14, cursor: picked > 0 ? "pointer" : "default" }}>
            {t("returnLabel")}
          </button>
        </div>
      </div>
    </div>
  );
}

/* Gate pass ka maal jo site par zaya hua - sirf record (stock / bill par asar nahi) */
function SiteWasteModal(p) {
  rbUseBack(true, p.onClose);
  var t = p.t, sale = p.sale, entry = p.entry || {}, onClose = p.onClose, returnLog = p.returnLog || [], siteWaste = p.siteWaste || [];
  var mine = siteWaste.filter(function (w) { return w.saleId === sale.id; });
  function build() {
    var gone = {}, order = [];
    (entry.items || []).forEach(function (it) {
      if (it.category !== "garden" && it.category !== "slab") return;
      var k = it.category + "|" + it.variant;
      if (!(k in gone)) { gone[k] = 0; order.push({ category: it.category, variant: it.variant }); }
      gone[k] += Number(it.qty) || 0;
    });
    var back = {}, wasted = {};
    returnLog.forEach(function (r) { if (r.saleId !== sale.id) return; (r.items || []).forEach(function (it) { var k = it.category + "|" + it.variant; back[k] = (back[k] || 0) + (Number(it.qty) || 0); }); });
    mine.forEach(function (w) { var k = w.category + "|" + w.variant; wasted[k] = (wasted[k] || 0) + (Number(w.qty) || 0); });
    return order.map(function (o) {
      var k = o.category + "|" + o.variant;
      return { key: k, category: o.category, variant: o.variant, desc: variantLabel(t, o.category, o.variant), sent: gone[k], back: back[k] || 0, wasted: wasted[k] || 0, max: Math.max(0, gone[k] - (back[k] || 0) - (wasted[k] || 0)), qty: "" };
    });
  }
  var a = React.useState(build), rows = a[0], setRows = a[1];
  React.useEffect(function () { setRows(build()); }, [siteWaste.length]);
  var b = React.useState(""), reason = b[0], setReason = b[1];
  var c = React.useState(rbToday()), date = c[0], setDate = c[1];
  var picked = rows.reduce(function (x, r) { return x + (Number(r.qty) || 0); }, 0);
  function setQty(key, v) {
    setRows(function (list) { return list.map(function (r) {
      if (r.key !== key) return r;
      if (v === "") return Object.assign({}, r, { qty: "" });
      var n = Math.floor(Number(v) || 0); if (n < 0) n = 0; if (n > r.max) n = r.max;
      return Object.assign({}, r, { qty: n });
    }); });
  }
  function save() {
    var list = [];
    rows.forEach(function (r) { var q = Number(r.qty) || 0; if (q > 0) list.push({ category: r.category, variant: r.variant, qty: q }); });
    if (!list.length) return;
    p.onSave(sale, entry, list, date, reason);
  }
  var anyLeft = rows.some(function (r) { return r.max > 0; });
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 9090, overflowY: "auto" }}>
      <div style={{ maxWidth: 480, margin: "0 auto", minHeight: "100vh", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <button onClick={onClose} style={{ background: "none", border: "none", color: TC.cream, display: "flex", alignItems: "center", gap: 5, cursor: "pointer", fontSize: 13 }}>
            <Ico name="arrowleft" size={16} /> {t("back")}
          </button>
          <span style={{ color: TC.cream, fontWeight: 700, fontSize: 14 }}>{t("siteWasteTitle")}</span>
        </div>
        <div style={{ background: TC.paper, borderRadius: 10, padding: 14 }}>
          <div style={{ fontSize: 12.5, color: TC.ink, fontWeight: 700 }}>{sale.customerName} - #{sale.serial}</div>
          <div style={{ fontSize: 11, color: TC.inkSoft, margin: "4px 0 10px" }}>{t("siteWasteHint")}</div>
          {!anyLeft ? (<div style={{ fontSize: 12.5, color: TC.stamp, fontWeight: 600, padding: "10px 0" }}>{t("siteWasteNone")}</div>) : null}
          {rows.map(function (r) {
            return (
              <div key={r.key} style={{ display: "flex", alignItems: "center", gap: 8, borderBottom: "1px dashed " + TC.paperLine, padding: "8px 0" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: TC.ink, fontWeight: 600 }}>{r.desc || "-"}</div>
                  <div style={{ fontSize: 11, color: TC.inkSoft }}>{t("gatePassTitle")}: {r.sent}{r.back > 0 ? (" · " + t("gpReturnDone") + ": " + r.back) : ""}{r.wasted > 0 ? (" · " + t("siteWasteDone") + ": " + r.wasted) : ""}</div>
                </div>
                <input type="number" inputMode="numeric" value={r.qty} disabled={r.max <= 0}
                  onChange={function (e) { setQty(r.key, e.target.value); }}
                  placeholder={"0-" + r.max} style={Object.assign({}, rbInput(), { width: 92 })} />
              </div>
            );
          })}
          <input type="date" value={date} onChange={function (e) { setDate(e.target.value); }} style={Object.assign({}, rbInput(), { marginTop: 12 })} />
          <input value={reason} onChange={function (e) { setReason(e.target.value); }} placeholder={t("reason")}
            style={Object.assign({}, rbInput(), { marginTop: 8 })} />
          <button onClick={save} disabled={picked <= 0}
            style={{ width: "100%", marginTop: 12, background: picked > 0 ? TC.stamp : TC.concrete, color: "#FFF", border: "none", borderRadius: 8, padding: "11px 0", fontWeight: 700, fontSize: 14, cursor: picked > 0 ? "pointer" : "default" }}>
            {t("siteWasteSave")}
          </button>
          {mine.length > 0 ? (
            <div style={{ marginTop: 14, borderTop: "1px solid " + TC.paperLine, paddingTop: 8 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: TC.ink, marginBottom: 4 }}>{t("siteWasteOld")}</div>
              {mine.map(function (w) {
                return (
                  <div key={w.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, fontSize: 11.5, color: TC.inkSoft, padding: "4px 0" }}>
                    <span>{rbDate(w.date)} · {variantLabel(t, w.category, w.variant)} · <b style={{ color: TC.stamp }}>{w.qty}</b>{w.reason ? " · " + w.reason : ""}{w.byName ? " · " + w.byName : ""}</span>
                    {p.onDelete ? (<button onClick={function () { if (window.confirm(t("confirmDelSiteWaste"))) p.onDelete(w.id); }} style={{ background: "none", border: "none", color: TC.stamp, cursor: "pointer", padding: 2 }}><Ico name="trash" size={13} /></button>) : null}
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* pemaish bill ke room / kitchen (pemaish wali lines) gate pass mein nahi jatin - sirf asal maal */
function rbIsAreaRoom(sale, it) { return !!sale && sale.type !== "cash" && it.category === "custom"; }
function saleItemsToGateItems(sale) { return (sale.items || []).filter(function (it) { return !rbIsAreaRoom(sale, it); }).map(function (it) { var isStock = it.category === "garden" || it.category === "slab"; return { id: rbUid(), category: isStock ? it.category : "custom", variant: isStock ? it.variant : null, qty: Number(it.qty) || 0, desc: it.desc || "" }; }); } function GatePassBuilderModal(p) {
  /* List-wise gate pass: har size ke aage tadaad, bill wali tadaad pehle se bhari hoti hai */
  var t = p.t, lang = p.lang, sale = p.sale, remainingFor = p.remainingFor, variantsFor = p.variantsFor, urdu = lang === "ur";
  /* pemaish bill ka extra garder / slab (nagg / fit wala) gate pass mein khud jama hota hai - upar chhat ka maal alag likhein */
  var autoExtras = (!p.isEdit && !p.extraTrip && !p.initialItems && p.sale && p.sale.type !== "cash") ? (p.sale.items || []).filter(function (it) { return (it.category === "garden" || it.category === "slab") && Number(it.qty) > 0; }) : [];
  var init = autoExtras.length ? [] : (p.initialItems || (p.isEdit ? [] : saleItemsToGateItems(p.sale)));
  function key(c, v) { return c + "|" + v; }
  var gScope = "gp:" + (p.isEdit ? "e:" : "") + (p.extraTrip ? "t" + p.extraTrip + ":" : "") + (autoExtras.length ? "x2:" : "") + (sale.id || sale.serial || "x");
  /* is bill ka jo extra garder / slab pehle kisi gate pass mein ja chuka hai */
  var sentX = []; if (!autoExtras.length) (p.prevGps || []).forEach(function (g) { (g.items || []).forEach(function (it) { if ((it.category === "garden" || it.category === "slab") && (it.extra || /^extra/i.test(String(it.desc || "")))) sentX.push({ category: it.category, variant: it.variant, desc: /^extra/i.test(String(it.desc || "")) ? it.desc : "Extra " + variantLabel(t, it.category, it.variant), qty: Number(it.qty) || 0, gp: "#" + (g.serial || "") + ((Number(g.trip) || 1) > 1 ? "-" + g.trip : ""), date: g.date }); }); });
  function prevXQ(cc, v) { return sentX.reduce(function (n, x) { return (x.category === cc && String(x.variant) === String(v)) ? n + x.qty : n; }, 0); }
  function extraQ(cc, v) { return autoExtras.reduce(function (n, it) { return (it.category === cc && String(it.variant) === String(v)) ? n + (Number(it.qty) || 0) : n; }, 0); }
  var a = rbUseDraft(gScope, "cat", function () {
    var c0 = "garden"; init.forEach(function (it) { if (it.category === "garden") c0 = "garden"; }); if (!init.some(function (it) { return it.category === "garden"; }) && init.some(function (it) { return it.category === "slab"; })) c0 = "slab"; return c0;
  }), cat = a[0], setCat = a[1];
  var b = rbUseDraft(gScope, "qtys", function () { var m = {}; init.forEach(function (it) { if (it.category === "garden" || it.category === "slab") { var k = key(it.category, it.variant); m[k] = String((Number(m[k]) || 0) + (Number(it.qty) || 0)); } }); return m; }), qtys = b[0], setQtys = b[1];
  var c = rbUseDraft(gScope, "customs", function () { return init.filter(function (it) { return it.category === "custom"; }).map(function (it) { return Object.assign({}, it); }); }), customs = c[0], setCustoms = c[1];
  var d = React.useState(false), addingCustom = d[0], setAddingCustom = d[1];
  var e = React.useState(""), cDesc = e[0], setCDesc = e[1];
  var f = React.useState(""), cQty = f[0], setCQty = f[1];
  /* list: saare size + bill ka koi aisa size jo ab list mein na ho */
  function listFor(cc) { var l = rbBachaLast(cc, variantsFor(cc)).slice(), seen = {}; l.forEach(function (v) { seen[String(v)] = 1; }); Object.keys(qtys).forEach(function (k) { var pr = k.split("|"); if (pr[0] === cc && !seen[pr[1]]) { seen[pr[1]] = 1; l.push(pr[1]); } }); autoExtras.concat(sentX).forEach(function (x) { if (x.category === cc && x.variant != null && !seen[String(x.variant)]) { seen[String(x.variant)] = 1; l.push(String(x.variant)); } }); return l; }
  function avail(cc, v) { return Math.max(0, (remainingFor(cc, v) || 0) + (p.backQty ? p.backQty(cc, v) : 0)); }
  var rows = [], over = [];
  var seenR = {};
  ["garden", "slab"].forEach(function (cc) { listFor(cc).forEach(function (v) { var k0 = key(cc, v); seenR[k0] = 1; var q = (Number(qtys[k0]) || 0) + extraQ(cc, v); if (q > 0) { rows.push({ category: cc, variant: v, qty: q }); if (q > avail(cc, v)) over.push(variantLabel(t, cc, v)); } }); });
  autoExtras.forEach(function (it) { var k0 = key(it.category, it.variant); if (seenR[k0]) return; seenR[k0] = 1; var q = extraQ(it.category, it.variant); rows.push({ category: it.category, variant: it.variant, qty: q }); if (q > avail(it.category, it.variant)) over.push(variantLabel(t, it.category, it.variant)); });
  var totalPieces = rows.reduce(function (n, r) { return n + r.qty; }, 0) + customs.reduce(function (n, x) { return n + (Number(x.qty) || 0); }, 0);
  var canSave = (rows.length + customs.length) > 0 && over.length === 0;
  function catCount(cc) { return rows.filter(function (r) { return r.category === cc; }).length; }
  function setQ(k, v) { var n = Object.assign({}, qtys); n[k] = v; setQtys(n); }
  function create() {
    if (!canSave) return;
    var userRows = []; ["garden", "slab"].forEach(function (cc) { listFor(cc).forEach(function (v) { var q = Number(qtys[key(cc, v)]) || 0; if (q > 0) userRows.push({ category: cc, variant: v, qty: q }); }); });
    var items = userRows.map(function (r) { return { id: rbUid(), category: r.category, variant: r.variant, qty: r.qty, desc: variantLabel(t, r.category, r.variant) }; })
      .concat(autoExtras.map(function (it) { return { id: rbUid(), category: it.category, variant: it.variant, qty: Number(it.qty) || 0, desc: "Extra " + variantLabel(t, it.category, it.variant), extra: true }; }))
      .concat(customs);
    rbDraftClear(gScope);
    p.onCreate(items);
  }
  var small = Object.assign({}, rbInput(), { fontSize: 15, marginBottom: 0, padding: "8px 8px", textAlign: "center", width: 80 });
  var title = (p.isEdit ? t("edit") : t("makeGatePass")) + (p.extraTrip ? " #" + rbGpNo({ serial: sale.serial, saleId: sale.id, trip: p.extraTrip }) : "") + " — " + sale.customerName;
  return (
    <ModalShell noBackdropClose onClose={function () { if ((totalPieces - autoExtras.reduce(function (n, it) { return n + (Number(it.qty) || 0); }, 0)) > 0 && !window.confirm("Gate pass abhi save nahi hua. Band karna hai?\n(Jo likha hai wo mehfooz rahega - dobara kholne par wapas aa jayega)")) return; p.onClose(); }} title={title}>
      {autoExtras.length ? (
        <div style={{ background: "#2F3A26", border: "1.5px solid " + TC.garden, borderRadius: 8, padding: "9px 11px", marginBottom: 12 }}>
          <div style={{ fontSize: 11.5, color: "#CFE3B8", fontWeight: 700, marginBottom: 4 }}>Bill ka extra maal — gate pass mein khud jama ho jayega:</div>
          {autoExtras.map(function (it, i) { return <div key={i} className="rb-mono" style={{ fontSize: 12.5, color: TC.cream, fontWeight: 700 }}>{variantLabel(t, it.category, it.variant)} × {it.qty}</div>; })}
          <div style={{ fontSize: 10.5, color: "#A9BE96", marginTop: 4 }}>Neeche sirf chhat (room) ka maal likhein.</div>
        </div>
      ) : null}
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        {[["garden", TC.garden, "sprout"], ["slab", TC.slab, "grid"]].map(function (o) {
          var on = cat === o[0], n = catCount(o[0]);
          return <button key={o[0]} onClick={function () { setCat(o[0]); }} className={urdu ? "rb-urdu" : ""} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "10px 8px", borderRadius: 8, border: "2px solid " + (on ? o[1] : "#3A362C"), background: on ? o[1] : "transparent", color: on ? TC.cream : "#A39C8A", fontSize: 13, fontWeight: 700, cursor: "pointer" }}><Ico name={o[2]} size={15} /> {t(o[0])}{n ? " (" + n + ")" : ""}</button>;
        })}
      </div>
      <div style={{ display: "flex", gap: 6, fontSize: 10.5, color: "#A39C8A", padding: "0 2px 4px" }}>
        <div style={{ flex: 1 }}>Size</div><div style={{ width: 60, textAlign: "center" }}>{t("inStock")}</div><div style={{ width: 80, textAlign: "center" }}>{t("qty")}</div>
      </div>
      <div style={{ marginBottom: 12 }}>
        {listFor(cat).map(function (v) {
          var k = key(cat, v), q = Number(qtys[k]) || 0, av = avail(cat, v), bad = q > av, bacha = rbIsBacha(cat, v);
          return (
            <div key={k} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 6px", borderBottom: "1px dashed #3A362C", background: bacha ? RB_BACHA_BG : "transparent", borderRadius: bacha ? 6 : 0 }}>
              <div className="rb-mono" style={{ flex: 1, fontSize: 14, fontWeight: 700, color: bacha ? RB_BACHA_COLOR : (q > 0 ? "#E6C875" : TC.cream) }}>{variantLabel(t, cat, v)}{(extraQ(cat, v) + prevXQ(cat, v)) > 0 ? <span style={{ display: "inline-block", marginLeft: 6, padding: "1px 6px", borderRadius: 5, background: "#2F3A26", border: "1px solid " + TC.garden, color: "#CFE3B8", fontSize: 10.5, fontWeight: 700, fontFamily: "Inter, sans-serif" }}>Extra {extraQ(cat, v) + prevXQ(cat, v)} (pehle se)</span> : null}</div>
              <div style={{ width: 60, textAlign: "center", fontSize: 12, color: av > 0 ? "#9FBE8A" : TC.stamp }}>{av}</div>
              <input type="number" inputMode="numeric" value={qtys[k] || ""} onChange={function (ev) { setQ(k, ev.target.value); }} placeholder="0" style={Object.assign({}, small, bad ? { border: "2px solid " + TC.stamp } : {})} />
            </div>
          );
        })}
      </div>
      {customs.length ? (
        <div style={{ marginBottom: 10 }}>
          {customs.map(function (x) { return (
            <div key={x.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: TC.appBg2, borderRadius: 7, padding: "7px 10px", marginBottom: 6 }}>
              <span style={{ fontSize: 12.5, color: TC.cream }}>{x.desc}</span>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}><span className="rb-mono" style={{ fontSize: 12.5, color: "#9FBE8A", fontWeight: 700 }}>x{x.qty}</span>
                <button onClick={function () { setCustoms(customs.filter(function (y) { return y.id !== x.id; })); }} style={{ background: "none", border: "none", cursor: "pointer", color: TC.stamp, padding: 0 }}><Ico name="x" size={14} /></button></div>
            </div>); })}
        </div>
      ) : null}
      {addingCustom ? (
        <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
          <input value={cDesc} autoFocus onChange={function (ev) { setCDesc(ev.target.value); }} placeholder={t("description")} style={Object.assign({}, rbInput(), { flex: 1, marginBottom: 0 })} />
          <input type="number" inputMode="numeric" value={cQty} onChange={function (ev) { setCQty(ev.target.value); }} placeholder={t("qty")} style={Object.assign({}, small, { width: 70 })} />
          <button disabled={!cDesc.trim() || !(Number(cQty) > 0)} onClick={function () { setCustoms(customs.concat([{ id: rbUid(), category: "custom", variant: null, qty: Number(cQty), desc: cDesc.trim() }])); setCDesc(""); setCQty(""); setAddingCustom(false); }} style={{ padding: "0 12px", borderRadius: 8, border: "none", background: (cDesc.trim() && Number(cQty) > 0) ? TC.garden : "#4A4638", color: TC.cream, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>{t("add")}</button>
        </div>
      ) : (
        <button onClick={function () { setAddingCustom(true); }} className={urdu ? "rb-urdu" : ""} style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1.5px dashed #6B6656", background: "transparent", color: "#A39C8A", fontSize: 12.5, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginBottom: 12 }}><Ico name="plus" size={14} /> {t("customItem")}</button>
      )}
      {rows.length ? (
        <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 10, fontSize: 12, color: "#D8CDA9" }}>
          {rows.map(function (r) { var bacha = rbIsBacha(r.category, r.variant), xq = extraQ(r.category, r.variant), cq = r.qty - xq; return <div key={key(r.category, r.variant)} style={{ color: bacha ? RB_BACHA_COLOR : "#D8CDA9" }}>{variantLabel(t, r.category, r.variant)} — {xq && cq ? "Extra " + xq + " + Chhat " + cq + " = " + r.qty : (xq ? "Extra " + xq : r.qty)}</div>; })}
          <div style={{ marginTop: 6, fontWeight: 700, color: TC.cream }}>{t("selected")}: {totalPieces} {t("pieces")}</div>
        </div>
      ) : null}
      {over.length ? <div style={{ background: TC.stamp, color: TC.cream, borderRadius: 7, padding: "7px 10px", fontSize: 11.5, fontWeight: 700, marginBottom: 10 }}>{t("stockShort")}: {over.join(", ")}</div> : null}
      <button disabled={!canSave} onClick={create} className={urdu ? "rb-urdu" : ""} style={{ width: "100%", padding: "13px", borderRadius: 8, border: "none", background: canSave ? TC.slab : "#4A4638", color: TC.cream, fontSize: 13.5, fontWeight: 700, cursor: canSave ? "pointer" : "not-allowed" }}>{p.isEdit ? t("updateGatePass") : t("makeGatePass")}</button>
    </ModalShell>
  );
}
 function PinPromptModal(p) { rbUseBack(true, p.onCancel); var s1 = React.useState(""), val = s1[0], setVal = s1[1]; var s2 = React.useState(""), err = s2[0], setErr = s2[1]; function submit() { if (!val) return; if (p.onSubmit(val)) { setErr(""); setVal(""); } else { setErr("Galat PIN"); setVal(""); } } return (<div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", zIndex: 300, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}><div style={{ background: TC.appBg2, borderRadius: 14, padding: 20, width: "100%", maxWidth: 320 }}><div style={{ fontSize: 15, fontWeight: 700, color: TC.cream, marginBottom: 10 }}>{p.title}</div><input type="password" inputMode="numeric" maxLength={6} value={val} onChange={function (e) { setVal(e.target.value.replace(/\D/g, "")); }} onKeyDown={function (e) { if (e.key === "Enter") submit(); }} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 18, letterSpacing: 4, textAlign: "center", marginBottom: 8 }} autoFocus />{err ? <div style={{ color: "#ff8a80", fontSize: 12, marginBottom: 8 }}>{err}</div> : null}<div style={{ display: "flex", gap: 8 }}><button onClick={p.onCancel} style={{ flex: 1, padding: 10, borderRadius: 8, border: "2px solid #3A362C", background: "transparent", color: "#A39C8A", fontWeight: 600 }}>Cancel</button><button onClick={submit} style={{ flex: 1, padding: 10, borderRadius: 8, border: "none", background: TC.stamp, color: TC.cream, fontWeight: 700 }}>Unlock</button></div></div></div>); }
function StartupPinGate(p) {
  var s1 = React.useState(""), val = s1[0], setVal = s1[1];
  var s2 = React.useState(""), err = s2[0], setErr = s2[1];
  var s3 = React.useState(""), who = s3[0], setWho = s3[1];
  var people = (rbGet("security", {}).people || []).filter(function (x) { return !(p.deviceLocked && x.role === "admin"); });
  var sel = people.filter(function (x) { return x.id === who; })[0];
  function submit() { if (!val) return; if (p.onSubmit(val, who)) { setErr(""); setVal(""); rbAutoBioForAdmin(); } else { setErr("Galat PIN"); setVal(""); } }
  /* login screen khulte hi fingerprint khud maange (agar is phone par on hai) */
  React.useEffect(function () {
    if (!p.onBioLogin || !rbBioSupported() || !rbBioGet()) return;
    var tm = setTimeout(function () { rbBioVerify().then(function (b) { if (!p.onBioLogin(b)) setErr("Is phone par is role ka fingerprint login band hai - PIN darj karein"); }).catch(function () {}); }, 400);
    return function () { clearTimeout(tm); };
  }, []);
  return (
    <div style={{ position: "fixed", inset: 0, background: TC.appBg, zIndex: 300, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, overflowY: "auto" }}>
      <div style={{ background: TC.appBg2, borderRadius: 14, padding: 24, width: "100%", maxWidth: 340, textAlign: "center" }}>
        <div style={{ fontSize: 17, fontWeight: 700, color: TC.cream, marginBottom: 4 }}>Raees Builders</div>
        <div style={{ fontSize: 13, color: "#A39C8A", marginBottom: 14 }}>{sel ? (sel.name + " - apna PIN darj karein") : (people.length ? "Apna naam chunein, phir PIN darj karein" : (p.deviceLocked ? "User PIN darj karein" : "Login karne ke liye apna PIN darj karein"))}</div>
        {people.length ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center", marginBottom: 14 }}>
            {people.map(function (x) {
              var on = who === x.id;
              return <button key={x.id} onClick={function () { setWho(on ? "" : x.id); setErr(""); }} style={{ padding: "8px 12px", borderRadius: 16, border: "1.5px solid " + (on ? "#D9A441" : "#3A362C"), background: on ? "#D9A441" : "transparent", color: on ? "#1C1A15" : TC.cream, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>{x.name} <span style={{ fontWeight: 500, opacity: 0.75, fontSize: 11 }}>({x.role === "admin" ? "Admin" : "User"}{x.store ? " · " + (x.store === "rangpur" ? "Rangpur" : "Himmat") : ""})</span></button>;
            })}
          </div>
        ) : null}
        <input type="password" inputMode="numeric" maxLength={6} value={val} onChange={function (e) { setVal(e.target.value.replace(/\D/g, "")); }} onKeyDown={function (e) { if (e.key === "Enter") submit(); }} style={{ width: "100%", padding: "12px 14px", borderRadius: 8, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 20, letterSpacing: 6, textAlign: "center", marginBottom: 10, boxSizing: "border-box" }} autoFocus />
        {err ? <div style={{ color: "#ff8a80", fontSize: 12, marginBottom: 10 }}>{err}</div> : null}
        <button onClick={submit} style={{ width: "100%", padding: 12, borderRadius: 8, border: "none", background: TC.stamp, color: TC.cream, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>Login</button>
        {p.onBioLogin && rbBioSupported() && rbBioGet() ? (<button onClick={function () { setErr(""); rbBioVerify().then(function (b) { if (!p.onBioLogin(b)) setErr("Is phone par is role ka fingerprint login band hai - PIN darj karein"); }).catch(function () { setErr("Fingerprint match nahi hua - dobara try karein ya PIN darj karein"); }); }} style={{ width: "100%", padding: 12, marginTop: 10, borderRadius: 8, border: "2px solid #D9A441", background: "transparent", color: "#D9A441", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>Fingerprint se login{rbBioGet().name ? " (" + rbBioGet().name + ")" : ""}</button>) : null}
        {p.deviceLocked ? (<button onClick={p.onUnlockRequest} style={{ width: "100%", padding: 8, marginTop: 10, border: "none", background: "transparent", color: "#6B6656", fontSize: 11.5, cursor: "pointer", textDecoration: "underline" }}>Admin? Is device ko unlock karein</button>) : null}
      </div>
    </div>
  );
}

function RaeesBuilderApp() {
  var la = React.useState(function () { var pr = rbGet("prefs", {}); return pr.lang || "en"; }), lang = la[0], setLang = la[1];
  var ro = React.useState(function () { var sr = rbSS.getItem(RB_SESSION_ROLE_KEY); if (sr === "admin" || sr === "accountant") return sr; var pr = rbGet("prefs", {}); return pr.role || "admin"; }), role = ro[0], setRole = ro[1]; var pm = React.useState(function () { var pr = rbGet("prefs", {}); var shared = rbGet("permissions", null); return Object.assign({}, DEFAULT_PERMISSIONS, (shared || pr.permissions || {})); }), permissions = pm[0], setPermissions = pm[1]; function can(feature) { return hasPerm(role, permissions, feature); } function togglePermission(feature, value) { setPermissions(function (prev) { var next = Object.assign({}, prev); next[feature] = value; return next; }); } var secS = React.useState(function () { return rbGet("security", {}); }), security = secS[0], setSecurity = secS[1]; function rbCanManagePins() { return rbIsSuper() || !(security && security.superPin); } function setUserPin(pin) { if (!rbCanManagePins()) return; var next = Object.assign({}, security, { userPin: pin }); setSecurity(next); rbSet("security", next); showToast("PIN save ho gaya"); } function setAdminPin(pin) { if (!rbCanManagePins()) return; var next2 = Object.assign({}, security, { adminPin: pin }); setSecurity(next2); rbSet("security", next2); showToast("PIN save ho gaya"); } function setSuperPin(pin) { var next3 = Object.assign({}, security, { superPin: pin }); setSecurity(next3); rbSet("security", next3); rbSS.setItem("rb2-session-super", "1"); showToast("Super Admin PIN save ho gaya"); } function setPeople(list) { var cur4 = (rbGet("security", {}) || {}).people || security.people || []; if (!rbCanManagePins() && (list.length > cur4.length || list.some(function (x) { var o = cur4.filter(function (y) { return y.id === x.id; })[0]; return !o || o.pin !== x.pin || o.role !== x.role; }))) return; var next4 = Object.assign({}, rbGet("security", {}), security, { people: list }); setSecurity(next4); rbSet("security", next4); showToast("Save ho gaya"); }
  var pmS = React.useState(false), pinModalOpen = pmS[0], setPinModalOpen = pmS[1];
  function confirmUserPin(pin) { var sec = rbGet("security", {}); if (sec.userPin && pin === sec.userPin) { rbSS.removeItem("rb2-session-super"); rbSS.removeItem("rb2-session-name"); rbSS.setItem(RB_SESSION_ROLE_KEY, "accountant"); setRole("accountant"); if (tab === "wastage") setTab("sale"); setPinModalOpen(false); return true; } return false; }
  var apmS = React.useState(false), adminPinModalOpen = apmS[0], setAdminPinModalOpen = apmS[1];
  function confirmAdminPin(pin) { if (deviceLocked) return false; var sec = rbGet("security", {}); if (sec.superPin && pin === sec.superPin) { rbSS.removeItem("rb2-session-name"); rbSS.setItem(RB_SESSION_ROLE_KEY, "admin"); rbSS.setItem("rb2-session-super", "1"); setRole("admin"); setAdminPinModalOpen(false); return true; } if (sec.adminPin && pin === sec.adminPin) { rbSS.removeItem("rb2-session-super"); rbSS.removeItem("rb2-session-name"); rbSS.setItem(RB_SESSION_ROLE_KEY, "admin"); setRole("admin"); setAdminPinModalOpen(false); return true; } return false; }
  var dlS = React.useState(function () { return !!rbGet("deviceLock", false); }), deviceLocked = dlS[0], setDeviceLocked = dlS[1];
  window.RB_LOCK_ROLE = deviceLocked ? "accountant" : null;
  function lockDeviceToUser() {
    var sec = rbGet("security", {});
    if (!sec.adminPin) { showToast("Pehle Admin PIN set karein"); return; }
    rbSet("deviceLock", true);
    setDeviceLocked(true);
    window.RB_LOCK_ROLE = "accountant";
    rbSS.removeItem("rb2-session-name"); rbSS.setItem(RB_SESSION_ROLE_KEY, "accountant");
    setRole("accountant");
    if (tab === "wastage") setTab("sale");
    showToast("Ye device ab sirf User ke liye lock ho gaya");
  }
  var duS = React.useState(false), deviceUnlockOpen = duS[0], setDeviceUnlockOpen = duS[1];
  function confirmDeviceUnlock(pin) {
    var sec = rbGet("security", {});
    if (sec.adminPin && pin === sec.adminPin) {
      rbSet("deviceLock", false);
      setDeviceLocked(false);
      window.RB_LOCK_ROLE = null;
      setDeviceUnlockOpen(false);
      return true;
    }
    return false;
  }
  var gwS = React.useState(function () { var sec = rbGet("security", {}); var sr = rbSS.getItem(RB_SESSION_ROLE_KEY); return !!(sec.adminPin && sr !== "admin" && sr !== "accountant"); }), gateOpen = gwS[0], setGateOpen = gwS[1];
  function loginPerson(person) {
    rbSS.removeItem("rb2-session-super");
    rbSS.setItem(RB_SESSION_ROLE_KEY, person.role);
    rbSS.setItem("rb2-session-name", person.name);
    if (person.store && person.store !== RB_STORE) { try { localStorage.setItem("raees-store", person.store); } catch (e) {} location.reload(); return true; }
    setRole(person.role);
    if (person.role === "accountant" && tab === "wastage") setTab("sale");
    setGateOpen(false); return true;
  }
  function confirmStartupPin(pin, who) {
    var sec = rbGet("security", {});
    var people = sec.people || [];
    if (who) {
      var pp = people.filter(function (x) { return x.id === who; })[0];
      if (!pp || pp.pin !== pin || (pp.role === "admin" && deviceLocked)) return false;
      return loginPerson(pp);
    }
    var byPin = people.filter(function (x) { return x.pin === pin && !(x.role === "admin" && deviceLocked); })[0];
    if (byPin && !(sec.superPin && pin === sec.superPin)) return loginPerson(byPin);
    if (!deviceLocked && sec.superPin && pin === sec.superPin) { rbSS.removeItem("rb2-session-name"); rbSS.setItem(RB_SESSION_ROLE_KEY, "admin"); rbSS.setItem("rb2-session-super", "1"); setRole("admin"); setGateOpen(false); return true; }
    if (!deviceLocked && sec.adminPin && pin === sec.adminPin) { rbSS.removeItem("rb2-session-super"); rbSS.removeItem("rb2-session-name"); rbSS.setItem(RB_SESSION_ROLE_KEY, "admin"); setRole("admin"); setGateOpen(false); return true; }
    if (sec.userPin && pin === sec.userPin) { rbSS.removeItem("rb2-session-super"); rbSS.removeItem("rb2-session-name"); rbSS.setItem(RB_SESSION_ROLE_KEY, "accountant"); setRole("accountant"); if (tab === "wastage") setTab("sale"); setGateOpen(false); return true; }
    return false;
  }
  function bioLogin(b) {
    if (!b || (b.role !== "admin" && b.role !== "accountant")) return false;
    if (b.role === "admin" && deviceLocked) return false;
    if (b.role === "admin" && b.super) rbSS.setItem("rb2-session-super", "1"); else rbSS.removeItem("rb2-session-super");
    rbSS.removeItem("rb2-session-name"); rbSS.setItem(RB_SESSION_ROLE_KEY, b.role); if (b.name) rbSS.setItem("rb2-session-name", b.name); setRole(b.role);
    if (b.role === "accountant" && tab === "wastage") setTab("sale");
    setGateOpen(false); return true;
  }
  function logoutSession() { rbSS.removeItem(RB_SESSION_ROLE_KEY); rbSS.removeItem("rb2-session-super"); rbSS.removeItem("rb2-session-name"); setPinModalOpen(false); setAdminPinModalOpen(false); setGateOpen(true); }
  var tb = React.useState(function () { return rbUiGet("tab", "sale") || "sale"; }), tab = tb[0], setTab = tb[1];
  /* tab yaad rakhein + mobile back se pichla tab */
  var tabHist = React.useRef([]), tabPrev = React.useRef(tab), tabFromBack = React.useRef(false);
  React.useEffect(function () {
    rbUiSet("tab", tab);
    if (tabFromBack.current) { tabFromBack.current = false; }
    else if (tabPrev.current !== tab) { tabHist.current.push(tabPrev.current); if (tabHist.current.length > 20) tabHist.current.shift(); rbNavSync(); }
    tabPrev.current = tab;
  }, [tab]);
  React.useEffect(function () {
    RB_NAV.root = function () {
      var h = tabHist.current;
      while (h.length && h[h.length - 1] === tabPrev.current) h.pop();
      if (h.length) { tabFromBack.current = true; setTab(h.pop()); return true; }
      if (tabPrev.current !== "sale") { tabFromBack.current = true; setTab("sale"); return true; }
      return false;
    };
    RB_NAV.onExitHint = function () { showToast("App band karne ke liye dobara back dabayein"); };
  });
  /* agar mojooda tab ki ijazat na ho to pehle jaiz tab par le jayein */
  var TAB_PERMS = { sale: "tabSale", bills: "tabBills", gatepass: "tabGatePass", dues: "tabDues", stock: "stock", wastage: "wastage", supplier: "supplier", labour: "labour", book: "reports" };
  React.useEffect(function () {
    if (tab === "ledger" && role !== "admin") { setTab("sale"); return; }
    var need = TAB_PERMS[tab];
    if (need && !hasPerm(role, permissions, need)) {
      var order = ["sale", "bills", "stock", "gatepass", "dues", "supplier", "labour", "book", "wastage", "settings"];
      for (var i = 0; i < order.length; i++) {
        var nx = order[i], np = TAB_PERMS[nx];
        if (!np || hasPerm(role, permissions, np)) { setTab(nx); return; }
      }
      setTab("settings");
    }
  }, [tab, role, permissions]);
  var cpo = React.useState(false), cementPromptOpen = cpo[0], setCementPromptOpen = cpo[1];
  var cnz = React.useState(0), cementSnooze = cnz[0], setCementSnooze = cnz[1];
  var cnt = React.useState(null), cementNextTab = cnt[0], setCementNextTab = cnt[1];
  var sl = React.useState(function () { return rbGet("stock-log", []); }), stockLog = sl[0], setStockLog = sl[1];
  var sup = React.useState(function () { return rbGet("suppliers", []); }), suppliers = sup[0], setSuppliers = sup[1];
  var pur = React.useState(function () { return rbGet("purchases", []); }), purchases = pur[0], setPurchases = pur[1];
  var advS = React.useState(function () { return rbGet("advances", []); }), advances = advS[0], setAdvances = advS[1];
  var spy = React.useState(function () { return rbGet("supplier-payments", []); }), supplierPayments = spy[0], setSupplierPayments = spy[1];
  var exz = React.useState(function () { return rbGet("expenses", []); }), expenses = exz[0], setExpenses = exz[1];
  var ctz = React.useState(function () { return rbGet("cash-transfers", []); }), transfers = ctz[0], setTransfers = ctz[1];
  /* Super Admin: Day Book ka opening / closing balance theek karna (farq ki entry) */
  var caz = React.useState(function () { return rbGet("cash-adjust", []); }), cashAdjust = caz[0], setCashAdjust = caz[1];
  var lbr = React.useState(function () { return rbGet("labourers", []); }), labourers = lbr[0], setLabourers = lbr[1];
  var lbw = React.useState(function () { return rbGet("labour-work", []); }), labourWork = lbw[0], setLabourWork = lbw[1];
  var lbp = React.useState(function () { return rbGet("labour-payments", []); }), labourPayments = lbp[0], setLabourPayments = lbp[1];
  var lcf = React.useState(function () { return rbGet("labour-config", {}); }), labourConfig = lcf[0], setLabourConfig = lcf[1];
  var lpo = React.useState(false), labourPromptOpen = lpo[0], setLabourPromptOpen = lpo[1];
  var lsz = React.useState(0), labourSnooze = lsz[0], setLabourSnooze = lsz[1];
  var lnt = React.useState(null), labourNextTab = lnt[0], setLabourNextTab = lnt[1];
  var mtl = React.useState(function () { var m = rbGet("materials", null); return (m && m.length) ? m : DEFAULT_MATERIALS.slice(); }), materials = mtl[0], setMaterials = mtl[1];
  var sa = React.useState(function () { return rbGet("sales", []); }), sales = sa[0], setSales = sa[1];
  var ns = React.useState(function () { return rbGet("next-serial", 1); }), nextSerialSaved = ns[0], setNextSerial = ns[1];
  /* Version 350: agla bill number har phone ka alag yaad rehta tha - dusre phone par bill #490 bana to is phone par phir 490 aata.
     ab agla number = jo bills mojood hain un ka sab se bara number + 1 (aur kam az kam jo yahan yaad hai) */
  var maxBillSerial = 0;
  (sales || []).forEach(function (s) { if (s && !s.isOpening) { var n = Number(s.serial) || 0; if (n > maxBillSerial) maxBillSerial = n; } });
  var nextSerial = Math.max(Number(nextSerialSaved) || 1, maxBillSerial + 1);
  /* Version 353: jin billon (13 Dec se) mein advance likha hai magar us ki wasooli nahi bani (edit wali kharabi, jaise #494)
     un ki wasooli bana do - us bande ke khate / Day Book mein aa jaye. id pakki (fixadv-bill) - do phone do dafa na banayein */
  var rtS = React.useState(0), repairTick = rtS[0], setRepairTick = rtS[1];
  React.useEffect(function () {
    /* Version 355: cloud ka data aane se PEHLE likhne se app baar baar reload hoti thi ("update ho raha hai" khatam nahi hota tha).
       ab pehle cloud tayyar ho, phir marammat */
    if (!window.rbCloudReady) { var tmw = setTimeout(function () { setRepairTick(function (x) { return x + 1; }); }, 4000); return function () { clearTimeout(tmw); }; }
    /* sirf woh bill jin mein naqad wasooli koi bhi nahi (warna do dafa ka khatra) */
    function cashless(s) { return !(s.payments || []).some(function (py) { return py && !py.fromAdvance && Number(py.amount) > 0; }); }
    var need = (sales || []).some(function (s) { return rbAdvGap(s) >= 1 && cashless(s); });
    if (!need) return;
    setSales(function (l) { return l.map(function (s) {
      var gap = rbAdvGap(s); if (gap < 1 || !cashless(s)) return s;
      var pid = "fixadv-" + s.id;
      if ((s.payments || []).some(function (py) { return py && py.id === pid; })) return s;
      var ue = s.userEditedBy ? { by: "accountant", byName: s.userEditedBy } : { by: s.createdBy || "accountant", byName: s.createdByName || "" };
      return Object.assign({}, s, { payments: (s.payments || []).concat([{ id: pid, amount: gap, date: String(s.userEditedAt || s.date || "").slice(0, 10) || s.date, by: ue.by, byName: ue.byName, note: "Bill mein advance" }]) });
    }); });
  }, [sales, repairTick]);
  var gpS = React.useState(function () { return rbGet("gate-passes", []); }), gatePasses = gpS[0], setGatePasses = gpS[1];
  /* kis bill ka pehla gate pass sirf extra garder / slab wala hai (numbering ke liye) */
  (function () {
    var byId = {}, m = {};
    (sales || []).forEach(function (s) { if (s && s.id) byId[s.id] = s; });
    (gatePasses || []).forEach(function (g) {
      if (!g || Number(g.trip) > 1) return; var s = byId[g.saleId]; if (!s) return;
      if (!(s.items || []).some(function (c) { return c.category === "custom"; })) return;
      var its = rbGpInferExtra(s, g.items); if (!its.length) return;
      if (its.every(function (it) { return (it.category === "garden" || it.category === "slab") && (it.extra || /^extra/i.test(String(it.desc || ""))); })) m[g.saleId] = true;
    });
    rbGpXOnly = m;
  })();
  var eaS = React.useState(function () { return rbGet("edit-alerts", []); }), editAlerts = eaS[0], setEditAlerts = eaS[1];
  var wl = React.useState(function () { return rbGet("wastage-log", []); }), wastageLog = wl[0], setWastageLog = wl[1];
  var cl = React.useState(function () { return rbGet("conversion-log", []); }), conversionLog = cl[0], setConversionLog = cl[1];
  var cv = React.useState(function () { return rbGet("custom-variants", { garden: [], slab: [] }); }), customVariants = cv[0], setCustomVariants = cv[1];
  var hv = React.useState(function () { return rbGet("hidden-variants", { garden: [], slab: [] }); }), hiddenVariants = hv[0], setHiddenVariants = hv[1];
  var vlS = React.useState(function () { return rbGet("variant-labels", {}); }), variantLabels = vlS[0], setVariantLabels = vlS[1];
  var cnS = React.useState(function () { return rbGet("cat-names", {}); }), catNames = cnS[0], setCatNames = cnS[1];
  var alS = React.useState(function () { return rbGet("activity-log", []); }), activityLog = alS[0], setActivityLog = alS[1];
  var rlS = React.useState(function () { return rbGet("returns", []); }), returnLog = rlS[0], setReturnLog = rlS[1];
  /* Version 357: jin edit hue billon (13 Dec se, jaise #500) mein bill ki wasooli kam hui magar Day Book mein purani (zyada) raqam
     reh gayi - us bande ki naqad wasooli bill ke barabar kar do. sirf edit wale bill; maal wapsi ke wapas diye paise shumar */
  React.useEffect(function () {
    if (!window.rbCloudReady) return;
    function over(s) {
      if (!s || s.isOpening || String(s.date || "") < "2026-12-13") return 0;
      var net = rbNetCash(s, returnLog);
      /* edit hua bill, ya jis mein bill ki kul raqam se bhi zyada wasooli likhi ho (jaise #500: bill 4500, Day Book mein zyada) */
      if (!(s.userEdited || s.editedAt) && !(net - (Number(s.totalBill) || 0) >= 1)) return 0;
      return Math.round((net - (Number(s.advance) || 0)) * 100) / 100;
    }
    if (!(sales || []).some(function (s) { return over(s) >= 1; })) return;
    var fixed = [];
    setSales(function (l) { return l.map(function (s) {
      var ex = over(s); if (ex < 1) return s;
      var cut = rbCutPays(s.payments, ex, s.userEditedBy || s.editedBy || "");
      if (!(cut.done > 0)) return s;
      fixed.push("#" + s.serial);
      return Object.assign({}, s, { payments: cut.list });
    }); });
    setTimeout(function () { if (fixed.length) showToast("Bill " + fixed.join(", ") + " ki edit wali raqam Day Book mein theek ho gayi"); }, 300);
  }, [sales, returnLog, repairTick]);
  /* dusri factory se len-den: hum ne maal liya (aaya) / unhon ne liya (gaya) - fotwari hisaab */
  var ptS = React.useState(function () { return rbGet("parties", []); }), parties = ptS[0], setParties = ptS[1];
  var plS = React.useState(function () { return rbGet("party-log", []); }), partyLog = plS[0], setPartyLog = plS[1];
  var moS = React.useState(function () { return rbGet("material-opening", {}) || {}; }), materialOpening = moS[0], setMaterialOpening = moS[1];
  var dvS = React.useState(function () { return rbGet("day-verify", {}) || {}; }), dayVerify = dvS[0], setDayVerify = dvS[1];
  var rfS = React.useState(null), returnFor = rfS[0], setReturnFor = rfS[1];
  var grS = React.useState(null), gpReturnFor = grS[0], setGpReturnFor = grS[1];
  var gxS = React.useState(null), gpExtraFor = gxS[0], setGpExtraFor = gxS[1];
  /* purane bills jin mein sirf point (1 rupay se kam) baqi reh gaya - nil karo */
  React.useEffect(function () {
    var bad = sales.some(function (x) { var d = Number(x.dues) || 0; return d > 0 && d < 1; });
    if (!bad) return;
    setSales(function (prev) { return prev.map(function (x) { var d = Number(x.dues) || 0; if (!(d > 0 && d < 1)) return x; var nt = Math.max(0, (Number(x.totalBill) || 0) - d); return Object.assign({}, x, { totalBill: nt, discount: (Number(x.discount) || 0) + d, advance: Math.min(nt, Number(x.advance) || 0), dues: 0 }); }); });
  }, [sales]);
  /* customer ka khula advance (bill ke baad aayi wasooli advance ke tor par likhi ho to bhi) usi customer ke
     baqaya wale bill mein khud lag jaye - purana bill pehle. Har phone par ek jaisi id, taake do dafa na lage */
  React.useEffect(function () {
    if (role === "admin" && rbIsSuper()) return;
    if (typeof rbCustKey !== "function") return;
    var open = advances.filter(function (x) { return x && advLeft(x) > 0; });
    if (!open.length) return;
    var leftOf = {}, duesOf = {}, plan = [];
    open.slice().sort(function (m, n) { return String(m.date || "").localeCompare(String(n.date || "")) || ((Number(m.no) || 0) - (Number(n.no) || 0)); }).forEach(function (x) {
      var k = rbCustKey(x.name); leftOf[x.id] = advLeft(x);
      sales.filter(function (sl) { return sl && !sl.isOpening && (Number(sl.dues) || 0) >= 1 && rbCustKey(sl.customerName) === k; })
        .sort(function (m, n) { return String(m.date || "").localeCompare(String(n.date || "")) || ((Number(m.serial) || 0) - (Number(n.serial) || 0)); })
        .forEach(function (sl) {
          var d = duesOf[sl.id] != null ? duesOf[sl.id] : (Number(sl.dues) || 0);
          var u = Math.min(leftOf[x.id], d); if (!(u > 0)) return;
          var pid = "aa" + x.id + sl.id + (sl.payments || []).filter(function (py) { return py && py.fromAdvance === x.id; }).length;
          if ((sl.payments || []).some(function (py) { return py && py.id === pid; })) return;
          leftOf[x.id] -= u; duesOf[sl.id] = d - u;
          plan.push({ pid: pid, adv: x, saleId: sl.id, serial: sl.serial, amount: u, date: String(x.date || "") > String(sl.date || "") ? x.date : sl.date });
        });
    });
    if (!plan.length) return;
    setSales(function (prev) {
      return prev.map(function (sl) {
        var ps = plan.filter(function (q) { return q.saleId === sl.id; }); if (!ps.length) return sl;
        var pays = (sl.payments || []).slice(), add = 0;
        ps.forEach(function (q) {
          if (pays.some(function (py) { return py && py.id === q.pid; })) return;
          pays.push({ id: q.pid, amount: q.amount, date: q.date, by: q.adv.by, byName: q.adv.byName, fromAdvance: q.adv.id, note: "Advance receipt #" + q.adv.no, auto: 1 });
          add += q.amount;
        });
        if (!add) return sl;
        var tb = Number(sl.totalBill) || 0, na = Math.min(tb, (Number(sl.advance) || 0) + add);
        return Object.assign({}, sl, { payments: pays, advance: na, dues: Math.max(0, tb - na), paidInFull: tb - na <= 0, advanceUsed: (Number(sl.advanceUsed) || 0) + add });
      });
    });
    setAdvances(function (a) {
      return a.map(function (x) {
        var ps = plan.filter(function (q) { return q.adv.id === x.id; }); if (!ps.length) return x;
        var uses = (x.uses || []).slice(), add = 0;
        ps.forEach(function (q) { uses.push({ amount: q.amount, serial: q.serial, saleId: q.saleId, date: q.date, auto: 1 }); add += q.amount; });
        var nx = Object.assign({}, x, { used: (Number(x.used) || 0) + add, uses: uses });
        if (advLeft(nx) <= 0) nx.status = "used";
        return nx;
      });
    });
  }, [sales, advances]);
  /* jis bill mein wasooli (jaise advance receipt) jama hai magar bill par advance kam/0 likha hai - usi date ki wasooli bill mein lagao */
  React.useEffect(function () {
    function fix(x) {
      if (!x || x.isOpening) return null;
      var ps = (x.payments || []).reduce(function (a, py) { return a + (Number(py && py.amount) || 0); }, 0);
      var adv = Number(x.advance) || 0, tb = Number(x.totalBill) || 0;
      if (!(ps > adv + 0.5) || !(adv < tb)) return null;
      var na = Math.min(tb, ps);
      return Object.assign({}, x, { advance: na, dues: Math.max(0, tb - na), paidInFull: tb - na <= 0 });
    }
    if (!sales.some(function (x) { return !!fix(x); })) return;
    setSales(function (prev) { return prev.map(function (x) { return fix(x) || x; }); });
  }, [sales]);
  /* purane pemaish gate passes se room / kitchen wali lines hatao (bill ki pemaish thi, maal nahi) */
  React.useEffect(function () {
    var byId = {}; sales.forEach(function (x) { byId[x.id] = x; });
    var changed = false;
    var next = gatePasses.map(function (g) {
      var sl = byId[g.saleId]; if (!sl || sl.type === "cash") return g;
      var rooms = {}; (sl.items || []).forEach(function (it) { if (rbIsAreaRoom(sl, it)) rooms[String(it.desc || "").trim().toLowerCase()] = 1; });
      var keep = (g.items || []).filter(function (it) { return !(it.category === "custom" && rooms[String(it.desc || "").trim().toLowerCase()]); });
      if (keep.length === (g.items || []).length) return g;
      changed = true; return Object.assign({}, g, { items: keep });
    });
    if (changed) setGatePasses(next);
  }, []);
  var swS = React.useState(function () { return rbGet("site-wastage", []); }), siteWaste = swS[0], setSiteWaste = swS[1];
  var swF = React.useState(null), siteWasteFor = swF[0], setSiteWasteFor = swF[1];
  React.useEffect(function () { rbSet("site-wastage", siteWaste); }, [siteWaste]);
  function addSiteWaste(sale, entry, list, date, reason) {
    if (rbSuperNoTx()) return;
    var d = date || rbToday(), rs = String(reason || "").trim(), now = new Date().toISOString();
    var rows = list.map(function (it) { return { id: rbUid(), saleId: sale.id, gatePassId: entry.id || null, serial: sale.serial, customerName: sale.customerName, category: it.category, variant: it.variant, qty: Number(it.qty) || 0, date: d, reason: rs, by: role, byName: rbSessionName(), createdAt: now }; });
    setSiteWaste(function (a) { return rows.concat(a); });
    showToast(t("siteWasteSaved"));
    logActivity("wastage_logged", "Site: " + sale.customerName + " #" + sale.serial + " - " + rows.map(function (r) { return variantLabel(t, r.category, r.variant) + " " + r.qty; }).join(", "));
  }
  /* paimaishi bill ki fitting mazdoori: chhat par lagi slab ki fotwari + extra garder x Rs 100 - gate pass / wapsi / site wastage badle to khud theek */
  var RB_FIT_NEW_FROM = "2026-11-03T11:30:00Z";
  /* extra garder (chhat) ka labour rate - Labour: banda aur rate mein badla ja sakta hai, warna Rs 100 */
  function extraGarderRate() { var c = (labourConfig || {}).extraGarder; return (c && c.rate !== undefined && c.rate !== null && c.rate !== "") ? Number(c.rate) || 0 : RB_EXTRA_GARDER_LABOUR; }
  React.useEffect(function () {
    var cfgF = labourCfg("fitting");
    var next = null, flags = {};
    sales.forEach(function (sl) {
      if (sl.isOpening || sl.type === "cash") return;
      var gl = rbGpsFor(gatePasses, sl.id); if (!gl.length && !rbHasChhatFot(sl)) return;
      var lf = rbLabourFit(sl, gl, returnLog, siteWaste, extraGarderRate());
      var note = (sl.customerName || "") + " \u00b7 #" + sl.serial + " \u00b7 fotwari " + lf.ft + " sq ft" + (lf.garders ? " + extra garder " + lf.garders + " x " + lf.gRate : "");
      var list = next || labourWork, idx = -1;
      list.forEach(function (x, i) { if (idx < 0 && x.auto && x.src === "sale" && x.srcId === sl.id && x.kind === "fitting") idx = i; });
      if (idx >= 0) {
        var x = list[idx];
        if (x.edited) {
          /* Admin ne fotwari hath se badli - wohi rahe; lekin gate pass mein izafa / kami ho to utna hi labour mein bhi */
          /* base edit karte waqt likha jata hai (editLabourWork) - yahan app khulte hi kuch na likho, warna reload ka chakkar */
          if (x.baseFt === undefined || x.baseFt === null) return;
          var dF = lf.ft - (Number(x.baseFt) || 0), dE = (Number(lf.extraAmt) || 0) - (Number(x.baseExtra) || 0);
          if (Math.abs(dF) > 0.001 || dE !== 0) {
            var nq = Math.max(0, Math.round(((Number(x.qty) || 0) + dF) * 100) / 100), ne = Math.max(0, (Number(x.extra) || 0) + dE);
            next = list.slice(); next[idx] = Object.assign({}, x, { qty: nq, extra: ne, amount: labourEntryAmount(nq, x.rate, ne, 0), baseFt: lf.ft, baseExtra: lf.extraAmt });
          }
          return;
        }
        if (Math.abs((Number(x.qty) || 0) - lf.ft) > 0.001 || (Number(x.extra) || 0) !== lf.extraAmt) {
          next = list.slice(); next[idx] = Object.assign({}, x, { qty: lf.ft, extra: lf.extraAmt, amount: labourEntryAmount(lf.ft, x.rate, lf.extraAmt, 0), note: note });
        }
        return;
      }
      if (sl.fitAuto || String(sl.createdAt || "") < RB_FIT_NEW_FROM) return;
      if ((sl.labourMissing || []).indexOf("fitting") >= 0) return;
      if (!(lf.ft > 0) && !lf.extraAmt) return;
      if (!cfgF.labourerId || !(cfgF.rate > 0)) { flags[sl.id] = "missing"; return; }
      next = [{ id: "fit-" + sl.id, labourerId: cfgF.labourerId, kind: "fitting", qty: lf.ft, rate: cfgF.rate, extra: lf.extraAmt,
        amount: labourEntryAmount(lf.ft, cfgF.rate, lf.extraAmt, 0), note: note, date: sl.date || rbToday(), auto: true, src: "sale", srcId: sl.id,
        by: role, verified: false, createdAt: new Date().toISOString() }].concat(list);
      flags[sl.id] = "made";
    });
    if (next) setLabourWork(next);
    if (Object.keys(flags).length) setSales(function (prev) { return prev.map(function (x) {
      if (flags[x.id] === "made") return Object.assign({}, x, { fitAuto: true });
      if (flags[x.id] === "missing") return Object.assign({}, x, { labourMissing: (x.labourMissing || []).filter(function (k) { return k !== "fitting"; }).concat(["fitting"]) });
      return x; }); });
  }, [sales, gatePasses, returnLog, siteWaste, labourWork, labourConfig]);
  function deleteSiteWaste(id) { setSiteWaste(function (a) { return a.filter(function (x) { return x.id !== id; }); }); }
  var trS = React.useState(function () { return rbGet("trash", []); }), trash = trS[0], setTrash = trS[1];
  var vb = React.useState(null), viewingBill = vb[0], setViewingBill = vb[1];
  var vr = React.useState(null), viewingReceipt = vr[0], setViewingReceipt = vr[1];
  var vg = React.useState(null), viewingGatePass = vg[0], setViewingGatePass = vg[1];
  var gb = React.useState(null), gatePassBuilderFor = gb[0], setGatePassBuilderFor = gb[1];
  /* gate pass banate hue app band hui ho to dobara wahin khule */
  React.useEffect(function () { var id = rbUiGet("open:gp", null); if (!id) return; var s0 = null; sales.forEach(function (x) { if (x.id === id) s0 = x; }); if (s0) setGatePassBuilderFor(s0); }, []);
  React.useEffect(function () { rbUiSet("open:gp", gatePassBuilderFor && gatePassBuilderFor.id ? gatePassBuilderFor.id : null); }, [gatePassBuilderFor]);
  var ge = React.useState(null), gatePassEditTarget = ge[0], setGatePassEditTarget = ge[1];
  var esS = React.useState(null), editingSale = esS[0], setEditingSale = esS[1];
  var fsS = React.useState(null), fillSerial = fsS[0], setFillSerial = fsS[1];
  var ts = React.useState(""), toast = ts[0], setToast = ts[1];
  var toastRef = React.useRef(0);

  React.useEffect(function () { rbSet("prefs", { lang: lang, role: role }); }, [lang, role]);
  /* permissions alag key mein - ye dono mobile par sync hoti hain */
  React.useEffect(function () { rbSet("permissions", permissions); }, [permissions]);
  React.useEffect(function () { rbSet("stock-log", stockLog); }, [stockLog]);
  React.useEffect(function () { rbSet("suppliers", suppliers); }, [suppliers]);
  React.useEffect(function () { rbSet("purchases", purchases); }, [purchases]);
  React.useEffect(function () { rbSet("advances", advances); }, [advances]);
  React.useEffect(function () { rbSet("supplier-payments", supplierPayments); }, [supplierPayments]);
  React.useEffect(function () { rbSet("expenses", expenses); }, [expenses]);
  React.useEffect(function () { rbSet("cash-transfers", transfers); }, [transfers]);
  React.useEffect(function () { rbSet("cash-adjust", cashAdjust); }, [cashAdjust]);
  React.useEffect(function () { rbSet("labourers", labourers); }, [labourers]);
  React.useEffect(function () { rbSet("labour-work", labourWork); }, [labourWork]);
  React.useEffect(function () { rbSet("labour-payments", labourPayments); }, [labourPayments]);
  React.useEffect(function () { rbSet("labour-config", labourConfig); }, [labourConfig]);
  React.useEffect(function () { rbSet("materials", materials); }, [materials]);
  React.useEffect(function () { rbSet("sales", sales); }, [sales]);
  React.useEffect(function () { rbSet("next-serial", nextSerialSaved); }, [nextSerialSaved]);
  React.useEffect(function () { rbSet("gate-passes", gatePasses); }, [gatePasses]);
  React.useEffect(function () { rbSet("edit-alerts", editAlerts); }, [editAlerts]);
  /* User ke bill edit ke baad "ab" wala gate pass bhi alert mein likh do */
  React.useEffect(function () {
    if (!editAlerts.some(function (a) { return a && a.afterGps === null; })) return;
    setEditAlerts(function (prev) { return prev.map(function (a) { return a && a.afterGps === null ? Object.assign({}, a, { afterGps: rbGpSnap(gatePasses, a.saleId) }) : a; }); });
  }, [gatePasses, editAlerts]);
  /* har chhat (pemaishe bill) ki fotwari User / Admin khud set kare - labour ki mazdoori usi par; User set kare to Admin ko alert */
  function setChhatFot(saleId, value) {
    if (role !== "admin" && !can("labour")) return; /* Admin (Ledger) aur User (Labour khata) */
    var s0 = sales.filter(function (x) { return x.id === saleId; })[0]; if (!s0) return;
    var clear = value === "" || value === null;
    var v = clear ? null : Math.round((Number(value) || 0) * 100) / 100;
    if (!clear && !(v > 0)) { showToast("Sahi fotwari likhein"); return; }
    var gl = rbGpsFor(gatePasses, s0.id);
    var beforeFt = rbLabourFit(s0, gl, returnLog, siteWaste, extraGarderRate()).ft;
    var who = rbSessionName() || (role === "admin" ? (rbIsSuper() ? RB_SUPER_NAME : "Admin") : "User");
    setSales(function (prev) { return prev.map(function (x) { return x.id === saleId ? Object.assign({}, x, { chhatFot: clear ? null : v, chhatFotBy: who, chhatFotRole: role, chhatFotAt: new Date().toISOString() }) : x; }); });
    logActivity("chhat_fot", (s0.customerName || "") + " #" + s0.serial + " - " + (clear ? "gate pass wali" : v + " sq ft"));
    showToast("Chhat fotwari save ho gayi");
  }
  function seenEditAlert(id) {
    if (role !== "admin") return;
    setEditAlerts(function (prev) { return prev.map(function (a) { return a.id === id ? Object.assign({}, a, { seen: true, seenBy: rbSessionName() || (rbIsSuper() ? RB_SUPER_NAME : "Admin"), seenAt: new Date().toISOString() }) : a; }); });
  }
  React.useEffect(function () { rbSet("wastage-log", wastageLog); }, [wastageLog]);
  React.useEffect(function () { rbSet("conversion-log", conversionLog); }, [conversionLog]);
  React.useEffect(function () { rbSet("custom-variants", customVariants); }, [customVariants]);
  React.useEffect(function () { rbSet("hidden-variants", hiddenVariants); }, [hiddenVariants]);
  React.useEffect(function () { rbSet("variant-labels", variantLabels); }, [variantLabels]);
  React.useEffect(function () { rbSet("cat-names", catNames); }, [catNames]);
  React.useEffect(function () { rbSet("activity-log", activityLog); }, [activityLog]);
  React.useEffect(function () { rbSet("returns", returnLog); }, [returnLog]);
  React.useEffect(function () { rbSet("parties", parties); }, [parties]);
  React.useEffect(function () { rbSet("party-log", partyLog); }, [partyLog]);
  React.useEffect(function () { rbSet("material-opening", materialOpening); }, [materialOpening]);
  React.useEffect(function () { rbSet("day-verify", dayVerify); }, [dayVerify]);
  React.useEffect(function () { rbSet("trash", trash); }, [trash]);

  /* ---- Super Admin: har record ka edit / delete / wapas (reback) ---- */
  var RB_COLLS = {
    sales: { list: sales, set: setSales, label: "Bills (Sale)" },
    stockLog: { list: stockLog, set: setStockLog, label: "Stock entries" },
    suppliers: { list: suppliers, set: setSuppliers, label: "Suppliers" },
    purchases: { list: purchases, set: setPurchases, label: "Supplier khareedari" },
    supplierPayments: { list: supplierPayments, set: setSupplierPayments, label: "Supplier payments" },
    advances: { list: advances, set: setAdvances, label: "Advance" },
    expenses: { list: expenses, set: setExpenses, label: "Kharche (Expenses)" },
    transfers: { list: transfers, set: setTransfers, label: "Cash transfer" },
    cashAdjust: { list: cashAdjust, set: setCashAdjust, label: "Day Book balance theek" },
    parties: { list: parties, set: setParties, label: "Dusri factory" },
    partyLog: { list: partyLog, set: setPartyLog, label: "Dusri factory len-den" },
    labourers: { list: labourers, set: setLabourers, label: "Labour (mazdoor)" },
    labourWork: { list: labourWork, set: setLabourWork, label: "Labour kaam" },
    labourPayments: { list: labourPayments, set: setLabourPayments, label: "Labour payments" },
    gatePasses: { list: gatePasses, set: setGatePasses, label: "Gate pass" },
    wastageLog: { list: wastageLog, set: setWastageLog, label: "Wastage" },
    conversionLog: { list: conversionLog, set: setConversionLog, label: "Conversion" },
    returnLog: { list: returnLog, set: setReturnLog, label: "Returns" },
    materials: { list: materials, set: setMaterials, label: "Materials" },
    siteWaste: { list: siteWaste, set: setSiteWaste, label: "Site wastage" }
  };
  var trackPrev = React.useRef(null), trackMute = React.useRef(false);
  React.useEffect(function () {
    var cur = {}; Object.keys(RB_COLLS).forEach(function (k) { cur[k] = RB_COLLS[k].list; });
    var prev = trackPrev.current; trackPrev.current = cur;
    if (!prev) return;
    if (trackMute.current) { trackMute.current = false; return; }
    var found = [], at = new Date().toISOString(), by = rbSessionName() || (role === "admin" ? (rbIsSuper() ? "Super Admin" : "Admin") : "User");
    Object.keys(cur).forEach(function (k) {
      var a = prev[k], b = cur[k];
      if (a === b || !Array.isArray(a) || !Array.isArray(b)) return;
      var m = {}; b.forEach(function (x) { if (x && x.id != null) m[x.id] = x; });
      a.forEach(function (x) {
        if (!x || x.id == null) return;
        var y = m[x.id];
        if (!y) found.push({ id: rbUid(), at: at, by: by, kind: "delete", coll: k, item: x });
        else if (y !== x && JSON.stringify(y) !== JSON.stringify(x)) found.push({ id: rbUid(), at: at, by: by, kind: "edit", coll: k, item: x });
      });
    });
    if (found.length) setTrash(function (tl) { return found.concat(tl || []).slice(0, 500); });
  }, [sales, stockLog, suppliers, purchases, supplierPayments, advances, expenses, transfers, cashAdjust, parties, partyLog, labourers, labourWork, labourPayments, gatePasses, wastageLog, conversionLog, returnLog, materials, siteWaste]);
  function superSaveRecord(coll, item) {
    if (role !== "admin" || !rbIsSuper() || !RB_COLLS[coll]) return;
    RB_COLLS[coll].set(function (l) { return l.map(function (x) { return x && x.id === item.id ? item : x; }); });
    showToast("Tabdeeli save ho gayi"); logActivity("super_edit", RB_COLLS[coll].label);
  }
  function superDeleteRecord(coll, id) {
    if (role !== "admin" || !rbIsSuper() || !RB_COLLS[coll]) return;
    var item = null; (RB_COLLS[coll].list || []).forEach(function (x) { if (x && x.id === id) item = x; });
    /* jo cheez kisi aur se judi hai us ka asar bhi wapas */
    if (coll === "sales" && item && !item.isOpening) { superDeleteBill(item, true); return; }
    if (coll === "returnLog" && item) {
      /* maal wapsi delete: bill ki raqam aur customer ko diye paise wapas pehle jaise, maal stock se phir nikle */
      var amt = Number(item.amount) || 0, rf = Number(item.refund) || 0;
      setSales(function (l) { return l.map(function (x) {
        if (!x || x.id !== item.saleId) return x;
        var nt = Number(x.totalBill || 0) + amt, na = Math.min(nt, Number(x.advance || 0) + rf);
        return Object.assign({}, x, { itemsTotal: Number(x.itemsTotal || 0) + amt, totalBill: nt, advance: na, dues: Math.max(0, nt - na), returnedTotal: Math.max(0, Number(x.returnedTotal || 0) - amt) });
      }); });
    }
    if (coll === "gatePasses" && item && item.saleId) {
      /* bill ka aakhri gate pass delete: us ki maal wapsi bhi hat jaye (warna stock do dafa jama), bill ki raqam pehle jaisi */
      var others = gatePasses.filter(function (g) { return g && g.id !== id && g.saleId === item.saleId; });
      if (!others.length) {
        var rets = returnLog.filter(function (r) { return r && r.saleId === item.saleId; });
        if (rets.length) {
          setSales(function (l) { return l.map(function (x) {
            if (!x || x.id !== item.saleId) return x;
            var nx = x;
            rets.forEach(function (r) { var amt = Number(r.amount) || 0, rf = Number(r.refund) || 0; var nt = Number(nx.totalBill || 0) + amt, na = Math.min(nt, Number(nx.advance || 0) + rf); nx = Object.assign({}, nx, { itemsTotal: Number(nx.itemsTotal || 0) + amt, totalBill: nt, advance: na, dues: Math.max(0, nt - na), returnedTotal: Math.max(0, Number(nx.returnedTotal || 0) - amt) }); });
            return nx;
          }); });
          setReturnLog(function (l) { return l.filter(function (r) { return !(r && r.saleId === item.saleId); }); });
        }
        setSiteWaste(function (l) { return l.filter(function (w) { return !(w && w.saleId === item.saleId); }); });
      }
      RB_COLLS[coll].set(function (l) { return l.filter(function (x) { return !(x && x.id === id); }); });
      showToast("Gate pass delete - maal wapas stock mein jama"); logActivity("super_delete", RB_COLLS[coll].label);
      return;
    }
    if (coll === "advances" && item) {
      /* advance receipt delete: jin billon mein ye advance laga tha un se bhi hat jaye (baqaya wapas) */
      if (window.rbPayTomb) { var advPids = []; sales.forEach(function (x) { (x && x.payments || []).forEach(function (pp) { if (pp && pp.fromAdvance === id) advPids.push(pp.id); }); }); window.rbPayTomb(advPids); }
      setSales(function (l) { return l.map(function (x) {
        var back = 0;
        var pays = (x.payments || []).filter(function (pp) { if (pp.fromAdvance === id) { back += Number(pp.amount) || 0; return false; } return true; });
        if (!back) return x;
        var na = Math.max(0, Number(x.advance || 0) - back), nt = Number(x.totalBill || 0);
        return Object.assign({}, x, { payments: pays, advance: na, dues: Math.max(0, nt - na), paidInFull: nt - na <= 0 });
      }); });
    }
    RB_COLLS[coll].set(function (l) { return l.filter(function (x) { return !(x && x.id === id); }); });
    showToast("Delete ho gaya - Recycle Bin se wapas la sakte hain"); logActivity("super_delete", RB_COLLS[coll].label);
  }
  /* Super Admin: din ka stock (garder / slab) edit ya delete - kharid aur mazdoori bhi saath theek */
  function superEditStock(id, qty, date) {
    if (role !== "admin" || !rbIsSuper()) return;
    var tg = null; stockLog.forEach(function (e) { if (e && e.id === id) tg = e; });
    if (!tg) return;
    var nq = Math.max(0, Number(qty) || 0), nd = date || tg.date, diff = nq - (Number(tg.qty) || 0);
    if (tg.purchaseId) setPurchases(function (arr) { return arr.map(function (x) { return x && x.id === tg.purchaseId ? Object.assign({}, x, { qty: nq, amount: Math.round((Number(x.rate) || 0) * nq * 100) / 100, date: nd }) : x; }); });
    setLabourWork(function (a) { return a.map(function (x) {
      if (!x || !x.auto || x.src !== "stock") return x;
      if (x.srcId === id && !x.dayBharai) return Object.assign({}, x, { qty: nq, amount: labourEntryAmount(nq, x.rate, x.extra, 0), date: nd });
      if (tg.category === "garden" && x.kind === "garder" && x.dayBharai && x.date === tg.date && diff) return Object.assign({}, x, { pieces: Math.max(0, (Number(x.pieces) || 0) + diff) });
      return x;
    }); });
    setStockLog(function (a) { return a.map(function (e) { return e && e.id === id ? Object.assign({}, e, { qty: nq, date: nd }) : e; }); });
    showToast("Stock entry theek ho gayi"); logActivity("super_edit", "Stock " + variantLabel(t, tg.category, tg.variant) + " " + tg.qty + " -> " + nq);
  }
  /* Version 351: Super Admin - aik din ki saari stock entries (jaise Garder) dusri date par, un ki mazdoori aur kharid samait.
     garder bharai din ki ek hoti hai: nayi date par pehle se ho to usi mein jur jaye */
  function superShiftStockDay(cat, from, to) {
    if (role !== "admin" || !rbIsSuper() || !from || !to || from === to) return 0;
    var ids = {}, purIds = {}, n = 0;
    stockLog.forEach(function (e) { if (e && e.category === cat && !e.isOpening && e.date === from) { ids[e.id] = 1; if (e.purchaseId) purIds[e.purchaseId] = 1; n++; } });
    if (!n) return 0;
    var moveAllGarder = cat === "garden" && !stockLog.some(function (e) { return e && e.category === "garden" && !e.isOpening && !e.supplierId && e.date === from && !ids[e.id]; });
    setStockLog(function (a) { return a.map(function (e) { return e && ids[e.id] ? Object.assign({}, e, { date: to }) : e; }); });
    setPurchases(function (a) { return a.map(function (x) { return x && purIds[x.id] ? Object.assign({}, x, { date: to }) : x; }); });
    setLabourWork(function (a) {
      var out = a.map(function (x) {
        if (!x || !x.auto || x.src !== "stock") return x;
        if (ids[x.srcId] && !x.dayBharai) return Object.assign({}, x, { date: to });
        return x;
      });
      if (cat === "garden" && moveAllGarder) {
        var moving = out.filter(function (x) { return x && x.kind === "garder" && x.dayBharai && x.date === from; });
        moving.forEach(function (mv) {
          var tgt = null; out.forEach(function (x) { if (!tgt && x && x !== mv && x.kind === "garder" && x.dayBharai && x.date === to && x.labourerId === mv.labourerId) tgt = x; });
          if (tgt) {
            out = out.map(function (x) { return x === tgt ? Object.assign({}, x, { pieces: (Number(x.pieces) || 0) + (Number(mv.pieces) || 0), note: (x.note ? x.note + ", " : "") + (mv.note || "") }) : x; }).filter(function (x) { return x !== mv; });
          } else {
            out = out.map(function (x) { return x === mv ? Object.assign({}, x, { date: to }) : x; });
          }
        });
      }
      return out;
    });
    showToast(n + " entries " + rbDate(from) + " se " + rbDate(to) + " par chali gayin");
    logActivity("super_edit", "Stock " + cat + " " + n + " entries " + from + " -> " + to);
    return n;
  }
  function superDeleteStock(id) {
    if (role !== "admin" || !rbIsSuper()) return;
    var tg = null; stockLog.forEach(function (e) { if (e && e.id === id) tg = e; });
    if (!tg) return;
    var q = Number(tg.qty) || 0;
    if (tg.purchaseId) setPurchases(function (arr) { return arr.filter(function (x) { return !(x && x.id === tg.purchaseId); }); });
    var moreGarder = stockLog.some(function (e) { return e && e.id !== id && e.category === "garden" && !e.isOpening && !e.supplierId && e.date === tg.date; });
    setLabourWork(function (a) {
      var out = [];
      a.forEach(function (x) {
        if (x && x.auto && x.src === "stock") {
          if (x.srcId === id && !x.dayBharai) return;
          if (tg.category === "garden" && !tg.supplierId && x.kind === "garder" && x.dayBharai && x.date === tg.date) {
            if (!moreGarder) return;
            out.push(Object.assign({}, x, { pieces: Math.max(0, (Number(x.pieces) || 0) - q) })); return;
          }
        }
        out.push(x);
      });
      return out;
    });
    setStockLog(function (a) { return a.filter(function (e) { return !(e && e.id === id); }); });
    showToast("Stock entry delete - Recycle Bin se wapas la sakte hain"); logActivity("super_delete", "Stock " + variantLabel(t, tg.category, tg.variant) + " +" + q);
  }
  /* Super Admin sirf nigrani / settings ke liye - koi lain-dain nahi */
  function rbSuperNoTx() {
    if (role === "admin" && rbIsSuper()) { showToast("Super Admin lain-dain nahi kar sakta - Admin ya User se login karein"); return true; }
    return false;
  }
  /* Super Admin: bill seedha delete (gate pass, return aur laga hua advance bhi wapas) - Recycle Bin mein jata hai */
  function superDeleteBill(sale, noAsk) {
    if (role !== "admin" || !rbIsSuper() || !sale) return;
    if (!noAsk && !window.confirm("Bill #" + sale.serial + " (" + (sale.customerName || "") + ") delete karna hai?\nIs ka gate pass cancel ho jaye ga aur maal wapas stock mein jama ho jaye ga.\nRecycle Bin se wapas la sakte hain.")) return;
    setSales(function (l) { return l.filter(function (x) { return !(x && x.id === sale.id); }); });
    setGatePasses(function (l) { return l.filter(function (g) { return !(g && g.saleId === sale.id); }); });
    setReturnLog(function (l) { return l.filter(function (r) { return !(r && r.saleId === sale.id); }); });
    setAdvances(function (l) {
      return l.map(function (x) {
        var uses = x.uses || [], back = 0;
        var keep = uses.filter(function (u) { if (u.saleId === sale.id) { back += Number(u.amount) || 0; return false; } return true; });
        if (!back) return x;
        var nx = Object.assign({}, x, { uses: keep, used: Math.max(0, (Number(x.used) || 0) - back) });
        if (advLeft(nx) > 0) nx.status = "open";
        return nx;
      });
    });
    setViewingBill(null);
    showToast("Bill #" + sale.serial + " delete - gate pass cancel, maal stock mein wapas");
    logActivity("super_delete", "Bill #" + sale.serial + " — " + (sale.customerName || ""));
  }
  function superRestore(entry) {
    if (role !== "admin" || !rbIsSuper() || !entry || !RB_COLLS[entry.coll]) return;
    /* ek hi waqt mein jo kuch badla tha (bill + us ka gate pass + advance ...) sab ek saath wapas */
    var group = (trash || []).filter(function (x) { return x.at === entry.at && x.by === entry.by && RB_COLLS[x.coll]; });
    if (!group.length) group = [entry];
    var ids = {};
    group.forEach(function (g) {
      ids[g.id] = 1;
      var it = g.item;
      RB_COLLS[g.coll].set(function (l) {
        var has = l.some(function (x) { return x && x.id === it.id; });
        return has ? l.map(function (x) { return x && x.id === it.id ? it : x; }) : [it].concat(l);
      });
    });
    setTrash(function (tl) { return tl.filter(function (x) { return !ids[x.id]; }); });
    showToast("Wapas aa gaya"); logActivity("super_restore", RB_COLLS[entry.coll].label);
  }
  function superForget(id) {
    if (role !== "admin" || !rbIsSuper()) return;
    setTrash(function (tl) { return id === "ALL" ? [] : tl.filter(function (x) { return x.id !== id; }); });
  }
  /* Super Admin: bill ki wasooli (payment) edit / delete - bill ka baqaya khud theek ho jata hai */
  function superSalePay(saleId, payId, newPay) {
    if (role !== "admin" || !rbIsSuper()) return;
    var advFix = null;
    sales.forEach(function (s0) { if (s0 && s0.id === saleId) (s0.payments || []).forEach(function (x) { if (x && x.id === payId && x.fromAdvance) advFix = { advId: x.fromAdvance, saleId: s0.id, oldAmt: Number(x.amount) || 0, newAmt: newPay ? Math.max(0, Number(newPay.amount) || 0) : 0 }; }); });
    if (advFix) {
      /* bill mein laga advance kam / khatam kiya to advance receipt mein wapas */
      var f = advFix;
      setAdvances(function (l) { return l.map(function (x) {
        if (!x || x.id !== f.advId) return x;
        var diff = f.oldAmt - f.newAmt;
        var uses = (x.uses || []).map(function (u) { return u.saleId === f.saleId ? Object.assign({}, u, { amount: Math.max(0, (Number(u.amount) || 0) - diff) }) : u; }).filter(function (u) { return Number(u.amount) > 0; });
        var nx = Object.assign({}, x, { uses: uses, used: Math.max(0, (Number(x.used) || 0) - diff) });
        nx.status = advLeft(nx) > 0 ? "open" : ((Number(nx.used) || 0) > 0 ? "used" : "returned");
        return nx;
      }); });
    }
    /* jaan boojh kar wasooli delete - sab phones ko pata chale, "wasooli tijori" wapas na laye */
    if (!newPay && window.rbPayTomb) window.rbPayTomb([payId]);
    setSales(function (l) {
      return l.map(function (s) {
        if (!s || s.id !== saleId) return s;
        var old = null; (s.payments || []).forEach(function (x) { if (x && x.id === payId) old = x; });
        if (!old) return s;
        var total = (Number(s.totalBill) || 0) + (Number(old.discount) || 0);
        var disc = Math.max(0, (Number(s.discount) || 0) - (Number(old.discount) || 0));
        var adv = Math.max(0, (Number(s.advance) || 0) - (Number(old.amount) || 0));
        var pays = (s.payments || []).filter(function (x) { return !(x && x.id === payId); });
        if (newPay) {
          var d2 = Math.max(0, Number(newPay.discount) || 0), a2 = Math.max(0, Number(newPay.amount) || 0);
          total = Math.max(0, total - d2); disc += d2; adv = Math.min(total, adv + a2);
          pays = (s.payments || []).map(function (x) { return x && x.id === payId ? Object.assign({}, newPay, { amount: a2, discount: d2 }) : x; });
        }
        var dues = Math.max(0, total - adv);
        return Object.assign({}, s, { totalBill: total, discount: disc, advance: adv, dues: dues, paidInFull: dues <= 0, payments: pays });
      });
    });
    showToast(newPay ? "Wasooli theek ho gayi" : "Wasooli delete - Recycle Bin se wapas la sakte hain");
    logActivity(newPay ? "super_edit" : "super_delete", "Bill wasooli");
  }
  /* Super Admin: advance ki wapsi edit / delete */
  function superAdvReturn(advId, idx, newRt) {
    if (role !== "admin" || !rbIsSuper()) return;
    setAdvances(function (l) {
      return l.map(function (x) {
        if (!x || x.id !== advId) return x;
        var rts = (x.returns || []).slice();
        if (!rts[idx]) return x;
        if (newRt) rts[idx] = Object.assign({}, rts[idx], newRt, { amount: Math.max(0, Number(newRt.amount) || 0) }); else rts.splice(idx, 1);
        var nx = Object.assign({}, x, { returns: rts, returnedAmt: rts.reduce(function (n, r) { return n + (Number(r.amount) || 0); }, 0) });
        nx.status = advLeft(nx) > 0 ? "open" : ((Number(nx.used) || 0) > 0 ? "used" : "returned");
        return nx;
      });
    });
    showToast(newRt ? "Tabdeeli save ho gayi" : "Delete ho gaya - Recycle Bin se wapas la sakte hain");
    logActivity(newRt ? "super_edit" : "super_delete", "Advance wapsi");
  }
  /* har jagah (Day book, supplier, kharcha, labour ...) Super Admin ke Edit / Delete buttons isi se chalte hain */
  /* chhat fotwari: labour ke khate / ledger ki chhat wali line se edit */
  window.rbChhatApi = {
    role: role,
    info: function (saleId) {
      var s0 = sales.filter(function (x) { return x.id === saleId; })[0]; if (!s0) return null;
      var gl = rbGpsFor(gatePasses, s0.id);
      var auto = rbLabourFit(Object.assign({}, s0, { chhatFot: null }), gl, returnLog, siteWaste, extraGarderRate()).ft;
      var fcx = rbFotCheck(s0, gl.length ? gl : [{ items: [] }], returnLog, siteWaste);
      return { sale: s0, auto: auto, bill: fcx ? fcx.bill : null };
    },
    set: setChhatFot
  };
  window.rbSuperApi = (role === "admin" && rbIsSuper()) ? {
    save: superSaveRecord, del: superDeleteRecord, salePay: superSalePay, advReturn: superAdvReturn,
    delBill: superDeleteBill, editBill: startEditSale, editStock: superEditStock, delStock: superDeleteStock
  } : null;

  function t(k) {
    var dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    /* admin ne agar category ka apna naam rakha hai to wohi chalega */
    if (k === "garden" || k === "slab") {
      var cn = (catNames || {})[k];
      if (cn && String(cn).trim()) return String(cn).trim();
    }
    return dict[k] || k;
  }
  var dir = lang === "ur" ? "rtl" : "ltr";

  function showToast(msg) {
    setToast(msg);
    window.clearTimeout(toastRef.current);
    toastRef.current = window.setTimeout(function () { setToast(""); }, 2200);
  }

  function logActivity(type, detail, extra) {
    var entry = Object.assign({ id: rbUid(), role: role, byName: rbSessionName(), type: type, detail: detail, date: rbToday(), createdAt: new Date().toISOString() }, extra || {});
    setActivityLog(function (a) { return [entry].concat(a).slice(0, 300); });
  }

  function saveReturn(sale, retItems, reason) {
    if (rbSuperNoTx()) return;
    var amount = retItems.reduce(function (a, it) { return a + Number(it.amount || 0); }, 0);
    /* maal wapsi par customer ko jo paise wapas diye (jama raqam naye bill se zyada ho gayi) - wo dene wale ki day book se kam */
    var cur0 = sale; sales.forEach(function (x) { if (x.id === sale.id) cur0 = x; });
    var nt0 = Math.max(0, Number(cur0.totalBill || 0) - amount);
    var refund = Math.max(0, Number(cur0.advance || 0) - Math.min(nt0, Number(cur0.advance || 0)));
    var entry = { id: rbUid(), saleId: sale.id, serial: sale.serial, customerName: sale.customerName,
      date: rbToday(), reason: reason || "", items: retItems, amount: amount, refund: refund, createdBy: role, byName: rbSessionName() };
    setReturnLog(function (a) { return [entry].concat(a); });
    setSales(function (list) {
      return list.map(function (x) {
        if (x.id !== sale.id) return x;
        var newItemsTotal = Math.max(0, Number(x.itemsTotal || 0) - amount);
        var newTotal = Math.max(0, Number(x.totalBill || 0) - amount);
        var newAdvance = Math.min(newTotal, Number(x.advance || 0));
        return Object.assign({}, x, { itemsTotal: newItemsTotal, totalBill: newTotal, advance: newAdvance,
          dues: Math.max(0, newTotal - newAdvance), returnedTotal: Number(x.returnedTotal || 0) + amount });
      });
    });
    setReturnFor(null); setGpReturnFor(null);
    showToast(t("returnSaved"));
    logActivity("return_created", sale.customerName + " - Rs " + rbMoney(amount));
  }

  var stockTotals = React.useMemo(function () {
    var added = { garden: {}, slab: {} };
    stockLog.forEach(function (e) {
      if (!added[e.category]) return;
      added[e.category][e.variant] = (added[e.category][e.variant] || 0) + Number(e.qty || 0);
    });
    var sold = { garden: {}, slab: {} };
    gatePasses.forEach(function (g) {
      if (g.stockCut) return; /* stock nil karne se pehle wala maal - naye stock se nahi katta */
      (g.items || []).forEach(function (it) {
        if (it.category === "garden" || it.category === "slab") {
          sold[it.category][it.variant] = (sold[it.category][it.variant] || 0) + Number(it.qty || 0);
        }
      });
    });
    var wasted = { garden: {}, slab: {} };
    wastageLog.forEach(function (w) {
      if (!wasted[w.category]) return;
      wasted[w.category][w.variant] = (wasted[w.category][w.variant] || 0) + Number(w.qty || 0);
    });
    var convertedOut = { garden: {}, slab: {} };
    var convertedIn = { garden: {}, slab: {} };
    conversionLog.forEach(function (c) {
      if (!convertedOut[c.category]) return;
      convertedOut[c.category][c.fromVariant] = (convertedOut[c.category][c.fromVariant] || 0) + Number(c.qty || 0);
      convertedIn[c.category][c.toVariant] = (convertedIn[c.category][c.toVariant] || 0) + Number(c.qty || 0);
    });
    partyLog.forEach(function (x) {
      if (x.stockCut) return;
      (x.items || []).forEach(function (it) {
        if (!added[it.category]) return;
        var q = Number(it.qty) || 0;
        if (x.dir === "in") added[it.category][it.variant] = (added[it.category][it.variant] || 0) + q;
        else sold[it.category][it.variant] = (sold[it.category][it.variant] || 0) + q;
      });
    });
    returnLog.forEach(function (r) {
      if (r.stockCut) return;
      (r.items || []).forEach(function (it) {
        if (sold[it.category]) sold[it.category][it.variant] = (sold[it.category][it.variant] || 0) - Number(it.qty || 0);
      });
    });
    return { added: added, sold: sold, wasted: wasted, convertedOut: convertedOut, convertedIn: convertedIn };
  }, [stockLog, gatePasses, wastageLog, conversionLog, returnLog, partyLog]);

  /* User (accountant) ka ek din ka sara kaam - Admin roz verify karta hai */
  function userDayItems(date) {
    var U = "accountant", d = String(date || "");
    var out = [];
    function add(kind, text, amt, extra) { out.push(Object.assign({ kind: kind, text: text, amt: amt }, extra || {})); }
    sales.forEach(function (x) {
      if (!x.isOpening && x.createdBy === U && x.date === d) add("Bill", "#" + x.serial + " " + (x.customerName || "") + (x.verified ? " (verified)" : ""), Number(x.totalBill) || 0);
      (x.payments || []).forEach(function (pay) { if (pay.by === U && pay.date === d && !pay.fromAdvance && Number(pay.amount) > 0) add("Wasooli", (x.customerName || "") + (x.isOpening ? " (purana baqi)" : " #" + x.serial) + (pay.note ? " - " + pay.note : ""), Number(pay.amount) || 0); });
    });
    expenses.forEach(function (x) { if (x.by === U && x.date === d) add(x.transfer ? "Cash diya" : "Kharcha", (x.detail || ""), Number(x.amount) || 0); });
    (transfers || []).forEach(function (x) { if (x.date !== d) return; if (x.fromRole === U && (x.fromStore || "himmat") === RB_STORE) add("Cash diya", x.fromName + " > " + x.toName, Number(x.amount) || 0); else if (x.toRole === U && (x.toStore || "himmat") === RB_STORE) add("Cash mila", x.fromName + " > " + x.toName, Number(x.amount) || 0); });
    advances.forEach(function (x) {
      if (x.by === U && x.date === d) add("Advance liya", "#" + x.no + " " + (x.name || ""), Number(x.amount) || 0);
      (x.returns || []).forEach(function (rt) { if (rt.by === U && rt.date === d) add("Advance wapas", "#" + x.no + " " + (x.name || ""), Number(rt.amount) || 0); });
    });
    stockLog.forEach(function (e) { if (e.by === U && e.date === d) add("Stock", variantLabel(t, e.category, e.variant) + " +" + e.qty, null); });
    gatePasses.forEach(function (g) { if (g.createdBy === U && g.date === d) add("Gate pass", "#" + (rbGpNo(g) || "-") + " " + (g.customerName || ""), null); });
    labourWork.forEach(function (w) { if (w.by === U && w.date === d) add("Labour kaam", (labourers.filter(function (l) { return l.id === w.labourerId; })[0] || {}).name || "-", Number(w.amount) || 0); });
    labourPayments.forEach(function (w) { if (w.by === U && w.date === d && w.type !== "advCut" && !w.noCash) add("Labour payment", (labourers.filter(function (l) { return l.id === w.labourerId; })[0] || {}).name || "-", Number(w.amount) || 0); });
    returnLog.forEach(function (r) { if (r.createdBy === U && r.date === d) add("Maal wapsi", "#" + (r.serial || "-") + " " + (r.customerName || ""), Number(r.amount) || 0); });
    return out;
  }
  function verifyUserDay(date) {
    if (role !== "admin") return;
    var U = "accountant", d = String(date || ""), stamp = new Date().toISOString(), who = rbSessionName() || (rbIsSuper() ? "Super Admin" : "Admin");
    function mark(x) { return Object.assign({}, x, { verified: true, verifiedBy: role, verifiedAt: stamp }); }
    setSales(function (a) { return a.map(function (x) { return (!x.isOpening && x.createdBy === U && x.date === d && !x.verified) ? mark(x) : x; }); });
    setGatePasses(function (a) { return a.map(function (g) { return (g.createdBy === U && g.date === d && !g.verified) ? mark(g) : g; }); });
    setStockLog(function (a) { return a.map(function (e) { return (e.by === U && e.date === d && !e.verified) ? mark(e) : e; }); });
    setLabourWork(function (a) { return a.map(function (w) { return (w.by === U && w.date === d && !w.verified) ? mark(w) : w; }); });
    setDayVerify(function (m) { var n = Object.assign({}, m); n[d] = { by: who, at: stamp, count: userDayItems(d).length }; return n; });
    showToast("User ka " + rbDate(d) + " ka kaam verify ho gaya");
    logActivity("day_verified", rbDate(d));
  }

  /* stock ka ledger: har aamad / nikasi line-wise (variant null = us category ke sab size) */
  function stockLedgerRows(cat, variant) {
    var rows = [];
    function ok(c, v) { return c === cat && (variant === null || variant === undefined || String(v) === String(variant)); }
    function nm(c, v) { return variant === null || variant === undefined ? variantLabel(t, c, v) + " - " : ""; }
    /* har line ke sath alag size (sz), tafseel (txt), bill number (serial) aur naam (cust) - Aaya / Gaya hisab ke liye */
    function push(c, v, row, txt) { row.sz = variantLabel(t, c, v); row.txt = txt; row.detail = nm(c, v) + txt; rows.push(row); }
    var billNo = {}; sales.forEach(function (x) { if (x && x.id) billNo[x.id] = x.serial; });
    stockLog.forEach(function (e) { if (!ok(e.category, e.variant)) return; push(e.category, e.variant, { date: e.date, a: Number(e.qty) || 0, src: e, coll: "stockLog" }, (e.isOpening ? "Purana stock (opening)" : (e.supplierId ? "Khareeda (supplier)" : "Bana")) + (e.byName ? " - " + e.byName : "")); });
    gatePasses.forEach(function (g) { if (g.stockCut) return; (g.items || []).forEach(function (it) { if (!ok(it.category, it.variant)) return; push(it.category, it.variant, { date: g.date, b: Number(it.qty) || 0, src: g, coll: "gatePasses", serial: (g.saleId && billNo[g.saleId]) || rbGpNo(g) || "", cust: g.customerName || "" }, "Gate pass #" + (rbGpNo(g) || "-") + " - " + (g.customerName || "")); }); });
    returnLog.forEach(function (x) { if (x.stockCut) return; (x.items || []).forEach(function (it) { if (!ok(it.category, it.variant)) return; push(it.category, it.variant, { date: x.date, a: Number(it.qty) || 0, src: x, coll: "returnLog", serial: x.serial || "", cust: x.customerName || "" }, "Maal wapas aaya (bill #" + (x.serial || "-") + ") - " + (x.customerName || "")); }); });
    var ptName = {}; parties.forEach(function (x) { ptName[x.id] = x.name; });
    partyLog.forEach(function (x) { if (x.stockCut) return; (x.items || []).forEach(function (it) { if (!ok(it.category, it.variant)) return; var row = { date: x.date, src: x, coll: "partyLog" }; if (x.dir === "in") row.a = Number(it.qty) || 0; else row.b = Number(it.qty) || 0; push(it.category, it.variant, row, (x.dir === "in" ? "Dusri factory se aaya - " : "Dusri factory ko diya - ") + (ptName[x.partyId] || "")); }); });
    wastageLog.forEach(function (x) { if (!ok(x.category, x.variant)) return; push(x.category, x.variant, { date: x.date, b: Number(x.qty) || 0, src: x, coll: "wastageLog" }, "Wastage" + (x.reason ? " - " + x.reason : (x.note ? " - " + x.note : ""))); });
    conversionLog.forEach(function (c) {
      var q = Number(c.qty) || 0;
      if (ok(c.category, c.fromVariant)) push(c.category, c.fromVariant, { date: c.date, b: q, src: c, coll: "conversionLog" }, "Badla gaya: " + variantLabel(t, c.category, c.toVariant) + " mein");
      if (ok(c.category, c.toVariant)) push(c.category, c.toVariant, { date: c.date, a: q, src: c, coll: "conversionLog" }, "Badal kar aaya: " + variantLabel(t, c.category, c.fromVariant) + " se");
    });
    return rbLedgerSort(rows);
  }

  function stockTabEl(mode) {
    return <StockTab mode={mode} cementLedgerRows={cementLedgerRows} t={t} parties={parties} partyLog={partyLog} onAddParty={rbIsSuper() ? null : addParty} onAddPartyEntry={rbIsSuper() ? null : addPartyEntry} canEdit={role === "admin"} canAdd={role === "admin" || can("stockAdd")} canSupplier={role === "admin" || can("supplier")} cementTotals={cementTotals} materials={materials} materialTotals={materialTotals} onAddMaterial={addMaterial} onEditMaterial={(role === "admin" || rbIsSuper()) ? editMaterial : null} onDeleteMaterial={(role === "admin" || rbIsSuper()) ? deleteMaterial : null} isAdmin={role === "admin"} suppliers={suppliers} supplierTotals={supplierTotals} onAddSupplier={addSupplier} onAddPurchase={addPurchase} purchases={storePurchases} onPaySupplier={addSupplierPayment} onRenameSupplier={renameSupplier} onSetSupplierOpening={setSupplierOpening} stockLog={stockLog} stockTotals={stockTotals} remainingFor={remainingFor}
          variantsFor={variantsFor} onAddStock={addStockEntry} onAddOpeningStock={addOpeningStock} materialOpening={materialOpening} onSaveMaterialOpening={saveMaterialOpening} onSetMaterialStock={rbIsSuper() ? superSetMaterialStock : null} labourPreview={labourPreviewFor} stockReport={stockReport} stockLedgerRows={stockLedgerRows} onAddVariant={addCustomVariant} onEditVariant={editVariant} onDeleteVariant={deleteVariant} onEditStock={editStockEntry} onDeleteStock={deleteStockEntry} onShiftStockDay={rbIsSuper() && role === "admin" ? superShiftStockDay : null} onVerifyStock={verifyStockEntry}
          pendingCement={pendingCement} onOpenCement={function () { setCementNextTab(null); setCementPromptOpen(true); }} />;
  }
  /* cement ka ledger: aaya = purana stock + supplier se kharid (isi store ki), gaya = stock banane mein lagi bori */
  function cementLedgerRows() {
    var rows = [];
    var op = (materialOpening || {}).cement; if (op && Number(op.qty)) rows.push({ date: op.date || "", a: Number(op.qty) || 0, sz: "Aaya", txt: "Purana stock (opening)" });
    var supName = {}; suppliers.forEach(function (x) { supName[x.id] = x.name; });
    var cut = rbMatCut("cement");
    purchases.forEach(function (x) { if (rbMaterialOf(x) !== "cement" || (x.store || "himmat") !== RB_STORE || !rbAfterCut(x, cut)) return; var q = rbQtyOf(x); if (!q) return; rows.push({ date: x.date, a: q, sz: "Aaya", src: x, coll: "purchases", txt: "Kharid - " + (supName[x.supplierId] || "supplier") + (x.byName ? " (" + x.byName + ")" : "") }); });
    stockLog.forEach(function (e) { var b = Number(e.cementBags) || 0; if (!b) return; rows.push({ date: e.date, b: b, sz: e.category === "slab" ? "Slab par" : "Garder par", txt: "Stock bana - " + variantLabel(t, e.category, e.variant) + " " + (Number(e.qty) || 0) + " nagg" + (e.byName ? " (" + e.byName + ")" : "") }); });
    return rbLedgerSort(rows);
  }

  /* tareekh se tareekh: kitna bana, bika, wastage, aur aakhri tareekh par kitna maujood */
  function stockReport(from, to) {
    var out = { garden: {}, slab: {} };
    function R(c, v) { if (!out[c]) return null; var k = String(v); if (!out[c][k]) out[c][k] = { variant: v, opening: 0, made: 0, sold: 0, wasted: 0, conv: 0 }; return out[c][k]; }
    function where(d) { d = String(d || ""); if (from && d < from) return "before"; if (to && d > to) return "after"; return "in"; }
    stockLog.forEach(function (e) { var r = R(e.category, e.variant); if (!r) return; var q = Number(e.qty) || 0, w = where(e.date); if (e.isOpening) { if (w !== "after") r.opening += q; return; } if (w === "before") r.opening += q; else if (w === "in") r.made += q; });
    gatePasses.forEach(function (g) { if (g.stockCut) return; var w = where(g.date); (g.items || []).forEach(function (it) { var r = R(it.category, it.variant); if (!r) return; var q = Number(it.qty) || 0; if (w === "before") r.opening -= q; else if (w === "in") r.sold += q; }); });
    returnLog.forEach(function (x) { if (x.stockCut) return; var w = where(x.date); (x.items || []).forEach(function (it) { var r = R(it.category, it.variant); if (!r) return; var q = Number(it.qty) || 0; if (w === "before") r.opening += q; else if (w === "in") r.sold -= q; }); });
    wastageLog.forEach(function (x) { var r = R(x.category, x.variant); if (!r) return; var q = Number(x.qty) || 0, w = where(x.date); if (w === "before") r.opening -= q; else if (w === "in") r.wasted += q; });
    partyLog.forEach(function (x) { if (x.stockCut) return; var w = where(x.date); (x.items || []).forEach(function (it) { var r = R(it.category, it.variant); if (!r) return; var q = Number(it.qty) || 0; if (x.dir === "in") { if (w === "before") r.opening += q; else if (w === "in") r.made += q; } else { if (w === "before") r.opening -= q; else if (w === "in") r.sold += q; } }); });
    conversionLog.forEach(function (c) { var w = where(c.date), q = Number(c.qty) || 0; var a = R(c.category, c.fromVariant), b = R(c.category, c.toVariant); if (!a || !b) return; if (w === "before") { a.opening -= q; b.opening += q; } else if (w === "in") { a.conv -= q; b.conv += q; } });
    Object.keys(out).forEach(function (c) { Object.keys(out[c]).forEach(function (k) { var r = out[c][k]; r.closing = r.opening + r.made - r.sold - r.wasted + r.conv; }); });
    return out;
  }

  function remainingFor(category, variant) {
    var added = stockTotals.added[category][variant] || 0;
    var sold = stockTotals.sold[category][variant] || 0;
    var wasted = stockTotals.wasted[category][variant] || 0;
    var cOut = stockTotals.convertedOut[category][variant] || 0;
    var cIn = stockTotals.convertedIn[category][variant] || 0;
    return added + cIn - sold - wasted - cOut;
  }

  function uniqSorted(category, base, extra) {
    var all = base.concat(extra || []);
    var hid = ((hiddenVariants || {})[category] || []).map(function (x) { return String(x); });
    var out = [];
    all.forEach(function (v) { if (out.indexOf(v) < 0 && hid.indexOf(String(v)) < 0) out.push(v); });
    return out.sort(function (a, b) { var aLabeled = !!variantCustomLabel(category, a); var bLabeled = !!variantCustomLabel(category, b); if (aLabeled !== bLabeled) return aLabeled ? 1 : -1; return Number(a) - Number(b); });
  }
  var gardenVariants = uniqSorted("garden", GARDEN_LENGTHS, customVariants.garden);
  var slabVariants = uniqSorted("slab", SLAB_SIZES, customVariants.slab);
  /* ---------------- supplier / cement ---------------- */
  /* stock 00 (material-cut): us waqt se pehle ki kharid stock mein nahi ginti - supplier ka khata waisa hi rehta hai */
  function rbMatCut(mid) { var m = rbGet("material-cut", {}); return (m && m[mid]) || ""; }
  function rbAfterCut(x, cut) { if (!cut) return true; var c = x.createdAt || (String(x.date || "") + "T23:59:59"); return String(c) > cut; }
  function materialTotals(materialId) {
    var opening = Number(((materialOpening || {})[materialId] || {}).qty) || 0; /* Super Admin ka darj kiya purana maal */
    var cut = rbMatCut(materialId);
    var added = opening + purchases.reduce(function (n, x) { return (rbMaterialOf(x) === materialId && (x.store || "himmat") === RB_STORE && rbAfterCut(x, cut)) ? n + rbQtyOf(x) : n; }, 0);
    var used = materialId === "cement" ? stockLog.reduce(function (n, e) { return n + (Number(e.cementBags) || 0); }, 0) : 0;
    return { opening: opening, added: added, used: used, remaining: added - used };
  }
  function saveMaterialOpening(map, date) {
    if (role !== "admin" || !rbIsSuper()) return;
    var next = {}; Object.keys(map || {}).forEach(function (k) { var q = Number(map[k]) || 0; if (q !== 0) next[k] = { qty: q, date: date || rbToday() }; });
    setMaterialOpening(next);
    showToast("Raw material ka purana stock save ho gaya");
    logActivity("material_opening", Object.keys(next).length + " maal");
  }
  /* Super Admin: maal (cement waghera) ka maujood seedha set karna - farq purane stock (opening) mein */
  function superSetMaterialStock(materialId, target) {
    if (role !== "admin" || !rbIsSuper()) return;
    var mt = materialTotals(materialId);
    var want = Number(target) || 0;
    var op = Math.round(((Number(mt.opening) || 0) + (want - mt.remaining)) * 100) / 100;
    setMaterialOpening(function (m) { var n = Object.assign({}, m || {}); if (op) n[materialId] = { qty: op, date: (n[materialId] && n[materialId].date) || rbToday(), setTo: want, setAt: new Date().toISOString() }; else delete n[materialId]; return n; });
    showToast("Maujood set: " + want);
    logActivity("material_opening", materialId + " maujood " + mt.remaining + " se " + want);
  }
  var cementTotals = materialTotals("cement");
  var storePurchases = purchases.filter(function (x) { return (x.store || "himmat") === RB_STORE; });
  var storeSupPays = supplierPayments.filter(function (x) { return (x.store || "himmat") === RB_STORE; });

  function addMaterial(name, unit) {
    var nm = String(name || "").trim();
    if (!nm) return;
    var id = nm.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + rbUid().slice(0, 4);
    setMaterials(function (a) { return a.concat([{ id: id, name: nm, unit: String(unit || "").trim() || "-" }]); });
    showToast(t("addMaterial"));
    logActivity("material_added", nm);
  }

  /* maal ka naam / unit badlein (Cement, Ret, Crush waghera) */
  function editMaterial(mid, name, unit) {
    var nm = String(name || "").trim();
    if (!mid || !nm) return;
    var un = String(unit || "").trim() || "-";
    setMaterials(function (a) { return a.map(function (x) { return x.id === mid ? Object.assign({}, x, { name: nm, unit: un }) : x; }); });
    setPurchases(function (a) { return a.map(function (x) { return (x.material || "cement") === mid ? Object.assign({}, x, { materialName: nm, unit: un }) : x; }); });
    showToast("Raw material update ho gaya: " + nm);
    logActivity("material_edited", mid + " -> " + nm + " (" + un + ")");
  }

  /* maal list se hatayein (Cement nahi hat sakta) */
  function deleteMaterial(mid) {
    if (!mid || (mid === "cement" && !rbIsSuper())) return;
    var mm = null; materials.forEach(function (x) { if (x.id === mid) mm = x; });
    setMaterials(function (a) { return a.filter(function (x) { return x.id !== mid; }); });
    showToast("Raw material delete ho gaya: " + (mm ? mm.name : mid));
    logActivity("material_deleted", mm ? mm.name : mid);
  }

  function supplierTotals(supplierId) {
    var sup = null; suppliers.forEach(function (x) { if (x.id === supplierId) sup = x; });
    /* purana baqi (opening balance): "due" = hum ne dena hai, "adv" = hum ne pehle se diya hua hai */
    var openAmt = sup ? Math.max(0, Number(sup.opening) || 0) : 0;
    var opening = (sup && sup.openingDir === "adv") ? -openAmt : openAmt;
    var bought = purchases.filter(function (x) { return x.supplierId === supplierId; });
    var paid = supplierPayments.filter(function (x) { return x.supplierId === supplierId; });
    var amount = bought.reduce(function (n, x) { return n + (Number(x.amount) || 0); }, 0);
    var bags = bought.reduce(function (n, x) { return n + rbQtyOf(x); }, 0);
    var given = paid.reduce(function (n, x) { return n + (Number(x.amount) || 0); }, 0);
    return { bags: bags, amount: amount, paid: given, opening: opening, openingDate: sup ? sup.openingDate : null, dues: opening + amount - given, purchases: bought, payments: paid };
  }

  /* supplier ka purana baqi set / update (sirf admin) */
  function setSupplierOpening(supplierId, amount, dirn, date) {
    var amt = Math.max(0, Number(amount) || 0);
    var dd = dirn === "adv" ? "adv" : "due";
    setSuppliers(function (a) {
      return a.map(function (x) {
        return x.id === supplierId ? Object.assign({}, x, { opening: amt, openingDir: dd, openingDate: date || x.openingDate || rbToday() }) : x;
      });
    });
    showToast(t("openingSaved"));
    logActivity("supplier_opening", "Rs " + rbMoney(amt));
  }

  function addSupplier(name, mobile, opening, openingDir, openingDate) {
    var nm = String(name || "").trim();
    if (!nm) return;
    var entry = { id: rbUid(), name: nm, mobile: String(mobile || "").trim(),
      opening: Math.max(0, Number(opening) || 0), openingDir: openingDir === "adv" ? "adv" : "due", openingDate: openingDate || rbToday(),
      createdAt: new Date().toISOString() };
    setSuppliers(function (a) { return a.concat([entry]); });
    showToast(t("addSupplier"));
    logActivity("supplier_added", nm);
    return entry.id;
  }

  function addPurchase(supplierId, qty, rate, date, materialId, storeId, kiraya) {
    if (rbSuperNoTx()) return;
    var b = Number(qty) || 0, r = Number(rate) || 0, kr = Math.max(0, Number(kiraya) || 0);
    var mid = materialId || "cement";
    if (!supplierId || b <= 0) return;
    var mm = null; materials.forEach(function (x) { if (x.id === mid) mm = x; });
    var entry = { id: rbUid(), supplierId: supplierId, material: mid, materialName: mm ? mm.name : mid, unit: mm ? mm.unit : "", qty: b, bags: mid === "cement" ? b : 0, rate: r, kiraya: kr, amount: b * r + kr, date: date || rbToday(), store: storeId || RB_STORE, by: role, byName: rbSessionName(), createdAt: new Date().toISOString() };
    setPurchases(function (a) { return [entry].concat(a); });
    showToast(t("buyMaterial"));
    logActivity("material_bought", (mm ? mm.name : mid) + " " + b);
  }

  function addExpense(detail, amount, date) {
    if (rbSuperNoTx()) return;
    var amt = Number(amount) || 0;
    var d = String(detail || "").trim();
    if (amt <= 0 || !d) return;
    var entry = { id: rbUid(), detail: d, amount: amt, date: date || rbToday(), by: role, byName: rbSessionName(), createdAt: new Date().toISOString() };
    setExpenses(function (a) { return [entry].concat(a); });
    showToast(t("addExpense"));
    logActivity("expense_added", d + " — Rs " + rbMoney(amt));
  }

  function addCashTransfer(amount, date, toWho, name) {
    if (rbSuperNoTx()) return;
    var amt = Number(amount) || 0;
    if (amt <= 0) return;
    var to = toWho || (role === "admin" ? "accountant" : "admin");
    var from = to === "admin" ? "accountant" : "admin";
    var nm = String(name || "").trim();
    var entry = { id: rbUid(), detail: (to === "admin" ? "Admin ko cash diya" : "User ko cash diya") + (nm ? " (" + nm + ")" : ""), name: nm, amount: amt, date: date || rbToday(), by: role, byName: rbSessionName(), transfer: true, from: from, to: to, createdAt: new Date().toISOString() };
    setExpenses(function (a) { return [entry].concat(a); });
    showToast("Cash transfer: Rs " + rbMoney(amt));
    logActivity("expense_added", entry.detail + " — Rs " + rbMoney(amt));
  }

  function superCashAdjust(book, date, amount, note) {
    if (role !== "admin" || !rbIsSuper() || !book) return;
    var amt = Math.round((Number(amount) || 0) * 100) / 100;
    if (!amt) return;
    var entry = { id: rbUid(), name: book.name || "", role: book.role || "admin", date: date || rbToday(), amount: amt, note: String(note || "").trim(), by: "admin", byName: RB_SUPER_NAME, createdAt: new Date().toISOString() };
    setCashAdjust(function (a) { return [entry].concat(a || []); });
    showToast("Balance theek ho gaya");
    logActivity("super_edit", "Day Book balance " + (book.name || "") + " Rs " + rbMoney(amt));
  }
  function addParty(name, mobile) {
    if (rbSuperNoTx()) return;
    var nm = String(name || "").trim(); if (!nm) return;
    setParties(function (a) { return a.concat([{ id: rbUid(), name: nm, mobile: String(mobile || "").trim(), createdAt: new Date().toISOString() }]); });
    showToast("Factory add ho gayi: " + nm);
  }
  function addPartyEntry(partyId, dir, items, date, note) {
    if (rbSuperNoTx()) return false;
    var list = (items || []).filter(function (it) { return (it.category === "garden" || it.category === "slab") && Number(it.qty) > 0; });
    if (!partyId || !list.length) return false;
    if (dir === "out") {
      for (var i = 0; i < list.length; i++) { var it = list[i]; if ((Number(it.qty) || 0) > remainingFor(it.category, it.variant)) { showToast(variantLabel(t, it.category, it.variant) + ": stock mein itna maal nahi"); return false; } }
    }
    var entry = { id: rbUid(), partyId: partyId, dir: dir === "in" ? "in" : "out", date: date || rbToday(), note: String(note || "").trim(),
      items: list.map(function (it) { return { category: it.category, variant: it.variant, qty: Number(it.qty) || 0 }; }), by: role, byName: rbSessionName(), createdAt: new Date().toISOString() };
    setPartyLog(function (a) { return [entry].concat(a); });
    showToast(dir === "in" ? "Maal aa gaya - stock mein jama" : "Maal de diya - stock se nikal gaya");
    logActivity("stock_added", "Dusri factory " + (dir === "in" ? "se aaya" : "ko diya"));
    return true;
  }

  /* naam wala cash transfer: koi bhi Admin / User (dono store) kisi dusre ko raqam de */
  function addPersonTransfer(from, to, amount, date, note) {
    if (rbSuperNoTx()) return;
    var amt = Number(amount) || 0;
    if (amt <= 0 || !from || !to || !from.name || !to.name) return;
    var entry = { id: rbUid(), amount: amt, date: date || rbToday(), note: String(note || "").trim(),
      fromName: from.name, fromRole: from.role, fromStore: from.store || "himmat",
      toName: to.name, toRole: to.role, toStore: to.store || "himmat",
      store: RB_STORE, by: role, byName: rbSessionName(), createdAt: new Date().toISOString() };
    setTransfers(function (a) { return [entry].concat(a || []); });
    showToast("Cash transfer: " + from.name + " se " + to.name + " - Rs " + rbMoney(amt));
    logActivity("expense_added", "Cash transfer " + from.name + " > " + to.name + " - Rs " + rbMoney(amt));
  }

  /* advance receipts: bill se pehle liya gaya advance */
  function advLeft(x) { return (Number(x.amount) || 0) - (Number(x.used) || 0) - (Number(x.returnedAmt) || 0); }
  function addAdvance(name, mobile, amount, date, note) {
    if (rbSuperNoTx()) return;
    var amt = Number(amount) || 0, nm = String(name || "").trim();
    if (!nm || amt <= 0) return null;
    var no = advances.reduce(function (m, x) { return Math.max(m, Number(x.no) || 0); }, 0) + 1;
    var entry = { id: rbUid(), no: no, name: nm, mobile: String(mobile || "").trim(), amount: amt, used: 0, returnedAmt: 0, returns: [], uses: [], date: date || rbToday(), note: String(note || "").trim(), status: "open", store: RB_STORE, by: role, byName: rbSessionName(), createdAt: new Date().toISOString() };
    setAdvances(function (a) { return [entry].concat(a); });
    showToast("Advance receipt #" + no + " ban gayi");
    logActivity("advance_received", nm + " \u2014 Rs " + rbMoney(amt));
    return entry;
  }
  function returnAdvance(id, amount, date) {
    if (rbSuperNoTx()) return;
    var amt = Number(amount) || 0;
    if (amt <= 0) return;
    setAdvances(function (a) {
      return a.map(function (x) {
        if (x.id !== id) return x;
        var r = Math.min(amt, advLeft(x)); if (r <= 0) return x;
        var rt = { amount: r, date: date || rbToday(), by: role, byName: rbSessionName() };
        var nx = Object.assign({}, x, { returnedAmt: (Number(x.returnedAmt) || 0) + r, returns: (x.returns || []).concat([rt]) });
        if (advLeft(nx) <= 0) nx.status = (Number(nx.used) || 0) > 0 ? "used" : "returned";
        return nx;
      });
    });
    showToast("Advance wapas: Rs " + rbMoney(amt));
    logActivity("advance_returned", "Rs " + rbMoney(amt));
  }

  /* advance receipt baad mein kisi bhi bill mein lagana (naqad nahi aata - advance wale din hi Day Book mein aa chuka) */
  function applyAdvanceToBill(advId, saleId, amount) {
    if (rbSuperNoTx()) return false;
    var adv = null; advances.forEach(function (x) { if (x.id === advId) adv = x; });
    var s0 = null; sales.forEach(function (x) { if (x.id === saleId) s0 = x; });
    if (!adv || !s0 || s0.isOpening) return false;
    var u = Math.min(Number(amount) || 0, advLeft(adv), Math.max(0, Number(s0.dues) || 0));
    if (!(u > 0)) return false;
    var dt = rbToday();
    var pay = { id: rbUid(), amount: u, date: dt, by: role, byName: rbSessionName(), fromAdvance: adv.id, note: "Advance receipt #" + adv.no };
    setSales(function (prev) {
      return prev.map(function (x) {
        if (x.id !== saleId) return x;
        var tb = Number(x.totalBill) || 0, na = Math.min(tb, (Number(x.advance) || 0) + u);
        return Object.assign({}, x, { payments: (x.payments || []).concat([pay]), advance: na, dues: Math.max(0, tb - na), paidInFull: tb - na <= 0, advanceUsed: (Number(x.advanceUsed) || 0) + u });
      });
    });
    setAdvances(function (a) {
      return a.map(function (x) {
        if (x.id !== advId) return x;
        var nx = Object.assign({}, x, { used: (Number(x.used) || 0) + u, uses: (x.uses || []).concat([{ amount: u, serial: s0.serial, saleId: s0.id, date: dt }]) });
        if (advLeft(nx) <= 0) nx.status = "used";
        return nx;
      });
    });
    showToast("Advance Rs " + rbMoney(u) + " bill #" + s0.serial + " mein lag gaya");
    logActivity("advance_used", "Advance #" + adv.no + " " + adv.name + " > bill #" + s0.serial + " - Rs " + rbMoney(u));
    return true;
  }

  function addSupplierPayment(supplierId, amount, date, note) {
    if (rbSuperNoTx()) return;
    var amt = Number(amount) || 0;
    if (!supplierId || amt <= 0) return;
    var entry = { id: rbUid(), supplierId: supplierId, amount: amt, note: String(note || "").trim(), date: date || rbToday(), store: RB_STORE, by: role, byName: rbSessionName(), createdAt: new Date().toISOString() };
    setSupplierPayments(function (a) { return [entry].concat(a); });
    showToast(t("payToSupplier"));
    logActivity("supplier_paid", "Rs " + rbMoney(amt));
  }

  /* ---------------- labour (mazdoori) ----------------
     4 kismein: garder bharai (din), slab bharai (nagg), ring bandai (nagg), chhat fitting (sq ft).
     Har banday ka apna khata: kaam jama hota hai, advance/adaigi minus hoti hai. */
  function labourTotals(labourerId) {
    var lb = null; labourers.forEach(function (x) { if (x.id === labourerId) lb = x; });
    var openAmt = lb ? Math.max(0, Number(lb.opening) || 0) : 0;
    var opening = (lb && lb.openingDir === "adv") ? -openAmt : openAmt;
    /* hisab saaf hone ke baad purani entries khate se bahar, magar record mein mehfooz */
    var allWorks = labourWork.filter(function (x) { return x.labourerId === labourerId; });
    var allAll = labourPayments.filter(function (x) { return x.labourerId === labourerId; });
    /* bara advance (type "advance") mazdoori ke hisaab se alag; "advCut" = mazdoori mein se advance kata (naqad nahi) */
    var advEntries = allAll.filter(function (x) { return x.type === "advance" || x.type === "advCut" || x.type === "advAdj"; });
    var advAdj = allAll.filter(function (x) { return x.type === "advAdj"; }).reduce(function (n, x) { return n + (Number(x.amount) || 0); }, 0);
    var advGiven = allAll.filter(function (x) { return x.type === "advance"; }).reduce(function (n, x) { return n + (Number(x.amount) || 0); }, 0);
    var advCutTot = allAll.filter(function (x) { return x.type === "advCut"; }).reduce(function (n, x) { return n + (Number(x.amount) || 0); }, 0);
    var allPays = allAll.filter(function (x) { return x.type !== "advance" && x.type !== "advAdj"; });
    var works = allWorks.filter(function (x) { return !x.settledAt; });
    var pays = allPays.filter(function (x) { return !x.settledAt; });
    var oldWorks = allWorks.filter(function (x) { return !!x.settledAt; });
    var oldPays = allPays.filter(function (x) { return !!x.settledAt; });
    var work = works.reduce(function (n, x) { return n + (Number(x.amount) || 0); }, 0);
    var paid = pays.reduce(function (n, x) { return n + (Number(x.amount) || 0); }, 0);
    var byKind = {};
    works.forEach(function (x) {
      if (!byKind[x.kind]) byKind[x.kind] = { qty: 0, amount: 0 };
      byKind[x.kind].qty += Number(x.qty) || 0;
      byKind[x.kind].amount += Number(x.amount) || 0;
    });
    return { opening: opening, openingDate: lb ? lb.openingDate : null, work: work, paid: paid, dues: opening + work - paid,
      works: works, payments: pays, byKind: byKind,
      advGiven: advGiven + Math.max(0, advAdj), advCut: advCutTot + Math.max(0, -advAdj), advBal: advGiven - advCutTot + advAdj, advEntries: advEntries,
      oldWorks: oldWorks, oldPayments: oldPays, lastSettled: (lb && lb.lastSettled) || null };
  }

  function addLabourer(name, mobile, opening, openingDir, openingDate, kinds) {
    var nm = String(name || "").trim();
    if (!nm) return;
    if (!(role === "admin" && rbIsSuper())) { showToast("Naya banda sirf Super Admin bana sakta hai"); return; }
    var entry = { id: rbUid(), name: nm, mobile: String(mobile || "").trim(), kinds: kinds || [],
      opening: Math.max(0, Number(opening) || 0), openingDir: openingDir === "adv" ? "adv" : "due",
      openingDate: openingDate || rbToday(), createdAt: new Date().toISOString() };
    setLabourers(function (a) { return a.concat([entry]); });
    showToast(t("addLabourer"));
    logActivity("labourer_added", nm);
    return entry.id;
  }

  function setLabourerOpening(labourerId, amount, dirn, date) {
    if (role !== "admin") return;
    var amt = Math.max(0, Number(amount) || 0);
    var dd = dirn === "adv" ? "adv" : "due";
    setLabourers(function (a) {
      return a.map(function (x) {
        return x.id === labourerId ? Object.assign({}, x, { opening: amt, openingDir: dd, openingDate: date || x.openingDate || rbToday() }) : x;
      });
    });
    showToast(t("openingSaved"));
    logActivity("labourer_opening", "Rs " + rbMoney(amt));
  }

  function addLabourWork(labourerId, kind, qty, rate, amount, date, note, extra) {
    var q = Number(qty) || 0, r = Number(rate) || 0, ex = Math.max(0, Number(extra) || 0);
    var amt = labourEntryAmount(q, r, ex, amount);
    if (!labourerId || amt <= 0) return;
    var entry = { id: rbUid(), labourerId: labourerId, kind: kind || "garder", qty: q, rate: r, extra: ex,
      amount: amt, note: String(note || "").trim(), date: date || rbToday(), by: role, byName: rbSessionName(),
      verified: role === "admin", verifiedBy: role === "admin" ? role : null, createdAt: new Date().toISOString() };
    setLabourWork(function (a) { return [entry].concat(a); });
    showToast(t("addLabourWork"));
    logActivity("labour_work", t(labourKind(entry.kind).labelKey) + " — Rs " + rbMoney(amt));
  }

  /* Super Admin: labour ka baqi edit / 0 - khate mein entry (noCash: kisi ke cash / Day Book mein nahi) */
  function superLabourBalFix(labourerId, delta, note) {
    if (role !== "admin" || !rbIsSuper() || !labourerId) return;
    var amt = Math.round((Number(delta) || 0) * 100) / 100;
    if (!amt) return;
    var entry = { id: rbUid(), labourerId: labourerId, amount: amt, type: "wage", noCash: true, superFix: true, note: String(note || "").trim(),
      date: rbToday(), by: "admin", byName: RB_SUPER_NAME, createdAt: new Date().toISOString() };
    setLabourPayments(function (a) { return [entry].concat(a); });
    showToast("Labour ka baqi theek ho gaya");
    logActivity("super_edit", "Labour baqi Rs " + rbMoney(amt));
  }

  function addLabourPayment(labourerId, amount, date, note, type) {
    if (rbSuperNoTx()) return;
    var amt = Number(amount) || 0;
    if (!labourerId || amt <= 0) return;
    var entry = { id: rbUid(), labourerId: labourerId, amount: amt, note: String(note || "").trim(), type: (type === "advance" || type === "advCut") ? type : "wage",
      date: date || rbToday(), by: role, byName: rbSessionName(), createdAt: new Date().toISOString() };
    setLabourPayments(function (a) { return [entry].concat(a); });
    showToast(t("labourAdvance"));
    logActivity("labour_paid", "Rs " + rbMoney(amt));
  }

  /* Labour baqi seedha theek karna (Edit / Delete = 0): purana baqi itna rakho ke kul baqi yehi ho jaye */
  function setLabourBaqi(labourerId, target) {
    if (role !== "admin") return;
    var tt = labourTotals(labourerId);
    var want = Number(target) || 0;
    var op = want - ((Number(tt.work) || 0) - (Number(tt.paid) || 0));
    op = Math.round(op * 100) / 100;
    setLabourers(function (a) { return a.map(function (x) { return x.id === labourerId ? Object.assign({}, x, { opening: Math.abs(op), openingDir: op < 0 ? "adv" : "due", openingDate: x.openingDate || rbToday() }) : x; }); });
    showToast("Labour baqi: Rs " + rbMoney(want));
    logActivity("labourer_opening", "Baqi theek kiya - Rs " + rbMoney(want));
  }
  /* Bara advance baqi seedha theek karna: farq ki ek entry (naqad nahi) - ledger mein nazar aaye */
  function setLabourAdvBal(labourerId, target) {
    if (role !== "admin") return;
    var tt = labourTotals(labourerId);
    var want = Math.max(0, Number(target) || 0);
    var diff = Math.round((want - (Number(tt.advBal) || 0)) * 100) / 100;
    if (!diff) return;
    var entry = { id: rbUid(), labourerId: labourerId, amount: diff, type: "advAdj", noCash: true,
      note: "Advance baqi theek kiya (" + rbMoney(tt.advBal) + " se " + rbMoney(want) + ")", date: rbToday(), by: role, byName: rbSessionName(), createdAt: new Date().toISOString() };
    setLabourPayments(function (a) { return [entry].concat(a); });
    showToast("Advance baqi: Rs " + rbMoney(want));
    logActivity("labour_paid", "Advance baqi theek kiya - Rs " + rbMoney(want));
  }

  /* labour ko di gayi raqam (wasooli / adaigi) ka edit - sirf Admin */
  function editLabourPayment(id, amount, date, note) {
    if (role !== "admin") return;
    var amt = Number(amount) || 0; if (!(amt > 0)) return;
    setLabourPayments(function (a) { return a.map(function (x) { return x.id === id ? Object.assign({}, x, { amount: amt, date: date || x.date, note: String(note == null ? x.note : note).trim(), editedBy: rbSessionName() || "Admin", editedAt: new Date().toISOString() }) : x; }); });
    showToast(t("billUpdated"));
    logActivity("labour_paid_edit", "Rs " + rbMoney(amt));
  }
  function deleteLabourEntry(kind, id) {
    if (role !== "admin") return;
    if (kind === "work") setLabourWork(function (l) { return l.filter(function (x) { return x.id !== id; }); });
    else setLabourPayments(function (l) { return l.filter(function (x) { return x.id !== id; }); });
    showToast(t("openingDelete"));
    logActivity("labour_deleted", kind);
  }

  /* ---- har kism ka muqarrar banda aur rate (ek dafa settings mein) ---- */
  /* jis kaam ka banda (labour settings mein) ab list mein na ho, to wo banda lo jis ke zimme ye kaam laga hai */
  function labourerForKind(kind) { var f = null; labourers.forEach(function (l) { if (!f && labourKindsOf(l).indexOf(kind) >= 0) f = l; }); return f; }
  function labourCfg(kind) {
    var c = labourCfgOf(labourConfig, kind);
    if (c.labourerId && labourers.some(function (l) { return l.id === c.labourerId; })) return c;
    var f = labourerForKind(kind);
    return f ? { labourerId: f.id, rate: c.rate } : c;
  }
  /* purane (hataye gaye) bande ke naam par gaya hua kaam us bande ke khate mein jis ke zimme wo kaam hai; settings bhi theek */
  React.useEffect(function () {
    if (!labourers.length) return;
    var ids = {}; labourers.forEach(function (l) { ids[l.id] = 1; });
    var cfgFix = null;
    Object.keys(labourConfig || {}).forEach(function (k) {
      var c = labourConfig[k] || {};
      if (c.labourerId && !ids[c.labourerId]) { var f = labourerForKind(k); if (f) { cfgFix = cfgFix || Object.assign({}, labourConfig); cfgFix[k] = Object.assign({}, c, { labourerId: f.id }); } }
    });
    if (cfgFix) setLabourConfig(cfgFix);
    var need = labourWork.some(function (w) { return w.labourerId && !ids[w.labourerId] && labourerForKind(w.kind); });
    if (need) setLabourWork(function (a) { return a.map(function (w) { if (w.labourerId && !ids[w.labourerId]) { var f = labourerForKind(w.kind); if (f) return Object.assign({}, w, { labourerId: f.id, movedFrom: w.labourerId }); } return w; }); });
  }, [labourers, labourConfig, labourWork]);

  function saveLabourConfig(kind, labourerId, rate) {
    if (!(role === "admin" && rbIsSuper())) { showToast("Labour rate sirf Super Admin badal sakta hai"); return; }
    var rt = Math.max(0, Number(rate) || 0);
    setLabourConfig(function (c) {
      var n = Object.assign({}, c || {});
      n[kind] = { labourerId: labourerId || "", rate: rt };
      return n;
    });
    /* jis banday ko ye kaam diya, us ke khate par ye kaam bhi likh dein */
    if (labourerId) {
      setLabourers(function (a) {
        return a.map(function (x) {
          if (x.id !== labourerId) return x;
          var ks = labourKindsOf(x);
          return ks.indexOf(kind) >= 0 ? x : Object.assign({}, x, { kinds: ks.concat([kind]) });
        });
      });
    }
    showToast(t("labourConfigSaved"));
    logActivity("labour_config", t(labourKind(kind).labelKey) + " \u2014 Rs " + rbMoney(rt));
  }

  function renameSupplier(supplierId, name, mobile) {
    var nm = String(name || "").trim();
    if (!supplierId || !nm || role !== "admin" || !rbIsSuper()) return;
    setSuppliers(function (a) { return a.map(function (x) { return x.id === supplierId ? Object.assign({}, x, { name: nm, mobile: String(mobile || "").trim() }) : x; }); });
    showToast("Supplier ka naam save ho gaya");
    logActivity("supplier_edit", nm);
  }
  function renameLabourer(labourerId, name, mobile) {
    var nm = String(name || "").trim();
    if (!labourerId || !nm || !(role === "admin" && rbIsSuper())) return;
    setLabourers(function (a) { return a.map(function (x) { return x.id === labourerId ? Object.assign({}, x, { name: nm, mobile: String(mobile || "").trim() }) : x; }); });
    showToast("Naam save ho gaya");
    logActivity("labourer_edit", nm);
  }

  function setLabourerKinds(labourerId, kinds) {
    if (!(role === "admin" && rbIsSuper())) return;
    setLabourers(function (a) {
      return a.map(function (x) { return x.id === labourerId ? Object.assign({}, x, { kinds: kinds || [] }) : x; });
    });
  }

  /* ---- khud-ba-khud mazdoori darj karna ----
     stock add hone par (Slab => slab bharai + ring bandai, Garder => garder bharai)
     aur har paimaishi bill par (chhat fitting, bill ke kul sq ft par). */
  function autoLabourFor(kinds, qty, date, srcType, srcId, srcLabel) {
    var q = Number(qty) || 0;
    var made = [], missing = [];
    (kinds || []).forEach(function (kind) {
      var cfg = labourCfg(kind);
      if (!cfg.labourerId || !(cfg.rate > 0) || !(q > 0)) { missing.push(kind); return; }
      var entry = {
        id: rbUid(), labourerId: cfg.labourerId, kind: kind, qty: q, rate: cfg.rate, extra: 0,
        amount: labourEntryAmount(q, cfg.rate, 0, 0), note: srcLabel || "", date: date || rbToday(),
        auto: true, src: srcType, srcId: srcId,
        by: role, verified: role === "admin", verifiedBy: role === "admin" ? role : null,
        createdAt: new Date().toISOString()
      };
      if (kind === "garder") {
        /* garder bharai: ek din = ek bharai, ek hi rate - us din ke saare garder isi mein */
        var gLbl = (srcLabel || "") + (q ? " x" + q : "");
        var gDay = entry.date, gLb = cfg.labourerId;
        entry.qty = 1; entry.amount = labourEntryAmount(1, cfg.rate, 0, 0); entry.note = gLbl; entry.pieces = q; entry.dayBharai = true;
        setLabourWork(function (a) {
          var ex = null; a.forEach(function (x) { if (!ex && x.kind === "garder" && x.dayBharai && x.date === gDay && x.labourerId === gLb) ex = x; });
          if (ex) return a.map(function (x) { return x === ex ? Object.assign({}, x, { note: (x.note ? x.note + ", " : "") + gLbl, pieces: (Number(x.pieces) || 0) + q }) : x; });
          return [entry].concat(a);
        });
      } else {
        setLabourWork(function (a) { return [entry].concat(a); });
      }
      made.push(kind);
      logActivity("labour_auto", t(labourKind(kind).labelKey) + " \u2014 Rs " + rbMoney(entry.amount));
    });
    return { made: made, missing: missing };
  }

  /* jin stock entries / bills par mazdoori reh gayi */
  var labourPendingItems = [];
  stockLog.forEach(function (e) {
    var miss = e.labourMissing || [];
    if (!miss.length) return;
    miss.forEach(function (k) {
      labourPendingItems.push({ key: "s" + e.id + k, src: "stock", srcId: e.id, kind: k, qty: Number(e.qty) || 0,
        date: e.date, label: variantLabel(t, e.category, e.variant) });
    });
  });
  sales.forEach(function (sl) {
    var miss = sl.labourMissing || [];
    if (!miss.length) return;
    var lfP = rbLabourFit(sl, rbGpsFor(gatePasses, sl.id), returnLog, siteWaste, extraGarderRate());
    var sq = lfP.ft;
    miss.forEach(function (k) {
      labourPendingItems.push({ key: "b" + sl.id + k, src: "sale", srcId: sl.id, kind: k, qty: sq, extraDefault: k === "fitting" ? lfP.extraAmt : 0,
        date: sl.date, label: sl.customerName + " \u00b7 #" + sl.serial });
    });
  });
  var labourGuardOn = labourPendingItems.length > 0 && (role === "admin" || can("labour"));
  /* block sirf tab jab entry darj karna mumkin ho (koi banda maujood ho) */
  var labourBlocking = labourGuardOn && labourSnooze >= 2 && labourers.length > 0;

  function closeLabourPromptIfDone() {
    if (labourPendingItems.length <= 1) {
      setLabourPromptOpen(false); setLabourSnooze(0);
      if (labourNextTab) { setTab(labourNextTab); setLabourNextTab(null); }
    }
  }

  function clearLabourMissing(src, srcId, kind) {
    if (src === "stock") {
      setStockLog(function (a) {
        return a.map(function (e) {
          if (e.id !== srcId) return e;
          return Object.assign({}, e, { labourMissing: (e.labourMissing || []).filter(function (k) { return k !== kind; }) });
        });
      });
    } else {
      setSales(function (a) {
        return a.map(function (e) {
          if (e.id !== srcId) return e;
          return Object.assign({}, e, { labourMissing: (e.labourMissing || []).filter(function (k) { return k !== kind; }) });
        });
      });
    }
  }

  function postPendingLabour(item, labourerId, rate, extra, date, note, remember) {
    var q = Number(item.qty) || 0, rt = Math.max(0, Number(rate) || 0), ex = Math.max(0, Number(extra) || 0);
    if (item.kind === "garder") q = 1; /* garder bharai: ek din = ek bharai */
    var amt = labourEntryAmount(q, rt, ex, 0);
    if (!labourerId || !(amt > 0)) return;
    var entry = {
      id: rbUid(), labourerId: labourerId, kind: item.kind, qty: q, rate: rt, extra: ex,
      amount: amt, note: String(note || item.label || "").trim(), date: date || item.date || rbToday(),
      auto: true, src: item.src, srcId: item.srcId,
      by: role, verified: role === "admin", verifiedBy: role === "admin" ? role : null,
      createdAt: new Date().toISOString()
    };
    setLabourWork(function (a) { return [entry].concat(a); });
    clearLabourMissing(item.src, item.srcId, item.kind);
    if (remember && role === "admin") saveLabourConfig(item.kind, labourerId, rt);
    showToast(t("labourSaved"));
    logActivity("labour_work", t(labourKind(item.kind).labelKey) + " \u2014 Rs " + rbMoney(amt));
    closeLabourPromptIfDone();
  }

  function skipPendingLabour(item) {
    clearLabourMissing(item.src, item.srcId, item.kind);
    showToast(t("openingDelete"));
    closeLabourPromptIfDone();
  }

  /* total wali line: us din ka sara kaam ek saath mitana */
  function deleteLabourGroup(ids) {
    if (role !== "admin" || !ids || !ids.length) return;
    setLabourWork(function (a) { return a.filter(function (x) { return ids.indexOf(x.id) < 0; }); });
    showToast(t("openingDelete"));
    logActivity("labour_deleted", "work x" + ids.length);
  }
  /* total wali line: kul nagg badalna - sab sizes mil kar ek hi entry ban jati hai */
  function mergeLabourGroup(ids, qty) {
    var q = Number(qty) || 0;
    if (role !== "admin" || !ids || !ids.length || !(q > 0)) return;
    setLabourWork(function (a) {
      var first = null, notes = [];
      a.forEach(function (x) { if (ids.indexOf(x.id) >= 0) { if (!first) first = x; if (x.note) notes.push(x.note); } });
      if (!first) return a;
      var rt = Number(first.rate) || 0;
      var merged = Object.assign({}, first, { id: rbUid(), qty: q, rate: rt, extra: 0, amount: labourEntryAmount(q, rt, 0, 0),
        note: notes.join(", "), mergedFrom: ids.slice(), edited: true, verified: true, verifiedBy: role });
      var out = [], put = false;
      a.forEach(function (x) { if (ids.indexOf(x.id) >= 0) { if (!put) { out.push(merged); put = true; } } else out.push(x); });
      return out;
    });
    showToast(t("billUpdated"));
    logActivity("labour_edited", "Kul " + q);
  }

  function editLabourWork(id, patch) {
    if (role !== "admin") return;
    setLabourWork(function (a) {
      return a.map(function (x) {
        if (x.id !== id) return x;
        var q = patch.qty !== undefined ? Number(patch.qty) || 0 : Number(x.qty) || 0;
        var r = patch.rate !== undefined ? Number(patch.rate) || 0 : Number(x.rate) || 0;
        var ex = patch.extra !== undefined ? Number(patch.extra) || 0 : Number(x.extra) || 0;
        var direct = patch.amount !== undefined ? Number(patch.amount) || 0 : 0;
        /* chhat fitting: edit ke waqt gate pass wali fotwari yaad rakho - baad mein gate pass ka izafa isi se jure */
        var baseP = {};
        if (x.kind === "fitting" && x.src === "sale" && (x.baseFt === undefined || x.baseFt === null)) {
          var bs = null; sales.forEach(function (s0) { if (s0.id === x.srcId) bs = s0; });
          var bgl = bs ? rbGpsFor(gatePasses, bs.id) : [];
          if (bs && bgl.length) { var blf = rbLabourFit(bs, bgl, returnLog, siteWaste, extraGarderRate()); baseP = { baseFt: blf.ft, baseExtra: blf.extraAmt }; }
        }
        return Object.assign({}, x, baseP, {
          kind: patch.kind || x.kind, qty: q, rate: r, extra: ex,
          amount: labourEntryAmount(q, r, ex, direct),
          labourerId: patch.labourerId || x.labourerId,
          date: patch.date || x.date, note: patch.note !== undefined ? patch.note : x.note,
          edited: true, verified: true, verifiedBy: role
        });
      });
    });
    showToast(t("billUpdated"));
    logActivity("labour_edited", id);
  }

  function verifyLabourWork(id, on) {
    if (role !== "admin") return;
    setLabourWork(function (a) {
      return a.map(function (x) { return x.id === id ? Object.assign({}, x, { verified: !!on, verifiedBy: on ? role : null, verifiedAt: on ? new Date().toISOString() : null }) : x; });
    });
    logActivity("labour_verified", id);
  }

  function verifyAllLabour(labourerId) {
    if (role !== "admin") return;
    setLabourWork(function (a) {
      return a.map(function (x) { return (!labourerId || x.labourerId === labourerId) ? Object.assign({}, x, { verified: true, verifiedBy: role }) : x; });
    });
    showToast(t("labourVerified"));
    logActivity("labour_verified_all", labourerId || "all");
  }

  function laterLabour() {
    setLabourSnooze(function (n) { return n + 1; });
    setLabourPromptOpen(false);
    showToast(t("labourReminderToast"));
    if (labourNextTab) { setTab(labourNextTab); setLabourNextTab(null); }
  }

  function variantsFor(category) { return category === "garden" ? gardenVariants : slabVariants; }

  function upsertGatePass(sale, items, type, listOverride) {
    var list = listOverride || gatePasses;
    var existing = null;
    list.forEach(function (g) { if (g.saleId === sale.id && !(Number(g.trip) > 1)) existing = g; });
    var entry = existing
      ? Object.assign({}, existing, { items: items, customerName: sale.customerName, date: sale.date, serial: sale.serial, type: type || existing.type, mobile: sale.mobile, verified: false, verifiedBy: null, verifiedAt: null })
      : { id: rbUid(), saleId: sale.id, serial: sale.serial, customerName: sale.customerName, date: sale.date, items: items, type: type, mobile: sale.mobile, createdBy: role, createdByName: rbSessionName(), createdAt: new Date().toISOString() };
    var next = existing
      ? list.map(function (g) { return g.id === existing.id ? entry : g; })
      : [entry].concat(list);
    setGatePasses(next);
    if (existing) {
      setSales(function (prev) {
        return prev.map(function (x) {
          return x.id === sale.id ? Object.assign({}, x, { verified: false, verifiedBy: null, verifiedAt: null }) : x;
        });
      });
    }
    return next;
  }

  /* Admin verify: har bill par - chahe User ne banaya ho ya Admin ne */
  function verifyBill(sale) {
    if (role !== "admin" || !sale) return;
    var fc0 = rbFotCheck(sale, rbGpsFor(gatePasses, sale.id), returnLog, siteWaste);
    if (fc0 && !fc0.ok) { showToast("Verify nahi - labour fot (" + fc0.labour + ") bill fot (" + fc0.bill + ") se ziada"); return; }
    var stamp = new Date().toISOString();
    setSales(function (prev) {
      return prev.map(function (x) {
        return x.id === sale.id ? Object.assign({}, x, { verified: true, verifiedBy: role, verifiedAt: stamp }) : x;
      });
    });
    setGatePasses(function (prev) {
      return prev.map(function (g) {
        return g.saleId === sale.id ? Object.assign({}, g, { verified: true, verifiedBy: role, verifiedAt: stamp }) : g;
      });
    });
    showToast(t("gpVerifiedTag"));
    logActivity("bill_verified", sale.customerName + " — #" + sale.serial);
  }

  /* aik bill ka agla gate pass (dusri trolley / agle din ka chakkar) */
  function addExtraGatePass(sale, items) {
    if (rbSuperNoTx()) return;
    var mine = rbGpsFor(gatePasses, sale.id);
    var trip = mine.reduce(function (m, g) { return Math.max(m, Number(g.trip) || 1); }, 0) + 1;
    var entry = { id: rbUid(), saleId: sale.id, serial: sale.serial, trip: trip, customerName: sale.customerName, date: rbToday(), items: items, type: mine[0] ? mine[0].type : (sale.type || "customized"), mobile: sale.mobile, createdBy: role, createdByName: rbSessionName(), createdAt: new Date().toISOString() };
    setGatePasses(function (l) { return [entry].concat(l); });
    setSales(function (prev) { return prev.map(function (x) { return x.id === sale.id ? Object.assign({}, x, { verified: false, verifiedBy: null, verifiedAt: null }) : x; }); });
    setGpExtraFor(null);
    setViewingGatePass({ sale: sale, items: items, entry: entry });
    showToast(t("makeGatePass"));
    logActivity("gatepass_created", sale.customerName + " — #" + sale.serial + "-" + trip);
  }

  function createGatePassFromBuilder(sale, items) {
    upsertGatePass(sale, items, "customized");
    setGatePassBuilderFor(null);
    setViewingGatePass({ sale: sale, items: items });
    showToast(t("makeGatePass"));
    logActivity("gatepass_created", sale.customerName + " — #" + sale.serial);
  }

  function saveGatePassEdit(entry, items) {
    var next = gatePasses.map(function (g) { return g.id === entry.id ? Object.assign({}, g, { items: items }) : g; });
    setGatePasses(next);
    setGatePassEditTarget(null);
    setViewingGatePass({ sale: { customerName: entry.customerName, date: entry.date, serial: entry.serial, type: entry.type, mobile: entry.mobile }, items: items, entry: Object.assign({}, entry, { items: items }) });
    showToast(t("billUpdated"));
    logActivity("gatepass_created", entry.customerName + " — #" + entry.serial + " (" + t("edit") + ")");
  }

  function remainingForExcludingEntry(entry) {
    return function (category, variant) {
      var base = remainingFor(category, variant);
      var already = (entry.items || []).filter(function (it) { return it.category === category && it.variant === variant; })
        .reduce(function (s, it) { return s + Number(it.qty || 0); }, 0);
      return base + already;
    };
  }

  function handleRoleChange(r) {
    if (deviceLocked && r === "admin") return;
    var sec0 = rbGet("security", {});
    if (r === "accountant" && role !== "accountant") {
      var unlockedUser = rbSS.getItem(RB_SESSION_ROLE_KEY) === "accountant";
      if (sec0.userPin && !unlockedUser) { setPinModalOpen(true); return; }
    }
    if (r === "admin" && role !== "admin") {
      var unlockedAdmin = rbSS.getItem(RB_SESSION_ROLE_KEY) === "admin";
      if (sec0.adminPin && !unlockedAdmin) { setAdminPinModalOpen(true); return; }
    }
    rbSS.removeItem("rb2-session-name"); rbSS.setItem(RB_SESSION_ROLE_KEY, r);
    setRole(r);
    if (r === "accountant" && (tab === "wastage" || (tab === "supplier" && !hasPerm("accountant", permissions, "supplier")) || (tab === "labour" && !hasPerm("accountant", permissions, "labour")) || (tab === "book" && !hasPerm("accountant", permissions, "reports")))) setTab("sale");
  }

  /* List se stock: save se pehle labour ke paise ka andaza (wohi qaida jo autoLabourFor mein hai) */
  function labourPreviewFor(rows, date) {
    var d = date || rbToday(), byKind = {}, missing = {}, total = 0;
    var qByKind = {};
    (rows || []).forEach(function (r) { labourKindsForCategory(r.category).forEach(function (k) { qByKind[k] = (qByKind[k] || 0) + (Number(r.qty) || 0); }); });
    Object.keys(qByKind).forEach(function (k) {
      var cfg = labourCfg(k), q = qByKind[k];
      if (!cfg.labourerId || !(cfg.rate > 0) || !(q > 0)) { missing[k] = 1; return; }
      var amt;
      if (k === "garder") {
        var has = labourWork.some(function (x) { return x.kind === "garder" && x.dayBharai && x.date === d && x.labourerId === cfg.labourerId; });
        amt = has ? 0 : labourEntryAmount(1, cfg.rate, 0, 0);
        byKind[k] = { amount: amt, qty: q, already: has };
      } else { amt = labourEntryAmount(q, cfg.rate, 0, 0); byKind[k] = { amount: amt, qty: q, rate: cfg.rate }; }
      total += amt;
    });
    return { byKind: byKind, missing: Object.keys(missing), total: total };
  }

  /* Super Admin: app shuru karte waqt pehle se para maal (opening stock) - na labour, na cement, na "bana" mein */
  function addOpeningStock(rows, date) {
    if (role !== "admin" || !rbIsSuper()) return;
    var d = date || rbToday();
    var list = (rows || []).filter(function (r) { return Number(r.qty) > 0; }).map(function (r) {
      return { id: rbUid(), category: r.category, variant: r.variant, qty: Number(r.qty) || 0, date: d, cementBags: 0, cementPending: false,
        isOpening: true, labourMissing: [], by: role, byName: rbSessionName(), verified: true, verifiedBy: role, createdAt: new Date().toISOString() };
    });
    if (!list.length) return;
    setStockLog(function (a) { return list.concat(a); });
    var n = list.reduce(function (x, e) { return x + e.qty; }, 0);
    showToast("Purana stock darj: " + n + " pieces");
    logActivity("stock_added", "Opening stock " + n + " pcs (" + list.length + " size)");
  }

  function addStockEntry(category, variant, qty, date, purchase, cementBags) {
    /* Cement ab yahan nahi - poora stock add hone ke baad ek saath poochi jati hai.
       Agar kisi factory (supplier) se kharida ho to us ke ledger mein bhi jama ho jata hai. */
    var q = Number(qty) || 0;
    var pur = (purchase && purchase.supplierId) ? purchase : null;
    var purId = null;
    if (pur) {
      var amt = Math.max(0, Number(pur.amount) || 0);
      purId = rbUid();
      var pEntry = { id: purId, supplierId: pur.supplierId, material: category, materialName: variantLabel(t, category, variant),
        unit: t("pieces"), qty: q, bags: 0, rate: q > 0 ? amt / q : 0, amount: amt, date: date || rbToday(),
        fromStock: true, store: (pur.store || RB_STORE), by: role, byName: rbSessionName(), createdAt: new Date().toISOString() };
      setPurchases(function (a) { return [pEntry].concat(a); });
    }
    var stId = rbUid();
    /* apni factory ka banaya hua maal = mazdoori banti hai (khareede hue maal par nahi) */
    var lres = pur ? { made: [], missing: [] }
      : autoLabourFor(labourKindsForCategory(category), q, date, "stock", stId, variantLabel(t, category, variant));
    var cbGiven = !pur && cementBags != null && cementBags !== "";
    var entry = { id: stId, category: category, variant: variant, qty: q, date: date || rbToday(), cementBags: cbGiven ? Math.max(0, Number(cementBags) || 0) : 0, cementPending: !pur && !cbGiven,
      supplierId: pur ? pur.supplierId : null, purchaseId: purId, labourMissing: lres.missing,
      by: role, byName: rbSessionName(), createdAt: new Date().toISOString(), verified: role === "admin", verifiedBy: role === "admin" ? role : null };
    if (pur && pur.store && pur.store !== RB_STORE) {
      var oKey = rbKeyFor(pur.store, "stock-log"), oList = [];
      try { oList = JSON.parse(localStorage.getItem(oKey) || "[]") || []; } catch (e) { oList = []; }
      localStorage.setItem(oKey, JSON.stringify([entry].concat(oList)));
      showToast((pur.store === "rangpur" ? "Rangpur" : "Himmat") + " store ke stock mein add ho gaya");
      logActivity("stock_added", variantLabel(t, category, variant) + " +" + entry.qty + " (" + pur.store + ")");
      return;
    }
    setStockLog(function (a) { return [entry].concat(a); });
    showToast(lres.made.length ? t("stockUpdated") + " \u00b7 " + t("labourAutoToast") : t("stockUpdated"));
    logActivity("stock_added", variantLabel(t, category, variant) + " +" + entry.qty + (pur ? " (" + t("stockBought") + ")" : ""));
  }

  /* ---- cement baqi (stock add hone ke baad) ---- */
  var pendingCement = stockLog.filter(function (e) { return e.cementPending; });
  var cementGuardOn = pendingCement.length > 0 && (role === "admin" || can("stockAdd"));
  var cementBlocking = cementGuardOn && cementSnooze >= 2;

  function allocateBags(list, total) {
    var out = {}, totalQty = list.reduce(function (n, e) { return n + (Number(e.qty) || 0); }, 0);
    var used = 0, rema = [];
    list.forEach(function (e, i) {
      var exact = totalQty > 0 ? total * (Number(e.qty) || 0) / totalQty : (i === 0 ? total : 0);
      var base = Math.floor(exact);
      out[e.id] = base; used += base; rema.push({ id: e.id, r: exact - base });
    });
    rema.sort(function (x, y) { return y.r - x.r; });
    var left = total - used;
    for (var i = 0; i < left && i < rema.length; i++) out[rema[i].id] += 1;
    return out;
  }

  function saveCementForPending(vals) {
    var gList = pendingCement.filter(function (e) { return e.category === "garden"; });
    var sList = pendingCement.filter(function (e) { return e.category === "slab"; });
    var alloc = Object.assign({}, allocateBags(gList, Math.max(0, Number(vals.garden) || 0)), allocateBags(sList, Math.max(0, Number(vals.slab) || 0)));
    setStockLog(function (a) {
      return a.map(function (e) {
        return Object.prototype.hasOwnProperty.call(alloc, e.id)
          ? Object.assign({}, e, { cementBags: (Number(e.cementBags) || 0) + alloc[e.id], cementPending: false })
          : e;
      });
    });
    setCementPromptOpen(false); setCementSnooze(0);
    showToast(t("cementSaved"));
    logActivity("cement_logged", "Garder " + (Number(vals.garden) || 0) + " + Slab " + (Number(vals.slab) || 0) + " bag");
    if (cementNextTab) { setTab(cementNextTab); setCementNextTab(null); }
  }

  function laterCement() {
    setCementSnooze(function (n) { return n + 1; });
    setCementPromptOpen(false);
    showToast(t("cementReminderToast"));
    if (cementNextTab) { setTab(cementNextTab); setCementNextTab(null); }
  }

  function goTab(next) {
    if (cementGuardOn && next !== "stock") { setCementNextTab(next); setCementPromptOpen(true); return; }
    if (labourGuardOn && next !== "labour") { setLabourNextTab(next); setLabourPromptOpen(true); return; }
    setTab(next);
  }
function editStockEntry(id, qty, date) {
    if (role === "admin" && rbIsSuper()) { superEditStock(id, qty, date); return; }
    var target = null;
    stockLog.forEach(function (e) { if (e.id === id) target = e; });
    if (target && target.purchaseId) {
      var nq = Number(qty) || 0;
      setPurchases(function (arr) { return arr.map(function (x) { return x.id === target.purchaseId ? Object.assign({}, x, { qty: nq, amount: (Number(x.rate) || 0) * nq, date: date || x.date }) : x; }); });
    }
    setStockLog(function (a) { return a.map(function (e) { return e.id === id ? Object.assign({}, e, { qty: Number(qty) || 0, date: date || e.date, verified: role === "admin", verifiedBy: role === "admin" ? role : null }) : e; }); });
    showToast(t("stockUpdated"));
    logActivity("stock_edited", id);
  }

  /* Admin verify: User ne jo stock add kiya, Admin us ki tasdeeq kare (bill jaisa nizam) */
  function verifyStockEntry(id) {
    if (role !== "admin") return;
    setStockLog(function (a) { return a.map(function (e) { return e.id === id ? Object.assign({}, e, { verified: true, verifiedBy: role, verifiedAt: new Date().toISOString() }) : e; }); });
    showToast(t("gpVerifiedTag"));
    logActivity("stock_verified", id);
  }

  function deleteStockEntry(id) {
    if (role === "admin" && rbIsSuper()) { superDeleteStock(id); return; }
    var gone = null;
    stockLog.forEach(function (e) { if (e.id === id) gone = e; });
    if (gone && gone.purchaseId) setPurchases(function (arr) { return arr.filter(function (x) { return x.id !== gone.purchaseId; }); });
    setStockLog(function (a) { return a.filter(function (e) { return e.id !== id; }); });
    showToast(t("stockUpdated"));
    logActivity("stock_deleted", id);
  }

  
  function addWastageEntry(category, variant, qty, date, reason) {
    var entry = { id: rbUid(), category: category, variant: variant, qty: Number(qty) || 0, date: date || rbToday(), reason: String(reason || "").trim() };
    setWastageLog(function (a) { return [entry].concat(a); });
    showToast(t("stockUpdated"));
    logActivity("wastage_logged", variantLabel(t, category, variant) + " -" + entry.qty);
  }

  function addConversionEntry(category, fromVariant, toVariant, qty, date) {
    var entry = { id: rbUid(), category: category, fromVariant: fromVariant, toVariant: toVariant, qty: Number(qty) || 0, date: date || rbToday() };
    setConversionLog(function (a) { return [entry].concat(a); });
    showToast(t("stockUpdated"));
    logActivity("stock_converted", variantLabel(t, category, fromVariant) + " → " + toVariant + " (" + entry.qty + ")");
  }

  function setVariantLabel(category, v, label) {
    setVariantLabels(function (all) {
      var next = Object.assign({}, all || {});
      var catLabels = Object.assign({}, next[category] || {});
      var lbl = String(label || "").trim();
      if (lbl) catLabels[v] = lbl; else delete catLabels[v];
      next[category] = catLabels;
      return next;
    });
  }

  function unhideVariant(category, v) {
    setHiddenVariants(function (h) {
      var next = Object.assign({}, h || {});
      next[category] = (next[category] || []).filter(function (x) { return String(x) !== String(v); });
      return next;
    });
  }

  function addCustomVariant(category, value, label) {
    var v = Number(value);
    if (!v || v <= 0) { showToast(t("invalidSize")); return; }
    var base = category === "garden" ? GARDEN_LENGTHS : SLAB_SIZES;
    var existing = customVariants[category] || [];
    var hidden = (hiddenVariants[category] || []).map(function (x) { return String(x); });
    var isHidden = hidden.indexOf(String(v)) >= 0;
    if (!isHidden && (base.indexOf(v) >= 0 || existing.indexOf(v) >= 0)) { showToast(t("duplicateSize")); return; }
    if (isHidden) unhideVariant(category, v);
    if (base.indexOf(v) < 0 && existing.indexOf(v) < 0) {
      var next = Object.assign({}, customVariants);
      next[category] = existing.concat([v]);
      setCustomVariants(next);
    }
    var lbl = String(label || "").trim();
    if (lbl) setVariantLabel(category, v, lbl);
    logActivity("size_added", t(category) + " " + v + (category === "garden" ? " ft" : "") + (lbl ? " " + lbl : ""));
    showToast(t("sizeAdded"));
  }

  /* ---- size ki tarmeem / hataana (sirf admin) ---- */
  function variantInUse(category, v) {
    var same = function (x) { return String(x) === String(v); };
    if (stockLog.some(function (e) { return e.category === category && same(e.variant); })) return true;
    if (wastageLog.some(function (e) { return e.category === category && same(e.variant); })) return true;
    if (conversionLog.some(function (e) { return e.category === category && (same(e.fromVariant) || same(e.toVariant)); })) return true;
    if (returnLog.some(function (e) { return e.category === category && same(e.variant); })) return true;
    if (sales.some(function (x) { return (x.items || []).some(function (it) { return it.category === category && same(it.variant); }); })) return true;
    if (gatePasses.some(function (g) { return (g.items || []).some(function (it) { return it.category === category && same(it.variant); }); })) return true;
    return false;
  }

  function migrateVariant(category, oldV, newV) {
    var same = function (x) { return String(x) === String(oldV); };
    setStockLog(function (a) { return a.map(function (e) { return (e.category === category && same(e.variant)) ? Object.assign({}, e, { variant: newV }) : e; }); });
    setWastageLog(function (a) { return a.map(function (e) { return (e.category === category && same(e.variant)) ? Object.assign({}, e, { variant: newV }) : e; }); });
    setReturnLog(function (a) { return a.map(function (e) { return (e.category === category && same(e.variant)) ? Object.assign({}, e, { variant: newV }) : e; }); });
    setConversionLog(function (a) {
      return a.map(function (e) {
        if (e.category !== category) return e;
        var n = e;
        if (same(e.fromVariant)) n = Object.assign({}, n, { fromVariant: newV });
        if (same(e.toVariant)) n = Object.assign({}, n, { toVariant: newV });
        return n;
      });
    });
    setSales(function (a) {
      return a.map(function (x) {
        if (!(x.items || []).some(function (it) { return it.category === category && same(it.variant); })) return x;
        return Object.assign({}, x, { items: x.items.map(function (it) { return (it.category === category && same(it.variant)) ? Object.assign({}, it, { variant: newV }) : it; }) });
      });
    });
    setGatePasses(function (a) {
      return a.map(function (g) {
        if (!(g.items || []).some(function (it) { return it.category === category && same(it.variant); })) return g;
        return Object.assign({}, g, { items: g.items.map(function (it) { return (it.category === category && same(it.variant)) ? Object.assign({}, it, { variant: newV }) : it; }) });
      });
    });
  }

  function editVariant(category, oldV, newValue, label) {
    if (role !== "admin") return;
    var nv = Number(newValue);
    if (!nv || nv <= 0) { showToast(t("invalidSize")); return; }
    var changed = String(nv) !== String(oldV);
    if (changed) {
      var current = variantsFor(category).map(function (x) { return String(x); });
      if (current.indexOf(String(nv)) >= 0) { showToast(t("duplicateSize")); return; }
      var base = category === "garden" ? GARDEN_LENGTHS : SLAB_SIZES;
      migrateVariant(category, oldV, nv);
      /* purana size list se nikaal dein */
      if (base.indexOf(Number(oldV)) >= 0) {
        setHiddenVariants(function (h) {
          var next = Object.assign({}, h || {});
          var list = (next[category] || []).slice();
          if (list.map(String).indexOf(String(oldV)) < 0) list.push(Number(oldV));
          next[category] = list;
          return next;
        });
      }
      setCustomVariants(function (c) {
        var next = Object.assign({}, c || {});
        var list = (next[category] || []).filter(function (x) { return String(x) !== String(oldV); });
        if (base.indexOf(nv) < 0 && list.map(String).indexOf(String(nv)) < 0) list.push(nv);
        next[category] = list;
        return next;
      });
      if (base.indexOf(nv) >= 0) unhideVariant(category, nv);
      setVariantLabel(category, oldV, "");
    }
    setVariantLabel(category, nv, label);
    logActivity("size_edited", t(category) + " " + oldV + " \u2192 " + nv);
    showToast(changed ? t("sizeUpdated") + " \u00b7 " + t("sizeMoved") : t("sizeUpdated"));
  }

  function deleteVariant(category, v) {
    if (role !== "admin") return;
    if (variantInUse(category, v)) { showToast(t("sizeInUse")); return; }
    var base = category === "garden" ? GARDEN_LENGTHS : SLAB_SIZES;
    setCustomVariants(function (c) {
      var next = Object.assign({}, c || {});
      next[category] = (next[category] || []).filter(function (x) { return String(x) !== String(v); });
      return next;
    });
    if (base.indexOf(Number(v)) >= 0) {
      setHiddenVariants(function (h) {
        var next = Object.assign({}, h || {});
        var list = (next[category] || []).slice();
        if (list.map(String).indexOf(String(v)) < 0) list.push(Number(v));
        next[category] = list;
        return next;
      });
    }
    setVariantLabel(category, v, "");
    logActivity("size_deleted", t(category) + " " + v);
    showToast(t("sizeDeleted"));
  }

  /* banday ka hisab saaf: purani entries band, naya khata sifar se */
  function settleLabour(labourerId, date) {
    if (role !== "admin") return;
    var tot = labourTotals(labourerId);
    if (!(tot.work > 0 || tot.paid > 0 || tot.opening !== 0)) { showToast(t("settleNothing")); return; }
    var d = date || rbToday();
    var mark = function (x) { return (x.labourerId === labourerId && !x.settledAt) ? Object.assign({}, x, { settledAt: d }) : x; };
    setLabourWork(function (a) { return a.map(mark); });
    setLabourPayments(function (a) { return a.map(mark); });
    setLabourers(function (a) {
      return a.map(function (x) {
        return x.id === labourerId
          ? Object.assign({}, x, { opening: 0, openingDir: "due", openingDate: d, lastSettled: { date: d, amount: tot.dues } })
          : x;
      });
    });
    showToast(t("settleDone"));
    logActivity("labour_settled", (function () { var nm = ""; labourers.forEach(function (y) { if (y.id === labourerId) nm = y.name; }); return nm + " \u2014 Rs " + rbMoney(tot.dues); })());
  }

  function saveCatNames(gName, sName) {
    if (role !== "admin") return;
    setCatNames({ garden: String(gName || "").trim(), slab: String(sName || "").trim() });
    logActivity("cat_renamed", String(gName || "") + " / " + String(sName || ""));
    showToast(t("namesSaved"));
  }

  function startEditSale(sale) {
    setEditingSale(sale); setFillSerial(null);
    setViewingBill(null);
    setTab("sale");
  }

  function saveSale(sale) {
    /* Super Admin naya bill nahi banata - sirf khali S/No (dabi) bhar sakta hai */
    if (!sale.editId && !(rbIsSuper() && fillSerial && Number(sale.serial) === Number(fillSerial)) && rbSuperNoTx()) return;
    var wantSerial = Number(sale.serial) || 0;
    if (wantSerial > 0) {
      var clash = sales.some(function (x) { return x.id !== sale.editId && Number(x.serial) === wantSerial; });
      if (clash) { showToast(t("dupBillNo")); return; }
    }
    if (sale.editId) {
      var updated = null;
      var orig0 = sales.filter(function (s) { return s.id === sale.editId; })[0];
      var userOnceEdit = role === "accountant" && !hasPerm(role, permissions, "editSale");
      if (userOnceEdit && !rbUserEditOk(orig0, role, permissions)) { showToast("User bill sirf ek dafa aur usi din edit kar sakta hai"); setEditingSale(null); return; }
      var nextSales = sales.map(function (s) {
        if (s.id !== sale.editId) return s;
        updated = Object.assign({}, s, userOnceEdit ? { userEdited: true, userEditedBy: rbSessionName() || "User", userEditedAt: new Date().toISOString() } : {}, {
          customerName: sale.customerName, date: sale.date, items: sale.items, mobile: sale.mobile,
          roofLabourRate: sale.roofLabourRate, labourTotal: sale.labourTotal,
          itemsTotal: sale.itemsTotal, totalBill: sale.totalBill, discount: sale.discount,
          verified: false, verifiedBy: null, verifiedAt: null,
          advance: sale.advance, dues: sale.dues, paidInFull: sale.paidInFull,
          serial: wantSerial > 0 ? wantSerial : s.serial
        });
        updated.editedAt = new Date().toISOString(); updated.editedBy = rbSessionName() || "";
        var tb = Number(updated.totalBill) || 0;
        /* Version 357: wasooli ka hisab - edit form khulne ke baad jitna advance badla (farq), utna hi.
           (form khulne ke baad kisi aur phone par wasooli hui ho to wo gum na ho). paid in full = poora bill */
        var curAdv = Number(s.advance) || 0;
        var target = sale.origAdvance != null ? curAdv + ((Number(sale.advance) || 0) - (Number(sale.origAdvance) || 0)) : (Number(sale.advance) || 0);
        if (sale.paidInFull) target = tb;
        target = Math.max(0, Math.min(tb, Math.round(target * 100) / 100));
        var netCash = rbNetCash(s, returnLog);
        if (target - netCash >= 1) {
          /* Version 353: edit mein advance barhaya (jaise #494 mein 10,000) - jis ne edit kiya us ki wasooli, aaj ki date */
          var supEd = rbIsSuper();
          updated.payments = (s.payments || []).concat([{ id: rbUid(), amount: Math.round((target - netCash) * 100) / 100, date: rbToday(),
            by: supEd ? (s.createdBy || "accountant") : role, byName: supEd ? (s.createdByName || "") : rbSessionName(), note: "Bill edit mein advance" }]);
        } else if (netCash - target >= 1) {
          /* Version 357: edit mein bill / wasooli kam hui (jaise #500) - pehle bill badal jata magar Day Book mein purani raqam rehti thi.
             ab naqad wasooli utni kam - Day Book / ledger mein fauran. advance receipt wali raqam is tarah kam nahi hoti */
          var cut = rbCutPays(s.payments, netCash - target, rbSessionName() || "");
          updated.payments = cut.list;
          target = Math.max(target, Math.min(tb, netCash - cut.done));
        }
        updated.advance = target; updated.dues = Math.max(0, tb - target); updated.paidInFull = updated.dues <= 0;
        return updated;
      });
      setSales(nextSales);
      setEditingSale(null);
      showToast(t("billUpdated"));
      if (updated && Number(updated.serial) >= nextSerial) setNextSerial(Number(updated.serial) + 1);
      if (updated) {
        /* cash bill edit hone par uska gate pass bhi update ho jaye */
        if (updated.type === "cash") {
          upsertGatePass(updated, updated.items.map(function (it) {
            return { id: it.id, category: it.category, variant: it.variant, qty: it.qty, desc: it.desc };
          }), "cash");
        } else {
          var uu = updated;
          /* pemaish bill edit: extra garder / slab ka gate pass bill ke mutabiq */
          var gList = rbGpsFor(gatePasses, uu.id);
          var gp1 = gList.length ? gList[0] : null;
          var xNew = rbBillExtraGpItems(uu, t);
          var uuRooms = (uu.items || []).some(function (it) { return it.category === "custom"; });
          if (!gList.length) {
            if (xNew.length) upsertGatePass(uu, xNew, "customized");
          } else if (!uuRooms) {
            /* room / kitchen nahi (sirf slab / garder ka bill): akela gate pass ho to bill ke mutabiq badal do */
            if (gList.length === 1 && (gp1.items || []).length) {
              if (xNew.length) upsertGatePass(uu, xNew, "customized");
              else setGatePasses(function (prev) { return prev.filter(function (g) { return g.id !== gp1.id; }); });
            }
          } else {
            /* chhat wala maal wesa hi rahe. bill mein extra barha to farq naye gate pass mein aaj ki tareekh ke sath (neeche alag);
               usi din pehle gate pass mein. extra kam hua to akhri gate pass se kam. extra slab labour mein nahi judti. */
            var isXit = function (it) { return !!it.extra || /^extra/i.test(String(it.desc || "")); };
            var want = {}, have = {}, proto = {};
            xNew.forEach(function (it) { var k = it.category + "|" + it.variant; want[k] = (want[k] || 0) + it.qty; if (!proto[k]) proto[k] = it; });
            gList.forEach(function (g) { (g.items || []).forEach(function (it) { if (!isXit(it)) return; var k = it.category + "|" + it.variant; have[k] = (have[k] || 0) + (Number(it.qty) || 0); }); });
            var addX = [], cutX = {}, anyCut = false;
            Object.keys(want).forEach(function (k) { var d = want[k] - (have[k] || 0); if (d > 0) addX.push(Object.assign({}, proto[k], { id: rbUid(), qty: d, extra: true, desc: "Extra " + String(proto[k].desc || "").replace(/^extra\s+/i, "") })); });
            Object.keys(have).forEach(function (k) { var d = have[k] - (want[k] || 0); if (d > 0) { cutX[k] = d; anyCut = true; } });
            if (addX.length || anyCut) {
              var today = rbToday();
              var lastG = gList[gList.length - 1];
              var maxTrip = gList.reduce(function (m, g) { return Math.max(m, Number(g.trip) || 1); }, 0);
              /* aaj ka gate pass pehle se ho (pehla, ya edit wala) to usi mein; warna naya chakkar aaj ki date ka */
              var target = null;
              gList.forEach(function (g) { var gd = (g === gp1) ? uu.date : g.date; if (gd === today && (g === gp1 || g.fromEdit)) target = g; });
              var newG = null;
              if (addX.length && !target) {
                newG = { id: rbUid(), saleId: uu.id, serial: uu.serial, trip: maxTrip + 1, customerName: uu.customerName, date: today, items: addX, type: gp1.type || "customized", mobile: uu.mobile, fromEdit: true, createdBy: role, createdByName: rbSessionName(), createdAt: new Date().toISOString() };
              }
              var targetId = target ? target.id : null;
              var order = gList.map(function (g) { return g.id; }).reverse();
              setGatePasses(function (prev) {
                var byId = {}; prev.forEach(function (g) { byId[g.id] = g; });
                var cut = Object.assign({}, cutX);
                /* kami: akhri gate pass se shuru */
                order.forEach(function (id) {
                  var g = byId[id]; if (!g) return;
                  var ch = false;
                  var its = (g.items || []).map(function (it) {
                    if (!isXit(it)) return it; var k = it.category + "|" + it.variant; var c = cut[k] || 0; if (!c) return it;
                    var q = Number(it.qty) || 0, take = Math.min(q, c); cut[k] = c - take; ch = true;
                    return Object.assign({}, it, { qty: q - take });
                  }).filter(function (it) { return !(isXit(it) && !(Number(it.qty) > 0)); });
                  if (ch) byId[id] = Object.assign({}, g, { items: its });
                });
                if (targetId && byId[targetId]) {
                  var tg = byId[targetId], its2 = (tg.items || []).slice();
                  addX.forEach(function (a) {
                    var hit = -1; its2.forEach(function (it, i) { if (hit < 0 && isXit(it) && it.category === a.category && it.variant === a.variant) hit = i; });
                    if (hit >= 0) its2[hit] = Object.assign({}, its2[hit], { qty: (Number(its2[hit].qty) || 0) + a.qty }); else its2.unshift(a);
                  });
                  byId[targetId] = Object.assign({}, tg, { items: its2 });
                }
                var out = [];
                if (newG) out.push(newG);
                prev.forEach(function (g) {
                  var g2 = byId[g.id];
                  if (g2.saleId === uu.id) {
                    if (!(g2.items || []).length) return;
                    g2 = Object.assign({}, g2, { verified: false, verifiedBy: null, verifiedAt: null });
                  }
                  out.push(g2);
                });
                return out;
              });
            }
          }
          setGatePasses(function (prev) {
            return prev.map(function (g2) {
              return g2.saleId === uu.id ? Object.assign({}, g2, { serial: uu.serial, customerName: uu.customerName, date: (Number(g2.trip) > 1 ? g2.date : uu.date), mobile: uu.mobile }) : g2;
            });
          });
        }
        setViewingBill(updated);
        logActivity("sale_edited", updated.customerName + " — #" + updated.serial);
        if (userOnceEdit && orig0) {
          /* Admin ko alert: pehle ye bill aur gate pass tha, ab ye ho gaya */
          var alertNew = { id: rbUid(), saleId: updated.id, serial: updated.serial, customerName: updated.customerName, by: role, byName: rbSessionName() || "User", at: new Date().toISOString(),
            before: rbSaleSnap(orig0), beforeGps: rbGpSnap(gatePasses, orig0.id), after: rbSaleSnap(updated), afterGps: null, seen: false };
          setEditAlerts(function (prev) { return [alertNew].concat(prev || []).slice(0, 300); });
        }
      }
      return;
    }
    var serial = wantSerial > 0 ? wantSerial : nextSerial;
    setFillSerial(null);
    /* Version 354: jis ne paise liye (bill banane wala) us ki Day Book mein, aaj ki date par - jab paise haath mein aaye */
    var payments = sale.advance > 0 ? [{ id: rbUid(), amount: sale.advance, date: rbToday(), by: role, byName: rbSessionName() }] : [];
    var full = Object.assign({}, sale, { id: rbUid(), serial: serial, payments: payments, createdBy: role, createdByName: rbSessionName(), createdAt: new Date().toISOString() });
    /* is customer ka advance ho to khud bill mein lag jaye */
    if (!full.isOpening && typeof rbCustKey === "function") {
      var advKey = rbCustKey(full.customerName);
      var openAdv = advances.filter(function (x) { return rbCustKey(x.name) === advKey && advLeft(x) > 0; }).slice().sort(function (m, n) { return String(m.date || "").localeCompare(String(n.date || "")); });
      var dueLeft = Math.max(0, (Number(full.totalBill) || 0) - (Number(full.advance) || 0));
      var useMap = {}, usedTot = 0;
      openAdv.forEach(function (x) {
        if (dueLeft <= 0) return;
        var u = Math.min(advLeft(x), dueLeft); if (u <= 0) return;
        dueLeft -= u; usedTot += u; useMap[x.id] = u;
        full.payments = (full.payments || []).concat([{ id: rbUid(), amount: u, date: full.date, by: role, byName: rbSessionName(), fromAdvance: x.id, note: "Advance receipt #" + x.no }]);
      });
      if (usedTot > 0) {
        full.advance = (Number(full.advance) || 0) + usedTot;
        full.dues = Math.max(0, (Number(full.totalBill) || 0) - full.advance);
        if (full.dues <= 0) full.paidInFull = true;
        full.advanceUsed = usedTot;
        setAdvances(function (a) {
          return a.map(function (x) {
            if (!useMap[x.id]) return x;
            var nx = Object.assign({}, x, { used: (Number(x.used) || 0) + useMap[x.id], uses: (x.uses || []).concat([{ amount: useMap[x.id], serial: serial, saleId: full.id, date: full.date }]) });
            if (advLeft(nx) <= 0) nx.status = "used";
            return nx;
          });
        });
        showToast("Advance Rs " + rbMoney(usedTot) + " bill #" + serial + " mein lag gaya");
      }
    }
    /* paimaishi bill ki chhat fitting mazdoori khud-ba-khud, bill ke kul sq ft par */
    /* paimaishi bill ki chhat fitting mazdoori ab gate pass ke baad - chhat ki slab fotwari + extra garder (neeche wala hisab khud karta hai) */
    setSales([full].concat(sales));
    setNextSerial(Math.max(nextSerial, serial + 1));
    showToast(t("saleSaved"));
    logActivity("sale_created", full.customerName + " — #" + full.serial);
    if (full.type === "customized") {
      /* extra garder / slab bill bante hi gate pass mein; room / kitchen ka gate pass baad mein "Make gate pass" se */
      var xItems = rbBillExtraGpItems(full, t);
      if (xItems.length) upsertGatePass(full, xItems, "customized");
      setViewingBill(full);
    } else {
      var gpItems = full.items.map(function (it) {
        return { id: it.id, category: it.category, variant: it.variant, qty: it.qty, desc: it.desc };
      });
      upsertGatePass(full, gpItems, "cash");
      setViewingBill(full);
    }
  }

  /* ---------------- customer ka purana baqi (opening balance) ----------------
     Ye ek "bill" ki tarah rakha jata hai (isOpening: true) taake Dues list,
     customer ka khata aur wasooli sab khud-ba-khud kaam karein.
     Sale summary aur nafa/nuqsan mein ye shumar nahi hota. */
  function addCustomerOpening(name, amount, dirn, date, mobile) {
    if (rbSuperNoTx()) return;
    var nm = String(name || "").trim();
    var amt = Math.max(0, Number(amount) || 0);
    if (!nm || amt <= 0) return null;
    var adv = dirn === "adv";
    var d = date || rbToday();
    var entry = {
      id: rbUid(), type: "opening", isOpening: true, openingDir: adv ? "adv" : "due",
      serial: 0, customerName: nm, mobile: String(mobile || "").trim(), date: d,
      items: [], itemsTotal: 0, roofLabourRate: 0, labourTotal: 0, discount: 0,
      totalBill: adv ? 0 : amt, advance: adv ? amt : 0, dues: adv ? -amt : amt,
      paidInFull: false, payments: [], createdBy: role, createdByName: rbSessionName(), createdAt: new Date().toISOString()
    };
    setSales(function (a) { return [entry].concat(a); });
    showToast(t("openingSaved"));
    logActivity("opening_added", nm + " — Rs " + rbMoney(amt));
    return entry;
  }

  function deleteCustomerOpening(id) {
    if (role !== "admin") return;
    var gone = null;
    sales.forEach(function (x) { if (x.id === id && x.isOpening) gone = x; });
    if (!gone) return;
    setSales(sales.filter(function (x) { return x.id !== id; }));
    showToast(t("openingDelete"));
    logActivity("opening_deleted", gone.customerName + " — Rs " + rbMoney(Math.abs(Number(gone.dues) || 0)));
  }

  /* Baqaya list se customer ka mobile number darj / badlein - sirf mobile, raqam ya koi aur cheez nahi badalti */
  function setSaleMobile(saleId, mobile) {
    var m = String(mobile || "").trim(), nm = "";
    sales.forEach(function (s) { if (s.id === saleId) nm = (s.customerName || "") + (s.serial ? " #" + s.serial : ""); });
    setSales(function (prev) { return prev.map(function (s) { return s.id !== saleId ? s : Object.assign({}, s, { mobile: m }); }); });
    showToast(m ? "Mobile number save ho gaya" : "Mobile number hata diya");
    logActivity("mobile_set", nm + " - " + (m || "number hataya"));
  }
  function collectPayment(saleId, amount, date, discount, note) {
    if (rbSuperNoTx()) return;
    var amt = Number(amount) || 0;
    var disc = Math.max(0, Number(discount) || 0);
    if (amt <= 0 && disc <= 0) return null;
    var updated = null;
    var nextSales = sales.map(function (s) {
      if (s.id !== saleId) return s;
      var newTotal = Math.max(0, Number(s.totalBill || 0) - disc);
      var newAdvance = Math.min(newTotal, (s.advance || 0) + amt);
      var newDues = Math.max(0, newTotal - newAdvance);
      /* 1 rupay se kam bacha (point) ho to wo bhi khatam - bill nil */
      if (newDues > 0 && newDues < 1) { disc += newDues; newTotal = Math.max(0, newTotal - newDues); newAdvance = Math.min(newTotal, newAdvance); newDues = 0; }
      /* Version 354: wasooli hamesha aaj ki date par, jis ne li us ki Day Book mein */
      var payments = (s.payments || []).concat([{ id: rbUid(), amount: amt, discount: disc, date: rbToday(), by: role, byName: rbSessionName(), note: String(note || "").trim() }]);
      updated = Object.assign({}, s, { totalBill: newTotal, discount: Number(s.discount || 0) + disc, advance: newAdvance, dues: newDues, payments: payments });
      return updated;
    });
    setSales(nextSales);
    showToast(t("recordPayment"));
    if (updated) logActivity("payment_collected", updated.customerName + " — Rs " + rbMoney(amt), { saleId: saleId, serial: updated.serial, amount: amt, payDate: rbToday() });
    return updated;
  }

  function clearAllData() {
    if (role !== "admin" || !rbIsSuper()) return;
    doClearAllData();
  }

  function doClearAllData() {
    setLabourers([]); setLabourWork([]); setLabourPayments([]);
    setStockLog([]); setSales([]); setNextSerial(1); setGatePasses([]);
    setWastageLog([]); setConversionLog([]); /* size (custom variants) nahi mitate */ setActivityLog([]);
    trackMute.current = true; setTrash([]); setMaterialOpening({}); setDayVerify({});
    setSuppliers([]); setPurchases([]); setSupplierPayments([]); setAdvances([]); setExpenses([]); setTransfers([]); setCashAdjust([]); setParties([]); setPartyLog([]); setReturnLog([]); setSiteWaste([]);
    showToast(t("clearData"));
  }

  var duesCount = sales.filter(function (s) { return (s.dues || 0) > 0; }).length;

  var body = null;
  if (tab === "sale" && role === "admin" && rbIsSuper() && !editingSale && !fillSerial) {
    body = <EmptyState icon={<Ico name="usercog" size={30} color={TC.concrete} />} text="Super Admin naya bill nahi bana sakta. Lain-dain ke liye Admin ya User se login karein." />;
  } else if (tab === "sale") {
    body = <NewSaleTab t={t} lang={lang} remainingFor={remainingFor} variantsFor={variantsFor} onSave={saveSale}
      editingSale={editingSale} nextSerial={nextSerial} role={role} onCancelEdit={function () { setEditingSale(null); }}
      presetSerial={fillSerial} onCancelPreset={function () { setFillSerial(null); }} />;
  } else if (tab === "bills") { body = <BillsTab t={t} role={role} onFillGap={function (n) { setEditingSale(null); setFillSerial(n); setTab("sale"); }} onVerifyBill={verifyBill} sales={sales} gatePasses={gatePasses} onOpen={setViewingBill} canGatePass={can("gatePass")} canSeeSummary={can("billsSummary")} onMakeGatePass={function (sale) { if (rbGpsFor(gatePasses, sale.id).length) setGpExtraFor(sale); else setGatePassBuilderFor(sale); }} onViewGatePass={function (sale, entry) { setViewingGatePass({ sale: sale, items: entry.items, entry: entry }); }} returnLog={returnLog} onMoreGatePass={(rbIsSuper() || !(role === "admin" || can("gatePass"))) ? null : function (sale) { setGpExtraFor(sale); }} siteWaste={siteWaste} onSiteWaste={null} onGpReturn={(rbIsSuper() || !(role === "admin" || can("gatePass"))) ? null : function (sale, entry) { setGpReturnFor({ sale: sale, entry: entry }); }} />; } else if (tab === "stock") {
    body = can("stock") ? stockTabEl("stock")
      : <EmptyState icon={<Ico name="pkg" size={30} color={TC.concrete} />} text={t("accountantNoStock")} />;
  } else if (tab === "wastage") {
    body = can("wastage") ? <WastageTab t={t} stockTotals={stockTotals} remainingFor={remainingFor} variantsFor={variantsFor}
          wastageLog={wastageLog} onLogWastage={addWastageEntry} onConvertStock={addConversionEntry} />
      : <EmptyState icon={<Ico name="trash" size={30} color={TC.concrete} />} text={t("accountantNoStock")} />;
  } else if (tab === "supplier") {
    body = can("supplier") ? <SupplierTab t={t} suppliers={suppliers} supplierTotals={supplierTotals} materials={materials}
      isAdmin={role === "admin"} onAddMaterial={addMaterial} onAddSupplier={addSupplier}
      onAddPurchase={addPurchase} onPaySupplier={addSupplierPayment} onRenameSupplier={renameSupplier} onSetSupplierOpening={setSupplierOpening} />
      : <EmptyState icon={<Ico name="usercog" size={30} color={TC.concrete} />} text={t("accountantNoStock")} />;
  } else if (tab === "labour") {
    body = can("labour") ? <LabourTab onBalFix={rbIsSuper() ? superLabourBalFix : null} showToast={showToast} t={t} labourers={labourers} labourTotals={labourTotals} isAdmin={role === "admin"}
      onAddLabourer={addLabourer} onRenameLabourer={renameLabourer} onSetOpening={setLabourerOpening} onSetBaqi={setLabourBaqi} onSetAdvBal={setLabourAdvBal} onAddWork={addLabourWork}
      onAddPayment={addLabourPayment} onEditPayment={editLabourPayment} onDeleteEntry={deleteLabourEntry} onDeleteGroup={deleteLabourGroup} onMergeGroup={mergeLabourGroup}
      labourConfig={labourConfig} onSaveConfig={saveLabourConfig} onSetKinds={setLabourerKinds}
      pendingItems={labourPendingItems} onPostPending={postPendingLabour} onSkipPending={skipPendingLabour}
      onEditWork={editLabourWork} onVerifyWork={verifyLabourWork} onVerifyAll={verifyAllLabour} onSettle={settleLabour} />
      : <EmptyState icon={<Ico name="users" size={30} color={TC.concrete} />} text={t("accountantNoStock")} />;
  } else if (tab === "gatepass") {
    body = <GatePassTab t={t} gatePasses={gatePasses} onOpen={function (g) {
      setViewingGatePass({ sale: { customerName: g.customerName, date: g.date, serial: g.serial, type: g.type, mobile: g.mobile }, items: g.items, entry: g });
    }} />;
  } else if (tab === "book") {
    body = can("reports") ? <ReportsTab t={t} advances={advances} sales={sales} purchases={storePurchases} supplierPayments={storeSupPays}
      suppliers={suppliers} stockLog={stockLog} wastageLog={wastageLog} expenses={expenses} transfers={transfers} cashAdjust={cashAdjust} onCashAdjust={rbIsSuper() ? superCashAdjust : null} onPersonTransfer={rbIsSuper() ? null : addPersonTransfer}
      labourers={labourers} labourWork={labourWork} labourPayments={labourPayments} returnLog={returnLog}
      canAddExpense={true} onAddExpense={addExpense} role={role} onCashTransfer={addCashTransfer}
      dayVerify={dayVerify} userDayItems={userDayItems} onVerifyUserDay={verifyUserDay} />
      : <EmptyState icon={<Ico name="grid" size={30} color={TC.concrete} />} text={t("accountantNoStock")} />;
  } else if (tab === "ledger") {
    body = role === "admin" ? <RbLedgerTab t={t} parties={parties} partyLog={partyLog} remainingFor={remainingFor} onAddParty={rbIsSuper() ? null : addParty} onAddPartyEntry={rbIsSuper() ? null : addPartyEntry} sales={sales} suppliers={suppliers} supplierTotals={supplierTotals} labourers={labourers} labourTotals={labourTotals}
      variantsFor={variantsFor} stockLedgerRows={stockLedgerRows}
      personAll={{ sales: sales, advances: advances, returnLog: returnLog, expenses: expenses, suppliers: suppliers, supplierPayments: storeSupPays, labourers: labourers, labourPayments: labourPayments, transfers: transfers, cashAdjust: cashAdjust }} />
      : <EmptyState icon={<Ico name="grid" size={30} color={TC.concrete} />} text={t("accountantNoStock")} />;
  } else if (tab === "dues") {
    body = <DuesTab onGoDayBook={can("reports") ? function (j) { window.rbDbJump = j; setTab("book"); } : null} personAll={{ sales: sales, advances: advances, returnLog: returnLog, expenses: expenses, suppliers: suppliers, supplierPayments: storeSupPays, labourers: labourers, labourPayments: labourPayments, transfers: transfers, cashAdjust: cashAdjust }} t={t} role={role} advances={advances} onAddAdvance={addAdvance} onReturnAdvance={returnAdvance} onApplyAdvance={applyAdvanceToBill} sales={sales} onOpen={setViewingBill} onCollect={collectPayment} onSetMobile={setSaleMobile} onDeleteBill={(role === "admin" && rbIsSuper()) ? superDeleteBill : null} onDeletePay={(role === "admin" && rbIsSuper()) ? superSalePay : null} onReceipt={setViewingReceipt} onAddOpening={addCustomerOpening} onDeleteOpening={deleteCustomerOpening} />;
  } else if (tab === "settings") {
    body = <SettingsTab stockExtras={can("stock") ? stockTabEl("extras") : null} labourSettings={{ labourers: labourers, labourConfig: labourConfig, onSaveConfig: saveLabourConfig, onAddLabourer: addLabourer, onRename: renameLabourer, onSetKinds: setLabourerKinds }} catNames={catNames} onSaveCatNames={saveCatNames} t={t} lang={lang} role={role} nextSerial={nextSerial} onSetNextSerial={function (n) { if (Number(n) > 0) { setNextSerial(Number(n)); showToast(t("nextBillNo") + " #" + Number(n)); logActivity("serial_set", "#" + Number(n)); } }} onLang={setLang} onRole={handleRoleChange} permissions={permissions} onTogglePermission={togglePermission}
      onClear={clearAllData} superData={{ colls: RB_COLLS, trash: trash, onSave: superSaveRecord, onDelete: superDeleteRecord, onRestore: superRestore, onForget: superForget }} activityLog={activityLog} security={security} onSetUserPin={setUserPin} onSetAdminPin={setAdminPin} onSetSuperPin={setSuperPin} onSetPeople={setPeople} onLockDevice={lockDeviceToUser} />;
  }

  if (gateOpen) {
    return (
      <React.Fragment>
        <StartupPinGate deviceLocked={deviceLocked} onSubmit={confirmStartupPin} onBioLogin={bioLogin} onUnlockRequest={function () { setDeviceUnlockOpen(true); }} />
        {deviceUnlockOpen ? (<PinPromptModal title="Device unlock — Admin PIN darj karein" onSubmit={confirmDeviceUnlock} onCancel={function () { setDeviceUnlockOpen(false); }} />) : null}
      </React.Fragment>
    );
  }

  return (
    <div dir={dir} style={{ background: TC.appBg, minHeight: "100vh", fontFamily: "Inter, system-ui, sans-serif" }}>
      <FontLoader />
      <div style={{ maxWidth: RB_W, margin: "0 auto", minHeight: "100vh", background: TC.appBg, display: "flex", flexDirection: "column" }}>
        <AppHeader t={t} role={role} onLogout={security.adminPin ? logoutSession : null} />
        {role === "admin" ? <RbEditAlerts alerts={editAlerts} onSeen={seenEditAlert} /> : null}
        <div style={{ flex: 1, paddingBottom: 88 }}>{body}</div>
        <TabBar t={t} tab={tab} setTab={goTab} role={role} permissions={permissions} duesCount={duesCount} />
      </div>

      {(labourPromptOpen || labourBlocking) && labourPendingItems.length > 0 ? (
        <LabourPromptModal t={t} items={labourPendingItems} labourers={labourers} labourConfig={labourConfig}
          blocking={labourBlocking} isAdmin={role === "admin"}
          onPost={postPendingLabour} onSkip={skipPendingLabour}
          onLater={laterLabour} onClose={function () { setLabourPromptOpen(false); if (labourNextTab) { setTab(labourNextTab); setLabourNextTab(null); } }} />
      ) : null}
      {(cementPromptOpen || cementBlocking) && pendingCement.length > 0 ? (
        <CementPromptModal t={t} entries={pendingCement} blocking={cementBlocking} cementLeft={cementTotals.remaining}
          onSave={saveCementForPending} onLater={laterCement} />
      ) : null}

      {pinModalOpen ? (<PinPromptModal title="User PIN darj karein" onSubmit={confirmUserPin} onCancel={function () { setPinModalOpen(false); }} />) : null}{adminPinModalOpen ? (<PinPromptModal title="Admin PIN darj karein" onSubmit={confirmAdminPin} onCancel={function () { setAdminPinModalOpen(false); }} />) : null}{siteWasteFor ? (
        <SiteWasteModal t={t} sale={siteWasteFor.sale} entry={siteWasteFor.entry} returnLog={returnLog} siteWaste={siteWaste} onClose={function () { setSiteWasteFor(null); }} onSave={addSiteWaste} onDelete={role === "admin" ? deleteSiteWaste : null} />
      ) : null}{gpReturnFor ? (
        <GpReturnModal t={t} sale={(function () { var c = gpReturnFor.sale; sales.forEach(function (x) { if (x.id === gpReturnFor.sale.id) c = x; }); return c; })()} entry={gpReturnFor.entry} returnLog={returnLog} siteWaste={siteWaste} onClose={function () { setGpReturnFor(null); }} onSave={saveReturn} />
      ) : null}{returnFor ? (
        <ReturnModal t={t} sale={returnFor} onClose={function () { setReturnFor(null); }} onSave={saveReturn} />
      ) : null}

      {viewingBill ? (
        <BillModal showToast={showToast} t={t} lang={lang} role={role} permissions={permissions} sale={viewingBill} allSales={sales} onClose={function () { setViewingBill(null); }}
          onEdit={startEditSale}
          onDelete={(role === "admin" && rbIsSuper()) ? superDeleteBill : null}
          onReturn={function (x) { setViewingBill(null); setReturnFor(x); }}
          gatePassEntry={rbGpCombined(rbGpsFor(gatePasses, viewingBill.id))}
          gatePassList={rbGpsFor(gatePasses, viewingBill.id)}
          onViewGatePass={function (sale) {
            var found = null;
            gatePasses.forEach(function (g) { if (g.saleId === sale.id) found = g; });
            if (found) setViewingGatePass({ sale: sale, items: found.items, entry: found });
            else setGatePassBuilderFor(sale);
          }} />
      ) : null}

      {gatePassBuilderFor ? (
        <GatePassBuilderModal t={t} lang={lang} sale={gatePassBuilderFor} remainingFor={remainingFor} variantsFor={variantsFor} prevGps={rbGpsFor(gatePasses, gatePassBuilderFor.id)}
          onClose={function () { setGatePassBuilderFor(null); }}
          onCreate={function (items) { createGatePassFromBuilder(gatePassBuilderFor, items); }} />
      ) : null}

      {gpExtraFor ? (
        <GatePassBuilderModal t={t} lang={lang} sale={gpExtraFor} remainingFor={remainingFor} variantsFor={variantsFor} prevGps={rbGpsFor(gatePasses, gpExtraFor.id)}
          extraTrip={rbGpsFor(gatePasses, gpExtraFor.id).reduce(function (m, g) { return Math.max(m, Number(g.trip) || 1); }, 0) + 1}
          initialItems={rbGpPending(gpExtraFor, rbGpsFor(gatePasses, gpExtraFor.id))}
          onClose={function () { setGpExtraFor(null); }}
          onCreate={function (items) { addExtraGatePass(gpExtraFor, items); }} />
      ) : null}

      {gatePassEditTarget ? (
        <GatePassBuilderModal t={t} lang={lang}
          sale={{ customerName: gatePassEditTarget.customerName, serial: gatePassEditTarget.serial }}
          remainingFor={remainingForExcludingEntry(gatePassEditTarget)} variantsFor={variantsFor}
          initialItems={gatePassEditTarget.items} isEdit
          onClose={function () { setGatePassEditTarget(null); }}
          onCreate={function (items) { saveGatePassEdit(gatePassEditTarget, items); }} />
      ) : null}

      {viewingGatePass ? (
        <GatePassModal showToast={showToast} t={t} lang={lang} role={role} permissions={permissions} sale={viewingGatePass.sale} items={viewingGatePass.items} entry={viewingGatePass.entry}
          onClose={function () { setViewingGatePass(null); }}
          onEdit={viewingGatePass.entry ? function () { setGatePassEditTarget(viewingGatePass.entry); setViewingGatePass(null); } : undefined} />
      ) : null}

      {viewingReceipt ? (
        <PaymentReceiptModal showToast={showToast} t={t} lang={lang} data={viewingReceipt} by={role} byName={rbSessionName()} onClose={function () { setViewingReceipt(null); }} />
      ) : null}

      {toast ? (
        <div className="no-print" style={{
          position: "fixed", bottom: 96, left: "50%", transform: "translateX(-50%)",
          background: TC.ink, color: TC.cream, padding: "9px 16px", borderRadius: 20,
          fontSize: 13, boxShadow: "0 4px 14px rgba(0,0,0,0.35)", zIndex: 9060,
          display: "flex", alignItems: "center", gap: 6
        }}>
          <Ico name="check" size={14} color={TC.success} /> {toast}
        </div>
      ) : null}
    </div>
  );
}

(function () {
  var host = document.getElementById("rb-root");
  if (!host) return;
  if (ReactDOM.createRoot) ReactDOM.createRoot(host).render(<RaeesBuilderApp />);
  else ReactDOM.render(<RaeesBuilderApp />, host);
})();
