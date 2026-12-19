/* Raees Builders App v2 - tabs: sale, stock, wastage, dues, gate pass, settings */

function blankRow(mode) {
  var base = { id: rbUid(), category: "custom", variant: "", desc: "", qty: 1, rate: "" };
  return mode === "piece" ? base : Object.assign(base, { length: "", width: "" });
}

function variantLabel(t, category, variant) {
  var base = category === "garden" ? t("garden") + " " + variant + " ft" : t("slab") + " " + rbVariantNum(category, variant);
  var custom = variantCustomLabel(category, variant);
  return custom ? base + " " + custom : base;
}

function MiniField(p) {
  return (
    <div>
      <div style={{ fontSize: 9.5, color: p.highlight ? TC.stamp : TC.concrete, marginBottom: 2, fontWeight: p.highlight ? 700 : 400 }}>{p.label}</div>
      <input type="number" inputMode="decimal" value={p.value} disabled={p.disabled}
        onChange={function (e) { p.onChange(e.target.value); }}
        style={Object.assign({}, rbInput(), { padding: "5px 6px", fontSize: 12, opacity: p.disabled ? 0.6 : 1, borderColor: p.highlight ? TC.stamp : TC.paperLine })} />
    </div>
  );
}

var RB_DESC_LIST = ["Room", "Baramda", "Kitchen", "Bath", "Extra Garder", "Extra Slab"]; var RB_DESC_OLD = ["Room", "Baramda", "Kitchen", "Extra Garder", "Extra Slab", "Bathroom", "Drawing Room", "Lobby", "Store", "Garage", "Porch"];
function rbDescList() { var x = rbGet("desc-list", null); var extra = (Array.isArray(x) ? x : []).filter(function (n) { return RB_DESC_LIST.indexOf(n) < 0 && RB_DESC_OLD.indexOf(n) < 0; }); return RB_DESC_LIST.concat(extra); }
function RbDescPick(p) {
  var v = p.value || "";
  var l = React.useState(rbDescList), list = l[0], setList = l[1];
  var opts = (v && list.indexOf(v) < 0) ? list.concat([v]) : list;
  function addNew() {
    var n = (window.prompt("Naya naam likhein (jaise: Garage, Store)") || "").trim();
    if (!n) return;
    if (list.indexOf(n) < 0) { var nl = list.concat([n]); setList(nl); rbSet("desc-list", nl); }
    p.onChange(n);
  }
  return (
    <select value={v} onChange={function (e) { if (e.target.value === "__new") addNew(); else p.onChange(e.target.value); }} style={Object.assign({}, rbInput(), { padding: "5px 8px", fontSize: 12.5, width: 140 })}>
      <option value="">{p.placeholder || "Description"}</option>
      {opts.map(function (x) { return <option key={x} value={x}>{x}</option>; })}
      <option value="__new">+ Add new</option>
    </select>
  );
}

function ItemRow(p) {
  var t = p.t, row = p.row, mode = p.mode, onChange = p.onChange;
  var isPiece = mode === "piece";
  var gridRef = React.useRef(null);
  /* pemaish bill: Description (Room waghera) chune baghair Qty / Length / Width / Rate band */
  var noDesc = !isPiece && p.editable && row.category === "custom" && !String(row.desc || "").trim();
  var calc = rbRowCalc(row, mode), amount = calc.amount, sqft = calc.sqft;
  var isFt = calc.kind === "ft", isNagg = calc.kind === "nagg";
  var cols = isPiece || isNagg ? "1fr 1fr" : (isFt ? "1fr 1fr 1fr" : "1fr 1fr 1fr 1fr");
  /* description mein Extra Garder / Extra Slab chunein to line garder / slab ki ban jati hai (size list se) */
  function pickDesc(v) {
    if (v === "Extra Garder" && p.onGarderTable && !(row.pick === "Extra Garder")) { p.onGarderTable(row.id); return; }
    if (v === "Extra Garder") onChange({ pick: v, category: "garden", variant: "", desc: "Extra Garder", length: "", width: "" });
    else if (v === "Extra Slab") onChange({ pick: v, category: "slab", variant: "", desc: "Extra Slab", length: "", width: "" });
    else {
      onChange({ pick: "", category: "custom", variant: "", desc: v });
      /* Room / Baramda waghera chunte hi Length khul jaye (likhne ke liye tayyar) */
      if (v) setTimeout(function () { var el = gridRef.current; var ins = el ? el.querySelectorAll("input") : []; if (ins[1]) { ins[1].focus(); try { ins[1].select(); } catch (e) {} } }, 80);
    }
  }
  var xCat = (!isPiece && row.pick && (row.category === "garden" || row.category === "slab")) ? row.category : "";
  if (xCat) {
    var vlist = (p.variantsFor ? p.variantsFor(xCat) : []) || [];
    var vSel = (
      <div>
        <div style={{ fontSize: 9.5, color: TC.concrete, marginBottom: 2 }}>{xCat === "garden" ? t("length") : "Slab (size)"}</div>
        <select value={row.variant || ""} onChange={function (e) { var vv = e.target.value; onChange({ variant: vv, ftOverride: "", length: xCat === "garden" ? vv : "", desc: vv ? variantLabel(t, xCat, vv) : (xCat === "garden" ? "Extra Garder" : "Extra Slab") }); }}
          style={Object.assign({}, rbInput(), { padding: "5px 4px", fontSize: 12, borderColor: row.variant ? TC.paperLine : TC.stamp })}>
          <option value="">Chunein</option>
          {vlist.map(function (vv) { var st = p.remainingFor ? p.remainingFor(xCat, vv) : null; /* extra garder: jo size stock mein nahi (0) wo chuna na ja sake */ var off = xCat === "garden" && st !== null && st !== undefined && !(Number(st) > 0) && String(row.variant) !== String(vv); return <option key={vv} value={vv} disabled={off}>{xCat === "garden" ? vv + " ft" : rbVariantNum(xCat, vv)}{st !== null && st !== undefined ? " (" + st + ")" : ""}</option>; })}
        </select>
      </div>
    );
    return (
      <div style={{ background: TC.cream, borderRadius: 8, padding: 10, border: "1px solid " + TC.paperLine }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 7 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span className="rb-mono" style={{ fontSize: 11, color: TC.concrete }}>#{p.idx + 1}</span>
            <RbDescPick value={row.pick} placeholder={t("description")} onChange={pickDesc} />
          </div>
          <button onClick={p.onRemove} style={{ background: "none", border: "none", cursor: "pointer", color: TC.stamp, padding: 0 }}>
            <Ico name="trash" size={15} />
          </button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: xCat === "garden" ? "0.8fr 1.4fr 0.9fr 1fr" : "0.8fr 1.4fr 1fr", gap: 6 }}>
          <MiniField label={t("qty")} value={row.qty} onChange={function (v) { onChange({ qty: v, ftOverride: "" }); }} />
          {vSel}
          {xCat === "garden" ? (
            <div>
              <div style={{ fontSize: 9.5, color: TC.concrete, marginBottom: 2 }}>Fot</div>
              <input type="number" inputMode="decimal" value={(row.ftOverride !== undefined && String(row.ftOverride) !== "") ? row.ftOverride : String(Math.round(calc.units * 100) / 100)}
                onChange={function (e) { onChange({ ftOverride: e.target.value }); }}
                className="rb-mono" style={Object.assign({}, rbInput(), { padding: "5px 4px", fontSize: 12.5, fontWeight: 700, textAlign: "center", borderColor: (row.ftOverride !== undefined && String(row.ftOverride) !== "") ? TC.amber : TC.paperLine })} />
            </div>
          ) : null}
          <MiniField label={xCat === "garden" ? t("ratePerFt") : t("ratePerNagg")} value={row.rate} onChange={function (v) { onChange({ rate: v }); }} highlight />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 7, paddingTop: 7, borderTop: "1px dashed " + TC.paperLine }}>
          <span className="rb-mono" style={{ fontSize: 11, color: TC.inkSoft }}>{xCat === "garden" ? ((row.ftOverride !== undefined && String(row.ftOverride) !== "") ? ("Fot badla hua: " + (Math.round(calc.units * 100) / 100) + " fot (gate pass: " + (row.variant || 0) + " ft)") : ((row.qty || 0) + " × " + (row.variant || 0) + " ft = " + (Math.round(calc.units * 100) / 100) + " fot")) : (t("unitNagg") + ": " + calc.units)}</span>
          <span className="rb-mono" style={{ fontSize: 12.5, fontWeight: 700, color: TC.ink }}>Total: Rs {rbMoney(amount)}</span>
        </div>
      </div>
    );
  }
  return (
    <div style={{ background: TC.cream, borderRadius: 8, padding: 10, border: "1px solid " + TC.paperLine }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 7 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span className="rb-mono" style={{ fontSize: 11, color: TC.concrete }}>#{p.idx + 1}</span>
          {(p.editable || row.pick) ? (
            <RbDescPick value={row.pick || row.desc} placeholder={t("description")} onChange={pickDesc} />
          ) : (
            <span style={{ fontSize: 12.5, fontWeight: 600, color: TC.ink }}>{(!isPiece && (row.category === "garden" || row.category === "slab")) ? rbExtraDesc(row) : row.desc}</span>
          )}
        </div>
        <button onClick={p.onRemove} style={{ background: "none", border: "none", cursor: "pointer", color: TC.stamp, padding: 0 }}>
          <Ico name="trash" size={15} />
        </button>
      </div>
      {noDesc ? <div style={{ fontSize: 11, color: TC.stamp, fontWeight: 700, marginBottom: 5 }}>Pehle Description chunein</div> : null}
      <div ref={gridRef} style={{ display: "grid", gridTemplateColumns: cols, gap: 6 }}>
        <MiniField label={t("qty")} value={row.qty} onChange={function (v) { onChange({ qty: v }); }} disabled={noDesc} />
        {(!isPiece && !isNagg) ? <MiniField label={isFt ? t("length") + " (ft)" : t("length")} value={row.length} onChange={function (v) { onChange({ length: v }); }} disabled={noDesc || row.category !== "custom"} /> : null}
        {(!isPiece && !isFt && !isNagg) ? <MiniField label={t("width")} value={row.width} onChange={function (v) { onChange({ width: v }); }} disabled={noDesc} /> : null}
        <MiniField label={isFt ? t("ratePerFt") : (isNagg ? t("ratePerNagg") : t("rate"))} value={row.rate} onChange={function (v) { onChange({ rate: v }); }} highlight disabled={noDesc} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 7, paddingTop: 7, borderTop: "1px dashed " + TC.paperLine }}>
        {!isPiece
          ? <span className="rb-mono" style={{ fontSize: 11, color: TC.inkSoft }}>{isFt ? (t("unitFt") + ": " + (Math.round(calc.units * 100) / 100)) : (isNagg ? (t("unitNagg") + ": " + calc.units) : (t("sqft") + ": " + sqft.toFixed(2)))}</span>
          : <span className="rb-mono" style={{ fontSize: 11, color: TC.inkSoft }}>{t("qty")}: {Number(row.qty) || 0}</span>}
        <span className="rb-mono" style={{ fontSize: 12.5, fontWeight: 700, color: TC.ink }}>Rs {rbMoney(amount)}</span>
      </div>
    </div>
  );
}

/* Extra Garder: alag table - saare size, har size ki qty, fot khud, ek rate fi fot, kul total */
function RbExtraGarderTable(p) {
  var t = p.t;
  var vl = (p.variantsFor ? p.variantsFor("garden") : []) || [];
  var a = React.useState({}), qtys = a[0], setQtys = a[1];
  var b = React.useState(""), rate = b[0], setRate = b[1];
  function ftOf(v) { return (Number(qtys[v]) || 0) * (Number(v) || 0); }
  var totFt = Math.round(vl.reduce(function (n, v) { return n + ftOf(v); }, 0) * 100) / 100;
  var total = Math.round(totFt * (Number(rate) || 0));
  var any = vl.some(function (v) { return Number(qtys[v]) > 0; });
  var ok = any && Number(rate) > 0;
  var cell = { padding: "6px 4px", fontSize: 13, color: TC.cream, borderBottom: "1px dashed #3A362C" };
  var inp = Object.assign({}, rbInput(), { fontSize: 15, marginBottom: 0, padding: "6px 6px", textAlign: "center", width: 70 });
  function save() {
    if (!ok) return;
    p.onSave(vl.filter(function (v) { return Number(qtys[v]) > 0; }).map(function (v) { return { variant: v, qty: String(Number(qtys[v])), rate: String(Number(rate)) }; }));
  }
  return (
    <ModalShell noBackdropClose onClose={p.onClose} title="Extra Garder">
      <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 12 }}>
        <thead>
          <tr style={{ fontSize: 11, color: "#A39C8A" }}>
            <th style={{ textAlign: "start", padding: "4px" }}>Size</th>
            <th style={{ textAlign: "center", padding: "4px" }}>{t("inStock")}</th>
            <th style={{ textAlign: "center", padding: "4px" }}>{t("qty")}</th>
            <th style={{ textAlign: "end", padding: "4px" }}>Fot</th>
          </tr>
        </thead>
        <tbody className="rb-mono">
          {vl.map(function (v) {
            var q = Number(qtys[v]) || 0, st = p.remainingFor ? p.remainingFor("garden", v) : 0;
            return (
              <tr key={v}>
                <td style={Object.assign({}, cell, { fontWeight: 700, color: q > 0 ? "#E6C875" : TC.cream })}>{v} ft</td>
                <td style={Object.assign({}, cell, { textAlign: "center", fontSize: 12, color: st > 0 ? "#9FBE8A" : TC.stamp })}>{st}</td>
                <td style={Object.assign({}, cell, { textAlign: "center" })}>
                  <input type="number" inputMode="numeric" value={qtys[v] || ""} placeholder="0" onChange={function (ev) { var n = Object.assign({}, qtys); n[v] = ev.target.value; setQtys(n); }} style={inp} />
                </td>
                <td style={Object.assign({}, cell, { textAlign: "end", fontWeight: 700 })}>{q > 0 ? Math.round(ftOf(v) * 100) / 100 : "-"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: TC.cream, fontWeight: 700, marginBottom: 8 }}><span>Kul Fot</span><span className="rb-mono">{totFt}</span></div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13, color: TC.cream, fontWeight: 700, marginBottom: 8 }}>
          <span>Rate fi fot</span>
          <input type="number" inputMode="decimal" value={rate} placeholder="0" onChange={function (ev) { setRate(ev.target.value); }} style={Object.assign({}, inp, { width: 100, border: "2px solid " + (Number(rate) > 0 ? "#3A362C" : TC.stamp) })} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, color: "#E6C875", fontWeight: 700 }}><span>Kul Total</span><span className="rb-mono">Rs {rbMoney(total)}</span></div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={p.onClose} style={{ flex: 1, padding: "12px", borderRadius: 8, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>{t("cancel")}</button>
        <button disabled={!ok} onClick={save} style={{ flex: 1.4, padding: "12px", borderRadius: 8, border: "none", background: ok ? TC.garden : "#4A4638", color: TC.cream, fontSize: 13, fontWeight: 700, cursor: ok ? "pointer" : "not-allowed" }}>Bill mein daalein</button>
      </div>
    </ModalShell>
  );
}

function ItemPickerModal(p) {
  var t = p.t, lang = p.lang, remainingFor = p.remainingFor, variantsFor = p.variantsFor, onPick = p.onPick, onClose = p.onClose;
  var a = React.useState("garden"), cat = a[0], setCat = a[1];
  var b = React.useState(null), active = b[0], setActive = b[1];
  var c = React.useState(""), qtyInput = c[0], setQtyInput = c[1];
  var w = React.useState(""), warn = w[0], setWarn = w[1];
  var variants = variantsFor(cat);
  var urdu = lang === "ur";
  function availFor(category, variant) { return Math.max(0, (remainingFor(category, variant) || 0) - (p.pickedQty ? p.pickedQty(category, variant) : 0)); }
  function openPrompt(category, variant) { setActive({ category: category, variant: variant }); setQtyInput(""); setWarn(""); }
  function confirmAdd() {
    var q = Number(qtyInput);
    if (!q || q <= 0) return;
    var avail = availFor(active.category, active.variant);
    if (q > avail) { setWarn(t("stockShort") + " \u2014 " + t("onlyLeft") + ": " + avail); return; }
    onPick(active.category, active.variant, q);
    setActive(null); setQtyInput(""); setWarn("");
  }
  return (
    <ModalShell onClose={onClose} title={t("chooseCategory")}>
      {active ? (
        <div style={{ textAlign: "center", padding: "10px 4px" }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: TC.cream, marginBottom: 4 }}>{variantLabel(t, active.category, active.variant)}</div>
          <div style={{ fontSize: 11.5, color: "#9FBE8A", marginBottom: 12 }}>{t("available")}: {availFor(active.category, active.variant)}</div>
          {warn ? <div style={{ background: TC.stamp, color: TC.cream, borderRadius: 7, padding: "7px 10px", fontSize: 11.5, fontWeight: 700, marginBottom: 10 }}>{warn}</div> : null}
          <input type="number" inputMode="numeric" autoFocus value={qtyInput}
            onChange={function (e) { setQtyInput(e.target.value); setWarn(""); }}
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
          <div style={{ fontSize: 11.5, color: "#A39C8A", marginBottom: 12 }} className={urdu ? "rb-urdu" : ""}>{t("tapToAddQty")}</div>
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
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, maxHeight: 360, overflowY: "auto" }}>
            {variants.map(function (v) {
              var remaining = remainingFor(cat, v);
              var bacha = rbIsBacha(cat, v); /* bacha slab alag rang mein - galti se na lag jaye */
              return (
                <button key={v} onClick={function () { openPrompt(cat, v); }} style={{
                  textAlign: "start", padding: "10px 12px", borderRadius: 8, border: bacha ? "2px solid #E08A1E" : "1.5px solid #3A362C",
                  background: bacha ? "#4A2E0E" : TC.appBg2, cursor: "pointer"
                }}>
                  <div className="rb-mono" style={{ color: bacha ? "#FFC266" : TC.cream, fontSize: 15, fontWeight: 700 }}>{rbVariantNum(cat, v)}{cat === "garden" ? " ft" : ""}{variantCustomLabel(cat, v) ? <span style={bacha ? { background: "#E08A1E", color: "#1C1A15", borderRadius: 4, padding: "0 5px", marginLeft: 5, fontSize: 12 } : null}>{bacha ? variantCustomLabel(cat, v) : " " + variantCustomLabel(cat, v)}</span> : null}</div>
                  <div style={{ fontSize: 10.5, color: remaining > 0 ? "#9FBE8A" : TC.stamp, marginTop: 2 }}>{remaining} {t("inStock")}</div>
                </button>
              );
            })}
          </div>
          <button onClick={onClose} style={{
            width: "100%", marginTop: 14, padding: "12px", borderRadius: 8, border: "none",
            background: TC.stamp, color: TC.cream, fontSize: 13.5, fontWeight: 700, cursor: "pointer"
          }} className={urdu ? "rb-urdu" : ""}>{t("done")}</button>
        </div>
      )}
    </ModalShell>
  );
}
function NewSaleTab(p) {
  var t = p.t, lang = p.lang, remainingFor = p.remainingFor, variantsFor = p.variantsFor;
  var onSave = p.onSave, editingSale = p.editingSale, onCancelEdit = p.onCancelEdit;
  var nextSerial = p.nextSerial, saleRole = p.role;
  var canEditSerial = saleRole === "admin"; /* bill number sirf Admin badal sakta hai */
  var sn = React.useState(p.presetSerial ? String(p.presetSerial) : null), serialEdit = sn[0], setSerialEdit = sn[1];
  /* Bills list ki khali dabi se aaye to wohi bill number */
  React.useEffect(function () { if (p.presetSerial) setSerialEdit(String(p.presetSerial)); }, [p.presetSerial]);
  var dScope = p.editingSale ? null : "sale"; /* adhoora bill isi phone par yaad rehta hai */
  var a = rbUseDraft(dScope, "saleType", "cash"), saleType = a[0], setSaleType = a[1];
  var b = rbUseDraft(dScope, "customerName", ""), customerName = b[0], setCustomerName = b[1];
  var c = rbUseDraft(dScope, "mobile", ""), mobile = c[0], setMobile = c[1];
  var d = React.useState(rbToday()), date = d[0], setDate = d[1];
  var e = rbUseDraft(dScope, "rows", []), rows = e[0], setRows = e[1];
  var f = React.useState(false), pickerOpen = f[0], setPickerOpen = f[1];
  var gtf = React.useState(null), garderTableFor = gtf[0], setGarderTableFor = gtf[1];
  var g = rbUseDraft(dScope, "labourRate", ""), labourRate = g[0], setLabourRate = g[1];
  var h = rbUseDraft(dScope, "paidInFull", false), paidInFull = h[0], setPaidInFull = h[1];
  var i = rbUseDraft(dScope, "advanceInput", ""), advanceInput = i[0], setAdvanceInput = i[1];
  var dsc = rbUseDraft(dScope, "discountInput", ""), discountInput = dsc[0], setDiscountInput = dsc[1];
  var j = React.useState(false), submitting = j[0], setSubmitting = j[1];
  var mode = saleType === "cash" ? "piece" : "area";
  var isEditing = !!editingSale;
  var effSerial = serialEdit === null ? String((isEditing && editingSale ? editingSale.serial : nextSerial) || 1) : serialEdit;
  var urdu = lang === "ur";

  React.useEffect(function () {
    if (editingSale) {
      setSaleType(editingSale.type);
      setCustomerName(editingSale.customerName);
      setMobile(editingSale.mobile || "");
      setDate(editingSale.date);
      setRows(editingSale.items.map(function (it) { return Object.assign({}, it); }));
      setLabourRate(editingSale.roofLabourRate ? String(editingSale.roofLabourRate) : "");
      setPaidInFull(editingSale.paidInFull);
      setAdvanceInput(String(editingSale.advance || 0));
      setDiscountInput(String(editingSale.discount || 0));
    }
    setSerialEdit(!editingSale && p.presetSerial ? String(p.presetSerial) : null);
  }, [editingSale]);

  /* purane form / draft mein "Extra Garder" / "Extra Slab" sirf naam ki tarah likha ho to us line ko garder / slab wali line bana do */
  React.useEffect(function () {
    if (mode !== "area") return;
    var need = rows.some(function (r) { return r.category === "custom" && (r.desc === "Extra Garder" || r.desc === "Extra Slab"); });
    if (!need) return;
    setRows(function (rr) { return rr.map(function (r) {
      if (r.category !== "custom" || (r.desc !== "Extra Garder" && r.desc !== "Extra Slab")) return r;
      return Object.assign({}, r, { pick: r.desc, category: r.desc === "Extra Garder" ? "garden" : "slab", variant: "", length: "", width: "" });
    }); });
  }, [rows, mode]);

  var itemsTotal = rows.reduce(function (sum, r) { return sum + rbRowCalc(r, mode).amount; }, 0);
  var labourTotal = saleType === "cash" ? (Number(labourRate) || 0) : 0;
  var discount = Math.max(0, Math.min(itemsTotal + labourTotal, Number(discountInput) || 0));
  var totalBill = Math.round(itemsTotal + labourTotal - discount); /* bill poore rupay mein - point (.5 waghera) na bache */
  var advance = paidInFull ? totalBill : Math.min(totalBill, Number(advanceInput) || 0);
  var dues = Math.max(0, totalBill - advance);

  function addFromStock(category, variant, qty) {
    var label = variantLabel(t, category, variant);
    var q = qty || 1;
    setRows(function (r) {
      var row = mode === "piece"
        ? { id: rbUid(), category: category, variant: variant, desc: label, qty: q, rate: "" }
        : { id: rbUid(), category: category, variant: variant, desc: label, qty: q, length: variant, width: "", rate: "" };
      return r.concat([row]);
    });
  }
  function addCustomRow() { setRows(function (r) { return r.concat([blankRow(mode)]); }); }
  function updateRow(id, patch) {
    setRows(function (r) { return r.map(function (row) { return row.id === id ? Object.assign({}, row, patch) : row; }); });
  }
  function removeRow(id) { setRows(function (r) { return r.filter(function (row) { return row.id !== id; }); }); }
  function resetForm() {
    setCustomerName(""); setMobile(""); setRows([]); setLabourRate("");
    setPaidInFull(false); setAdvanceInput(""); setDiscountInput(""); setDate(rbToday()); setSerialEdit(null);
  }
  /* Rs 0 ka bill save nahi hona chahiye - har item ka rate zaroori hai */
  var hasZeroRate = rows.some(function (r) { return !(Number(r.rate) > 0); });
  /* Extra Garder / Extra Slab ka size chunna zaroori */
  var missingSize = rows.some(function (r) { return r.pick && (r.category === "garden" || r.category === "slab") && !r.variant; });
  /* pemaish bill: har line ki description (Room, Baramda ...) chunna zaroori */
  var missingDesc = mode === "area" && rows.some(function (r) { return r.category === "custom" && !String(r.desc || "").trim(); });
  var amountInvalid = rows.length > 0 && (hasZeroRate || !(totalBill > 0));
  var amountBlocked = amountInvalid && !canEditSerial; /* Rs 0 ka bill sirf Admin save kar sakta hai */

  /* stock se ziada maal bill mein na ja sake (stock manfi mein na jaye) */
  function rowsQtyFor(category, variant, list) {
    return (list || rows).reduce(function (n, r) {
      return (r.category === category && String(r.variant) === String(variant)) ? n + (Number(r.qty) || 0) : n;
    }, 0);
  }
  function backFromEdit(category, variant) {
    if (!editingSale) return 0;
    return (editingSale.items || []).reduce(function (n, it) {
      return (it.category === category && String(it.variant) === String(variant)) ? n + (Number(it.qty) || 0) : n;
    }, 0);
  }
  function availForRow(category, variant) {
    return (remainingFor(category, variant) || 0) + backFromEdit(category, variant);
  }
  var stockShortList = [];
  if (mode === "piece") {
    var seen = {};
    rows.forEach(function (r) {
      if (r.category !== "garden" && r.category !== "slab") return;
      var k = r.category + "|" + r.variant;
      if (seen[k]) return;
      seen[k] = 1;
      var want = rowsQtyFor(r.category, r.variant);
      var have = availForRow(r.category, r.variant);
      if (want > have) stockShortList.push({ category: r.category, variant: r.variant, want: want, have: Math.max(0, have) });
    });
  }
  var stockBlocked = stockShortList.length > 0;
  var canSave = customerName.trim() && rows.length > 0 && !amountBlocked && !stockBlocked && !missingSize && !missingDesc && Number(effSerial) > 0 && !submitting;

  function handleSave() {
    if (!canSave) return;
    setSubmitting(true);
    var items = rows.map(function (r) {
      if (mode === "piece") return Object.assign({}, r, { amount: (Number(r.qty) || 0) * (Number(r.rate) || 0) });
      var cc = rbRowCalc(r, mode);
      return Object.assign({}, r, { sqft: cc.sqft, amount: cc.amount, unitKind: cc.kind, units: cc.units });
    });
    var payload = {
      type: saleType, customerName: customerName.trim(), mobile: mobile.trim(), date: date, items: items, serial: Number(effSerial) || 0,
      roofLabourRate: saleType === "cash" ? (Number(labourRate) || 0) : 0,
      labourTotal: labourTotal, itemsTotal: itemsTotal, totalBill: totalBill,
      discount: discount, advance: advance, dues: dues, paidInFull: paidInFull
    };
    if (isEditing) { payload.editId = editingSale.id; payload.origAdvance = Number(editingSale.advance) || 0; }
    onSave(payload);
    setSubmitting(false);
    resetForm();
  }

  return (
    <div style={{ padding: "14px 14px 4px" }}>
      {isEditing ? (
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between", background: "#2C424C",
          border: "1.5px solid " + TC.slab, borderRadius: 8, padding: "9px 12px", marginBottom: 12
        }}>
          <span style={{ fontSize: 12.5, color: TC.cream, fontWeight: 600 }}>{t("editingBill")} #{editingSale.serial}</span>
          <button onClick={function () { onCancelEdit(); resetForm(); }} style={{ background: "none", border: "none", color: "#A9C4CE", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>{t("cancelEdit")}</button>
        </div>
      ) : null}

      {p.presetSerial && !isEditing ? (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, background: "#3A2A22", borderRadius: 8, padding: "9px 12px", marginBottom: 12 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: TC.cream }}>Khali bill #{p.presetSerial} bhar rahe hain</span>
          {p.onCancelPreset ? <button onClick={function () { setSerialEdit(null); p.onCancelPreset(); }} style={{ padding: "5px 10px", borderRadius: 6, border: "1.5px solid #6B6656", background: "transparent", color: "#D8CDA9", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}>Cancel</button> : null}
        </div>
      ) : null}
      <div style={{ display: "flex", background: TC.appBg2, borderRadius: 10, padding: 4, gap: 4, marginBottom: 14, opacity: isEditing ? 0.55 : 1 }}>
        {[["cash", t("cashSale")], ["customized", t("customizedSale")]].map(function (o) {
          var id = o[0], label = o[1], on = saleType === id;
          return (
            <button key={id} disabled={isEditing} onClick={function () { setSaleType(id); }} style={{
              flex: 1, padding: "9px 6px", borderRadius: 7, border: "none", cursor: isEditing ? "default" : "pointer",
              background: on ? TC.stamp : "transparent", color: on ? TC.cream : "#A39C8A",
              fontSize: 13, fontWeight: 600
            }} className={urdu ? "rb-urdu" : ""}>{label}</button>
          );
        })}
      </div>

      <div style={{ background: TC.paper, borderRadius: 10, padding: 16, boxShadow: "0 6px 20px rgba(0,0,0,0.25)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12, borderBottom: "2px dashed " + TC.paperLine, paddingBottom: 10 }}>
          <div className="rb-display" style={{ color: TC.ink, fontSize: 15, fontWeight: 600 }}>{t("billNo")}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 3 }}><span className="rb-mono" style={{ color: TC.stamp, fontSize: 14, fontWeight: 700 }}>#</span>{canEditSerial ? ( <input type="number" inputMode="numeric" value={effSerial} onChange={function (ev) { setSerialEdit(ev.target.value); }} className="rb-mono" style={{ width: 74, padding: "4px 6px", borderRadius: 6, border: "1.5px solid " + TC.paperLine, background: "transparent", color: TC.stamp, fontSize: 14, fontWeight: 700, textAlign: "center" }} /> ) : ( <span className="rb-mono" style={{ color: TC.stamp, fontSize: 14, fontWeight: 700 }}>{effSerial}</span> )}</div>
        </div>

        <Field label={t("customerName")} className={urdu ? "rb-urdu" : ""}>
          <input autoComplete="off" value={customerName} onChange={function (ev) { var v = ev.target.value; setCustomerName(v); var m = rbCustomerMobile(v); if (m && !mobile) setMobile(m); }} placeholder={t("customerName")} style={rbInput()} />
          <RbCustomerSuggest value={customerName} onPick={function (c) { setCustomerName(c.name); if (c.mobile) setMobile(c.mobile); }} />
        </Field>
        <Field label={t("mobileNumber")} className={urdu ? "rb-urdu" : ""}>
          <input type="tel" value={mobile} onChange={function (ev) { setMobile(ev.target.value); }} placeholder="03xx xxxxxxx" style={rbInput()} />
        </Field>
        <Field label={t("date")}>
          <input type="date" value={date} onChange={function (ev) { setDate(ev.target.value); }} style={rbInput()} />
        </Field>

        <div style={{ marginTop: 14 }}>
          <div className="rb-display" style={{ fontSize: 12, color: TC.inkSoft, marginBottom: 8, fontWeight: 600 }}>{t("items")}</div>
          <div style={{ fontSize: 11, color: TC.inkSoft, marginBottom: 8, fontStyle: "italic" }} className={urdu ? "rb-urdu" : ""}>{t("priceNote")}</div>
          {rows.length === 0 ? (
            <div style={{ textAlign: "center", padding: "22px 10px", border: "1.5px dashed " + TC.paperLine, borderRadius: 8 }}>
              <div style={{ color: TC.inkSoft, fontSize: 13, fontWeight: 500 }} className={urdu ? "rb-urdu" : ""}>{t("noItemsYet")}</div>
              <div style={{ color: TC.concrete, fontSize: 11.5, marginTop: 3 }} className={urdu ? "rb-urdu" : ""}>{t("tapAddItem")}</div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {rows.map(function (row, idx) {
                return <ItemRow key={row.id} t={t} idx={idx} row={row} mode={mode}
                  onChange={function (patch) { updateRow(row.id, patch); }}
                  onRemove={function () { removeRow(row.id); }}
                  editable={row.category === "custom"} variantsFor={variantsFor} remainingFor={remainingFor} />;
              })}
            </div>
          )}
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button onClick={function () { setPickerOpen(true); }} style={rbBtnOutline(TC.garden)}>
              <Ico name="sprout" size={14} /> {t("addItem")}
            </button>
            {saleType !== "cash" ? (
              <button onClick={addCustomRow} style={rbBtnOutline(TC.slab)}>
                <Ico name="plus" size={14} /> {t("customItem")}
              </button>
            ) : null}
          </div>
        </div>

        {saleType === "cash" ? (
          <div style={{ marginTop: 16, borderTop: "2px dashed " + TC.paperLine, paddingTop: 12 }}>
            <div className="rb-display" style={{ fontSize: 12, color: TC.inkSoft, marginBottom: 8, fontWeight: 600 }}>{t("roofLabour")}</div>
            <Field label={t("labourRate")}>
              <input type="number" inputMode="decimal" value={labourRate} onChange={function (ev) { setLabourRate(ev.target.value); }} placeholder="0" style={rbInput()} />
            </Field>
          </div>
        ) : (
          <div style={{ marginTop: 14, background: "#EFE6C9", borderRadius: 8, padding: 10, fontSize: 11.5, color: TC.inkSoft }} className={urdu ? "rb-urdu" : ""}>{t("labourNote")}</div>
        )}

        <div style={{ marginTop: 16, borderTop: "2px dashed " + TC.paperLine, paddingTop: 12 }}>
          <Field label={t("discount")}>
            <input type="number" inputMode="decimal" value={discountInput} onChange={function (ev) { setDiscountInput(ev.target.value); }} placeholder="0" style={rbInput()} />
          </Field>
          <TotalRow label={t("totalBill")} value={rbMoney(totalBill)} bold />
          <label style={{ display: "flex", alignItems: "center", gap: 8, margin: "10px 0", cursor: "pointer" }}>
            <input type="checkbox" checked={paidInFull} onChange={function (ev) { setPaidInFull(ev.target.checked); }} style={{ width: 16, height: 16, accentColor: TC.success }} />
            <span style={{ fontSize: 12.5, color: TC.ink, fontWeight: 600 }} className={urdu ? "rb-urdu" : ""}>{t("paidInFull")}</span>
          </label>
          {!paidInFull ? (
            <Field label={t("advance")}>
              <input type="number" inputMode="decimal" value={advanceInput} onChange={function (ev) { setAdvanceInput(ev.target.value); }} placeholder="0" style={rbInput()} />
            </Field>
          ) : null}
          <TotalRow label={t("dues")} value={rbMoney(dues)} accent={dues > 0 ? TC.stamp : TC.success} />
        </div>
      </div>

      {missingDesc ? (
        <div style={{ marginTop: 10, padding: "9px 11px", borderRadius: 8, background: "rgba(192,57,43,0.15)", border: "1px solid " + TC.stamp, color: TC.stamp, fontSize: 12, fontWeight: 600, textAlign: "center" }}>Har line ki Description chunein (Room, Baramda, Kitchen ...)</div>
      ) : null}
      {missingSize ? (
        <div style={{ marginTop: 10, padding: "9px 11px", borderRadius: 8, background: "rgba(192,57,43,0.15)", border: "1px solid " + TC.stamp, color: TC.stamp, fontSize: 12, fontWeight: 600, textAlign: "center" }}>Extra Garder / Extra Slab ka size list se chunein</div>
      ) : null}
      {amountInvalid ? (
        <div style={{ marginTop: 10, padding: "9px 11px", borderRadius: 8, background: "rgba(192,57,43,0.15)", border: "1px solid " + TC.stamp, color: TC.stamp, fontSize: 12, fontWeight: 600, textAlign: "center" }}>{t("rateRequired")}</div>
      ) : null}
      {stockBlocked ? (
        <div style={{ marginTop: 10, padding: "9px 11px", borderRadius: 8, background: "rgba(192,57,43,0.15)", border: "1px solid " + TC.stamp, color: TC.stamp, fontSize: 12, fontWeight: 600 }}>
          <div style={{ textAlign: "center", marginBottom: 4 }}>{t("stockShortSave")}</div>
          {stockShortList.map(function (x) {
            return <div key={x.category + x.variant} style={{ fontSize: 11, fontWeight: 600 }}>{variantLabel(t, x.category, x.variant)} &mdash; {t("qty")} {x.want}, {t("available")} {x.have}</div>;
          })}
        </div>
      ) : null}
      <button onClick={handleSave} disabled={!canSave} style={{
        width: "100%", marginTop: 16, padding: "14px", borderRadius: 10, border: "none",
        background: canSave ? TC.stamp : "#4A4638", color: TC.cream, fontSize: 14.5, fontWeight: 700,
        cursor: canSave ? "pointer" : "not-allowed", display: "flex", alignItems: "center", justifyContent: "center", gap: 8
      }} className={urdu ? "rb-urdu" : ""}>
        <Ico name={submitting ? "loader" : "check"} size={16} className={submitting ? "rb2-spin" : ""} />
        {isEditing ? t("updateBill") : t("saveSale")}
      </button>

      {garderTableFor ? (
        <RbExtraGarderTable t={t} variantsFor={variantsFor} remainingFor={remainingFor}
          onClose={function () { setGarderTableFor(null); }}
          onSave={function (list) {
            var rid = garderTableFor;
            setRows(function (r) {
              var out = [];
              r.forEach(function (row) {
                if (row.id !== rid) { out.push(row); return; }
                list.forEach(function (x) { out.push({ id: rbUid(), category: "garden", variant: x.variant, pick: "Extra Garder", desc: variantLabel(t, "garden", x.variant), qty: x.qty, length: x.variant, width: "", rate: x.rate }); });
              });
              return out;
            });
            setGarderTableFor(null);
          }} />
      ) : null}
      {pickerOpen ? (
        <ItemPickerModal t={t} lang={lang} remainingFor={remainingFor} variantsFor={variantsFor}
          pickedQty={function (c2, v2) { return mode === "piece" ? Math.max(0, rowsQtyFor(c2, v2) - backFromEdit(c2, v2)) : 0; }}
          onPick={addFromStock} onClose={function () { setPickerOpen(false); }} />
      ) : null}
    </div>
  );
}
/* ---------------- stock ---------------- */
function BillsSummaryCard(p) { var t = p.t; var rg = React.useState({ preset: "today" }), range = rg[0], setRange = rg[1]; var rb = resolveRange(range); var sales = (p.sales || []).filter(function (bs) { return inDateRange(bs.date, rb.from, rb.to); }); var cs = React.useState(false), showCust = cs[0], setShowCust = cs[1]; var byCust = {}; sales.forEach(function (x) { var raw = String(x.customerName || "-").trim(); var k = raw.toLowerCase(); if (!byCust[k]) byCust[k] = { name: raw, count: 0, total: 0, received: 0, dues: 0, opening: 0 }; if (x.isOpening) { byCust[k].opening += Number(x.dues || 0); } else { byCust[k].count += 1; byCust[k].total += Number(x.totalBill || 0); byCust[k].received += Number(x.advance || 0); } byCust[k].dues += Number(x.dues || 0); }); var custList = Object.keys(byCust).map(function (k) { return byCust[k]; }).sort(function (m, n) { return (n.dues - m.dues) || (n.total - m.total); }); var realSales = sales.filter(function (x) { return !x.isOpening; }); var totalBill = realSales.reduce(function (s, x) { return s + Number(x.totalBill || 0); }, 0); var totalReceived = realSales.reduce(function (s, x) { return s + Number(x.advance || 0); }, 0); var totalDue = sales.reduce(function (s, x) { return s + Number(x.dues || 0); }, 0); return ( <div style={{ background: TC.paper, borderRadius: 10, padding: 12, marginBottom: 14 }}> <div className="rb-display" style={{ fontSize: 12, color: TC.inkSoft, fontWeight: 600, marginBottom: 8 }}>{t("billsSummary")}</div> <RangeFilter t={t} range={range} onChange={setRange} /> <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 4 }}> <StatBlock label={t("billsCount")} value={realSales.length} bold /> <StatBlock label={t("billsTotal")} value={"Rs " + rbMoney(totalBill)} bold /> <StatBlock label={t("billsReceived")} value={"Rs " + rbMoney(totalReceived)} bold color={TC.success} /> <StatBlock label={t("billsDue")} value={"Rs " + rbMoney(totalDue)} bold color={totalDue > 0 ? TC.stamp : TC.success} /> </div>
      <div style={{ marginTop: 10, borderTop: "1px dashed " + TC.paperLine, paddingTop: 8 }}>
        <button onClick={function () { setShowCust(!showCust); }} style={{ width: "100%", padding: "7px", borderRadius: 6, border: "1.5px solid " + TC.paperLine, background: "transparent", color: TC.inkSoft, fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}>{showCust ? "▲" : "▼"} {t("byCustomer")} ({custList.length})</button>
        {showCust ? (
          <div style={{ maxHeight: 230, overflowY: "auto", marginTop: 6 }}>
            {custList.length === 0 ? ( <div style={{ fontSize: 11, color: TC.concrete, textAlign: "center", padding: "6px 0" }}>{t("noEntriesRange")}</div> ) : custList.map(function (c) {
              return (
                <div key={c.name} onClick={function () { if (p.onOpenCustomer) p.onOpenCustomer(c.name); }} style={{ padding: "6px 0", borderBottom: "1px dashed " + TC.paperLine, cursor: "pointer" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: TC.ink }}>{c.name}</span>
                    <span className="rb-mono" style={{ fontSize: 12, fontWeight: 700, color: TC.ink, whiteSpace: "nowrap" }}>Rs {rbMoney(c.total)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, marginTop: 2, gap: 8 }}>
                    <span style={{ color: TC.inkSoft }}>{c.count} {t("billsCount")}</span>
                    <span style={{ whiteSpace: "nowrap" }}><span style={{ color: TC.success }}>{t("billsReceived")} {rbMoney(c.received)}</span> <span style={{ color: TC.concrete }}>·</span> <span style={{ color: c.dues > 0 ? TC.stamp : TC.inkSoft }}>{t("dues")} {rbMoney(c.dues)}</span></span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
      </div> ); } function CustomerLedgerModal(p) {
  var t = p.t, name = p.name, onOpen = p.onOpen;
  var lgS = React.useState(false), ledgerOpen = lgS[0], setLedgerOpen = lgS[1];
  var list = (p.sales || []).slice().sort(function (x, y) { return String(x.date || "").localeCompare(String(y.date || "")); });
  var totalAll = 0, receivedAll = 0, duesAll = 0, openingAll = 0, billCount = 0;
  list.forEach(function (s) {
    duesAll += Number(s.dues || 0);
    if (s.isOpening) { openingAll += Number(s.dues || 0); return; }
    billCount += 1; totalAll += Number(s.totalBill || 0); receivedAll += Number(s.advance || 0);
  });
  var goods = {};
  list.forEach(function (s) {
    (s.items || []).forEach(function (it) {
      if (!it.category || it.category === "custom") return;
      if (it.variant === "" || it.variant === null || it.variant === undefined) return;
      var k = it.category + "|" + it.variant;
      goods[k] = (goods[k] || 0) + (Number(it.qty) || 0);
    });
  });
  var goodsList = Object.keys(goods).map(function (k) { var pr = k.split("|"); return { category: pr[0], variant: pr[1], qty: goods[k] }; })
    .sort(function (m, n) { return String(m.category).localeCompare(String(n.category)) || (Number(m.variant) - Number(n.variant)); });
  return (
    <ModalShell onClose={p.onClose} title={name}>
      <RbLedgerButton onClick={function () { setLedgerOpen(true); }} label="Poora ledger (har len-den, baqi ke saath)" />
      {ledgerOpen ? <RbCustomerLedger t={t} name={name} onClose={function () { setLedgerOpen(false); }} /> : null}
      <div style={{ background: TC.paper, borderRadius: 8, padding: 10, marginBottom: 10 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4 }}>
          <StatBlock label={t("billsTotal")} value={"Rs " + rbMoney(totalAll)} bold />
          <StatBlock label={t("billsReceived")} value={"Rs " + rbMoney(receivedAll)} bold color={TC.success} />
          <StatBlock label={t("dues")} value={"Rs " + rbMoney(duesAll)} bold color={duesAll > 0 ? TC.stamp : TC.success} />
        </div>
        {openingAll ? (
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, marginTop: 6, borderTop: "1px dashed " + TC.paperLine, paddingTop: 5 }}>
            <span style={{ color: TC.inkSoft }}>{t("openingBalance")}</span>
            <span className="rb-mono" style={{ fontWeight: 700, color: openingAll > 0 ? TC.stamp : TC.success }}>{openingAll < 0 ? "-" : ""}Rs {rbMoney(Math.abs(openingAll))}</span>
          </div>
        ) : null}
        <div style={{ fontSize: 10, color: TC.inkSoft, textAlign: "center", marginTop: 6 }}>{billCount} {t("billsCount")}</div>
      </div>

      {goodsList.length > 0 ? (
        <div style={{ background: TC.paper, borderRadius: 8, padding: 10, marginBottom: 10 }}>
          <div className="rb-display" style={{ fontSize: 11.5, color: TC.inkSoft, fontWeight: 700, marginBottom: 6 }}>{t("goodsTaken")}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3px 10px" }}>
            {goodsList.map(function (g) {
              return (
                <div key={g.category + g.variant} style={{ display: "flex", justifyContent: "space-between", fontSize: 11, gap: 6 }}>
                  <span style={{ color: TC.inkSoft }}>{variantLabel(t, g.category, g.variant)}</span>
                  <span className="rb-mono" style={{ fontWeight: 700, color: TC.ink }}>{g.qty}</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {list.length === 0 ? (
        <div style={{ fontSize: 12, color: "#A39C8A", textAlign: "center", padding: "16px 0" }}>{t("noBills")}</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {list.map(function (s) {
            var pays = (s.payments || []).slice().sort(function (x, y) { return String(x.date || "").localeCompare(String(y.date || "")); });
            return (
              <div key={s.id} style={{ background: TC.paper, borderRadius: 8, padding: "10px 12px" }}>
                <div onClick={function () { if (!s.isOpening) onOpen(s); }} style={{ cursor: s.isOpening ? "default" : "pointer" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                    <span className="rb-mono" style={{ fontSize: 11.5, color: TC.inkSoft }}>{s.isOpening ? t("openingTag") : "#" + s.serial} · {rbDate(s.date)}</span>
                    <span className="rb-mono" style={{ fontSize: 12.5, fontWeight: 700, color: TC.ink }}>Rs {rbMoney(s.totalBill || 0)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, marginTop: 3, gap: 8 }}>
                    <span style={{ color: TC.inkSoft }}>{s.isOpening ? (s.openingDir === "adv" ? t("openingCustAdv") : t("openingCustDue")) : (s.type === "cash" ? t("cashSale") : t("customizedSale"))}</span>
                    <span style={{ whiteSpace: "nowrap" }}><span style={{ color: TC.success }}>{t("billsReceived")} {rbMoney(s.advance || 0)}</span> <span style={{ color: TC.concrete }}>·</span> <span style={{ color: (s.dues || 0) > 0 ? TC.stamp : TC.inkSoft }}>{t("dues")} {rbMoney(s.dues || 0)}</span></span>
                  </div>
                </div>
                {pays.length > 0 ? (
                  <div style={{ marginTop: 6, borderTop: "1px dashed " + TC.paperLine, paddingTop: 5 }}>
                    <div style={{ fontSize: 9.5, color: TC.concrete, fontWeight: 700, marginBottom: 2 }}>{t("paymentsList")}</div>
                    {pays.map(function (pay, idx) {
                      return (
                        <div key={pay.id || idx} style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, padding: "1px 0", gap: 8 }}>
                          <span className="rb-mono" style={{ color: TC.inkSoft }}>{rbDate(pay.date)}</span>
                          <span className="rb-mono" style={{ fontWeight: 700, color: TC.success, whiteSpace: "nowrap" }}>+{rbMoney(pay.amount || 0)}{(Number(pay.discount) || 0) > 0 ? " · " + t("discount") + " " + rbMoney(pay.discount) : ""}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
}
/* labour ke khate / ledger ki chhat wali line: chhat fotwari ki tafseel + edit (labour ki mazdoori isi par) */
function RbChhatFotEdit(p) {
  var api = window.rbChhatApi;
  var a = React.useState(false), open = a[0], setOpen = a[1];
  var b = React.useState(""), val = b[0], setVal = b[1];
  if (!api || !p.saleId) return null;
  var inf = api.info(p.saleId); if (!inf) return null;
  var s = inf.sale, has = rbHasChhatFot(s), cur = has ? Number(s.chhatFot) : inf.auto;
  var over = inf.bill !== null && cur > inf.bill + 0.001;
  var isAdmin = api.role === "admin";
  function startEdit() { setVal(has ? String(s.chhatFot) : String(inf.auto || "")); setOpen(true); }
  if (!isAdmin && !p.allowUser) return null; /* Admin: Ledger mein; User: Labour khate mein */
  if (p.inline && !open) return (
    <span className="no-print" data-html2canvas-ignore="true" onClick={function (e) { e.stopPropagation(); }} style={{ marginInlineStart: 5, whiteSpace: "nowrap" }}>
      {has ? <span style={{ fontSize: 9, color: "#999" }}>(slab {rbMoney2(inf.auto)}) </span> : null}
      <button type="button" onClick={startEdit} style={{ padding: "0 6px", borderRadius: 4, border: "1px solid #1F3F8A", background: "#fff", color: "#1F3F8A", fontSize: 9.5, fontWeight: 700, cursor: "pointer", lineHeight: 1.5 }}>Edit</button>
      {has && isAdmin ? <button type="button" onClick={function () { if (window.confirm("Edit fot (" + rbMoney2(s.chhatFot) + ") hata kar slab fot (" + rbMoney2(inf.auto) + ") par wapas?")) api.set(s.id, ""); }} style={{ marginInlineStart: 4, padding: "0 6px", borderRadius: 4, border: "1px solid #B0262B", background: "#fff", color: "#B0262B", fontSize: 9.5, fontWeight: 700, cursor: "pointer", lineHeight: 1.5 }}>Delete</button> : null}
    </span>
  );
  return (
    <div className="no-print" data-html2canvas-ignore="true" onClick={function (e) { e.stopPropagation(); }} style={{ marginTop: 4, fontFamily: "Arial, sans-serif", whiteSpace: "normal" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontSize: has ? 10 : 12.5, color: has ? "#888" : "#222", fontWeight: has ? 500 : 800 }}>Slab fot: {rbMoney2(inf.auto)}</span>
        {has ? <span style={{ fontSize: 14.5, color: over ? "#B0262B" : "#1F3F8A", fontWeight: 800 }}>Edit fot: {rbMoney2(s.chhatFot)}</span> : null}
        {open ? null : <button type="button" onClick={function () { setVal(has ? String(s.chhatFot) : String(inf.auto || "")); setOpen(true); }} style={{ padding: "3px 9px", borderRadius: 6, border: "none", background: "#1F3F8A", color: "#fff", fontSize: 10.5, fontWeight: 700, cursor: "pointer" }}>Edit</button>}
      </div>
      {open ? (
        <div style={{ marginTop: 5 }}>
          <div style={{ display: "flex", gap: 5 }}>
            <input type="number" inputMode="decimal" value={val} onChange={function (e) { setVal(e.target.value); }} placeholder="Edit fot" style={{ flex: 1, minWidth: 0, padding: "7px 8px", borderRadius: 6, border: "1.5px solid #9DB0D6", fontSize: 14, fontWeight: 700, color: "#111", background: "#fff" }} />
            <button type="button" disabled={!(Number(val) > 0)} onClick={function () { api.set(s.id, val); setOpen(false); }} style={{ padding: "7px 12px", borderRadius: 6, border: "none", background: Number(val) > 0 ? "#1E7A3C" : "#AAB3C2", color: "#fff", fontSize: 12, fontWeight: 800, cursor: "pointer" }}>Save</button>
            <button type="button" onClick={function () { setOpen(false); }} style={{ padding: "7px 9px", borderRadius: 6, border: "1px solid #9DB0D6", background: "#fff", color: "#1F3F8A", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}>Band</button>
          </div>
          {has && isAdmin ? <button type="button" onClick={function () { api.set(s.id, ""); setOpen(false); }} style={{ marginTop: 4, padding: "5px 9px", borderRadius: 6, border: "1px solid #888", background: "#fff", color: "#444", fontSize: 10.5, fontWeight: 700, cursor: "pointer" }}>Edit fot hatayein</button> : null}
        </div>
      ) : null}
    </div>
  );
}
function rbMoney2(n) { return (Math.round((Number(n) || 0) * 100) / 100).toLocaleString("en-US", { maximumFractionDigits: 2 }); }
/* ---------- Urdu naam ke saath English naam (Bills list) ----------
   Bill par naam Urdu mein likha ho (jaise اکرم) to list mein saath English (Akram) bhi aaye.
   Sirf dikhane ke liye - asal naam / data bilkul nahi badalta. */
var RB_UR_RE = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;
function rbHasUrdu(s) { return RB_UR_RE.test(String(s || "")); }
function rbUrNorm(w) {
  return String(w || "")
    .replace(/[ً-ٰٟـ​-‏۪-ۭٕٔ]/g, "")
    .replace(/[يى]/g, "ی").replace(/ك/g, "ک")
    .replace(/[هةۃە]/g, "ہ").replace(/أ|إ/g, "ا");
}
var RB_UR_NAMES = (function () {
  var raw = "محمد:Muhammad|محمود:Mehmood|احمد:Ahmad|علی:Ali|اکرم:Akram|اسلم:Aslam|اشرف:Ashraf|ارشد:Arshad|امجد:Amjad|انور:Anwar|اصغر:Asghar|اکبر:Akbar|افضل:Afzal|اعظم:Azam|اقبال:Iqbal|الطاف:Altaf|امتیاز:Imtiaz|اعجاز:Ijaz|اظہر:Azhar|اسد:Asad|اسماعیل:Ismail|ابراہیم:Ibrahim|اسحاق:Ishaq|ادریس:Idrees|الیاس:Ilyas|ایوب:Ayub|اویس:Owais|انیس:Anees|ارسلان:Arsalan|احسان:Ehsan|اختر:Akhtar|اشفاق:Ishfaq|افتخار:Iftikhar|اللہ:Allah|بخش:Bakhsh|بشیر:Bashir|بشارت:Basharat|بلال:Bilal|بابر:Babar|باقر:Baqir|پرویز:Pervaiz|تنویر:Tanveer|توقیر:Tauqeer|طارق:Tariq|طاہر:Tahir|طیب:Tayyab|ثاقب:Saqib|ثناء:Sana|جاوید:Javed|جمیل:Jameel|جمال:Jamal|جعفر:Jafar|جہانگیر:Jahangir|جبار:Jabbar|حسن:Hassan|حسین:Hussain|حسنین:Hasnain|حامد:Hamid|حمید:Hameed|حنیف:Hanif|حبیب:Habib|حفیظ:Hafeez|حافظ:Hafiz|حاجی:Haji|حیدر:Haider|حمزہ:Hamza|حق:Haq|حسیب:Haseeb|خالد:Khalid|خلیل:Khalil|خان:Khan|خورشید:Khursheed|خادم:Khadim|خضر:Khizar|دلاور:Dilawar|دلشاد:Dilshad|دین:Din|الدین:Uddin|ذوالفقار:Zulfiqar|ذیشان:Zeeshan|ذاکر:Zakir|رفیق:Rafiq|رشید:Rasheed|رزاق:Razzaq|رحمان:Rehman|رحمن:Rehman|رحیم:Raheem|رمضان:Ramzan|ریاض:Riaz|رضا:Raza|رضوان:Rizwan|رانا:Rana|رئیس:Raees|رحمت:Rehmat|راشد:Rashid|رب:Rab|رسول:Rasool|زاہد:Zahid|زبیر:Zubair|زمان:Zaman|زاہد:Zahid|زین:Zain|ساجد:Sajid|سجاد:Sajjad|سرفراز:Sarfraz|سلیم:Saleem|سلمان:Salman|سعید:Saeed|سعد:Saad|سہیل:Sohail|سکندر:Sikandar|سرور:Sarwar|سلطان:Sultan|ستار:Sattar|سمیع:Sami|سفیان:Sufyan|شاہد:Shahid|شہزاد:Shahzad|شفیق:Shafiq|شریف:Sharif|شوکت:Shaukat|شبیر:Shabbir|شاہ:Shah|شیر:Sher|شیخ:Sheikh|شہباز:Shahbaz|شکیل:Shakeel|شفقت:Shafqat|شمشاد:Shamshad|شعیب:Shoaib|شوکت:Shaukat|صابر:Sabir|صادق:Sadiq|صدیق:Siddique|صفدر:Safdar|صغیر:Sagheer|صاحب:Sahib|صوفی:Sufi|ضیاء:Zia|ضیا:Zia|ظفر:Zafar|ظہور:Zahoor|ظہیر:Zaheer|عباس:Abbas|عبداللہ:Abdullah|عثمان:Usman|عمر:Umar|عمران:Imran|عرفان:Irfan|عامر:Aamir|عادل:Adil|عارف:Arif|عاصم:Asim|عاشق:Ashiq|عزیز:Aziz|عظیم:Azeem|عتیق:Atiq|عطاء:Ata|عطا:Ata|عنایت:Inayat|عاطف:Atif|عابد:Abid|عدنان:Adnan|علم:Alam|عالم:Alam|غلام:Ghulam|غفور:Ghafoor|غوث:Ghaus|غفار:Ghaffar|غنی:Ghani|فاروق:Farooq|فیاض:Fayaz|فیصل:Faisal|فرحان:Farhan|فہد:Fahad|فضل:Fazal|فرید:Fareed|فدا:Fida|فقیر:Faqeer|فرمان:Farman|قاسم:Qasim|قادر:Qadir|قیصر:Qaiser|قمر:Qamar|قاری:Qari|قریشی:Qureshi|کامران:Kamran|کاشف:Kashif|کریم:Karim|کلیم:Kaleem|کرامت:Karamat|کمبوہ:Kamboh|کھوکھر:Khokhar|گل:Gul|گلزار:Gulzar|گجر:Gujjar|لیاقت:Liaqat|لطیف:Latif|مجید:Majeed|محبوب:Mehboob|مقبول:Maqbool|منظور:Manzoor|منیر:Munir|مشتاق:Mushtaq|مختار:Mukhtar|مظہر:Mazhar|ممتاز:Mumtaz|مبشر:Mubashir|مدثر:Mudassar|مصطفی:Mustafa|مرتضی:Murtaza|معین:Moin|مسعود:Masood|ملک:Malik|میاں:Mian|میاں:Mian|مہر:Mehar|مرزا:Mirza|مولوی:Molvi|مولانا:Maulana|ماسٹر:Master|مستری:Mistri|منشی:Munshi|مجاہد:Mujahid|ناصر:Nasir|نذیر:Nazir|نصیر:Naseer|نواز:Nawaz|نعیم:Naeem|ندیم:Nadeem|نوید:Naveed|نثار:Nisar|نور:Noor|نبی:Nabi|نیاز:Niaz|نسیم:Naseem|نعمان:Noman|نذر:Nazar|نیازی:Niazi|واجد:Wajid|وسیم:Waseem|وقاص:Waqas|وحید:Waheed|وارث:Waris|ولی:Wali|وٹو:Wattoo|یوسف:Yousaf|یونس:Younas|یاسر:Yasir|یاسین:Yaseen|یعقوب:Yaqoob|یار:Yar|ہارون:Haroon|ہاشم:Hashim|ہمایوں:Humayun|ہاشمی:Hashmi|چوہدری:Chaudhry|چودھری:Chaudhry|چوھدری:Chaudhry|بھٹی:Bhatti|جٹ:Jutt|جٹّ:Jutt|ارائیں:Arain|راجپوت:Rajput|بلوچ:Baloch|سیال:Sial|انصاری:Ansari|اعوان:Awan|سید:Syed|ڈوگر:Dogar|سندھو:Sandhu|چیمہ:Cheema|باجوہ:Bajwa|جوئیہ:Joiya|لنگاہ:Langah|بھائی:Bhai|ٹھیکیدار:Thekedar|ٹھیکےدار:Thekedar|ڈاکٹر:Doctor|انجینئر:Engineer|استاد:Ustad|والا:Wala|والے:Wale|ولد:Walad|بن:Bin|مسجد:Masjid|سکول:School|اسکول:School|مدرسہ:Madrasa|ہوٹل:Hotel|دکان:Dukan|کالونی:Colony|چک:Chak|نمبر:Number|بستی:Basti|چوک:Chowk|روڈ:Road|بازار:Bazar|اڈا:Adda|اڈہ:Adda|کوٹ:Kot|رنگپور:Rangpur|ہمت:Himmat|لیہ:Layyah|بھکر:Bhakkar|منڈی:Mandi|ڈیرہ:Dera|چاچا:Chacha|ماموں:Mamu|بابا:Baba|سیٹھ:Seth|ممبر:Member|کونسلر:Councillor|نمبردار:Numberdar|زمیندار:Zamindar|پیر:Pir|ابو:Abu|میر:Mir|مہتاب:Mehtab|آصف:Asif|آفتاب:Aftab|آزاد:Azad|امین:Amin|ایاز:Ayaz|اسامہ:Usama|احمر:Ahmar|ابرار:Abrar|اشتیاق:Ishtiaq|اسرار:Israr|انعام:Inam|اکمل:Akmal|اجمل:Ajmal|اقرار:Iqrar|اظہار:Izhar|جان:Jan|جنید:Junaid|جلیل:Jaleel|حماد:Hammad|خرم:Khurram|راحیل:Raheel|رؤف:Rauf|رءوف:Rauf|سرور:Sarwar|شاہین:Shaheen|شاکر:Shakir|صفی:Safi|طفیل:Tufail|عقیل:Aqeel|عمیر:Umair|فرخ:Farrukh|قدیر:Qadeer|کاظم:Kazim|مبین:Mubeen|مظفر:Muzaffar|مقصود:Maqsood|منصور:Mansoor|نوشاد:Naushad|نجیب:Najeeb|نصر:Nasar|وزیر:Wazir|یامین:Yameen|یحیی:Yahya|سیف:Saif|سمیر:Sameer|شان:Shan|ٹرالی:Trolley|ٹریکٹر:Tractor|مکان:Makan|نظام:Nizam|گلشن:Gulshan|دتہ:Ditta|ڈتہ:Ditta|بختاور:Bakhtawar|نصراللہ:Nasrullah|ربنواز:Rab Nawaz|شیرباز:Sher Baz|ٹیپو:Tipu|خدا:Khuda|امام:Imam|دوست:Dost|نیک:Naik|عیسی:Essa|موسی:Musa|اسماعیل:Ismail|عید:Eid|گامن:Gaman|اللہ یار:Allah Yar|منظر:Manzar|نجف:Najaf|ریحان:Rehan|حارث:Haris|عاقب:Aqib|مزمل:Muzammil|انس:Anas|عبید:Ubaid|حمایت:Himayat|برکت:Barkat|نعمت:Naimat|دولت:Daulat|صدیقی:Siddiqui|خوشی:Khushi|سردار:Sardar|نواب:Nawab|بادشاہ:Badshah|فوجی:Fauji|ڈرائیور:Driver|وانڈا:Wanda|شیعہ:Shia";
  var m = {}; raw.split("|").forEach(function (p) { var i = p.indexOf(":"); if (i > 0) m[rbUrNorm(p.slice(0, i))] = p.slice(i + 1); }); return m;
})();
/* Version 347: Urdu mein likhe aam lafz ki durust English (کیش سیل = Cash Sale, فیکٹری = Factory) */
"کیش:Cash|سیل:Sale|فیکٹری:Factory|فیکٹر:Factory|نقد:Naqad|ادھار:Udhar|دکان:Dukan|گھر:Ghar|شاپ:Shop|سٹور:Store|سائٹ:Site|پلاٹ:Plot|ٹھیکیدار:Thekedar|مستری:Mistri|کمبوہ:Kamboh|ملک:Malik|سید:Syed|شاہ:Shah|میاں:Mian|راجہ:Raja|راؤ:Rao|سردار:Sardar|چوہدری:Chaudhry|بھٹی:Bhatti|آرائیں:Arain|گجر:Gujjar|اعوان:Awan|قریشی:Qureshi|بلوچ:Baloch|جٹ:Jutt|صاحب:Sahib|بھائی:Bhai|حاجی:Haji|ماسٹر:Master|ڈاکٹر:Doctor|پارٹی:Party|کمپنی:Company|ریاست:Riasat|طالب:Talib|احسن:Ahsan|دانش:Danish|شفیع:Shafi|فیصل:Faisal|وقاص:Waqas|کامران:Kamran|جنید:Junaid|عدنان:Adnan|فرحان:Farhan|ماجد:Majid|مجید:Majeed|حامد:Hamid|صادق:Sadiq|ناصر:Nasir|نصیر:Naseer|یاسر:Yasir|عاطف:Atif|عقیل:Aqeel|خرم:Khurram|کاشف:Kashif|واجد:Wajid|لیاقت:Liaqat|مشتاق:Mushtaq|ممتاز:Mumtaz|گلزار:Gulzar|غفور:Ghafoor|غفار:Ghaffar|قیوم:Qayyum|لطیف:Latif|رؤف:Rauf|طفیل:Tufail|منصور:Mansoor|مقبول:Maqbool|منظور:Manzoor|مسعود:Masood|مختار:Mukhtar|مبارک:Mubarak|عنایت:Inayat|وارث:Waris|ایاز:Ayaz|یعقوب:Yaqoob|محسن:Mohsin|ولید:Waleed|ارشاد:Irshad|جمشید:Jamshed|عابد:Abid|کلیم:Kaleem|ہارون:Haroon|امیر:Ameer|نثار:Nisar|نعمان:Noman|فضل:Fazal|الہی:Ilahi|یاسین:Yasin|عمیر:Umair|فرید:Fareed|وحید:Waheed|آصف:Asif|تحسین:Tahseen|شیراز:Sheraz|عمار:Ammar|حارث:Haris|حماد:Hammad|فہد:Fahad|طلحہ:Talha|معین:Moin|مبشر:Mubashir|مدثر:Mudassar|مزمل:Muzammil|منیر:Munir|نادر:Nadir|عزیر:Uzair|اسامہ:Usama|ریحان:Rehan|برکت:Barkat|رحمت:Rehmat|سخاوت:Sakhawat|کرم:Karam".split("|").forEach(function (p) { var i = p.indexOf(":"); if (i > 0) RB_UR_NAMES[rbUrNorm(p.slice(0, i))] = p.slice(i + 1); });
function rbUrWordGuess(w) {
  /* lughat mein na ho to huroof se andaza */
  var C = { "ب": "b", "پ": "p", "ت": "t", "ٹ": "t", "ث": "s", "ج": "j", "چ": "ch", "ح": "h", "خ": "kh", "د": "d", "ڈ": "d", "ذ": "z", "ر": "r", "ڑ": "r", "ز": "z", "ژ": "zh", "س": "s", "ش": "sh", "ص": "s", "ض": "z", "ط": "t", "ظ": "z", "غ": "gh", "ف": "f", "ق": "q", "ک": "k", "گ": "g", "ل": "l", "م": "m", "ن": "n", "ں": "n" };
  var ch = Array.from(w), out = [], last = ""; /* last: "c" consonant, "v" vowel */
  function cons(s) { if (last === "c" && out.length === 1) out.push("a"); out.push(s); last = "c"; }
  function vow(s) { out.push(s); last = "v"; }
  for (var i = 0; i < ch.length; i++) {
    var c = ch[i], first = i === 0, end = i === ch.length - 1;
    if (C[c]) { if (last === "c" && i >= 2 && out.length >= 2 && /[bcdfghjklmnpqrstvwxyz]$/.test(out[out.length - 1]) && /[bcdfghjklmnpqrstvwxyz]$/.test(out[out.length - 2] || "")) out.push("a"); cons(C[c]); continue; }
    if (c === "ھ") { out.push("h"); continue; }
    if (c === "ا") { vow(first ? "a" : "a"); continue; }
    if (c === "آ") { vow("aa"); continue; }
    if (c === "ع") { if (first) vow("a"); continue; }
    if (c === "و" || c === "ؤ") { if (first || last === "v") { out.push("w"); last = "c"; } else vow(end ? "o" : "o"); continue; }
    if (c === "ی" || c === "ئ") { if (first) { out.push("y"); last = "c"; } else vow(end ? "i" : "ee"); continue; }
    if (c === "ے" || c === "ۓ") { vow("e"); continue; }
    if (c === "ہ" || c === "ۂ") { if (end && last === "c") vow("a"); else cons("h"); continue; }
    if (c === "ء") continue;
    if (/[0-9۰-۹٠-٩]/.test(c)) { out.push(String("0123456789"["۰۱۲۳۴۵۶۷۸۹".indexOf(c)] || "0123456789"["٠١٢٣٤٥٦٧٨٩".indexOf(c)] || c)); last = ""; continue; }
  }
  return out.join("").replace(/eee+/g, "ee").replace(/aaa+/g, "aa");
}
function rbUrWord(w0) {
  var w = rbUrNorm(w0); if (!w) return "";
  if (!rbHasUrdu(w)) return w0;
  if (RB_UR_NAMES[w]) return RB_UR_NAMES[w];
  /* عبدالرحمان -> Abdul Rehman, عطاءاللہ -> Ata Ullah, نظام الدین -> Nizam Uddin */
  if (w.indexOf("عبد") === 0 && w.length > 4) { var r = w.slice(3).replace(/^ال/, ""); return "Abdul " + rbUrWord(r); }
  var al = rbUrNorm("اللہ"); if (w.length > al.length && w.slice(-al.length) === al) return rbUrWord(w.slice(0, -al.length)) + "ullah";
  var ud = rbUrNorm("الدین"); if (w.length > ud.length && w.slice(-ud.length) === ud) return rbUrWord(w.slice(0, -ud.length)) + " Uddin";
  var g = rbUrWordGuess(w); return g ? g.charAt(0).toUpperCase() + g.slice(1) : "";
}
var rbUrEnCache = {};
function rbUrduToEn(s) {
  s = String(s || ""); if (!rbHasUrdu(s)) return "";
  if (rbUrEnCache[s] != null) return rbUrEnCache[s];
  var ws = s.replace(/[،؛؟۔]/g, " ").split(/\s+/).map(rbUrWord).filter(Boolean), jw = [];
  /* انعام اللہ -> Inamullah (English mein ikatha) */
  /* lekin "اللہ بخش / اللہ دتہ / اللہ یار" alag naam hain - wahan nahi jorna */
  ws.forEach(function (w, i) { var nx = String(ws[i + 1] || ""); if (w === "Allah" && jw.length && !/ullah$/i.test(jw[jw.length - 1]) && !/^(Bakhsh|Ditta|Yar|Rakha|Wasaya|Dad|Diwaya|Jawaya)$/i.test(nx)) jw[jw.length - 1] += "ullah"; else jw.push(w); });
  var en = jw.join(" ").replace(/\s+/g, " ").trim();
  rbUrEnCache[s] = en; return en;
}
/* ---------- English naam ke saath Urdu naam (ulta) ----------
   Bill par naam English mein likha ho (jaise Akram) to list mein saath اکرم bhi aaye. Sirf dikhane ke liye. */
var RB_EN_UR = (function () {
  var m = {};
  Object.keys(RB_UR_NAMES).forEach(function (u) { var e = String(RB_UR_NAMES[u]).toLowerCase(); if (e.indexOf(" ") < 0 && !m[e]) m[e] = u; });
  var extra = "muhammad,mohammad,mohammed,muhammed,mohd,muhamad,mohamad,mhd,md:محمد|ahmed,ahmad:احمد|hussain,husain,hussein,hussnain:حسین|hassan,hasan:حسن|rehman,rahman,rehmaan:رحمان|chaudhry,chaudhary,chaudhri,choudhary,chohdry,ch:چوہدری|yousaf,yousuf,yusuf,yosaf:یوسف|younas,younis,yunus,yunas:یونس|fayaz,fayyaz,faiyaz:فیاض|rafiq,rafique,rafeeq:رفیق|mehboob,mahboob:محبوب|ramzan,ramazan,ramzaan:رمضان|usman,osman,usmaan:عثمان|umar,umer,omar:عمر|nazir,nazeer:نذیر|bashir,basheer:بشیر|saleem,salim:سلیم|naeem,naim:نعیم|jutt,jatt,jut:جٹ|sb,sahib,saab,sahab,sab:صاحب|bhai,bhae:بھائی|haji,hajji:حاجی|mehar,mehr,meher:مہر|raees,rais,raes:رئیس|ali,aly:علی|aslam,aslum:اسلم|akram,ikram:اکرم|imran,imraan:عمران|irfan,irfaan:عرفان|zeeshan,zishan:ذیشان|shahzad,shehzad:شہزاد|shahbaz,shehbaz:شہباز|abbas,abass:عباس|ghulam,gulam:غلام|rasool,rasul:رسول|nawaz,niwaz:نواز|iqbal,ikbal:اقبال|ishaq,ishaque:اسحاق|ijaz,ejaz,aijaz:اعجاز|ilyas,ilyaas:الیاس|ismail,ismaeel:اسماعیل|ibrahim,ibraheem:ابراہیم|siddique,siddiq,sadiq:صدیق|tariq,tarik:طارق|tahir,tahar:طاہر|zahid,zahid:زاہد|waseem,wasim:وسیم|naveed,navid:نوید|nadeem,nadim:ندیم|kareem,karim:کریم|majeed,majid:مجید|hameed,hamid:حمید|rasheed,rashid:رشید|jameel,jamil:جمیل|khalil,khaleel:خلیل|shakeel,shakil:شکیل|sohail,suhail:سہیل|qaiser,qaisar,kaiser:قیصر|qasim,kasim:قاسم|qadir,qadeer:قادر|asghar,asgar:اصغر|akbar,akber:اکبر|anwar,anwer:انور|arshad,arshed:ارشد|ashraf,ashref:اشرف|asif,aasif:آصف|aftab,aaftab:آفتاب|amir,aamir:عامر|arif,aarif:عارف|azam,azim:اعظم|mustafa,mustufa:مصطفی|murtaza,murtuza:مرتضی|zulfiqar,zulfikar:ذوالفقار|thekedar,thekidar,theekedar,thekadar,contractor:ٹھیکیدار|master,mstr:ماسٹر|doctor,dr:ڈاکٹر|engineer,engr:انجینئر|mistri,mistry:مستری|colony:کالونی|school:سکول|masjid,mosque:مسجد|hotel:ہوٹل|chak:چک|number,no:نمبر|road:روڈ|chowk,chok:چوک|adda,ada:اڈا|bazar,bazaar:بازار|wala,wala:والا|wale:والے|abdul:عبد|ullah,ulla,ulah:اللہ|uddin,udin,ud-din:الدین|bin:بن|walad,s/o:ولد|allah,alla:اللہ|ditta,data:دتہ|yar,yaar:یار|baksh,bakhsh,bux,bakhash:بخش|din,deen,dien:دین|noor,nur:نور|gul,gull:گل|khan,kahn:خان|malik,malick:ملک|mian,mia,miyan:میاں|rana:رانا|shah:شاہ|sher,shair:شیر|syed,sayed,said:سید|sheikh,shaikh,shekh:شیخ|hafiz,hafeez:حافظ|qari:قاری|molvi,maulvi,molvi:مولوی|maulana,molana:مولانا|kamboh,kambo:کمبوہ|bhatti,bhati:بھٹی|baloch,balouch:بلوچ|arain,araeen:ارائیں|rajput:راجپوت|awan:اعوان|gujjar,gujar:گجر|sajjad,sajad:سجاد|sajid,saajid:ساجد|riaz,riyaz:ریاض|fiaz,fyaz:فیاض|tufail,tofail:طفیل|zafar,zafer:ظفر|zia,ziya:ضیاء|himmat,himat:ہمت|rangpur,rangpoor:رنگپور|layyah,layya,leiah:لیہ|mehmood,mahmood,mahmud,mehmud:محمود|m:محمد|wanda,wandha:وانڈا|shia,shiya,shea:شیعہ|kazim,kazmi:کاظم|data:دتہ";
  extra.split("|").forEach(function (g) { var i = g.lastIndexOf(":"); var u = g.slice(i + 1); g.slice(0, i).split(",").forEach(function (e) { m[e] = u; }); });
  /* Version 347: aam lafz (Cash Sale = کیش سیل, Factory = فیکٹری) aur zyada naam - durust Urdu */
  "cash,kash,cesh:کیش|sale,sell,sel:سیل|factory,factry,fectory,factori,faktory:فیکٹری|shop:شاپ|store:سٹور|self:سیلف|use:یوز|home:ہوم|ghar:گھر|dukan,dukaan,dokan:دکان|wapda:واپڈا|government,govt:گورنمنٹ|office:آفس|site:سائٹ|plot:پلاٹ|house:ہاؤس|mill:مل|petrol:پٹرول|pump:پمپ|college:کالج|hospital:ہسپتال|madrasa,madrassa:مدرسہ|bank:بینک|mandi:منڈی|town:ٹاؤن|city:سٹی|block:بلاک|phase:فیز|gali,street:گلی|mohalla,muhalla:محلہ|basti:بستی|pind:پنڈ|kot:کوٹ|pur:پور|abad:آباد|walay,waly,waley:والے|nagar:نگر|sharif,shareef:شریف|ji:جی|sir:سر|nakad,naqad,naqd:نقد|udhar,udhaar:ادھار|party:پارٹی|company:کمپنی|traders,trader:ٹریڈرز|builders,builder:بلڈرز|brothers,bros:برادرز|general:جنرل|sons:سنز|and,&:اینڈ|new:نیو|old:اولڈ|mart:مارٹ|center,centre:سینٹر|bhatti:بھٹی|kamboh,kambo:کمبوہ|rajput:راجپوت|arain,araein,arayen:آرائیں|gujjar,gujar:گجر|awan:اعوان|malik:ملک|sheikh,shaikh:شیخ|syed,sayed,sayyed,syyed:سید|shah:شاہ|mian,mia:میاں|rana:رانا|rao:راؤ|raja:راجہ|sardar:سردار|baloch:بلوچ|khokhar:کھوکھر|sial:سیال|dogar:ڈوگر|bajwa:باجوہ|cheema:چیمہ|gondal:گوندل|warraich,waraich:وڑائچ|virk:ورک|sandhu:سندھو|mughal:مغل|qureshi,qurashi:قریشی|ansari:انصاری|hashmi:ہاشمی|bukhari:بخاری|gillani,gilani:گیلانی|niazi:نیازی|khattak:خٹک|joiya,joya:جوئیہ|wattoo,watto,wattu:وٹو|langah:لنگاہ|bhutta:بھٹہ|kharal:کھرل|dhudhi,dhuddi:دھودھی|naich:نائچ|lashari:لاشاری|bosan:بوسن|daha:ڈاہا|hiraj:ہراج|khichi:کھچی|sipra:سپرا|tiwana:ٹوانہ|noon:نون|chishti:چشتی|jatoi:جتوئی|hafeez:حفیظ|hafiz:حافظ|ahsan:احسن|danish:دانش|riasat,riyasat:ریاست|talib:طالب|shaukat,shoukat,shokat:شوکت|shafi,shafee:شفیع|shafique,shafiq:شفیق|faisal,faysal:فیصل|waqas,waqqas:وقاص|kamran:کامران|junaid:جنید|adnan:عدنان|farhan:فرحان|rehan,rayhan,raihan:ریحان|usama,osama:اسامہ|awais,owais,uwais:اویس|uzair:عزیر|ammar:عمار|haris:حارث|hammad:حماد|saad:سعد|fahad,fahd:فہد|talha:طلحہ|moin,moeen:معین|mubashir,mubasher:مبشر|mudassar,mudasir,mudassir:مدثر|muzammil:مزمل|munir,muneer:منیر|nadir:نادر|nasir:ناصر|yasir:یاسر|atif:عاطف|aqeel,aqil:عقیل|adeel,adil:عدیل|khurram:خرم|kashif:کاشف|wajid:واجد|majid:ماجد|majeed:مجید|hamid:حامد|hameed:حمید|rashid:راشد|rasheed:رشید|sajid:ساجد|sajjad:سجاد|zahid:زاہد|zahoor:ظہور|zaheer:ظہیر|zubair:زبیر|sadiq:صادق|siddique,siddiq:صدیق|karim,kareem:کریم|nazir,nazeer:نذیر|liaqat,liaquat:لیاقت|mushtaq:مشتاق|mumtaz:ممتاز|gulzar:گلزار|ghafoor,ghafor:غفور|ghaffar:غفار|sattar:ستار|jabbar:جبار|qayyum,qayum,qayoom:قیوم|latif,lateef:لطیف|rauf,raoof:رؤف|tufail:طفیل|sharafat:شرافت|nusrat:نصرت|ghazanfar:غضنفر|mansoor,mansur:منصور|maqbool:مقبول|manzoor:منظور|mehmood,mahmood,mehmod:محمود|masood:مسعود|mukhtar:مختار|mubarak:مبارک|sadaqat:صداقت|safdar:صفدر|sarfraz,sarfaraz:سرفراز|shamshad:شمشاد|sultan:سلطان|sikandar,sikander:سکندر|taj:تاج|tauqeer,toqeer:توقیر|ishtiaq:اشتیاق|ishfaq:اشفاق|inayat:عنایت|ehsan,ihsan:احسان|waris:وارث|wazir:وزیر|haq:حق|nabi:نبی|zaman:زمان|jan,jaan:جان|mir:میر|khizar,khizer:خضر|ayub,ayoub:ایوب|ayaz:ایاز|aziz,azeez:عزیز|yaqoob,yaqub:یعقوب|dilawar:دلاور|dilshad:دلشاد|nazar:نذر|akhtar,akhter:اختر|mohsin,muhsin:محسن|mehtab:مہتاب|shahid:شاہد|khalid:خالد|waleed:ولید|zia:ضیاء|irshad:ارشاد|saqib:ثاقب|sabir:صابر|babar,babur:بابر|bilal:بلال|jamshed,jamshaid:جمشید|khurshid,khursheed:خورشید|rizwan:رضوان|saeed,saed:سعید|haider,hyder:حیدر|abid:عابد|amjad:امجد|asim:عاصم|azhar:اظہر|javed,javaid:جاوید|kaleem,kalim:کلیم|haroon,harun:ہارون|tanveer,tanvir:تنویر|pervaiz,parvez,pervez:پرویز|sarwar:سرور|imtiaz:امتیاز|ameer:امیر|zafar:ظفر|gulfam:گلفام|nisar:نثار|israr:اسرار|asrar:اسرار|tasawar,tasawwar:تصور|safeer:سفیر|sameer,samir:سمیر|shan:شان|sheraz,shiraz:شیراز|noman,nauman:نعمان|furqan:فرقان|rehmat:رحمت|barkat:برکت|sakhawat:سخاوت|fazal,fazl:فضل|karam:کرم|ilahi,elahi:الہی|hussnain,hasnain:حسنین|mohsan:محسن|yasin,yaseen:یاسین|shabbir,shabir:شبیر|shahbaz:شہباز|umair:عمیر|sufyan,sufiyan:سفیان|subhan:سبحان|rehmatullah:رحمت اللہ|saifullah:سیف اللہ|asadullah:اسد اللہ|naseer:نصیر|nasrullah:نصر اللہ|ghulam:غلام|fareed,farid:فرید|waheed:وحید|tahir:طاہر|tariq:طارق|asif:آصف|jahangir:جہانگیر|tahseen:تحسین|ijaz,ejaz:اعجاز|inam,inaam,enam:انعام|hidayat,hadayat:ہدایت|atta,ata:عطاء|nemat,niamat,naimat,naemat:نعمت|aman:امان|habib,habeeb:حبیب|sana:ثناء|sabzi:سبزی|mandi:منڈی|kifayat:کفایت|hikmat:حکمت|izzat:عزت|sami:سمیع|naseeb:نصیب|qudrat:قدرت|faiz:فیض|anayat:عنایت".split("|").forEach(function (g) { var i = g.lastIndexOf(":"); var u = g.slice(i + 1); g.slice(0, i).split(",").forEach(function (e) { m[e] = u; }); });
  return m;
})();
function rbEnWordGuess(w) {
  /* lughat mein na ho to huroof se andaza */
  var D = [["kh", "خ"], ["gh", "غ"], ["sh", "ش"], ["ch", "چ"], ["th", "تھ"], ["ph", "پھ"], ["bh", "بھ"], ["dh", "دھ"], ["jh", "جھ"], ["kk", "ک"], ["zh", "ژ"], ["aa", "ا"], ["ee", "ی"], ["oo", "و"], ["ou", "و"], ["ai", "ے"], ["ay", "ے"]];
  var C = { b: "ب", p: "پ", t: "ت", j: "ج", d: "د", r: "ر", z: "ز", s: "س", f: "ف", q: "ق", k: "ک", g: "گ", l: "ل", m: "م", n: "ن", w: "و", v: "و", y: "ی", h: "ہ", x: "کس", c: "ک" };
  var out = "", i = 0, n = w.length, isV = function (c) { return "aeiou".indexOf(c) >= 0; };
  while (i < n) {
    var two = w.substr(i, 2), hit = null;
    for (var k = 0; k < D.length; k++) if (D[k][0] === two) { hit = D[k][1]; break; }
    if (hit) { if (i === 0 && "اےیو".indexOf(hit) >= 0) out += (hit === "ا" ? "آ" : "ا" + hit); else out += hit; i += 2; continue; }
    var c = w[i], first = i === 0, end = i === n - 1;
    if (c === w[i + 1] && !isV(c)) { i++; continue; } /* dohra harf ek dafa */
    if (isV(c)) {
      if (first) out += c === "o" || c === "u" ? "ا" : c === "e" ? "ای" : "ا";
      else if (end) out += c === "a" ? "ا" : c === "e" ? "ے" : c === "i" || c === "y" ? "ی" : "و";
      else if (c === "o" || c === "u") out += "و";
      else if (c === "a" && !isV(w[i + 1] || "") && i + 2 === n) out += "ا"; /* aakhri hissa: Kamran -> کمران */
      i++; continue;
    }
    if (c === "h" && end && out) { out += "ہ"; i++; continue; }
    if (c === "d" && w[i + 1] === "a" && !first) { out += "ڈ"; i++; continue; } /* "da" ho to ڈا (Wanda -> وانڈا) */
    out += C[c] || (/[0-9]/.test(c) ? c : ""); i++;
  }
  return out;
}
var rbEnUrCache = {};
function rbEnToUrdu(s) {
  s = String(s || ""); if (rbHasUrdu(s) || !/[a-z]/i.test(s)) return "";
  if (rbEnUrCache[s] != null) return rbEnUrCache[s];
  var ws = s.toLowerCase().replace(/[^a-z0-9\/\-\s]/g, " ").split(/\s+/).filter(Boolean), out = [];
  for (var i = 0; i < ws.length; i++) {
    var w = ws[i], u = RB_EN_UR[w];
    if (w === "abdul" && ws[i + 1]) { var nx = RB_EN_UR[ws[i + 1]] || rbEnWordGuess(ws[i + 1]); out.push("عبدال" + nx); i++; continue; }
    if (!u && /^[0-9\/\-]+$/.test(w)) u = w;
    if (!u && w.length > 3 && /ullah$/.test(w)) u = (RB_EN_UR[w.slice(0, -5)] || rbEnWordGuess(w.slice(0, -5))) + "اللہ";
    out.push(u || rbEnWordGuess(w));
  }
  /* Urdu mein "اللہ" hamesha alag: انعام اللہ، رحمت اللہ (sirf عبداللہ ikatha) */
  var ur = out.filter(Boolean).join(" ").split(" ").map(function (w) {
    if (w.length <= 4 || w.slice(-4) !== "اللہ" || /^عبد/.test(w)) return w;
    return w.slice(0, -4) + " اللہ";
  }).join(" ");
  rbEnUrCache[s] = ur; return ur;
}
/* list ke liye naam: English pehle (sab naam ek seedh mein), saath chhota Urdu naam - har line ki unchai barabar.
   Urdu mein likha ho to English saath aaye; English mein likha ho to Urdu saath aaye. */
function RbNaam(p) {
  var s = String(p.name || "-"), sz = p.size || 10, ur = rbHasUrdu(s);
  var en = ur ? rbUrduToEn(s) : s;
  var urTxt = ur ? s : rbEnToUrdu(s);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, whiteSpace: "nowrap", verticalAlign: "middle", maxWidth: "100%" }}>
      {en ? <span style={{ overflow: "hidden", textOverflow: "ellipsis", textDecoration: p.underline ? "underline" : "none" }}>{en}</span> : null}
      {urTxt ? <span dir="rtl" style={{ display: "inline-block", fontFamily: "'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', 'Noto Naskh Arabic', serif", fontSize: sz * 0.92, fontWeight: 600, lineHeight: 2, height: sz * 1.84, overflow: "hidden", textDecoration: "none", color: p.urColor || "#555", letterSpacing: 0, flexShrink: 0 }}>{urTxt}</span> : null}
    </span>
  );
}
/* Bills ki list - Bill Ledger jaisi: naam par dabane se bill khule, gate pass ka khana */
/* Himmat store mein naya hisab Bill #482 se shuru - Bills list mein us se pehle ke bill nahi (data mehfooz, Baqaya mein purane baqi wale) */
var RB_BILLS_FROM = 482;
function rbBillShown(s) { return RB_STORE === "rangpur" || !s || s.isOpening || (Number(s.serial) || 0) >= RB_BILLS_FROM; }
function RbBillsTable(p) {
  var a = React.useState("all"), rng = a[0], setRng = a[1];
  var b = React.useState(rbToday().slice(0, 8) + "01"), from = b[0], setFrom = b[1];
  var c = React.useState(rbToday()), to = c[0], setTo = c[1];
  var d = React.useState(""), q = d[0], setQ = d[1];
  var idRef = React.useRef("rbbt" + rbUid());
  function shift(days) { var x = new Date(); x.setDate(x.getDate() - days); return isoOf(x); }
  var f = rng === "today" ? rbToday() : rng === "7" ? shift(6) : rng === "month" ? rbToday().slice(0, 8) + "01" : rng === "all" ? "" : from;
  var tt = rng === "custom" ? to : "";
  var qk = q.trim().toLowerCase();
  var bills = (p.sales || []).filter(function (s) {
    if (!s || s.isOpening || !rbBillShown(s)) return false;
    var dt = String(s.date || "");
    if (f && dt < f) return false; if (tt && dt > tt) return false;
    if (qk && String(s.serial).indexOf(qk) !== 0 && String(s.customerName || "").toLowerCase().indexOf(qk) < 0 && rbUrduToEn(s.customerName).toLowerCase().indexOf(qk) < 0 && rbEnToUrdu(s.customerName).indexOf(q.trim()) < 0) return false;
    return true;
  }).sort(function (m, n) { return (Number(m.serial) || 0) - (Number(n.serial) || 0); });
  var showTot = p.role === "admin"; /* User ko Bills page ka kul (total / wasooli) nazar nahi aata */
  /* khali S/No (sirf "Sab" mein, talash ke baghair) */
  var rows = [];
  bills.forEach(function (s, i) {
    rows.push(s);
    var nx = bills[i + 1]; if (!nx || rng !== "all" || qk || !p.onFillGap || !p.showGaps) return; /* poori payment wale bill mitaye gaye - khali number ab table mein nahi */
    for (var g = (Number(s.serial) || 0) + 1; g < (Number(nx.serial) || 0) && g - (Number(s.serial) || 0) < 50; g++) rows.push({ id: "__gap" + g, __gap: true, serial: g });
  });
  var tot = { bill: 0, got: 0, baqi: 0 };
  bills.forEach(function (s) { tot.bill += Number(s.totalBill) || 0; tot.got += Number(s.advance) || 0; tot.baqi += Math.max(0, Number(s.dues) || 0); });
  function printIt() {
    var el = document.getElementById(idRef.current); if (!el) return;
    var w = window.open("", "_blank"); if (!w) { window.print(); return; }
    var cl = el.cloneNode(true); Array.prototype.forEach.call(cl.querySelectorAll("[data-supfix]"), function (n) { n.parentNode.removeChild(n); });
    w.document.write("<html><head><title>Bills</title><meta name='viewport' content='width=device-width,initial-scale=1'></head><body style='margin:12px;font-family:Arial,sans-serif;background:#fff'>" + cl.outerHTML + "</body></html>");
    w.document.close(); w.focus(); setTimeout(function () { w.print(); }, 400);
  }
  var pill = function (on) { return { padding: "7px 11px", borderRadius: 16, border: "1.5px solid " + (on ? TC.amber : "#3A362C"), background: on ? TC.amber : "transparent", color: on ? TC.ink : "#D8CDA9", fontSize: 12, fontWeight: 700, cursor: "pointer" }; };
  var dIn = { padding: "8px 9px", borderRadius: 8, border: "1.5px solid #3A362C", background: TC.appBg2, color: TC.cream, fontSize: 13 };
  var cell = { border: "1px solid #bbb", padding: "1px 3px", fontSize: 10, lineHeight: 1.25, height: 20, boxSizing: "border-box", color: "#222", verticalAlign: "middle", whiteSpace: "nowrap" };
  var head = Object.assign({}, cell, { background: "#EFE9D6", fontWeight: 700, whiteSpace: "normal", textAlign: "center", padding: "2px 3px" });
  var num = Object.assign({}, cell, { textAlign: "right" });
  var totC = Object.assign({}, num, { fontWeight: 700, background: "#F6F1E1" });
  var gb = function (bg, fg) { return { padding: "1px 5px", borderRadius: 4, border: "1px solid " + bg, background: bg, color: fg, fontSize: 9, fontWeight: 700, cursor: "pointer" }; };
  var dated = rng === "all" ? "Shuru se ab tak" : (f === (tt || rbToday()) ? rbDate(f) : rbDate(f) + " - " + rbDate(tt || rbToday()));
  return (
    <div>
      <div style={{ position: "relative", marginBottom: 10 }}>
        <span style={{ position: "absolute", left: 12, top: 12, color: TC.amber }}><Ico name="search" size={17} /></span>
        <input value={q} onChange={function (e) { setQ(e.target.value); }} placeholder="Talash: bill number ya customer ka naam" style={Object.assign({}, rbInput(), { background: TC.paper, color: TC.ink, border: "2px solid " + TC.amber, paddingInlineStart: 38, fontSize: 14, fontWeight: 600 })} />
        {q ? <button onClick={function () { setQ(""); }} style={{ position: "absolute", right: 8, top: 7, padding: "4px 9px", borderRadius: 6, border: "none", background: "#D9CFB4", color: TC.ink, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>&#10005;</button> : null}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
        {[["today", "Aaj"], ["7", "7 din"], ["month", "Is mahine"], ["all", "Sab"], ["custom", "Custom"]].map(function (o) { return <button key={o[0]} onClick={function () { setRng(o[0]); }} style={pill(rng === o[0])}>{o[1]}</button>; })}
      </div>
      {rng === "custom" ? (
        <div style={{ display: "flex", gap: 6, marginBottom: 8, alignItems: "center", flexWrap: "wrap" }}>
          <input type="date" value={from} onChange={function (e) { setFrom(e.target.value); }} style={dIn} /><span style={{ color: "#A39C8A", fontSize: 12 }}>se</span>
          <input type="date" value={to} onChange={function (e) { setTo(e.target.value); }} style={dIn} />
        </div>
      ) : null}
      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
        <RbShotBtn targetId={idRef.current} name="bills" />
        <button onClick={printIt} style={{ flex: 1, padding: "8px 14px", borderRadius: 7, border: "none", background: TC.amber, color: TC.ink, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>Print / PDF</button>
      </div>
      <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 6 }}>Naam par dabayein - bill khul jaye ga</div>
      <div id={idRef.current} data-shot="1" style={{ background: "#fff", borderRadius: 6, padding: "10px 4px", overflowX: "auto", fontFamily: "Arial, Helvetica, sans-serif" }}>
        <div style={{ textAlign: "center", fontSize: 18, fontWeight: 700, color: "#B0262B" }}>{p.t ? p.t("appName") : "Raees Builders"} - {rbStoreName()}</div>
        <RbTagline color="#9A6A12" size={12} />
        <div style={{ textAlign: "center", fontSize: 15, fontWeight: 700, color: "#1F3F8A", margin: "4px 0" }}>Bills</div>
        <div style={{ textAlign: "center", fontSize: 11.5, color: "#333", marginBottom: 8 }}>{dated}</div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>
            <th style={head}>Date</th>
            <th style={head}>Bill No</th>
            <th style={head}>Naam</th>
            <th style={head}>Total</th>
            <th style={Object.assign({}, head, { color: "#1E7A3C" })}>Wasooli</th>
            <th style={Object.assign({}, head, { color: "#B0262B" })}>Baqi</th>
            <th data-supfix="1" style={head}>Gate pass</th>
          </tr></thead>
          <tbody>
            {rows.length === 0 ? <tr><td colSpan={7} style={Object.assign({}, cell, { textAlign: "center", color: "#888" })}>Is waqt mein koi bill nahi</td></tr> : rows.map(function (s) {
              if (s.__gap) return (
                <tr key={s.id}>
                  <td style={Object.assign({}, cell, { color: "#999" })}></td>
                  <td style={Object.assign({}, cell, { textAlign: "center", color: "#999", fontWeight: 700 })}>{s.serial}</td>
                  <td colSpan={4} style={Object.assign({}, cell, { color: "#999" })}>khali</td>
                  <td data-supfix="1" style={Object.assign({}, cell, { textAlign: "center" })}><button onClick={function () { p.onFillGap(s.serial); }} style={gb(TC.amber, TC.ink)}>+ Bill</button></td>
                </tr>
              );
              var baqi = Math.max(0, Number(s.dues) || 0), gs = p.gpState ? p.gpState(s) : null;
              return (
                <tr key={s.id}>
                  <td style={cell}>{rbDate(s.date)}</td>
                  <td style={Object.assign({}, cell, { textAlign: "center", fontWeight: 700 })}>{s.serial}</td>
                  <td onClick={function () { p.onOpen(s); }} style={Object.assign({}, cell, { maxWidth: 190, overflow: "hidden", textOverflow: "ellipsis", color: "#1F3F8A", fontWeight: 700, cursor: "pointer" })}><RbNaam name={s.customerName || "-"} size={10} urColor="#1F3F8A" underline /></td>
                  <td style={Object.assign({}, num, { fontWeight: 700 })}>{rbMoney(s.totalBill)}</td>
                  <td style={Object.assign({}, num, { color: "#1E7A3C" })}>{rbMoney(s.advance || 0)}</td>
                  <td style={Object.assign({}, num, { fontWeight: 700, color: baqi > 0 ? "#C0262D" : "#1E7A3C" })}>{rbMoney(baqi)}</td>
                  <td data-supfix="1" style={Object.assign({}, cell, { textAlign: "center" })}>
                    {gs && gs.need && p.onMakeGatePass ? <button onClick={function () { p.onMakeGatePass(s); }} style={gb("#B8791E", "#fff")}>Banayein</button> : null}
                    {gs && gs.has ? <button onClick={function () { p.onViewGatePass(s, gs.first); }} style={Object.assign({}, gb("#3C6E8F", "#fff"), { marginInlineStart: 3 })}>Dekhein</button> : null}
                  </td>
                </tr>
              );
            })}
            {showTot ? <tr>
              <td colSpan={3} style={Object.assign({}, totC, { textAlign: "right" })}>Kul ({bills.length} bill)</td>
              <td style={totC}>{rbMoney(tot.bill)}</td>
              <td style={Object.assign({}, totC, { color: "#1E7A3C" })}>{rbMoney(tot.got)}</td>
              <td style={Object.assign({}, totC, { color: tot.baqi > 0 ? "#C0262D" : "#1E7A3C" })}>{rbMoney(tot.baqi)}</td>
              <td data-supfix="1" style={totC}></td>
            </tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
function BillsTab(p) { var t = p.t, sales = p.sales, gatePasses = p.gatePasses, onOpen = p.onOpen, onMakeGatePass = p.onMakeGatePass, onViewGatePass = p.onViewGatePass, canSeeSummary = p.canSeeSummary; var role = p.role, onVerifyBill = p.onVerifyBill; var a = React.useState("all"), filter = a[0], setFilter = a[1]; var lg = React.useState(null), ledgerFor = lg[0], setLedgerFor = lg[1]; var b = React.useState(""), query = b[0], setQuery = b[1]; var gatePassEntryBySale = {}, gpListBySale = {}; gatePasses.forEach(function (g) { if (g.saleId) (gpListBySale[g.saleId] = gpListBySale[g.saleId] || []).push(g); }); Object.keys(gpListBySale).forEach(function (k) { gpListBySale[k].sort(function (a, b) { return (Number(a.trip) || 1) - (Number(b.trip) || 1); }); gatePassEntryBySale[k] = rbGpCombined(gpListBySale[k]); }); function needsGatePass(s) { return !s.isOpening && s.type !== "cash" && (!gatePassEntryBySale[s.id] || rbChhatGpPending(s, gpListBySale[s.id])); } /* nil bill (poori wasooli) jis ka maal poora gate pass ho chuka - labour khata mein aa chuka - list se chhupa; data mehfooz, "Nil bill" button se dikhe */ function isNilDone(s) { return !s.isOpening && (Number(s.dues) || 0) <= 0 && !needsGatePass(s); } var filtered = sales.filter(function (s) { if (!rbBillShown(s)) return false; if (filter === "missing" && !needsGatePass(s)) return false; if (filter === "nil" && !isNilDone(s)) return false; if (filter === "all" && isNilDone(s)) return false; if (query && String(s.customerName).toLowerCase().indexOf(query.toLowerCase()) < 0) return false; return true; }); var rbSn = function (x) { var n = parseInt(String(x.serial == null ? "" : x.serial).replace(/[^0-9]/g, ""), 10); return isNaN(n) ? -1 : n; }; var realF = filtered.filter(function (x) { return !x.isOpening; }).sort(function (m, n) { return (rbSn(n) - rbSn(m)) || String(n.date || "").localeCompare(String(m.date || "")); }); var openF = filtered.filter(function (x) { return x.isOpening; }); var showGaps = filter === "all" && !query; var listed = []; var gapLeft = 500; var nilSn = {}; sales.forEach(function (x) { if (isNilDone(x)) nilSn[rbSn(x)] = 1; }); realF.forEach(function (x, i) { listed.push(x); var nx = realF[i + 1]; if (!showGaps || !nx) return; var a1 = rbSn(x), b1 = rbSn(nx); if (a1 < 0 || b1 < 0) return; for (var g = a1 - 1; g > b1 && gapLeft > 0; g--) { if (nilSn[g]) continue; listed.push({ id: "__gap" + g, __gap: true, serial: g }); gapLeft--; } }); filtered = listed.concat(openF); var bvS = React.useState("table"), bView = bvS[0]; function setBView(v) { bvS[1](v); rbUiSet("billsView", null); try { window.scrollTo(0, 0); } catch (e) {} } function gpState(s) { var l = gpListBySale[s.id] || []; return { need: needsGatePass(s), has: !!gatePassEntryBySale[s.id], first: l[0] || gatePassEntryBySale[s.id] }; } if (bView === "table") return ( <div style={{ padding: "14px 14px 4px" }}> <RbBillsTable t={t} role={role} sales={sales} onOpen={onOpen} gpState={gpState} onMakeGatePass={p.canGatePass === false ? null : onMakeGatePass} onViewGatePass={onViewGatePass} onFillGap={p.onFillGap} /> <button onClick={function () { setBView("cards"); }} style={{ width: "100%", marginTop: 10, padding: "10px", borderRadius: 8, border: "1.5px dashed #5A5446", background: "transparent", color: "#A39C8A", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Purani list (Wapsi, Verify, aur gate pass)</button> </div> ); return ( <div style={{ padding: "14px 14px 4px" }}> <button onClick={function () { setBView("table"); }} style={{ width: "100%", marginBottom: 10, padding: "10px", borderRadius: 8, border: "none", background: TC.amber, color: TC.ink, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>&#8592; Nayi list (table)</button> {(canSeeSummary && role === "admin") ? <BillsSummaryCard t={t} sales={sales.filter(rbBillShown)} onOpenCustomer={setLedgerFor} /> : null} <div style={{ position: "relative", marginBottom: 10 }}> <span style={{ position: "absolute", left: 12, top: 11, color: TC.concrete }}><Ico name="search" size={15} /></span> <input value={query} onChange={function (e) { setQuery(e.target.value); }} placeholder={t("searchCustomer")} style={Object.assign({}, rbInput(), { background: TC.appBg2, color: TC.cream, border: "1.5px solid #3A362C", paddingInlineStart: 34 })} /> </div> <div style={{ display: "flex", gap: 8, marginBottom: 12 }}> {[["all", t("allSales")], ["missing", t("makeGatePass")], ["nil", "Nil bill"]].map(function (o) { var id = o[0], label = o[1], on = filter === id; return ( <button key={id} onClick={function () { setFilter(id); }} style={{ padding: "6px 14px", borderRadius: 20, border: "1.5px solid " + (on ? TC.amber : "#3A362C"), background: on ? TC.amber : "transparent", color: on ? TC.ink : "#A39C8A", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>{label}</button> ); })} </div> {filtered.length === 0 ? ( <EmptyState icon={<Ico name="history" size={28} color={TC.concrete} />} text={sales.length === 0 ? t("noBills") : t("searchNoResults")} /> ) : ( <div style={{ display: "flex", flexDirection: "column", gap: 8 }}> {filtered.map(function (s) { if (s.__gap) return ( <div key={s.id} onClick={p.onFillGap ? function () { p.onFillGap(s.serial); } : undefined} style={{ border: "1.5px dashed #5A5446", borderRadius: 8, padding: "8px 10px 8px 14px", minHeight: 44, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, cursor: p.onFillGap ? "pointer" : "default" }}> <span style={{ fontSize: 13, fontWeight: 800, color: "#A39C8A" }}>#{s.serial} <span style={{ fontSize: 11, fontWeight: 600 }}>khali</span></span> {p.onFillGap ? <button onClick={function (ev) { ev.stopPropagation(); p.onFillGap(s.serial); }} style={{ padding: "7px 12px", borderRadius: 7, border: "none", background: TC.amber, color: TC.ink, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>+ Bill add karein</button> : null} </div> ); var missing = needsGatePass(s); var passEntry = gatePassEntryBySale[s.id]; var gpList = gpListBySale[s.id] || []; var gpPend = passEntry ? rbGpPending(s, gpList) : []; var zeroBill = !s.isOpening && !(Number(s.totalBill) > 0); var gpDiff = (role === "admin" && !s.isOpening) ? gpExtraOverBill(s, passEntry) : []; var fc = (role === "admin") ? rbFotCheck(s, gpList, p.returnLog, p.siteWaste) : null; var billVerified = !!s.verified; var gpOk = billVerified || !!(passEntry && passEntry.verified); var gpExtra = (gpDiff.length > 0 && !gpOk) ? gpDiff : []; return ( <div key={s.id} style={{ background: TC.paper, borderRadius: 8, padding: "12px 14px" }}> <div onClick={function () { if (!s.isOpening) onOpen(s); }} style={{ display: "flex", justifyContent: "space-between", cursor: s.isOpening ? "default" : "pointer" }}> <div> <div style={{ display: "flex", alignItems: "center", gap: 6 }}> <span style={{ fontSize: 16.5, fontWeight: 800, color: TC.ink }}><RbNaam name={s.customerName} size={15} urColor={TC.inkSoft} /><RbSupFix coll="sales" item={s} label={"Bill #" + (s.serial || "") + " - " + (s.customerName || "")} onEditClick={s.isOpening ? null : function () { window.rbSuperApi.editBill(s); }} /></span> {missing ? ( <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase", background: TC.amber, color: TC.ink }}>{t("makeGatePass")}</span> ) : null} {gpExtra.length > 0 ? ( <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase", background: TC.stamp, color: TC.cream }}>{t("gpMoreThanBill")}</span> ) : null} {billVerified ? ( <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase", background: TC.success, color: TC.cream }}>{t("gpVerifiedTag")}</span> ) : null} {zeroBill ? ( <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase", background: TC.stamp, color: TC.cream }}>{t("zeroBillTag")}</span> ) : null} {s.isOpening ? ( <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase", background: TC.slab, color: TC.cream }}>{t("openingTag")}</span> ) : null} </div> <div style={{ fontSize: 10.5, color: TC.inkSoft, marginTop: 2 }}> {s.isOpening ? (t("openingTag") + " · " + rbDate(s.date)) : ("#" + s.serial + " · " + rbDate(s.date) + " · " + (s.type === "cash" ? t("cashSale") : t("customizedSale")))} </div> {gpExtra.length > 0 ? ( <div style={{ marginTop: 4 }}> {gpExtra.map(function (x) { return ( <div key={x.category + x.variant} style={{ fontSize: 10, color: TC.stamp, fontWeight: 600 }}>{variantLabel(t, x.category, x.variant)} — {t("gpVsBill")} {x.bill} / {t("gpVsGate")} {x.gp}</div> ); })} </div> ) : null} </div> <div style={{ textAlign: "end", flexShrink: 0, paddingInlineStart: 8 }}> {[["Total", s.isOpening ? null : Number(s.totalBill) || 0, TC.ink], ["Wasooli", s.isOpening ? null : Number(s.advance) || 0, TC.success], ["Baqaya", Number(s.dues) || 0, (Number(s.dues) || 0) > 0 ? TC.stamp : TC.success]].map(function (r) { if (r[1] === null) return null; return ( <div key={r[0]} style={{ display: "flex", justifyContent: "flex-end", alignItems: "baseline", gap: 6, lineHeight: 1.35 }}> <span style={{ fontSize: 10, color: TC.inkSoft, fontWeight: 700 }}>{r[0]}</span> <span className="rb-mono" style={{ fontSize: 12.5, fontWeight: 800, color: r[2], whiteSpace: "nowrap" }}>Rs {rbMoney(r[1])}</span> </div> ); })} </div> </div> {(!s.isOpening && passEntry && p.siteWaste) ? (function () { var sw = p.siteWaste.filter(function (w) { return w.saleId === s.id; }); if (!sw.length) return null; var m = {}; sw.forEach(function (w) { var k = variantLabel(t, w.category, w.variant); m[k] = (m[k] || 0) + (Number(w.qty) || 0); }); return ( <div style={{ marginTop: 6, fontSize: 10.5, color: TC.stamp, fontWeight: 600 }}>{t("siteWasteDone")}: {Object.keys(m).map(function (k) { return k + " " + m[k]; }).join(" · ")}</div> ); })() : null} {(!s.isOpening && passEntry && p.onSiteWaste) ? ( <button onClick={function () { p.onSiteWaste(s, passEntry); }} style={{ marginTop: 9, width: "100%", padding: "8px", borderRadius: 6, border: "none", background: TC.stamp, color: TC.cream, fontSize: 11.5, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Ico name="trash" size={13} /> {t("siteWaste")}</button> ) : null} {(!s.isOpening && gpList.length > 1) ? ( <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 9 }}> {gpList.map(function (g) { return ( <button key={g.id} onClick={function () { onViewGatePass(s, g); }} style={{ flex: "1 1 45%", padding: "7px 6px", borderRadius: 6, border: "1.5px solid " + TC.slab, background: "transparent", color: TC.slab, fontSize: 11, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}><Ico name="truck" size={12} /> #{rbGpNo(g, s.serial)} · {rbDate(g.date)}</button> ); })} </div> ) : null} {s.isOpening ? null : passEntry ? ( <div style={{ display: "flex", gap: 8 }}> {gpList.length <= 1 ? <button onClick={function () { onViewGatePass(s, gpList[0] || passEntry); }} style={{ marginTop: 9, flex: 1, padding: "8px", borderRadius: 6, border: "1.5px solid " + TC.slab, background: "transparent", color: TC.slab, fontSize: 11.5, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Ico name="truck" size={13} /> {t("viewGatePass")}</button> : null} {p.onGpReturn ? ( <button onClick={function () { p.onGpReturn(s, passEntry); }} style={{ marginTop: 9, flex: 1, padding: "8px", borderRadius: 6, border: "1.5px solid " + TC.stamp, background: "transparent", color: TC.stamp, fontSize: 11.5, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Ico name="arrowleft" size={13} /> {t("gpReturn")}</button> ) : null} </div> ) : ( <button onClick={function () { onMakeGatePass(s); }} style={{ marginTop: 9, width: "100%", padding: "8px", borderRadius: 6, border: "1.5px solid " + TC.slab, background: "transparent", color: TC.slab, fontSize: 11.5, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Ico name="truck" size={13} /> {t("makeGatePass")}</button> )} {(!s.isOpening && passEntry && rbChhatGpPending(s, gpList)) ? ( <button onClick={function () { onMakeGatePass(s); }} style={{ marginTop: 9, width: "100%", padding: "8px", borderRadius: 6, border: "none", background: TC.amber, color: TC.ink, fontSize: 11.5, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Ico name="truck" size={13} /> {t("makeGatePass")} (Room / Chhat baqaya)</button> ) : null} {(!s.isOpening && passEntry && gpPend.length > 0) ? ( <div style={{ marginTop: 7, fontSize: 10.5, color: TC.amber, fontWeight: 700 }}>{t("gpPendingLbl")}: {gpPend.map(function (x) { return variantLabel(t, x.category, x.variant) + " " + x.qty; }).join(" · ")}</div> ) : null} {(!s.isOpening && passEntry && p.onMoreGatePass) ? ( <button onClick={function () { p.onMoreGatePass(s, gpList); }} style={{ marginTop: 8, width: "100%", padding: "8px", borderRadius: 6, border: "1.5px dashed " + TC.slab, background: "transparent", color: TC.slab, fontSize: 11.5, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Ico name="plus" size={13} /> {t("gpMore")}</button> ) : null} {fc ? ( <div style={{ marginTop: 8, padding: "7px 9px", borderRadius: 6, background: fc.ok ? "rgba(74,124,89,0.12)" : "rgba(192,57,43,0.12)", border: "1px solid " + (fc.ok ? TC.success : TC.stamp), fontSize: 11, color: TC.ink }}> <div style={{ display: "flex", justifyContent: "space-between" }}><span>Bill fotwari</span><b className="rb-mono">{fc.bill} sq ft</b></div> <div style={{ display: "flex", justifyContent: "space-between" }}><span>Labour (chhat ki slab) fotwari</span><b className="rb-mono">{fc.labour} sq ft</b></div> <div style={{ display: "flex", justifyContent: "space-between", color: fc.ok ? TC.success : TC.stamp, fontWeight: 700 }}><span>{fc.ok ? "Farq (slab kam - theek)" : "Labour fot bill se ziada!"}</span><b className="rb-mono">{Math.abs(fc.diff)} sq ft</b></div> </div> ) : null} {(role === "admin" && !billVerified && onVerifyBill && !s.isOpening) ? ( (fc && !fc.ok) ? ( <button disabled style={{ marginTop: 8, width: "100%", padding: "9px", borderRadius: 6, border: "none", background: "#7A3A30", color: TC.cream, fontSize: 11.5, fontWeight: 700, cursor: "not-allowed" }}>Verify nahi ho sakta — labour fot bill se ziada</button> ) : ( <button onClick={function () { onVerifyBill(s); }} style={{ marginTop: 8, width: "100%", padding: "9px", borderRadius: 6, border: "none", background: TC.success, color: TC.cream, fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}>{t("verifyGp")}</button> ) ) : null} </div> ); })} </div> )} {ledgerFor ? ( <CustomerLedgerModal t={t} name={ledgerFor} sales={sales.filter(function (x) { return String(x.customerName || "").trim().toLowerCase() === String(ledgerFor).trim().toLowerCase(); })} onOpen={function (x) { setLedgerFor(null); onOpen(x); }} onClose={function () { setLedgerFor(null); }} /> ) : null} <button onClick={function () { setBView("table"); }} style={{ width: "100%", marginTop: 10, padding: "10px", borderRadius: 8, border: "none", background: TC.amber, color: TC.ink, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>&#8592; Nayi list (table)</button> </div> ); } /* ---------- Stock page: khoobsurat design ke chhote hisse (sirf shakal, hisaab wahi) ---------- */
function rbStColor(n) { return n > 0 ? TC.success : (n < 0 ? TC.stamp : TC.inkSoft); }
function RbStCard(p) {
  var ac = p.accent || TC.amber;
  return (
    <div style={Object.assign({ background: "linear-gradient(180deg, #FBF7EA 0%, #F1EAD3 100%)", borderRadius: 16, padding: "14px 14px 12px", marginBottom: 14, border: "1px solid #E2D7B5", borderTop: "4px solid " + ac, boxShadow: "0 6px 18px rgba(0,0,0,0.22)" }, p.style || {})}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <span style={{ width: 36, height: 36, borderRadius: 11, background: ac, color: TC.cream, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 3px 8px rgba(0,0,0,0.18)" }}>
          {p.icon ? <Ico name={p.icon} size={18} /> : <span style={{ fontSize: 15, fontWeight: 800 }}>{p.mark || "•"}</span>}
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <div className="rb-display" style={{ fontSize: 15, color: TC.ink, fontWeight: 700, lineHeight: 1.2 }}>{p.title}</div>
          {p.sub ? <div style={{ fontSize: 10.5, color: TC.inkSoft, marginTop: 2 }}>{p.sub}</div> : null}
        </span>
        {p.right || null}
      </div>
      {p.children}
    </div>
  );
}
function RbStTile(p) {
  return (
    <div style={{ background: p.bg || "#FFFDF6", borderRadius: 12, padding: "9px 6px 8px", textAlign: "center", border: "1px solid " + (p.line || "#E6DDC0"), minWidth: 0 }}>
      <div style={{ fontSize: 9.5, letterSpacing: 0.4, textTransform: "uppercase", color: p.labelColor || TC.inkSoft, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.label}</div>
      <div className="rb-mono" style={{ fontSize: p.big ? 22 : 17, fontWeight: 800, color: p.color || TC.ink, marginTop: 2, lineHeight: 1.15 }}>{p.value}{p.unit ? <span style={{ fontSize: 10, fontWeight: 700, color: TC.inkSoft, marginLeft: 3 }}>{p.unit}</span> : null}</div>
    </div>
  );
}
function RbStSub(p) {
  return <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "12px 0 6px", fontSize: 10.5, fontWeight: 800, letterSpacing: 0.5, textTransform: "uppercase", color: p.color || TC.inkSoft }}><span>{p.children}</span><span style={{ flex: 1, borderTop: "1px dashed " + TC.paperLine }} /></div>;
}
function RbStLine(p) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, fontSize: 11.5, padding: "6px 9px", marginBottom: 4, borderRadius: 9, background: "#FFFDF6", border: "1px solid #EEE5CB", color: TC.inkSoft }}>
      <span style={{ minWidth: 0 }}>{p.left}</span>
      <span className="rb-mono" style={{ fontWeight: 800, color: p.color || TC.ink, whiteSpace: "nowrap" }}>{p.right}</span>
    </div>
  );
}
function RbStEmpty(p) { return <div style={{ fontSize: 11.5, color: TC.concrete, textAlign: "center", padding: "10px 0", background: "rgba(255,253,246,0.6)", borderRadius: 9, border: "1px dashed " + TC.paperLine }}>{p.children}</div>; }

function StockSummaryCard(p) {
  var t = p.t, stockLog = p.stockLog;
  var a = React.useState({ preset: "today" }), range = a[0], setRange = a[1];
  var r = resolveRange(range);
  var filtered = stockLog.filter(function (e) { return !e.isOpening && inDateRange(e.date, r.from, r.to); });
  var totalGarden = filtered.filter(function (e) { return e.category === "garden"; }).reduce(function (s, e) { return s + Number(e.qty || 0); }, 0);
  var totalSlab = filtered.filter(function (e) { return e.category === "slab"; }).reduce(function (s, e) { return s + Number(e.qty || 0); }, 0);
  function sortedFor(category) { return filtered.filter(function (e) { return e.category === category; }).sort(function (x, y) { return String(y.date || "").localeCompare(String(x.date || "")); }); }
  function renderList(list, col) {
    return list.length > 0 ? (
      <div style={{ maxHeight: 170, overflowY: "auto" }}>
        {list.map(function (e) {
          return <RbStLine key={e.id} left={rbDate(e.date) + " · " + variantLabel(t, e.category, e.variant)} color={col}
            right={<span>+{e.qty}{window.rbSuperApi && window.rbSuperApi.editStock ? <RbSupFix item={{ id: e.id, date: e.date, qty: e.qty }} noAdvanced={true} label={"Stock - " + variantLabel(t, e.category, e.variant) + " +" + e.qty + " (" + rbDate(e.date) + ")"} onSave={function (n) { window.rbSuperApi.editStock(e.id, n.qty, n.date || e.date); }} onDel={function () { window.rbSuperApi.delStock(e.id); }} /> : null}</span>} />;
        })}
      </div>
    ) : <RbStEmpty>{t("noEntriesRange")}</RbStEmpty>;
  }
  return (
    <RbStCard accent={TC.success} icon="plus" title={t("stockSummary")} sub="Is muddat mein naya bana / aaya stock">
      <RangeFilter t={t} range={range} onChange={setRange} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
        <RbStTile label={t("garden")} value={totalGarden} color={TC.garden} />
        <RbStTile label={t("slab")} value={totalSlab} color={TC.slab} />
        <RbStTile label={t("total")} value={totalGarden + totalSlab} color={TC.success} bg="#EAF3E4" line="#CFE0C4" />
      </div>
      <RbStSub color={TC.garden}>{t("garden")}</RbStSub>
      {renderList(sortedFor("garden"), TC.garden)}
      <RbStSub color={TC.slab}>{t("slab")}</RbStSub>
      {renderList(sortedFor("slab"), TC.slab)}
    </RbStCard>
  );
}
 function CatNamesSetter(p) {
  var t = p.t, names = p.names || {};
  var a = React.useState(names.garden || ""), g = a[0], setG = a[1];
  var b = React.useState(names.slab || ""), sl = b[0], setSl = b[1];
  var inp = { width: "100%", boxSizing: "border-box", padding: "9px 10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 13.5 };
  return (
    <div>
      <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8 }}>{t("catNamesHint")}</div>
      <input value={g} onChange={function (e) { setG(e.target.value); }} placeholder={t("catNameFirst")} style={Object.assign({}, inp, { marginBottom: 6 })} />
      <input value={sl} onChange={function (e) { setSl(e.target.value); }} placeholder={t("catNameSecond")} style={Object.assign({}, inp, { marginBottom: 8 })} />
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={function () { p.onSave(g, sl); }} style={{ flex: 2, padding: "10px", borderRadius: 7, border: "none", background: TC.garden, color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>{t("save")}</button>
        <button onClick={function () { setG(""); setSl(""); p.onSave("", ""); }} style={{ flex: 1, padding: "10px", borderRadius: 7, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>{t("resetName")}</button>
      </div>
    </div>
  );
}

function EditVariantModal(p) {
  rbUseBack(true, p.onClose);
  var t = p.t, cat = p.category, v = p.variant;
  var a = React.useState(String(v)), val = a[0], setVal = a[1];
  var b = React.useState(variantCustomLabel(cat, v) || ""), lbl = b[0], setLbl = b[1];
  var c = React.useState(false), confirmDel = c[0], setConfirmDel = c[1];
  var inp = { width: "100%", boxSizing: "border-box", padding: "10px 11px", borderRadius: 8, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 15 };
  var ok = Number(val) > 0;
  return (
    <div className="no-print" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.72)", zIndex: 9400, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div style={{ width: "100%", maxWidth: RB_MW, background: TC.appBg, borderRadius: "16px 16px 0 0", padding: 18 }}>
        <div className="rb-display" style={{ color: TC.cream, fontSize: 15, fontWeight: 600, marginBottom: 4 }}>{t("editSize")}</div>
        <div style={{ fontSize: 11.5, color: "#A39C8A", marginBottom: 12 }}>{t(cat)} &middot; {rbVariantNum(cat, v)}{cat === "garden" ? " ft" : ""}</div>
        <input type="number" inputMode="decimal" value={val} onChange={function (e) { setVal(e.target.value); }} placeholder={t("sizeValue")} style={Object.assign({}, inp, { marginBottom: 8 })} />
        <input value={lbl} onChange={function (e) { setLbl(e.target.value); }} placeholder={t("sizeLabelOptional")} style={Object.assign({}, inp, { marginBottom: 8 })} />
        <div style={{ fontSize: 10.5, color: "#A39C8A", marginBottom: 12 }}>{t("sizeMoved")}</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          <button disabled={!ok} onClick={function () { p.onSave(cat, v, val, lbl); p.onClose(); }} style={{ flex: 1, padding: "12px", borderRadius: 8, border: "none", background: ok ? TC.garden : "#4A4638", color: TC.cream, fontSize: 13, fontWeight: 700, cursor: ok ? "pointer" : "not-allowed" }}>{t("save")}</button>
          <button onClick={p.onClose} style={{ flex: 1, padding: "12px", borderRadius: 8, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>{t("cancel")}</button>
        </div>
        {confirmDel ? (
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={function () { p.onDelete(cat, v); p.onClose(); }} style={{ flex: 1, padding: "11px", borderRadius: 8, border: "none", background: TC.stamp, color: TC.cream, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>{t("deleteSize")}</button>
            <button onClick={function () { setConfirmDel(false); }} style={{ flex: 1, padding: "11px", borderRadius: 8, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>{t("cancel")}</button>
          </div>
        ) : (
          <button onClick={function () { setConfirmDel(true); }} style={{ width: "100%", padding: "11px", borderRadius: 8, border: "1.5px dashed " + TC.stamp, background: "transparent", color: TC.stamp, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>{t("deleteSize")}</button>
        )}
      </div>
    </div>
  );
}

function CementSummaryCard(p) {
  var t = p.t, stockLog = p.stockLog || [], purchases = p.purchases || [], suppliers = p.suppliers || [];
  var totals = p.cementTotals || { added: 0, used: 0, remaining: 0 };
  var a = React.useState({ preset: "today" }), range = a[0], setRange = a[1];
  var r = resolveRange(range);
  var supName = {}; suppliers.forEach(function (s) { supName[s.id] = s.name; });

  var inRange = stockLog.filter(function (e) { return inDateRange(e.date, r.from, r.to); });
  var buys = purchases.filter(function (x) { return rbMaterialOf(x) === "cement" && inDateRange(x.date, r.from, r.to); })
    .sort(function (x, y) { return String(y.date || "").localeCompare(String(x.date || "")); });
  var bought = buys.reduce(function (n, x) { return n + rbQtyOf(x); }, 0);

  function catRows(cat) {
    return inRange.filter(function (e) { return e.category === cat && (Number(e.cementBags) || 0) > 0; })
      .sort(function (x, y) { return String(y.date || "").localeCompare(String(x.date || "")); });
  }
  function sum(list, key) { return list.reduce(function (n, e) { return n + (Number(e[key]) || 0); }, 0); }
  var gRows = catRows("garden"), sRows = catRows("slab");
  var gBags = sum(gRows, "cementBags"), sBags = sum(sRows, "cementBags");
  var gQty = sum(gRows, "qty"), sQty = sum(sRows, "qty");
  function per(bags, qty) { return qty > 0 ? (Math.round((bags / qty) * 100) / 100) : 0; }

  function entryList(list, color) {
    if (!list.length) return <RbStEmpty>{t("cementNoUse")}</RbStEmpty>;
    return (
      <div style={{ maxHeight: 150, overflowY: "auto" }}>
        {list.map(function (e) {
          return (
            <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11.5, padding: "6px 9px", marginBottom: 4, borderRadius: 9, background: "#FFFDF6", border: "1px solid #EEE5CB", color: TC.inkSoft, gap: 8 }}>
              <span>{rbDate(e.date)} &middot; {variantLabel(t, e.category, e.variant)} &middot; +{e.qty}</span>
              <span className="rb-mono" style={{ fontWeight: 700, color: color, whiteSpace: "nowrap" }}>{e.cementBags} {t("cementBag")}<RbSupFix item={{ id: e.id, date: e.date, cementBags: e.cementBags }} noAdvanced={true} label={"Cement istemal - " + variantLabel(t, e.category, e.variant) + " +" + e.qty + " (sirf cement badle ga, slab/garder ka stock nahi)"}
                onSave={function (n) { window.rbSuperApi.save("stockLog", Object.assign({}, e, { cementBags: Number(n.cementBags) || 0, date: n.date || e.date })); }}
                onDel={function () { window.rbSuperApi.save("stockLog", Object.assign({}, e, { cementBags: 0 })); }} /></span>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <RbStCard accent="#8A6D3B" icon="pkg" title={t("cementSummary")} sub="Cement kitni aayi, kitni lagi, kitni baqi">
      <RangeFilter t={t} range={range} onChange={setRange} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, marginBottom: 10 }}>
        <RbStTile label={t("bagsAdded")} value={bought} />
        <RbStTile label={t("cementUsedRange")} value={gBags + sBags} color={TC.amber} />
        <RbStTile label={t("bagsLeft")} value={totals.remaining} color={rbStColor(totals.remaining)} bg="#EAF3E4" line="#CFE0C4" />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {[["garden", t("cementOnGarder"), gBags, gQty, TC.garden], ["slab", t("cementOnSlab"), sBags, sQty, TC.slab]].map(function (o) {
          return (
            <div key={o[0]} style={{ background: "#FFFDF6", borderRadius: 12, padding: "10px 11px", border: "1px solid #E6DDC0", borderLeft: "4px solid " + o[4] }}>
              <div style={{ fontSize: 10, color: TC.inkSoft, fontWeight: 700, marginBottom: 3 }}>{o[1]}</div>
              <div className="rb-mono" style={{ fontSize: 20, fontWeight: 800, color: o[4] }}>{o[2]} <span style={{ fontSize: 10, color: TC.inkSoft }}>{t("cementBag")}</span></div>
              <div style={{ fontSize: 9.5, color: TC.inkSoft, marginTop: 2 }}>{o[3]} {t("pieces")} &middot; {t("cementPerPiece")} {per(o[2], o[3])}</div>
            </div>
          );
        })}
      </div>
      <div>
        <RbStSub color={TC.garden}>{t("garden")}</RbStSub>
        {entryList(gRows, TC.garden)}
      </div>
      <div>
        <RbStSub color={TC.slab}>{t("slab")}</RbStSub>
        {entryList(sRows, TC.slab)}
      </div>
      <div>
        <RbStSub color={TC.inkSoft}>{t("cementPurchased")}</RbStSub>
        {buys.length === 0 ? (
          <RbStEmpty>{t("cementNoBuy")}</RbStEmpty>
        ) : (
          <div style={{ maxHeight: 120, overflowY: "auto" }}>
            {buys.map(function (x) {
              return (
                <div key={x.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11.5, padding: "6px 9px", marginBottom: 4, borderRadius: 9, background: "#FFFDF6", border: "1px solid #EEE5CB", color: TC.inkSoft, gap: 8 }}>
                  <span>{rbDate(x.date)} &middot; {supName[x.supplierId] || "-"}</span>
                  <span className="rb-mono" style={{ fontWeight: 700, color: TC.ink, whiteSpace: "nowrap" }}>+{rbQtyOf(x)} {t("cementBag")}{Number(x.rate) ? " x " + rbMoney(x.rate) + " = " + rbMoney(x.amount) : ""}<RbSupFix item={{ id: x.id, date: x.date, qty: rbQtyOf(x), rate: Number(x.rate) || 0 }} noAdvanced={true} label={"Cement khareed - " + (supName[x.supplierId] || "")}
                    onSave={function (n) { var q = Number(n.qty) || 0, rt = Number(n.rate) || 0; window.rbSuperApi.save("purchases", Object.assign({}, x, { date: n.date || x.date, qty: q, bags: rbMaterialOf(x) === "cement" ? q : x.bags, rate: rt, amount: q * rt + Math.max(0, Number(x.kiraya) || 0) })); }}
                    onDel={function () { window.rbSuperApi.del("purchases", x.id); }} /></span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </RbStCard>
  );
}

function AddStockModal(p) {
  var t = p.t;
  var a = React.useState(""), qty = a[0], setQty = a[1];
  var b = React.useState(rbToday()), date = b[0], setDate = b[1];
  var s1 = React.useState(""), supId = s1[0], setSupId = s1[1];
  var s2 = React.useState(""), rate = s2[0], setRate = s2[1];
  var s3 = React.useState(""), amount = s3[0], setAmount = s3[1];
  var s4 = React.useState(false), addingSup = s4[0], setAddingSup = s4[1];
  var s5 = React.useState(""), newSup = s5[0], setNewSup = s5[1];
  var s6 = React.useState(""), bStore = s6[0], setBStore = s6[1];
  var suppliers = p.suppliers || [];
  var q = Number(qty) || 0;
  var bought = !!supId;
  var canSave = q > 0 && (!bought || !!bStore);
  function round2(n) { return Math.round(n * 100) / 100; }
  function onQty(v) { setQty(v); var qq = Number(v) || 0; if (rate !== "") setAmount(String(round2((Number(rate) || 0) * qq))); }
  function onRate(v) { setRate(v); setAmount(v === "" ? "" : String(round2((Number(v) || 0) * q))); }
  function onAmount(v) { setAmount(v); setRate((v === "" || q <= 0) ? "" : String(round2((Number(v) || 0) / q))); }
  function pickSup(v) {
    if (v === "__new") { setAddingSup(true); return; }
    setSupId(v); setAddingSup(false);
    if (!v) { setRate(""); setAmount(""); }
  }
  var selStyle = Object.assign({}, rbInput(), { fontSize: 14 });
  return (
    <ModalShell onClose={p.onClose} title={t("addStock")}>
      <div style={{ marginBottom: 12, fontSize: 13, color: TC.cream, fontWeight: 600 }}>{variantLabel(t, p.category, p.variant)}</div>
      <Field label={t("qty")}>
        <input type="number" inputMode="numeric" autoFocus value={qty} onChange={function (e) { onQty(e.target.value); }}
          placeholder={t("enterQty")} style={Object.assign({}, rbInput(), { fontSize: 16 })} />
      </Field>
      {p.canSupplier ? (
        <Field label={t("purchasedFrom")}>
          <select value={supId} onChange={function (e) { pickSup(e.target.value); }} style={selStyle}>
            <option value="">{t("ownFactory")}</option>
            {suppliers.map(function (s) { return <option key={s.id} value={s.id}>{s.name}</option>; })}
            <option value="__new">+ {t("addSupplier")}</option>
          </select>
        </Field>
      ) : null}
      {addingSup ? (
        <div style={{ display: "flex", gap: 6, marginTop: -6, marginBottom: 10 }}>
          <input value={newSup} onChange={function (e) { setNewSup(e.target.value); }} placeholder={t("newSupplierName")}
            style={Object.assign({}, rbInput(), { flex: 1, marginBottom: 0 })} />
          <button disabled={!newSup.trim()} onClick={function () {
            var id = p.onAddSupplier ? p.onAddSupplier(newSup, "") : null;
            if (id) setSupId(id);
            setNewSup(""); setAddingSup(false);
          }} style={{ padding: "0 14px", borderRadius: 8, border: "none", background: newSup.trim() ? TC.garden : "#4A4638", color: TC.cream, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>{t("add")}</button>
        </div>
      ) : null}
      {bought ? (
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 11.5, color: "#D8CDA9", fontWeight: 700, marginBottom: 6 }}>Ye maal kis store ka hai? (lazmi)</div>
          <div style={{ display: "flex", gap: 8 }}>{RB_STORES.map(function (st) { var on = bStore === st[0]; return <button key={st[0]} type="button" onClick={function () { setBStore(st[0]); }} style={{ flex: 1, padding: "9px 8px", borderRadius: 8, border: "2px solid " + (on ? "#D9A441" : "#3A362C"), background: on ? "#D9A441" : "transparent", color: on ? "#1C1A15" : "#D8CDA9", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>{st[1]}</button>; })}</div>
        </div>
      ) : null}
      {bought ? (
        <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 12 }}>
          <div style={{ display: "flex", gap: 6 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 10, color: "#A39C8A", marginBottom: 4 }}>{t("ratePerPiece")}</div>
              <input type="number" inputMode="decimal" value={rate} onChange={function (e) { onRate(e.target.value); }}
                placeholder="0" style={Object.assign({}, rbInput(), { fontSize: 15, marginBottom: 0 })} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 10, color: "#A39C8A", marginBottom: 4 }}>{t("purchaseTotal")}</div>
              <input type="number" inputMode="decimal" value={amount} onChange={function (e) { onAmount(e.target.value); }}
                placeholder="0" style={Object.assign({}, rbInput(), { fontSize: 15, marginBottom: 0 })} />
            </div>
          </div>
          <div style={{ fontSize: 10, color: "#A39C8A", marginTop: 8 }}>{t("purchaseNote")}</div>
        </div>
      ) : null}
      {/* Version 354: wasooli hamesha aaj ki date par - jis ne li us ki Day Book mein */}
      <div style={{ fontSize: 12, fontWeight: 700, color: "#D8CDA9", marginBottom: 10 }}>Date: {rbDate(rbToday())} (aaj) - wasooli aap ki Day Book mein jayegi</div>
      <button disabled={!canSave} onClick={function () {
        p.onSave(qty, date, bought ? { supplierId: supId, amount: Number(amount) || 0, store: bStore } : null);
      }} style={{
        width: "100%", marginTop: 6, padding: "12px", borderRadius: 8, border: "none",
        background: canSave ? TC.garden : "#4A4638", color: TC.cream, fontSize: 13.5, fontWeight: 700,
        cursor: canSave ? "pointer" : "not-allowed"
      }}>{t("addStock")}</button>
    </ModalShell>
  );
}

/* "bacha" likhe hue slab: list mein sab se neeche aur alag rang */
var RB_BACHA_COLOR = "#6EC6FF", RB_BACHA_BG = "rgba(110,198,255,0.12)";
function rbIsBacha(cat, v) { return cat === "slab" && /bacha/i.test(variantCustomLabel(cat, v) || ""); }
function rbBachaLast(cat, list) { if (cat !== "slab") return list; return list.filter(function (v) { return !rbIsBacha(cat, v); }).concat(list.filter(function (v) { return rbIsBacha(cat, v); })); }

/* List se stock: saare size ek hi list mein, jitne bane hon un ki tadaad likhein aur ek dafa save */
function BulkStockModal(p) {
  var t = p.t;
  var a = rbUseDraft("bulkstock", "cat", p.startCat || "garden"), cat = a[0], setCat = a[1];
  var b = rbUseDraft("bulkstock", "qtys", {}), qtys = b[0], setQtys = b[1];
  var c = rbUseDraft("bulkstock", "rates", {}), rates = c[0], setRates = c[1];
  var d = React.useState(rbToday()), date = d[0], setDate = d[1];
  var e = rbUseDraft("bulkstock", "supId", ""), supId = e[0], setSupId = e[1];
  var f = rbUseDraft("bulkstock", "bStore", ""), bStore = f[0], setBStore = f[1];
  var g = React.useState(false), addingSup = g[0], setAddingSup = g[1];
  var h = React.useState(""), newSup = h[0], setNewSup = h[1];
  var cg = rbUseDraft("bulkstock", "cem", { garden: "", slab: "" }), cem = cg[0], setCem = cg[1];
  var suppliers = p.suppliers || [];
  var bought = !!supId;
  function key(cc, v) { return cc + "|" + v; }
  var rows = [];
  ["garden", "slab"].forEach(function (cc) { p.variantsFor(cc).forEach(function (v) { var q = Number(qtys[key(cc, v)]) || 0; if (q > 0) rows.push({ category: cc, variant: v, qty: q, rate: rates[key(cc, v)] }); }); });
  var totalPcs = rows.reduce(function (n, r) { return n + r.qty; }, 0);
  var totalAmt = rows.reduce(function (n, r) { return n + (Number(r.rate) || 0) * r.qty; }, 0);
  var canSave = rows.length > 0 && (!bought || !!bStore);
  /* cement ki bori har category ke sizes mein tadaad ke hisaab se baant di jati hai */
  if (!bought) ["garden", "slab"].forEach(function (cc) {
    if (cem[cc] === "" || cem[cc] == null) return;
    var list = rows.filter(function (r) { return r.category === cc; }); if (!list.length) return;
    var total = Math.max(0, Math.round(Number(cem[cc]) || 0)), tq = list.reduce(function (n, r) { return n + r.qty; }, 0), used = 0, rem = [];
    list.forEach(function (r) { var ex = tq > 0 ? total * r.qty / tq : 0, base = Math.floor(ex); r.bags = base; used += base; rem.push({ r: r, f: ex - base }); });
    rem.sort(function (x, y) { return y.f - x.f; });
    for (var i = 0; i < total - used && i < rem.length; i++) rem[i].r.bags += 1;
  });
  function catPcs(cc) { return rows.filter(function (r) { return r.category === cc; }).reduce(function (n, r) { return n + r.qty; }, 0); }
  var lp = (!bought && rows.length && p.labourPreview) ? p.labourPreview(rows, date) : null;
  function catCount(cc) { return rows.filter(function (r) { return r.category === cc; }).length; }
  function setQ(k, v) { var n = Object.assign({}, qtys); n[k] = v; setQtys(n); }
  function setR(k, v) { var n = Object.assign({}, rates); n[k] = v; setRates(n); }
  var small = Object.assign({}, rbInput(), { fontSize: 15, marginBottom: 0, padding: "8px 8px", textAlign: "center" });
  return (
    <ModalShell onClose={p.onClose} title="List se stock add karein">
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        {[["garden", TC.garden], ["slab", TC.slab]].map(function (o) {
          var on = cat === o[0], n = catCount(o[0]);
          return <button key={o[0]} onClick={function () { setCat(o[0]); }} style={{ flex: 1, padding: "9px 8px", borderRadius: 8, border: "2px solid " + (on ? o[1] : "#3A362C"), background: on ? o[1] : "transparent", color: on ? TC.cream : "#A39C8A", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>{t(o[0])}{n ? " (" + n + ")" : ""}</button>;
        })}
      </div>
      <div style={{ display: "flex", gap: 6, fontSize: 10.5, color: "#A39C8A", padding: "0 2px 4px" }}>
        <div style={{ flex: 1 }}>Size</div>
        <div style={{ width: 80, textAlign: "center" }}>{t("qty")}</div>
        {bought ? <div style={{ width: 80, textAlign: "center" }}>{t("ratePerPiece")}</div> : null}
      </div>
      <div style={{ marginBottom: 12 }}>
        {rbBachaLast(cat, p.variantsFor(cat)).map(function (v) {
          var k = key(cat, v), filled = (Number(qtys[k]) || 0) > 0, bacha = rbIsBacha(cat, v);
          return (
            <div key={k} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 6px", borderBottom: "1px dashed #3A362C", background: bacha ? RB_BACHA_BG : "transparent", borderRadius: bacha ? 6 : 0 }}>
              <div className="rb-mono" style={{ flex: 1, fontSize: 14, fontWeight: 700, color: bacha ? RB_BACHA_COLOR : (filled ? "#E6C875" : TC.cream) }}>{variantLabel(t, cat, v)}</div>
              <input type="number" inputMode="numeric" value={qtys[k] || ""} onChange={function (ev) { setQ(k, ev.target.value); }} placeholder="0" style={Object.assign({}, small, { width: 80 })} />
              {bought ? <input type="number" inputMode="decimal" value={rates[k] || ""} onChange={function (ev) { setR(k, ev.target.value); }} placeholder="0" style={Object.assign({}, small, { width: 80 })} /> : null}
            </div>
          );
        })}
      </div>
      {p.canSupplier ? (
        <Field label={t("purchasedFrom")}>
          <select value={supId} onChange={function (ev) { var v = ev.target.value; if (v === "__new") { setAddingSup(true); return; } setSupId(v); setAddingSup(false); }} style={Object.assign({}, rbInput(), { fontSize: 14 })}>
            <option value="">{t("ownFactory")}</option>
            {suppliers.map(function (s) { return <option key={s.id} value={s.id}>{s.name}</option>; })}
            <option value="__new">+ {t("addSupplier")}</option>
          </select>
        </Field>
      ) : null}
      {addingSup ? (
        <div style={{ display: "flex", gap: 6, marginTop: -6, marginBottom: 10 }}>
          <input value={newSup} onChange={function (ev) { setNewSup(ev.target.value); }} placeholder={t("newSupplierName")} style={Object.assign({}, rbInput(), { flex: 1, marginBottom: 0 })} />
          <button disabled={!newSup.trim()} onClick={function () { var id = p.onAddSupplier ? p.onAddSupplier(newSup, "") : null; if (id) setSupId(id); setNewSup(""); setAddingSup(false); }} style={{ padding: "0 14px", borderRadius: 8, border: "none", background: newSup.trim() ? TC.garden : "#4A4638", color: TC.cream, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>{t("add")}</button>
        </div>
      ) : null}
      {bought ? (
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 11.5, color: "#D8CDA9", fontWeight: 700, marginBottom: 6 }}>Ye maal kis store ka hai? (lazmi)</div>
          <div style={{ display: "flex", gap: 8 }}>{RB_STORES.map(function (st) { var on = bStore === st[0]; return <button key={st[0]} type="button" onClick={function () { setBStore(st[0]); }} style={{ flex: 1, padding: "9px 8px", borderRadius: 8, border: "2px solid " + (on ? "#D9A441" : "#3A362C"), background: on ? "#D9A441" : "transparent", color: on ? "#1C1A15" : "#D8CDA9", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>{st[1]}</button>; })}</div>
        </div>
      ) : null}
      <Field label={t("date")}>
        <input type="date" value={date} onChange={function (ev) { setDate(ev.target.value); }} style={rbInput()} />
      </Field>
      {rows.length ? (
        <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 10, fontSize: 12, color: "#D8CDA9" }}>
          {rows.map(function (r) { return <div key={key(r.category, r.variant)}>{variantLabel(t, r.category, r.variant)} — {r.qty}{bought && r.rate ? " × " + rbMoney(Number(r.rate)) : ""}</div>; })}
          <div style={{ marginTop: 6, fontWeight: 700, color: TC.cream }}>Kul: {totalPcs} {t("pieces")}{bought ? " · Rs " + rbMoney(totalAmt) : ""}</div>
        </div>
      ) : null}
      {rows.length && !bought ? (
        <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 10 }}>
          <div style={{ fontSize: 12.5, color: TC.cream, fontWeight: 700, marginBottom: 8 }}>Aaj ka hisaab ({rbDate(date)})</div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "#D8CDA9", padding: "3px 0" }}><span>Naya maal - {t("garden")}</span><b>{catPcs("garden")} {t("pieces")}</b></div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "#D8CDA9", padding: "3px 0" }}><span>Naya maal - {t("slab")}</span><b>{catPcs("slab")} {t("pieces")}</b></div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: TC.cream, padding: "3px 0 8px", borderBottom: "1px dashed #3A362C", fontWeight: 700 }}><span>Kul naya maal</span><span>{totalPcs} {t("pieces")}</span></div>
          <div style={{ fontSize: 11.5, color: "#A39C8A", margin: "8px 0 4px", fontWeight: 700 }}>Labour ke paise (khud bante hain)</div>
          {lp ? Object.keys(lp.byKind).map(function (k) { var x = lp.byKind[k]; return (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "#D8CDA9", padding: "2px 0" }}>
              <span>{t(labourKind(k).labelKey)}{k === "garder" ? (x.already ? " (aaj ki bharai pehle se lagi hai)" : " (1 din bharai)") : " (" + x.qty + " × " + rbMoney(x.rate) + ")"}</span><b>Rs {rbMoney(x.amount)}</b>
            </div>); }) : null}
          {lp && lp.missing.length ? <div style={{ fontSize: 11, color: "#F0A08A", padding: "2px 0" }}>{lp.missing.map(function (k) { return t(labourKind(k).labelKey); }).join(", ")}: labour ka banda/rate set nahi - Labour settings mein set karein</div> : null}
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: TC.cream, padding: "4px 0 8px", borderBottom: "1px dashed #3A362C", fontWeight: 700 }}><span>Kul labour</span><span>Rs {rbMoney(lp ? lp.total : 0)}</span></div>
          <div style={{ fontSize: 11.5, color: "#A39C8A", margin: "8px 0 6px", fontWeight: 700 }}>Cement kitni lagi? (bori)</div>
          {["garden", "slab"].filter(function (cc) { return catPcs(cc) > 0; }).map(function (cc) { return (
            <div key={cc} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <div style={{ flex: 1, fontSize: 12.5, color: "#D8CDA9" }}>{t(cc)} ({catPcs(cc)} {t("pieces")})</div>
              <input type="number" inputMode="numeric" value={cem[cc]} onChange={function (ev) { var n = Object.assign({}, cem); n[cc] = ev.target.value; setCem(n); }} placeholder="bori" style={Object.assign({}, small, { width: 90 })} />
            </div>); })}
          <div style={{ fontSize: 10.5, color: "#A39C8A" }}>Cement khaali chhorein to baad mein poochi jayegi.</div>
        </div>
      ) : null}
      <button disabled={!canSave} onClick={function () { p.onSave(rows, date, bought ? { supplierId: supId, store: bStore } : null); }} style={{
        width: "100%", marginTop: 6, padding: "12px", borderRadius: 8, border: "none",
        background: canSave ? TC.garden : "#4A4638", color: TC.cream, fontSize: 13.5, fontWeight: 700, cursor: canSave ? "pointer" : "not-allowed"
      }}>{rows.length ? "Sab stock add karein (" + rows.length + " size)" : t("addStock")}</button>
    </ModalShell>
  );
}

/* Stock poora add karne ke baad cement - Garder aur Slab ki alag alag */
function CementPromptModal(p) {
  rbUseBack(!p.blocking, p.onLater);
  var t = p.t;
  var entries = p.entries || [];
  var blocking = !!p.blocking;
  var g = React.useState(""), gBags = g[0], setGBags = g[1];
  var sl = React.useState(""), sBags = sl[0], setSBags = sl[1];

  function listOf(cat) { return entries.filter(function (e) { return e.category === cat; }); }
  var gList = listOf("garden"), sList = listOf("slab");
  var okG = gList.length === 0 || (gBags !== "" && Number(gBags) >= 0);
  var okS = sList.length === 0 || (sBags !== "" && Number(sBags) >= 0);
  var canSave = okG && okS;
  var left = (p.cementLeft === null || p.cementLeft === undefined) ? null : p.cementLeft;
  var willUse = (Number(gBags) || 0) + (Number(sBags) || 0);

  function section(cat, list, val, setVal, color) {
    if (list.length === 0) return null;
    var totalQty = list.reduce(function (n, e) { return n + (Number(e.qty) || 0); }, 0);
    return (
      <div style={{ background: TC.paper, borderRadius: 10, padding: 12, marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
          <div className="rb-display" style={{ fontSize: 12.5, fontWeight: 700, color: color }}>{t(cat)}</div>
          <div className="rb-mono" style={{ fontSize: 11.5, fontWeight: 700, color: TC.inkSoft }}>+{totalQty}</div>
        </div>
        <div style={{ maxHeight: 108, overflowY: "auto", marginBottom: 8 }}>
          {list.map(function (e) {
            return (
              <div key={e.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 11, padding: "2px 0", color: TC.inkSoft }}>
                <span>{rbDate(e.date)} · {variantLabel(t, e.category, e.variant)}</span>
                <span className="rb-mono" style={{ fontWeight: 700, color: TC.ink }}>+{e.qty}</span>
              </div>
            );
          })}
        </div>
        <input type="number" inputMode="numeric" value={val} onChange={function (ev) { setVal(ev.target.value); }}
          placeholder={t("cementForCat")} style={Object.assign({}, rbInput(), { fontSize: 16 })} />
      </div>
    );
  }

  return (
    <div className="no-print" style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.72)", zIndex: 9200,
      display: "flex", alignItems: "flex-end", justifyContent: "center"
    }}>
      <div style={{ width: "100%", maxWidth: RB_MW, background: TC.appBg, borderRadius: "16px 16px 0 0", padding: 18, maxHeight: "88vh", overflowY: "auto" }}>
        <div className="rb-display" style={{ color: TC.cream, fontSize: 15, fontWeight: 600, marginBottom: 6 }}>{t("cementPromptTitle")}</div>
        <div style={{ fontSize: 11.5, color: "#A39C8A", marginBottom: 12 }}>{t("cementAskLine")}</div>
        {blocking ? (
          <div style={{ background: TC.stamp, color: TC.cream, borderRadius: 8, padding: "9px 11px", fontSize: 11.5, fontWeight: 700, marginBottom: 12 }}>{t("cementBlocked")}</div>
        ) : null}
        {section("garden", gList, gBags, setGBags, TC.garden)}
        {section("slab", sList, sBags, setSBags, TC.slab)}
        <div style={{ fontSize: 10.5, color: "#A39C8A", marginBottom: 10 }}>{t("cementSkipZero")}</div>
        {left !== null ? (
          <div style={{ fontSize: 10.5, color: willUse > left ? TC.stamp : "#A39C8A", marginBottom: 10 }}>
            {t("cement")} {t("bagsLeft")}: <span className="rb-mono" style={{ fontWeight: 700 }}>{left}</span>
          </div>
        ) : null}
        <button disabled={!canSave} onClick={function () { p.onSave({ garden: Number(gBags) || 0, slab: Number(sBags) || 0 }); }} style={{
          width: "100%", padding: "12px", borderRadius: 8, border: "none",
          background: canSave ? TC.garden : "#4A4638", color: TC.cream, fontSize: 13.5, fontWeight: 700,
          cursor: canSave ? "pointer" : "not-allowed"
        }}>{t("saveCementBtn")}</button>
        {!blocking ? (
          <button onClick={p.onLater} style={{
            width: "100%", marginTop: 8, padding: "10px", borderRadius: 8, border: "1.5px solid " + TC.concrete,
            background: "transparent", color: "#A39C8A", fontSize: 12.5, fontWeight: 600, cursor: "pointer"
          }}>{t("laterBtn")}</button>
        ) : null}
      </div>
    </div>
  );
}

function AddVariantModal(p) {
  var t = p.t;
  var a = React.useState(""), value = a[0], setValue = a[1];
  var lb = React.useState(""), label = lb[0], setLabel = lb[1];
  var canSave = Number(value) > 0;
  return (
    <ModalShell onClose={p.onClose} title={t("addNewSize")}>
      <div style={{ marginBottom: 12, fontSize: 13, color: TC.cream, fontWeight: 600 }}>{p.category === "garden" ? t("garden") : t("slab")}</div>
      <Field label={t("enterNewSize")}>
        <input type="number" inputMode="decimal" autoFocus value={value} onChange={function (e) { setValue(e.target.value); }}
          placeholder={p.category === "garden" ? "21" : "5.0"} style={Object.assign({}, rbInput(), { fontSize: 16 })} />
      </Field>
      <Field label={t("sizeLabelOptional")}>
        <input type="text" value={label} onChange={function (e) { setLabel(e.target.value); }}
          placeholder={t("sizeLabelPlaceholder")} style={rbInput()} />
      </Field>
      <button disabled={!canSave} onClick={function () { p.onSave(value, label); }} style={{
        width: "100%", marginTop: 6, padding: "12px", borderRadius: 8, border: "none",
        background: canSave ? TC.slab : "#4A4638", color: TC.cream, fontSize: 13.5, fontWeight: 700,
        cursor: canSave ? "pointer" : "not-allowed"
      }}>{t("addNewSize")}</button>
    </ModalShell>
  );
}

function StockHistoryModal(p) {
  var t = p.t;
  var entries = p.entries;
  var canEdit = p.canEdit !== false;
  var e = React.useState(null), editingId = e[0], setEditingId = e[1];
  var f = React.useState(""), editQty = f[0], setEditQty = f[1];
  var g = React.useState(""), editDate = g[0], setEditDate = g[1];
  function startEdit(entry) {
    setEditingId(entry.id); setEditQty(String(entry.qty)); setEditDate(entry.date);
  }
  function saveEdit() {
    var q = Number(editQty);
    if (!(q > 0)) return;
    p.onEdit(editingId, q, editDate || rbToday());
    setEditingId(null);
  }
  function doDelete(entry) {
    if (window.confirm(t("confirmDeleteStockEntry"))) { p.onDelete(entry.id); }
  }
  return (
    <ModalShell onClose={p.onClose} title={t("stockHistory")}>
      <div style={{ marginBottom: 12, fontSize: 13, color: TC.cream, fontWeight: 600 }}>{variantLabel(t, p.category, p.variant)}</div>
      {entries.length === 0 ? (
        <div style={{ fontSize: 12, color: "#A39C8A", textAlign: "center", padding: "16px 0" }}>{t("noStockYet")}</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {entries.map(function (entry) {
            var isEditing = editingId === entry.id;
            return (
              <div key={entry.id} style={{ background: TC.paper, borderRadius: 8, padding: "10px 12px" }}>
                {isEditing ? (
                  <div>
                    <Field label={t("qty")}>
                      <input type="number" inputMode="numeric" autoFocus value={editQty} onChange={function (ev) { setEditQty(ev.target.value); }} style={rbInput()} />
                    </Field>
                    <Field label={t("date")}>
                      <input type="date" value={editDate} onChange={function (ev) { setEditDate(ev.target.value); }} style={rbInput()} />
                    </Field>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={saveEdit} style={{ flex: 1, padding: "9px", borderRadius: 7, border: "none", background: TC.garden, color: TC.cream, fontWeight: 700, cursor: "pointer" }}>{t("save")}</button>
                      <button onClick={function () { setEditingId(null); }} style={{ flex: 1, padding: "9px", borderRadius: 7, border: "1.5px solid " + TC.paperLine, background: "transparent", color: TC.inkSoft, fontWeight: 700, cursor: "pointer" }}>{t("cancel")}</button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <div>
                      <div className="rb-mono" style={{ fontSize: 14, fontWeight: 700, color: TC.ink }}>{entry.qty}{(Number(entry.cementBags) || 0) > 0 ? <span style={{ fontSize: 10, fontWeight: 600, color: TC.inkSoft }}>  ·  {t("cement")} {entry.cementBags}</span> : null}</div>
                      <div className="rb-mono" style={{ fontSize: 10.5, color: TC.inkSoft, marginTop: 2 }}>{rbDate(entry.date)}</div>
                    </div>
                    {((p.canVerify !== undefined ? p.canVerify : canEdit) && !entry.verified && p.onVerifyStock) ? (
                      <button onClick={function () { p.onVerifyStock(entry.id); }} style={{ padding: "5px 10px", borderRadius: 6, border: "none", background: TC.success, color: TC.cream, fontSize: 10.5, fontWeight: 700, cursor: "pointer" }}>{t("verifyGp")}</button>
                    ) : null}
                    {entry.verified ? (
                      <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase", background: TC.success, color: TC.cream }}>{t("gpVerifiedTag")}</span>
                    ) : null}
                    {canEdit ? (
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={function () { startEdit(entry); }} style={{ width: 30, height: 30, borderRadius: 6, border: "none", background: TC.paperDark, color: TC.ink, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><Ico name="pencil" size={14} /></button>
                      <button onClick={function () { doDelete(entry); }} style={{ width: 30, height: 30, borderRadius: 6, border: "none", background: TC.stamp, color: TC.cream, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><Ico name="trash" size={14} /></button>
                    </div>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
}
function InlineShell(p) {
  return (
    <div style={{ padding: "14px 14px 4px" }}>
      {p.title ? (<div className="rb-display" style={{ fontSize: 14, fontWeight: 700, color: TC.cream, marginBottom: 12 }}>{p.title}</div>) : null}
      {p.children}
    </div>
  );
}
function OpeningDirPicker(p) {
  var opts = [["due", p.dueLabel], ["adv", p.advLabel]];
  return (
    <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
      {opts.map(function (o) {
        var id = o[0], label = o[1], on = p.value === id;
        return (
          <button key={id} onClick={function () { p.onChange(id); }} style={{
            flex: 1, padding: "8px 6px", borderRadius: 7, border: "1.5px solid " + (on ? TC.amber : "#3A362C"),
            background: on ? TC.amber : "transparent", color: on ? TC.ink : "#A39C8A",
            fontSize: 11, fontWeight: 700, cursor: "pointer"
          }}>{label}</button>
        );
      })}
    </div>
  );
}
function SupplierModal(p) {
  var t = p.t, suppliers = p.suppliers || [], supplierTotals = p.supplierTotals;
  var Shell = p.inline ? InlineShell : ModalShell;
  var o1 = React.useState(""), obAmt = o1[0], setObAmt = o1[1];
  var o2 = React.useState("due"), obDir = o2[0], setObDir = o2[1];
  var o3 = React.useState(rbToday()), obDate = o3[0], setObDate = o3[1];
  var o4 = React.useState(false), obOpen = o4[0], setObOpen = o4[1];
  var n3 = React.useState(""), newOb = n3[0], setNewOb = n3[1];
  var n4 = React.useState("due"), newObDir = n4[0], setNewObDir = n4[1];
  var a = React.useState(null), openId = a[0], setOpenId = a[1];
  var b = React.useState(false), adding = b[0], setAdding = b[1];
  var n1 = React.useState(""), nm = n1[0], setNm = n1[1];
  var n2 = React.useState(""), mob = n2[0], setMob = n2[1];
  var c1 = React.useState(""), pBags = c1[0], setPBags = c1[1];
  var c2 = React.useState(""), pRate = c2[0], setPRate = c2[1];
  var c3 = React.useState(rbToday()), pDate = c3[0], setPDate = c3[1];
  var m1 = React.useState("cement"), pMat = m1[0], setPMat = m1[1];
  var m9 = React.useState(""), pStore = m9[0], setPStore = m9[1];
  var kr = React.useState(""), pKiraya = kr[0], setPKiraya = kr[1];
  var m2 = React.useState(false), addMat = m2[0], setAddMat = m2[1];
  var m3 = React.useState(""), matName = m3[0], setMatName = m3[1];
  var m4 = React.useState(""), matUnit = m4[0], setMatUnit = m4[1];
  var mats = p.materials || [];
  var curMat = null; mats.forEach(function (x) { if (x.id === pMat) curMat = x; });
  var d1 = React.useState(""), payAmt = d1[0], setPayAmt = d1[1];
  var d2 = React.useState(rbToday()), payDate = d2[0], setPayDate = d2[1];
  var d3s = React.useState(""), supNote = d3s[0], setSupNote = d3s[1];
  var lgSp = React.useState(false), supLedger = lgSp[0], setSupLedger = lgSp[1];
  var current = null;
  suppliers.forEach(function (x) { if (x.id === openId) current = x; });

  if (current) {
    var tot = supplierTotals(current.id);
    var rows = tot.purchases.map(function (x) { return { k: "buy", id: x.id, src: x, date: x.date, bags: rbQtyOf(x), unit: x.unit || "", matName: (x.store === "rangpur" ? "Rangpur: " : "Himmat: ") + (x.materialName || ""), rate: x.rate, amount: x.amount }; })
      .concat(tot.payments.map(function (x) { return { k: "pay", id: x.id, src: x, date: x.date, amount: x.amount }; }))
      .sort(function (m, n) { return String(m.date || "").localeCompare(String(n.date || "")); });
    return (
      <Shell onClose={p.onClose} title={current.name}>
        <button onClick={function () { setOpenId(null); }} style={{ background: "none", border: "none", color: "#A39C8A", fontSize: 12, cursor: "pointer", padding: 0, marginBottom: 10 }}>&#8592; {t("suppliers")}</button>
        {p.isAdmin && rbIsSuper() && p.onRenameSupplier ? <RbLabourerRename lb={current} onSave={p.onRenameSupplier} /> : null}
        <RbLedgerButton onClick={function () { setSupLedger(true); }} label={p.isAdmin ? "Supplier ka ledger" : "Supplier ka ledger (pichla 1 hafta)"} />
        {/* User: sirf pichle 7 din ki entries; us se pehle ka sab "Pichla baqi" ki ek line, aur neeche abhi ka Baqaya */}
        {supLedger ? <RbLedgerModal t={t} title={current.name} subtitle={p.isAdmin ? "Supplier" : "Supplier - pichla 1 hafta"} rows={rbSupplierLedgerRows(current, tot)} colA="Maal liya" colB="Payment di" balLabel="Baqi"
          fixedRange={p.isAdmin ? null : (function () { var x = new Date(); x.setDate(x.getDate() - 6); return { from: isoOf(x), to: null }; })()} showBaqaya={!p.isAdmin}
          onClose={function () { setSupLedger(false); }} note="Baqi = hum ne supplier ko dena hai. Minus (-) = hum ne zyada diya hua hai." /> : null}
        {/* User sirf entry aur payment kare - supplier ka balance / hisaab sirf Admin dekhe */}
        {!p.isAdmin ? null : <div style={{ background: TC.paper, borderRadius: 8, padding: 10, marginBottom: 10 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 4 }}>
            <StatBlock label={t("qty")} value={tot.bags} bold />
            <StatBlock label={t("billsTotal")} value={"Rs " + rbMoney(tot.amount)} bold />
            <StatBlock label={t("billsReceived")} value={"Rs " + rbMoney(tot.paid)} bold color={TC.success} />
            <StatBlock label={t("supplierBaqi")} value={"Rs " + rbMoney(tot.dues)} bold color={tot.dues > 0 ? TC.stamp : TC.success} />
          </div>
          {tot.opening ? (
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, marginTop: 6, borderTop: "1px dashed " + TC.paperLine, paddingTop: 5 }}>
              <span style={{ color: TC.inkSoft }}>{t("openingBalance")}{current.openingDate ? " · " + rbDate(current.openingDate) : ""}</span>
              <span className="rb-mono" style={{ fontWeight: 700, color: tot.opening > 0 ? TC.stamp : TC.success }}>{tot.opening < 0 ? "-" : ""}Rs {rbMoney(Math.abs(tot.opening))}</span>
            </div>
          ) : null}
        </div>}

        {(p.isAdmin && p.onSetSupplierOpening) ? (
          obOpen ? (
            <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 10 }}>
              <div style={{ fontSize: 11.5, color: TC.cream, fontWeight: 700, marginBottom: 6 }}>{t("openingBalance")}</div>
              <div style={{ fontSize: 10, color: "#A39C8A", marginBottom: 8 }}>{t("openingHintSupp")}</div>
              <OpeningDirPicker value={obDir} onChange={setObDir} dueLabel={t("openingSuppDue")} advLabel={t("openingSuppAdv")} />
              <input type="number" inputMode="decimal" value={obAmt} onChange={function (e) { setObAmt(e.target.value); }} placeholder={t("openingAmount")} style={{ width: "100%", boxSizing: "border-box", padding: "8px 9px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 13, marginBottom: 6 }} />
              <input type="date" value={obDate} onChange={function (e) { setObDate(e.target.value); }} style={{ width: "100%", boxSizing: "border-box", padding: "8px 9px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 13, marginBottom: 8 }} />
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={function () { p.onSetSupplierOpening(current.id, obAmt, obDir, obDate); setObOpen(false); }} style={{ flex: 1, padding: "9px", borderRadius: 7, border: "none", background: TC.garden, color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>{t("save")}</button>
                <button onClick={function () { setObOpen(false); }} style={{ flex: 1, padding: "9px", borderRadius: 7, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>{t("cancel")}</button>
              </div>
            </div>
          ) : (
            <button onClick={function () { setObAmt(Math.max(0, Number(current.opening) || 0) ? String(Number(current.opening)) : ""); setObDir(current.openingDir === "adv" ? "adv" : "due"); setObDate(current.openingDate || rbToday()); setObOpen(true); }} style={{ width: "100%", marginBottom: 10, padding: "9px", borderRadius: 8, border: "1.5px dashed " + TC.concrete, background: "transparent", color: "#A39C8A", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>{tot.opening ? t("openingBalance") + " — " + t("edit") : "+ " + t("openingBalance")}</button>
          )
        ) : null}

        {(function () {
          /* ---- Maal kharid + Adaigi: naya khoobsurat design (kaam wahi purana) ---- */
          var buyOk = Number(pBags) > 0 && !!pStore;
          var payOk = Number(payAmt) > 0 && !!supNote.trim();
          var buyTotal = (Number(pBags) || 0) * (Number(pRate) || 0) + Math.max(0, Number(pKiraya) || 0);
          var lbl = { fontSize: 10.5, color: "#A39C8A", fontWeight: 700, marginBottom: 4, letterSpacing: 0.3 };
          var fld = { width: "100%", boxSizing: "border-box", padding: "11px 12px", borderRadius: 10, border: "1.5px solid #4A4436", background: "#1C1A15", color: TC.cream, fontSize: 15, outline: "none" };
          function card(accent) { return { position: "relative", background: "linear-gradient(180deg, #312C24 0%, #26221C 100%)", borderRadius: 14, padding: "14px 14px 14px 16px", marginBottom: 12, border: "1px solid #3A362C", borderLeft: "5px solid " + accent, boxShadow: "0 4px 14px rgba(0,0,0,.28)" }; }
          function head(accent, mark, title, sub) {
            return (
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                <span style={{ width: 34, height: 34, borderRadius: 10, background: accent, color: TC.cream, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17, fontWeight: 800, flexShrink: 0 }}>{mark}</span>
                <span style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 15, color: TC.cream, fontWeight: 800 }}>{title}</div>
                  <div style={{ fontSize: 10.5, color: "#A39C8A" }}>{sub}</div>
                </span>
              </div>
            );
          }
          function bigBtn(ok, bg) { return { width: "100%", marginTop: 12, padding: "13px", borderRadius: 11, border: "none", background: ok ? bg : "#4A4638", color: ok ? TC.cream : "#8A8270", fontWeight: 800, fontSize: 14, letterSpacing: 0.4, cursor: ok ? "pointer" : "not-allowed", boxShadow: ok ? "0 3px 10px rgba(0,0,0,.35)" : "none" }; }
          return (
            <React.Fragment>
              <div style={card(TC.garden)}>
                {head(TC.garden, "+", t("buyMaterial"), "Supplier se aaya hua maal likhein")}
                <div style={lbl}>STORE (lazmi)</div>
                <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                  {RB_STORES.map(function (st) { var on = pStore === st[0]; return <button key={st[0]} type="button" onClick={function () { setPStore(st[0]); }} style={{ flex: 1, padding: "10px 8px", borderRadius: 10, border: "2px solid " + (on ? "#D9A441" : "#4A4436"), background: on ? "#D9A441" : "#1C1A15", color: on ? "#1C1A15" : "#D8CDA9", fontSize: 13.5, fontWeight: 800, cursor: "pointer" }}>{on ? "\u2713 " : ""}{st[1]}</button>; })}
                </div>
                <div style={lbl}>RAW MATERIAL</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                  {mats.map(function (m) { var on = pMat === m.id; return <button key={m.id} type="button" onClick={function () { setPMat(m.id); }} style={{ padding: "8px 12px", borderRadius: 20, border: "1.5px solid " + (on ? TC.garden : "#4A4436"), background: on ? TC.garden : "transparent", color: on ? TC.cream : "#D8CDA9", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>{m.name} <span style={{ opacity: 0.75, fontWeight: 600 }}>({m.unit})</span></button>; })}
                </div>
                <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={lbl}>QTY {curMat ? "(" + curMat.unit + ")" : ""}</div>
                    <input type="number" inputMode="numeric" value={pBags} onChange={function (e) { setPBags(e.target.value); }} placeholder="0" style={fld} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={lbl}>RATE (Rs)</div>
                    <input type="number" inputMode="numeric" value={pRate} onChange={function (e) { setPRate(e.target.value); }} placeholder="0" style={fld} />
                  </div>
                </div>
                <div style={lbl}>KIRAYA (Rs) — agar ho</div>
                <input type="number" inputMode="numeric" value={pKiraya} onChange={function (e) { setPKiraya(e.target.value); }} placeholder="0" style={Object.assign({}, fld, { marginBottom: 10 })} />
                <div style={lbl}>DATE</div>
                <input type="date" value={pDate} onChange={function (e) { setPDate(e.target.value); }} style={fld} />
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12, padding: "11px 14px", borderRadius: 10, background: "rgba(92,122,63,.18)", border: "1px dashed " + TC.garden }}>
                  <span style={{ fontSize: 12, color: "#C9D6B8", fontWeight: 700 }}>{t("total")}</span>
                  <span className="rb-mono" style={{ fontSize: 18, color: TC.cream, fontWeight: 800 }}>Rs {rbMoney(buyTotal)}</span>
                </div>
                <button disabled={!buyOk} onClick={function () { if (!pStore) return; p.onAddPurchase(current.id, pBags, pRate, pDate, pMat, pStore, pKiraya); setPBags(""); setPRate(""); setPStore(""); setPKiraya(""); }} style={bigBtn(buyOk, TC.garden)}>{t("buyMaterial")} {"\u2714"}</button>
              </div>

              <div style={card(TC.stamp)}>
                {head(TC.stamp, "Rs", t("payToSupplier"), "Supplier ko di gayi raqam likhein")}
                <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={lbl}>RAQAM (Rs)</div>
                    <input type="number" inputMode="numeric" value={payAmt} onChange={function (e) { setPayAmt(e.target.value); }} placeholder="0" style={Object.assign({}, fld, { fontSize: 17, fontWeight: 700 })} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={lbl}>DATE</div>
                    <input type="date" value={payDate} onChange={function (e) { setPayDate(e.target.value); }} style={fld} />
                  </div>
                </div>
                <div style={lbl}>DESCRIPTION (lazmi)</div>
                <input value={supNote} onChange={function (e) { setSupNote(e.target.value); }} placeholder="Jaise: cash, bank, cheque, kis ke haath" style={Object.assign({}, fld, { border: "1.5px solid " + (supNote.trim() ? "#4A4436" : TC.stamp) })} />
                <button disabled={!payOk} onClick={function () { p.onPaySupplier(current.id, payAmt, payDate, supNote.trim()); setPayAmt(""); setSupNote(""); }} style={bigBtn(payOk, TC.stamp)}>{t("payToSupplier")}{Number(payAmt) > 0 ? " \u2014 Rs " + rbMoney(payAmt) : ""}</button>
              </div>
            </React.Fragment>
          );
        })()}

        {!p.isAdmin ? null : rows.length === 0 ? (
          <div style={{ fontSize: 11.5, color: "#A39C8A", textAlign: "center", padding: "10px 0" }}>{t("noEntriesRange")}</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {rows.map(function (r) {
              var buy = r.k === "buy";
              var acc = buy ? TC.garden : TC.stamp;
              var stName = buy ? (r.src && r.src.store === "rangpur" ? "Rangpur" : "Himmat") : "";
              return (
                <div key={r.k + r.id} style={{ background: TC.paper, borderRadius: 11, padding: "10px 12px 10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, borderLeft: "5px solid " + acc, boxShadow: "0 2px 8px rgba(0,0,0,.18)" }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 10, fontWeight: 800, color: TC.cream, background: acc, padding: "2px 8px", borderRadius: 10, letterSpacing: 0.3 }}>{buy ? "MAAL KHARID" : "ADAIGI"}</span>
                      {buy ? <span style={{ fontSize: 10, fontWeight: 700, color: TC.ink, background: "#E9D9AE", padding: "2px 8px", borderRadius: 10 }}>{stName}</span> : null}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: TC.ink, marginTop: 4 }}>{buy ? ((r.src && r.src.materialName) || t("buyMaterial")) : ((r.src && (r.src.note || r.src.desc || r.src.description)) || t("payToSupplier"))}</div>
                    <div className="rb-mono" style={{ fontSize: 10.5, color: TC.inkSoft, marginTop: 2 }}>{rbDate(r.date)}{buy ? " \u00b7 " + r.bags + " " + (r.unit || "") + (Number(r.rate) ? " \u00d7 " + rbMoney(r.rate) : "") + (Number(r.src && r.src.kiraya) > 0 ? " + Kiraya " + rbMoney(r.src.kiraya) : "") : ""}</div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <span className="rb-mono" style={{ fontSize: 15, fontWeight: 800, color: buy ? TC.ink : TC.stamp, whiteSpace: "nowrap" }}>{buy ? "" : "-"}Rs {rbMoney(r.amount)}</span>
                    <div><RbSupFix inline={false} coll={buy ? "purchases" : "supplierPayments"} item={r.src} /></div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Shell>
    );
  }

  return (
    <Shell onClose={p.onClose} title={t("suppliers")}>
      {adding ? (
        <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 12 }}>
          <input value={nm} onChange={function (e) { setNm(e.target.value); }} placeholder={t("supplierName")} style={{ width: "100%", boxSizing: "border-box", padding: "9px 10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 14, marginBottom: 6 }} />
          <input type="tel" value={mob} onChange={function (e) { setMob(e.target.value); }} placeholder="03xx xxxxxxx" style={{ width: "100%", boxSizing: "border-box", padding: "9px 10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 14, marginBottom: 8 }} />
          <div style={{ fontSize: 10.5, color: "#A39C8A", marginBottom: 5 }}>{t("openingBalance")} — {t("openingHintSupp")}</div>
          <OpeningDirPicker value={newObDir} onChange={setNewObDir} dueLabel={t("openingSuppDue")} advLabel={t("openingSuppAdv")} />
          <input type="number" inputMode="decimal" value={newOb} onChange={function (e) { setNewOb(e.target.value); }} placeholder={t("openingAmount")} style={{ width: "100%", boxSizing: "border-box", padding: "9px 10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 14, marginBottom: 8 }} />
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={function () { p.onAddSupplier(nm, mob, newOb, newObDir, rbToday()); setNm(""); setMob(""); setNewOb(""); setNewObDir("due"); setAdding(false); }} disabled={!nm.trim()} style={{ flex: 1, padding: "9px", borderRadius: 7, border: "none", background: nm.trim() ? TC.garden : "#4A4638", color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: nm.trim() ? "pointer" : "not-allowed" }}>{t("save")}</button>
            <button onClick={function () { setAdding(false); }} style={{ flex: 1, padding: "9px", borderRadius: 7, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>{t("cancel")}</button>
          </div>
        </div>
      ) : (
        <button onClick={function () { setAdding(true); }} style={{ width: "100%", marginBottom: 12, padding: "10px", borderRadius: 8, border: "1.5px dashed " + TC.concrete, background: "transparent", color: "#A39C8A", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>+ {t("addSupplier")}</button>
      )}

      {p.isAdmin ? (addMat ? (
        <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 12 }}>
          <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
            <input value={matName} onChange={function (e) { setMatName(e.target.value); }} placeholder={t("materialLabel")} style={{ flex: 2, minWidth: 0, padding: "9px 10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 13.5 }} />
            <input value={matUnit} onChange={function (e) { setMatUnit(e.target.value); }} placeholder={t("unitLabel")} style={{ flex: 1, minWidth: 0, padding: "9px 10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 13.5 }} />
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={function () { p.onAddMaterial(matName, matUnit); setMatName(""); setMatUnit(""); setAddMat(false); }} disabled={!matName.trim()} style={{ flex: 1, padding: "9px", borderRadius: 7, border: "none", background: matName.trim() ? TC.garden : "#4A4638", color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: matName.trim() ? "pointer" : "not-allowed" }}>{t("save")}</button>
            <button onClick={function () { setAddMat(false); }} style={{ flex: 1, padding: "9px", borderRadius: 7, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>{t("cancel")}</button>
          </div>
        </div>
      ) : (
        <button onClick={function () { setAddMat(true); }} style={{ width: "100%", marginBottom: 12, padding: "9px", borderRadius: 8, border: "1.5px dashed " + TC.concrete, background: "transparent", color: "#A39C8A", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>+ {t("addMaterial")}</button>
      )) : null}

      {suppliers.length > 0 ? (function () {
        if (!p.isAdmin) return null;
        var sAll = { amount: 0, paid: 0, dues: 0, bags: 0 };
        suppliers.forEach(function (sp) {
          var q = supplierTotals(sp.id);
          sAll.amount += q.amount; sAll.paid += q.paid; sAll.dues += q.dues; sAll.bags += q.bags;
        });
        return (
          <div style={{ background: TC.paper, borderRadius: 8, padding: 10, marginBottom: 10 }}>
            <div className="rb-display" style={{ fontSize: 11.5, fontWeight: 700, color: TC.ink, marginBottom: 6 }}>{t("supplierSummary")}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4 }}>
              <StatBlock label={t("supAllBuy")} value={"Rs " + rbMoney(sAll.amount)} bold />
              <StatBlock label={t("supAllPaid")} value={"Rs " + rbMoney(sAll.paid)} bold color={TC.success} />
              <StatBlock label={t("supAllDues")} value={"Rs " + rbMoney(sAll.dues)} bold color={sAll.dues > 0 ? TC.stamp : TC.success} />
            </div>
            <div style={{ borderTop: "1px dashed " + TC.paperLine, marginTop: 6, paddingTop: 5, display: "flex", justifyContent: "space-between", fontSize: 10.5 }}>
              <span style={{ color: TC.inkSoft }}>{t("cementBags")}</span>
              <span className="rb-mono" style={{ fontWeight: 700, color: TC.ink }}>{sAll.bags}</span>
            </div>
          </div>
        );
      })() : null}

      {suppliers.length === 0 ? (
        <div style={{ fontSize: 12, color: "#A39C8A", textAlign: "center", padding: "16px 0" }}>{t("noSuppliers")}</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {suppliers.map(function (sp) {
            var tt = supplierTotals(sp.id);
            return (
              <div key={sp.id} onClick={function () { setOpenId(sp.id); }} style={{ background: TC.paper, borderRadius: 8, padding: "10px 12px", cursor: "pointer" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: TC.ink }}>{sp.name}<RbSupFix coll="suppliers" item={sp} label={"Supplier - " + sp.name} /></span>
                  {p.isAdmin ? <span className="rb-mono" style={{ fontSize: 12, fontWeight: 700, color: tt.dues > 0 ? TC.stamp : TC.success, whiteSpace: "nowrap" }}>Rs {rbMoney(tt.dues)}</span> : null}
                </div>
                {!p.isAdmin ? null : <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, marginTop: 2, gap: 8 }}>
                  <span style={{ color: TC.inkSoft }}>{tt.bags} {t("cementBags")}{tt.opening ? " · " + t("openingBalance") + " " + (tt.opening < 0 ? "-" : "") + rbMoney(Math.abs(tt.opening)) : ""}</span>
                  <span style={{ color: TC.inkSoft }}>{t("billsTotal")} {rbMoney(tt.amount)} · {t("billsReceived")} {rbMoney(tt.paid)}</span>
                </div>}
              </div>
            );
          })}
        </div>
      )}
    </Shell>
  );
}
function SupplierTab(p) {
  return (
    <SupplierModal inline t={p.t} suppliers={p.suppliers} supplierTotals={p.supplierTotals} materials={p.materials}
      isAdmin={p.isAdmin} onAddMaterial={p.onAddMaterial} onAddSupplier={p.onAddSupplier}
      onAddPurchase={p.onAddPurchase} onPaySupplier={p.onPaySupplier} onRenameSupplier={p.onRenameSupplier} onSetSupplierOpening={p.onSetSupplierOpening} />
  );
}
/* ---- labour: banda kaunsa kaam karta hai (chips) ---- */
function LabourKindChips(p) {
  var t = p.t, value = p.value || [], disabled = !!p.disabled;
  function toggle(id) {
    if (disabled) return;
    var has = value.indexOf(id) >= 0;
    p.onChange(has ? value.filter(function (x) { return x !== id; }) : value.concat([id]));
  }
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
      {LABOUR_KINDS.map(function (k) {
        var on = value.indexOf(k.id) >= 0;
        return (
          <button key={k.id} onClick={function () { toggle(k.id); }} disabled={disabled} style={{
            padding: "5px 9px", borderRadius: 20, border: "1.5px solid " + (on ? TC.amber : "#3A362C"),
            background: on ? TC.amber : "transparent", color: on ? TC.ink : "#A39C8A",
            fontSize: 10.5, fontWeight: 700, cursor: disabled ? "default" : "pointer"
          }}>{t(k.labelKey)}</button>
        );
      })}
    </div>
  );
}

function LabourKindTags(p) {
  var t = p.t, kinds = p.kinds || [];
  if (!kinds.length) return <span style={{ fontSize: 9.5, color: TC.concrete }}>{t("labourNoKind")}</span>;
  return (
    <span style={{ display: "inline-flex", flexWrap: "wrap", gap: 4 }}>
      {kinds.map(function (k) {
        return <span key={k} style={{ fontSize: 9, fontWeight: 700, color: TC.ink, background: "#E3D9BC", borderRadius: 20, padding: "2px 7px" }}>{t(labourKind(k).labelKey)}</span>;
      })}
    </span>
  );
}

/* ---- har kism ka muqarrar banda + rate (ek dafa set) ---- */
function LabourConfigCard(p) {
  var t = p.t, labourers = p.labourers || [], config = p.config || {};
  var o = React.useState(false), open = o[0], setOpen = o[1];
  var d = React.useState({}), draft = d[0], setDraft = d[1];
  var inp = { width: "100%", boxSizing: "border-box", padding: "8px 9px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 13 };
  function val(kind, field) {
    var k = draft[kind];
    if (k && k[field] !== undefined) return k[field];
    var c = labourCfgOf(config, kind);
    return field === "rate" ? (c.rate ? String(c.rate) : "") : c.labourerId;
  }
  function set(kind, field, v) {
    setDraft(function (x) { var n = Object.assign({}, x); n[kind] = Object.assign({}, n[kind] || {}); n[kind][field] = v; return n; });
  }
  var dirty = Object.keys(draft).length > 0;
  return (
    <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 10 }}>
      <button onClick={function () { setOpen(!open); }} style={{ width: "100%", background: "none", border: "none", padding: 0, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 11.5, color: TC.cream, fontWeight: 700 }}>{t("labourSettings")} <span style={{ color: TC.amber }}>({rbStoreName()} store)</span></span>
        <span style={{ color: "#A39C8A", fontSize: 12 }}>{open ? "−" : "+"}</span>
      </button>
      {open ? (
        <div style={{ marginTop: 8 }}>
          <div style={{ fontSize: 10, color: "#A39C8A", marginBottom: 8, lineHeight: 1.5 }}>{t("labourSettingsHint")}</div>
          {LABOUR_KINDS.map(function (k) {
            if (k.id === "custom") return null;
            return (
              <div key={k.id} style={{ background: TC.paper, borderRadius: 7, padding: 8, marginBottom: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 5 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: TC.ink }}>{t(k.labelKey)}</span>
                  <span style={{ fontSize: 9.5, color: TC.inkSoft }}>{t("labourRatePer")} / {t(k.unitKey)}</span>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <select value={val(k.id, "labourerId")} onChange={function (e) { set(k.id, "labourerId", e.target.value); }}
                    style={Object.assign({}, inp, { flex: 2, color: TC.ink, background: "#F3EAD3", border: "1.5px solid " + TC.paperLine })}>
                    <option value="">{t("labourNoOne")}</option>
                    {labourers.map(function (lb) { return <option key={lb.id} value={lb.id}>{lb.name}</option>; })}
                  </select>
                  <input type="number" inputMode="decimal" value={val(k.id, "rate")} onChange={function (e) { set(k.id, "rate", e.target.value); }}
                    placeholder={t("labourRatePer")} style={Object.assign({}, inp, { flex: 1, color: TC.ink, background: "#F3EAD3", border: "1.5px solid " + TC.paperLine })} />
                </div>
              </div>
            );
          })}
          <div style={{ background: TC.paper, borderRadius: 7, padding: 8, marginBottom: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 5 }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: TC.ink }}>Extra garder (chhat fitting)</span>
              <span style={{ fontSize: 9.5, color: TC.inkSoft }}>Rate / garder</span>
            </div>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <span style={{ flex: 2, fontSize: 10.5, color: TC.inkSoft }}>Pemaish bill ke har extra garder ka - chhat fitting wale bande ke khate mein</span>
              <input type="number" inputMode="decimal" value={(draft.extraGarder && draft.extraGarder.rate !== undefined) ? draft.extraGarder.rate : String(((config || {}).extraGarder && (config || {}).extraGarder.rate !== undefined) ? config.extraGarder.rate : 100)} onChange={function (e) { set("extraGarder", "rate", e.target.value); }}
                placeholder="100" style={Object.assign({}, inp, { flex: 1, color: TC.ink, background: "#F3EAD3", border: "1.5px solid " + TC.paperLine })} />
            </div>
          </div>
          <button disabled={!dirty} onClick={function () {
            Object.keys(draft).forEach(function (kind) {
              var c = labourCfgOf(config, kind);
              var lid = draft[kind].labourerId !== undefined ? draft[kind].labourerId : c.labourerId;
              var rt = draft[kind].rate !== undefined ? draft[kind].rate : c.rate;
              p.onSave(kind, lid, rt);
            });
            setDraft({});
          }} style={{ width: "100%", padding: "10px", borderRadius: 7, border: "none", background: dirty ? TC.garden : "#4A4638", color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: dirty ? "pointer" : "not-allowed" }}>{t("save")}</button>
        </div>
      ) : null}
    </div>
  );
}

/* ---- jin par mazdoori reh gayi: ek ek kar ke darj karein ---- */
function LabourPendingRow(p) {
  var t = p.t, item = p.item, labourers = p.labourers || [], cfg = labourCfgOf(p.config, item.kind);
  var a = React.useState(cfg.labourerId), lid = a[0], setLid = a[1];
  var b = React.useState(cfg.rate ? String(cfg.rate) : ""), rate = b[0], setRate = b[1];
  var c = React.useState(item.extraDefault ? String(item.extraDefault) : ""), extra = c[0], setExtra = c[1];
  var kk = labourKind(item.kind);
  var amt = labourEntryAmount(item.qty, rate, extra, 0);
  var inp = { width: "100%", boxSizing: "border-box", padding: "8px 9px", borderRadius: 7, border: "1.5px solid " + TC.paperLine, background: "#F3EAD3", color: TC.ink, fontSize: 13 };
  return (
    <div style={{ background: TC.paper, borderRadius: 8, padding: 10, marginBottom: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
        <span style={{ fontSize: 11.5, fontWeight: 700, color: TC.ink }}>{t(kk.labelKey)}</span>
        <span className="rb-mono" style={{ fontSize: 10.5, color: TC.inkSoft }}>{rbDate(item.date)}</span>
      </div>
      <div style={{ fontSize: 10.5, color: TC.inkSoft, marginBottom: 6 }}>
        {item.label} &middot; <span className="rb-mono" style={{ fontWeight: 700, color: TC.ink }}>{item.qty} {t(kk.unitKey)}</span>
      </div>
      <select value={lid} onChange={function (e) { setLid(e.target.value); }} style={Object.assign({}, inp, { marginBottom: 6 })}>
        <option value="">{t("labourNoOne")}</option>
        {labourers.map(function (lb) { return <option key={lb.id} value={lb.id}>{lb.name}</option>; })}
      </select>
      <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
        <input type="number" inputMode="decimal" value={rate} onChange={function (e) { setRate(e.target.value); }} placeholder={t("labourRatePer")} style={Object.assign({}, inp, { flex: 1 })} />
        <input type="number" inputMode="decimal" value={extra} onChange={function (e) { setExtra(e.target.value); }} placeholder={t("labourExtra")} style={Object.assign({}, inp, { flex: 1 })} />
      </div>
      <div style={{ fontSize: 10.5, color: TC.inkSoft, marginBottom: 6 }}>{t("total")}: <span className="rb-mono" style={{ fontWeight: 700, color: TC.ink }}>Rs {rbMoney(amt)}</span></div>
      <div style={{ display: "flex", gap: 6 }}>
        <button disabled={!(lid && amt > 0)} onClick={function () { p.onPost(item, lid, rate, extra, item.date, item.label, true); }}
          style={{ flex: 2, padding: "9px", borderRadius: 7, border: "none", background: (lid && amt > 0) ? TC.garden : "#C9BFA4", color: TC.cream, fontWeight: 700, fontSize: 12, cursor: (lid && amt > 0) ? "pointer" : "not-allowed" }}>{t("labourPendingOne")}</button>
        {p.onSkip ? (
          <button onClick={function () { p.onSkip(item); }} style={{ flex: 1, padding: "9px", borderRadius: 7, border: "1.5px solid " + TC.paperLine, background: "transparent", color: TC.inkSoft, fontWeight: 700, fontSize: 12, cursor: "pointer" }}>{t("openingDelete")}</button>
        ) : null}
      </div>
    </div>
  );
}

function LabourPromptModal(p) {
  rbUseBack(!p.blocking, p.onLater || p.onClose);
  var t = p.t, items = p.items || [];
  return (
    <div className="no-print" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.72)", zIndex: 9200, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div style={{ width: "100%", maxWidth: RB_MW, background: TC.appBg, borderRadius: "16px 16px 0 0", padding: 18, maxHeight: "88vh", overflowY: "auto" }}>
        <div className="rb-display" style={{ color: TC.cream, fontSize: 15, fontWeight: 600, marginBottom: 6 }}>{t("labourPromptTitle")}</div>
        <div style={{ fontSize: 11.5, color: "#A39C8A", marginBottom: 12 }}>{t("labourAskLine")}</div>
        {p.blocking ? (
          <div style={{ background: TC.stamp, color: TC.cream, borderRadius: 8, padding: "9px 11px", fontSize: 11.5, fontWeight: 700, marginBottom: 12 }}>{t("labourBlocked")}</div>
        ) : null}
        {items.slice(0, 8).map(function (it) {
          return <LabourPendingRow key={it.key} t={t} item={it} labourers={p.labourers} config={p.labourConfig} onPost={p.onPost} onSkip={p.isAdmin ? p.onSkip : null} />;
        })}
        {items.length > 8 ? <div style={{ fontSize: 10.5, color: "#A39C8A", marginBottom: 10 }}>+{items.length - 8}</div> : null}
        {!p.blocking ? (
          <button onClick={p.onLater} style={{ width: "100%", marginTop: 4, padding: "10px", borderRadius: 8, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>{t("laterBtn")}</button>
        ) : null}
      </div>
    </div>
  );
}

/* ---- admin: kisi bhi labour entry ki tarmeem ---- */
function LabourWorkEditModal(p) {
  rbUseBack(true, p.onClose);
  var t = p.t, w = p.entry, labourers = p.labourers || [];
  var a = React.useState(w.kind || "garder"), kind = a[0], setKind = a[1];
  var b = React.useState(w.labourerId), lid = b[0], setLid = b[1];
  var editLb = null; labourers.forEach(function (x) { if (x.id === lid) editLb = x; });
  var editKinds = editLb ? labourKindsOf(editLb) : [];
  var c = React.useState(w.qty ? String(w.qty) : ""), qty = c[0], setQty = c[1];
  var d = React.useState(w.rate ? String(w.rate) : ""), rate = d[0], setRate = d[1];
  var e2 = React.useState(w.extra ? String(w.extra) : ""), extra = e2[0], setExtra = e2[1];
  var f = React.useState(w.date || rbToday()), date = f[0], setDate = f[1];
  var g = React.useState(w.note || ""), note = g[0], setNote = g[1];
  var h = React.useState(""), direct = h[0], setDirect = h[1];
  var kk = labourKind(kind);
  var amt = labourEntryAmount(qty, rate, extra, direct);
  var inp = { width: "100%", boxSizing: "border-box", padding: "9px 10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 13.5 };
  return (
    <div className="no-print" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.72)", zIndex: 9300, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div style={{ width: "100%", maxWidth: RB_MW, background: TC.appBg, borderRadius: "16px 16px 0 0", padding: 18, maxHeight: "88vh", overflowY: "auto" }}>
        <div className="rb-display" style={{ color: TC.cream, fontSize: 15, fontWeight: 600, marginBottom: 10 }}>{t("labourEditEntry")}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 8 }}>
          {LABOUR_KINDS.filter(function (k) { return !editKinds.length || editKinds.indexOf(k.id) >= 0 || k.id === kind; }).map(function (k) {
            var on = kind === k.id;
            return <button key={k.id} onClick={function () { setKind(k.id); }} style={{ padding: "8px 6px", borderRadius: 7, border: "1.5px solid " + (on ? TC.amber : "#3A362C"), background: on ? TC.amber : "transparent", color: on ? TC.ink : "#A39C8A", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>{t(k.labelKey)}</button>;
          })}
        </div>
        <select value={lid} onChange={function (ev) { setLid(ev.target.value); }} style={Object.assign({}, inp, { marginBottom: 6 })}>
          {labourers.map(function (lb) { return <option key={lb.id} value={lb.id} style={{ color: "#000" }}>{lb.name}</option>; })}
        </select>
        <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
          <input type="number" inputMode="decimal" value={qty} onChange={function (ev) { setQty(ev.target.value); }} placeholder={t(kk.unitKey)} style={Object.assign({}, inp, { flex: 1 })} />
          <input type="number" inputMode="decimal" value={rate} onChange={function (ev) { setRate(ev.target.value); }} placeholder={t("rate")} style={Object.assign({}, inp, { flex: 1 })} />
        </div>
        <input type="number" inputMode="decimal" value={extra} onChange={function (ev) { setExtra(ev.target.value); }} placeholder={t("labourExtra")} style={Object.assign({}, inp, { marginBottom: 6 })} />
        <input type="number" inputMode="decimal" value={direct} onChange={function (ev) { setDirect(ev.target.value); }} placeholder={t("purchaseTotal")} style={Object.assign({}, inp, { marginBottom: 6 })} />
        <input type="date" value={date} onChange={function (ev) { setDate(ev.target.value); }} style={Object.assign({}, inp, { marginBottom: 6 })} />
        <input value={note} onChange={function (ev) { setNote(ev.target.value); }} placeholder={t("labourNote")} style={Object.assign({}, inp, { marginBottom: 8 })} />
        <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 10 }}>{t("total")}: <span className="rb-mono" style={{ color: TC.cream, fontWeight: 700 }}>Rs {rbMoney(amt)}</span></div>
        <div style={{ display: "flex", gap: 8 }}>
          <button disabled={!(amt > 0)} onClick={function () { p.onSave(w.id, { kind: kind, labourerId: lid, qty: qty, rate: rate, extra: extra, amount: direct, date: date, note: note }); p.onClose(); }}
            style={{ flex: 1, padding: "11px", borderRadius: 8, border: "none", background: amt > 0 ? TC.garden : "#4A4638", color: TC.cream, fontWeight: 700, fontSize: 13, cursor: amt > 0 ? "pointer" : "not-allowed" }}>{t("save")}</button>
          <button onClick={p.onClose} style={{ flex: 1, padding: "11px", borderRadius: 8, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>{t("cancel")}</button>
        </div>
      </div>
    </div>
  );
}

function LabourKhataModal(p) {
  rbUseBack(true, p.onClose);
  var t = p.t, lb = p.labourer, tot = p.totals;
  var showToast = p.showToast || function () {};
  var shotRef = React.useRef(null);
  var lgLb = React.useState(false), labLedger = lgLb[0], setLabLedger = lgLb[1];
  var note = function (k) { showToast(k === "busy" ? t("shareBusy") : (k === "saved" ? t("imageSaved") : t("shareFail2"))); };
  /* ek din ka ek kism ka kaam (sab size) ek hi line: kul nagg x rate = raqam */
  var wRows = [], wIdx = {};
  tot.works.forEach(function (x) {
    var gk = x.date + "|" + x.kind + "|" + (Number(x.rate) || 0) + (x.kind === "fitting" ? "|" + x.id : ""); /* chhat fitting: har customer alag */
    if (wIdx[gk] == null) { wIdx[gk] = wRows.length; wRows.push({ k: "work", id: x.id, raw: x, raws: [], date: x.date, kind: x.kind, qty: 0, rate: x.rate, extra: 0, note: x.note, amount: 0, n: 0 }); }
    var g = wRows[wIdx[gk]];
    g.raws.push(x);
    g.qty = Math.round((g.qty + (Number(x.qty) || 0)) * 100) / 100; g.extra += Number(x.extra) || 0; g.amount += Number(x.amount) || 0; g.n++;
    if (g.n > 1) g.note = "";
  });
  var rows = wRows
    .concat(tot.payments.map(function (x) { return { k: "pay", id: x.id, raw: x, date: x.date, amount: x.amount, note: x.note }; }))
    .sort(function (m, n) { return String(m.date || "").localeCompare(String(n.date || "")); });
  var waText = t("khataTitle") + " - " + lb.name + "\n" + t("labourWorkTotal") + ": Rs " + rbMoney(tot.work)
    + "\n" + t("labourPaidTotal") + ": Rs " + rbMoney(tot.paid) + "\n" + t("labourBaqi") + ": Rs " + rbMoney(tot.dues);
  var btn = { width: "100%", marginBottom: 10, padding: "12px", borderRadius: 8, border: "none", fontSize: 13, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, boxSizing: "border-box" };
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 9095, overflowY: "auto" }}>
      <div style={{ maxWidth: RB_MW, margin: "0 auto", minHeight: "100vh", padding: 16 }}>
        <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <button onClick={p.onClose} style={{ background: "none", border: "none", color: TC.cream, fontSize: 13, cursor: "pointer", padding: 0 }}>&#8592; {t("back")}</button>
          <button onClick={function () { window.print(); }} style={{ padding: "8px 14px", borderRadius: 7, border: "none", background: TC.stamp, color: TC.cream, fontSize: 12.5, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
            <Ico name="printer" size={14} /> {t("print")}
          </button>
        </div>

        <RbLedgerButton onClick={function () { setLabLedger(true); }} label="Labour ka ledger" />
        {labLedger ? <RbLabourDayLedger t={t} lb={lb} tot={tot} onClose={function () { setLabLedger(false); }} /> : null}
        <button onClick={function () { rbShareNode(shotRef.current, "khata.png", waText, lb.mobile || "", note); }} className="no-print" style={Object.assign({}, btn, { background: "#128C7E", color: "#FFFFFF" })}>
          <Ico name="chat" size={15} /> {t("khataShare")}
        </button>
        <button onClick={function () { rbSaveNode(shotRef.current, "khata.png", note); }} className="no-print" style={Object.assign({}, btn, { padding: "10px", border: "1.5px solid " + TC.concrete, background: "transparent", color: "#A39C8A", fontSize: 12.5 })}>
          <Ico name="printer" size={14} /> {t("saveImage")}
        </button>

        <div className="print-area" ref={shotRef} style={{
          background: TC.paper, borderRadius: 10, padding: 20, position: "relative", overflow: "hidden",
          backgroundImage: "repeating-linear-gradient(45deg, " + TC.paperDark + " 0, " + TC.paperDark + " 1px, transparent 1px, transparent 14px)"
        }}>
          <div style={{ textAlign: "center", marginBottom: 6 }}>
            <div className="rb-display" style={{ fontSize: 21, fontWeight: 700, color: TC.ink, letterSpacing: .5 }}>{t("appName")}</div>
            <RbTagline color="#9A6A12" size={13} />
          </div>
          <div style={{ borderTop: "2px solid " + TC.ink, margin: "10px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
            <div>
              <div style={{ fontSize: 10, color: TC.inkSoft }}>{t("labourWorker")}</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: TC.ink }}>{lb.name}</div>
              {lb.mobile ? <div className="rb-mono" style={{ fontSize: 10.5, color: TC.inkSoft }}>{lb.mobile}</div> : null}
            </div>
            <div style={{ textAlign: "end" }}>
              <div style={{ fontSize: 10, color: TC.inkSoft }}>{t("khataTitle")}</div>
              <div className="rb-mono" style={{ fontSize: 11.5, color: TC.ink }}>{rbDate(rbToday())}</div>
            </div>
          </div>
          {labourKindsOf(lb).length ? (
            <div style={{ marginBottom: 8 }}>
              <span style={{ fontSize: 10, color: TC.inkSoft }}>{t("labourKindsLabel")}: </span>
              <span style={{ fontSize: 11, fontWeight: 700, color: TC.ink }}>{labourKindsOf(lb).map(function (k) { return t(labourKind(k).labelKey); }).join(" · ")}</span>
            </div>
          ) : null}
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11.5 }}>
            <thead>
              <tr style={{ borderBottom: "1.5px solid " + TC.ink }}>
                <th style={{ textAlign: "start", padding: "5px 3px", color: TC.inkSoft, fontWeight: 700 }}>{t("date")}</th>
                <th style={{ textAlign: "start", padding: "5px 3px", color: TC.inkSoft, fontWeight: 700 }}>{t("khataDetail")}</th>
                <th style={{ textAlign: "end", padding: "5px 3px", color: TC.inkSoft, fontWeight: 700 }}>{t("khataAmount")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={3} style={{ padding: "10px 3px", textAlign: "center", color: TC.concrete }}>{t("khataNoRows")}</td></tr>
              ) : rows.map(function (r) {
                var kk = r.k === "work" ? labourKind(r.kind) : null;
                var detail = r.k === "work"
                  ? t(kk.labelKey) + (r.qty ? " " + (r.n > 1 ? "Kul " : "") + r.qty + " " + t(kk.unitKey) + (r.rate ? " × " + (Math.round(Number(r.rate) * 100) / 100).toLocaleString("en-US") : "") : "") + (Number(r.extra) > 0 ? " + " + rbMoney(r.extra) : "")
                  : t("khataAdvance");
                return (
                  <tr key={r.k + r.id} style={{ borderBottom: "1px dashed " + TC.paperLine }}>
                    <td className="rb-mono" style={{ padding: "5px 3px", color: TC.inkSoft, whiteSpace: "nowrap" }}>{rbDate(r.date)}</td>
                    <td style={{ padding: "5px 3px", color: TC.ink }}>{(function () {
                      /* chhat fitting: bill S/No aur naam bare font mein, har bill ke saath edit */
                      var parts = (r.k === "work" && r.kind === "fitting") ? String(r.note || "").split(" · ") : null;
                      var hasBill = parts && parts.length >= 2 && /^#/.test(parts[1]);
                      var edBtn = (p.onEdit && r.k === "work" && r.n === 1 && r.raw) ? <button data-html2canvas-ignore="true" className="no-print" onClick={function () { p.onEdit(r.raw); }} style={{ marginInlineStart: 6, background: "none", border: "1px solid " + TC.paperLine, borderRadius: 5, cursor: "pointer", color: TC.inkSoft, padding: "1px 5px", verticalAlign: "middle" }}><Ico name="pencil" size={12} /></button> : null;
                      var fotEd = null;
                      if (hasBill) return (
                        <div>
                          <div style={{ fontSize: 14.5, fontWeight: 800, color: TC.ink }}>{parts[1]} · {parts[0]}{edBtn}</div>
                          <div>{detail}{parts.length > 2 ? " · " + parts.slice(2).join(" · ").replace(/\bslab (?=[\d.]+ sq ft)/g, "fotwari ") : ""}</div>
                          {fotEd}
                        </div>
                      );
                      return <span>{detail}{r.note ? " · " + r.note : ""}{edBtn}{fotEd}</span>;
                    })()}</td>
                    <td className="rb-mono" style={{ padding: "5px 3px", textAlign: "end", fontWeight: 700, color: r.k === "work" ? TC.ink : TC.success, whiteSpace: "nowrap" }}>{r.k === "work" ? "" : "-"}{rbMoney(r.amount)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ borderTop: "2px solid " + TC.ink, marginTop: 10, paddingTop: 8 }}>
            {tot.opening ? (
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "2px 0" }}>
                <span style={{ color: TC.inkSoft }}>{t("openingBalance")}</span>
                <span className="rb-mono" style={{ fontWeight: 700, color: TC.ink }}>{tot.opening < 0 ? "-" : ""}Rs {rbMoney(Math.abs(tot.opening))}</span>
              </div>
            ) : null}
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "2px 0" }}>
              <span style={{ fontWeight: 700, color: TC.ink }}>{t("labourWorkTotal")}</span>
              <span className="rb-mono" style={{ fontWeight: 700, color: TC.ink }}>Rs {rbMoney(tot.work)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "2px 0" }}>
              <span style={{ fontWeight: 700, color: TC.ink }}>{t("labourPaidTotal")}</span>
              <span className="rb-mono" style={{ fontWeight: 700, color: TC.success }}>Rs {rbMoney(tot.paid)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, padding: "6px 0 2px" }}>
              <span style={{ fontWeight: 700, color: tot.dues > 0 ? TC.stamp : TC.success }}>{t("labourBaqi")}</span>
              <span className="rb-mono" style={{ fontWeight: 700, color: tot.dues > 0 ? TC.stamp : TC.success }}>Rs {rbMoney(tot.dues)}</span>
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 22 }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ borderTop: "1px solid " + TC.ink, paddingTop: 3, fontSize: 10.5, color: TC.inkSoft, minWidth: 130 }}>{t("signature")}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RbLabourerRename(p) {
  var lb = p.lb;
  var a = React.useState(false), open = a[0], setOpen = a[1];
  var b = React.useState(lb.name || ""), nm = b[0], setNm = b[1];
  var c = React.useState(lb.mobile || ""), mob = c[0], setMob = c[1];
  React.useEffect(function () { setNm(lb.name || ""); setMob(lb.mobile || ""); setOpen(false); }, [lb.id]);
  var inp = { width: "100%", boxSizing: "border-box", padding: "9px 10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 13.5, marginBottom: 6 };
  if (!open) return <button onClick={function () { setNm(lb.name || ""); setMob(lb.mobile || ""); setOpen(true); }} style={{ width: "100%", marginBottom: 10, padding: "9px", borderRadius: 8, border: "1.5px dashed #6B6656", background: "transparent", color: "#D8CDA9", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>Naam / mobile edit karein</button>;
  return (
    <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 10 }}>
      <div style={{ fontSize: 11.5, color: TC.cream, fontWeight: 700, marginBottom: 6 }}>Naam edit karein</div>
      <input value={nm} onChange={function (e) { setNm(e.target.value); }} placeholder="Naam" style={inp} />
      <input type="tel" value={mob} onChange={function (e) { setMob(e.target.value); }} placeholder="Mobile" style={inp} />
      <div style={{ display: "flex", gap: 6 }}>
        <button onClick={function () { setOpen(false); }} style={{ flex: 1, padding: "9px", borderRadius: 7, border: "1.5px solid #6B6656", background: "transparent", color: "#D8CDA9", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>Cancel</button>
        <button disabled={!nm.trim()} onClick={function () { p.onSave(lb.id, nm, mob); setOpen(false); }} style={{ flex: 1, padding: "9px", borderRadius: 7, border: "none", background: nm.trim() ? TC.stamp : "#4A4638", color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>Save</button>
      </div>
    </div>
  );
}
/* hafta: Jumma se Jumeraat tak */
function rbWeekOf(iso) { var d = new Date(String(iso).slice(0, 10) + "T00:00:00"); var add = (4 - d.getDay() + 7) % 7; var e = new Date(d); e.setDate(d.getDate() + add); var st = new Date(e); st.setDate(e.getDate() - 6); return { from: isoOf(st), to: isoOf(e) }; }
function RbLabourWeekCard(p) {
  var o = React.useState(0), off = o[0], setOff = o[1];
  var opS = React.useState(function () { return !!rbUiGet("labLedgerOpen", false); }), lOpen = opS[0], setLOpen = opS[1];
  function toggleL() { var v = !lOpen; setLOpen(v); rbUiSet("labLedgerOpen", v ? 1 : null); }
  var pf = React.useState(null), payFor = pf[0], setPayFor = pf[1];
  var pa = React.useState(""), pAmt = pa[0], setPAmt = pa[1];
  var pd = React.useState(""), pDesc = pd[0], setPDesc = pd[1];
  var pc = React.useState(""), pCut = pc[0], setPCut = pc[1];
  /* kaam likhein (isi ledger se) */
  var wf = React.useState(null), workFor = wf[0], setWorkFor = wf[1];
  var wkd = React.useState(""), wKind = wkd[0], setWKind = wkd[1];
  var wq = React.useState(""), wQty = wq[0], setWQty = wq[1];
  var wr = React.useState(""), wRate = wr[0], setWRate = wr[1];
  var wdt = React.useState(rbToday()), wDate = wdt[0], setWDate = wdt[1];
  var wn = React.useState(""), wNote = wn[0], setWNote = wn[1];
  function openWork(lb) {
    var ks = labourKindsOf(lb); var k = ks[0] || "garder";
    setPayFor(null); setWorkFor(lb); setWKind(k); setWQty(""); setWNote(""); setWDate(rbToday());
    var c = labourCfgOf(p.labourConfig, k); setWRate(c.rate ? String(c.rate) : "");
  }
  function pickKind(k) { setWKind(k); var c = labourCfgOf(p.labourConfig, k); setWRate(c.rate ? String(c.rate) : ""); }
  function saveWork() {
    var q = Number(wQty) || 0, r0 = Number(wRate) || 0;
    if (!workFor || !(q > 0) || !(r0 > 0) || !p.onAddWork) return;
    p.onAddWork(workFor.id, wKind, q, r0, 0, wDate || rbToday(), wNote, 0);
    setWorkFor(null);
  }
  var base = new Date(); base.setDate(base.getDate() + off * 7);
  var wk = rbWeekOf(isoOf(base));
  function sum(list) { return list.reduce(function (n, x) { return n + (Number(x.amount) || 0); }, 0); }
  function inW(x) { return inDateRange(String(x.date || ""), wk.from, wk.to); }
  var rows = (p.labourers || []).map(function (lb) {
    var tot = p.labourTotals ? p.labourTotals(lb.id) : { works: [], payments: [], dues: 0 };
    function after(x) { return String(x.date || "") > wk.to; }
    var work = sum((tot.works || []).filter(inW)), paid = sum((tot.payments || []).filter(inW));
    var endBaqi = (Number(tot.dues) || 0) - sum((tot.works || []).filter(after)) + sum((tot.payments || []).filter(after));
    var carry = endBaqi - work + paid;
    return { lb: lb, carry: carry, work: work, paid: paid, dues: endBaqi, weekWorks: (tot.works || []).filter(inW), weekPays: (tot.payments || []).filter(inW), advBal: tot.advBal || 0 };
  }).filter(function (r) { return r.carry !== 0 || r.work > 0 || r.paid > 0 || r.dues !== 0; });
  var tC = rows.reduce(function (n, r) { return n + r.carry; }, 0), tW = rows.reduce(function (n, r) { return n + r.work; }, 0), tP = rows.reduce(function (n, r) { return n + r.paid; }, 0), tD = rows.reduce(function (n, r) { return n + r.dues; }, 0);
  function pay(r) { setWorkFor(null); setPayFor(r.lb); setPAmt(r.dues > 0 ? String(Math.round(r.dues)) : ""); setPDesc(""); setPCut(""); }
  var payAdvBal = payFor && p.labourTotals ? (p.labourTotals(payFor.id).advBal || 0) : 0;
  function savePay() {
    var amt = Number(String(pAmt).replace(/[^0-9.]/g, "")) || 0;
    var cut = Number(String(pCut).replace(/[^0-9.]/g, "")) || 0;
    if ((amt <= 0 && cut <= 0) || !payFor || !pDesc.trim() || cut > payAdvBal) return;
    var date = off === 0 ? rbToday() : wk.to;
    var tag = "Hafta " + rbDate(wk.from) + " - " + rbDate(wk.to);
    var note = pDesc.trim() + " (" + tag + ")";
    if (amt > 0) p.onPay(payFor.id, amt, date, note, "wage");
    if (cut > 0) p.onPay(payFor.id, cut, date, note, "advCut");
    setPayFor(null); setPAmt(""); setPDesc(""); setPCut("");
  }
  var cardS = { background: "linear-gradient(180deg, #2F2A22 0%, #24201A 100%)", borderRadius: 14, padding: 12, marginBottom: 14, border: "1px solid #3A362C", boxShadow: "0 4px 14px rgba(0,0,0,.28)" };
  var navB = { padding: "7px 12px", borderRadius: 18, border: "1.5px solid #6B6656", background: "transparent", color: "#D8CDA9", fontSize: 12, fontWeight: 700, cursor: "pointer" };
  var fld = { width: "100%", boxSizing: "border-box", padding: "10px 11px", borderRadius: 9, border: "1.5px solid #4A4436", background: "#1C1A15", color: TC.cream, fontSize: 14, outline: "none" };
  var lbl = { fontSize: 10, color: "#A39C8A", fontWeight: 700, marginBottom: 3, letterSpacing: 0.3 };
  function actBtn(bg) { return { flex: 1, padding: "9px 6px", borderRadius: 9, border: "none", background: bg, color: TC.cream, fontSize: 12, fontWeight: 800, cursor: "pointer", boxShadow: "0 2px 6px rgba(0,0,0,.3)" }; }
  function chip(label, val, color) { return <div style={{ flex: "1 1 22%", minWidth: 70, background: "#1C1A15", borderRadius: 9, padding: "6px 8px", border: "1px solid #3A362C" }}><div style={{ fontSize: 9.5, color: "#A39C8A", fontWeight: 700 }}>{label}</div><div className="rb-mono" style={{ fontSize: 13.5, fontWeight: 800, color: color || TC.cream }}>{rbMoney(val)}</div></div>; }
  function workForm() {
    var ks = labourKindsOf(workFor); if (!ks.length) ks = ["garder", "slab", "ring", "fitting"];
    var q = Number(wQty) || 0, r0 = Number(wRate) || 0, ok = q > 0 && r0 > 0;
    return (
      <div className="rb-wk-form" style={{ marginTop: 10, background: "#1F1C16", borderRadius: 11, padding: 10, border: "1px solid " + TC.garden }}>
        <div style={{ fontSize: 12.5, color: TC.cream, fontWeight: 800, marginBottom: 8 }}>{workFor.name} ka kaam likhein</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
          {ks.map(function (k) { var on = wKind === k; return <button key={k} type="button" onClick={function () { pickKind(k); }} style={{ padding: "7px 12px", borderRadius: 18, border: "1.5px solid " + (on ? TC.garden : "#4A4436"), background: on ? TC.garden : "transparent", color: on ? TC.cream : "#D8CDA9", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{p.t ? p.t(labourKind(k).labelKey) : k}</button>; })}
        </div>
        <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}><div style={lbl}>QTY ({p.t ? p.t(labourKind(wKind).unitKey) : ""})</div><input type="number" inputMode="decimal" value={wQty} onChange={function (e) { setWQty(e.target.value); }} placeholder="0" style={fld} /></div>
          <div style={{ flex: 1, minWidth: 0 }}><div style={lbl}>RATE (Rs)</div><input type="number" inputMode="decimal" value={wRate} onChange={function (e) { setWRate(e.target.value); }} placeholder="0" style={fld} /></div>
        </div>
        <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}><div style={lbl}>DATE</div><input type="date" value={wDate} onChange={function (e) { setWDate(e.target.value); }} style={fld} /></div>
          <div style={{ flex: 1, minWidth: 0 }}><div style={lbl}>TAFSEEL (marzi se)</div><input value={wNote} onChange={function (e) { setWNote(e.target.value); }} placeholder="..." style={fld} /></div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 12px", borderRadius: 9, background: "rgba(92,122,63,.18)", border: "1px dashed " + TC.garden, marginBottom: 8 }}>
          <span style={{ fontSize: 11.5, color: "#C9D6B8", fontWeight: 700 }}>Mazdoori</span>
          <span className="rb-mono" style={{ fontSize: 17, color: TC.cream, fontWeight: 800 }}>Rs {rbMoney(q * r0)}</span>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button type="button" onClick={function () { setWorkFor(null); }} style={{ flex: 1, padding: "10px", borderRadius: 9, border: "1.5px solid #6B6656", background: "transparent", color: "#D8CDA9", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>Cancel</button>
          <button type="button" disabled={!ok} onClick={saveWork} style={{ flex: 2, padding: "10px", borderRadius: 9, border: "none", background: ok ? TC.garden : "#4A4638", color: TC.cream, fontWeight: 800, fontSize: 13, cursor: ok ? "pointer" : "not-allowed" }}>Kaam save karein</button>
        </div>
      </div>
    );
  }
  function payForm() {
    var okP = ((Number(pAmt) || 0) > 0 || (Number(pCut) || 0) > 0) && !!pDesc.trim() && (Number(pCut) || 0) <= payAdvBal;
    return (
      <div className="rb-wk-form" style={{ marginTop: 10, background: "#1F1C16", borderRadius: 11, padding: 10, border: "1px solid " + TC.stamp }}>
        <div style={{ fontSize: 12.5, color: TC.cream, fontWeight: 800, marginBottom: 8 }}>{payFor.name} ko adaigi</div>
        <div style={lbl}>RAQAM (Rs)</div>
        <input type="number" inputMode="numeric" value={pAmt} onChange={function (e) { setPAmt(e.target.value); }} placeholder="0" style={Object.assign({}, fld, { fontSize: 17, fontWeight: 700, marginBottom: 8 })} />
        {payAdvBal > 0 ? (
          <div style={{ marginBottom: 8 }}>
            <div style={lbl}>ADVANCE SE KATA (Rs) · bara advance baqi {rbMoney(payAdvBal)}</div>
            <input type="number" inputMode="numeric" value={pCut} onChange={function (e) { setPCut(e.target.value); }} placeholder="0" style={Object.assign({}, fld, { border: "1.5px solid " + ((Number(pCut) || 0) > payAdvBal ? TC.stamp : "#4A4436") })} />
            {(Number(pAmt) || 0) + (Number(pCut) || 0) > 0 ? <div style={{ fontSize: 11, color: "#E6C875", marginTop: 4 }}>Kul: Rs {rbMoney((Number(pAmt) || 0) + (Number(pCut) || 0))} = naqad {rbMoney(Number(pAmt) || 0)} + advance se {rbMoney(Number(pCut) || 0)}</div> : null}
          </div>
        ) : null}
        <div style={lbl}>DESCRIPTION (lazmi)</div>
        <input value={pDesc} onChange={function (e) { setPDesc(e.target.value); }} placeholder="Jaise: hafta, poori adaigi, kiraya" style={Object.assign({}, fld, { border: "1.5px solid " + (pDesc.trim() ? "#4A4436" : TC.stamp), marginBottom: 8 })} />
        <div style={{ display: "flex", gap: 6 }}>
          <button type="button" onClick={function () { setPayFor(null); }} style={{ flex: 1, padding: "10px", borderRadius: 9, border: "1.5px solid #6B6656", background: "transparent", color: "#D8CDA9", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>Cancel</button>
          <button type="button" disabled={!okP} onClick={savePay} style={{ flex: 2, padding: "10px", borderRadius: 9, border: "none", background: okP ? TC.stamp : "#4A4638", color: TC.cream, fontWeight: 800, fontSize: 13, cursor: okP ? "pointer" : "not-allowed" }}>Adaigi save karein</button>
        </div>
      </div>
    );
  }
  return (
    <div style={cardS}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 4 }}>
        <div onClick={toggleL} style={{ cursor: "pointer", flex: 1, display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ width: 34, height: 34, borderRadius: 10, background: TC.amber, color: TC.ink, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 900 }}>{lOpen ? "▾" : "▸"}</span>
          <span>
            <div style={{ fontSize: 15.5, fontWeight: 800, color: TC.cream }}>Labour Ledger <span style={{ fontSize: 11, color: "#D9A441" }}>(hafta wise)</span></div>
            <div style={{ fontSize: 10.5, color: "#A39C8A" }}>{lOpen ? "Kaam, adaigi aur khata - sab yahin se" : "Kholne ke liye dabayein"}</div>
          </span>
        </div>
        {lOpen ? (
        <button onClick={function () {
          var el = document.getElementById("rb-lab-week-ledger"); if (!el) return;
          var c = el.cloneNode(true); Array.prototype.forEach.call(c.querySelectorAll("button, .rb-wk-form, .rb-wk-acts"), function (b) { b.remove(); });
          var w = window.open("", "_blank"); if (!w) { window.print(); return; }
          w.document.write("<html><head><title>Labour Ledger</title><meta name='viewport' content='width=device-width,initial-scale=1'></head><body style='margin:12px;font-family:Arial,sans-serif;background:#fff'><h2 style='text-align:center;margin:0 0 4px'>" + (p.t ? p.t("appName") : "Raees Builders") + " - Labour Ledger</h2><div style='text-align:center;margin-bottom:10px'>Jumma " + rbDate(wk.from) + " - Jumeraat " + rbDate(wk.to) + "</div>" + c.outerHTML + "</body></html>");
          w.document.close(); w.focus(); setTimeout(function () { w.print(); }, 400);
        }} style={{ padding: "8px 13px", borderRadius: 9, border: "none", background: TC.amber, color: TC.ink, fontSize: 11.5, fontWeight: 800, cursor: "pointer" }}>Print / PDF</button>
        ) : null}
      </div>
      {lOpen ? (<React.Fragment>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, margin: "10px 0" }}>
        <button onClick={function () { setOff(off - 1); }} style={navB}>‹ Pichla</button>
        <div style={{ fontSize: 11.5, fontWeight: 800, color: TC.cream, textAlign: "center" }}>Jumma {rbDate(wk.from)} – Jumeraat {rbDate(wk.to)}{off === 0 ? <div style={{ fontSize: 10, color: "#D9A441" }}>is hafta</div> : null}</div>
        <button disabled={off >= 0} onClick={function () { setOff(off + 1); }} style={Object.assign({}, navB, { opacity: off >= 0 ? 0.35 : 1 })}>Agla ›</button>
      </div>
      <div id="rb-lab-week-ledger">
      {rows.length === 0 ? <div style={{ fontSize: 12, color: "#A39C8A", textAlign: "center", padding: "10px 0" }}>Is hafte koi kaam ya baqi nahi</div> : rows.map(function (r) {
        var days = {};
        function D(d) { var k = String(d || ""); if (!days[k]) days[k] = { date: k, kinds: {}, work: 0, cash: 0, cut: 0 }; return days[k]; }
        (r.weekWorks || []).forEach(function (x) { var d = D(x.date); d.kinds[x.kind] = (d.kinds[x.kind] || 0) + rbLabourQty(x); d.work += Number(x.amount) || 0; });
        (r.weekPays || []).forEach(function (x) { var d = D(x.date); if (x.type === "advCut") d.cut += Number(x.amount) || 0; else d.cash += Number(x.amount) || 0; });
        var list = Object.keys(days).sort().map(function (k) { return days[k]; });
        var wk2 = {}; list.forEach(function (d) { Object.keys(d.kinds).forEach(function (k) { wk2[k] = (wk2[k] || 0) + d.kinds[k]; }); });
        function kt(kinds) { return Object.keys(kinds).map(function (k) { return (Math.round(kinds[k] * 100) / 100) + " " + (rbLabourUnitWord(p.t || function (x) { return x; }, k) || k); }).join(", "); }
        var bal = r.carry;
        var c = { fontSize: 11, color: TC.ink, padding: "6px 5px", borderBottom: "1px solid #E6DCC0", verticalAlign: "top" };
        var cr = Object.assign({}, c, { textAlign: "right", whiteSpace: "nowrap" });
        var hd = { fontSize: 9.5, color: "#7A7260", fontWeight: 800, padding: "6px 5px", whiteSpace: "nowrap", background: "#EFE6CC", letterSpacing: 0.3 };
        return (
          <div key={r.lb.id} style={{ background: TC.paper, borderRadius: 12, padding: 10, marginBottom: 12, borderLeft: "5px solid " + (r.dues > 0 ? TC.stamp : TC.success), boxShadow: "0 2px 10px rgba(0,0,0,.22)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 8 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 15.5, fontWeight: 900, color: TC.ink }}>{r.lb.name}</div>
                <div style={{ marginTop: 3 }}><LabourKindTags t={p.t} kinds={labourKindsOf(r.lb)} /></div>
              </div>
              {r.advBal > 0 ? <span style={{ fontSize: 10, fontWeight: 800, color: TC.cream, background: TC.stamp, borderRadius: 12, padding: "3px 9px", whiteSpace: "nowrap" }}>Bara advance {rbMoney(r.advBal)}</span> : null}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 8 }}>
              {chip("PICHLA BAQI", r.carry)}
              {chip("MAZDOORI", r.work, "#E6C875")}
              {chip("MILA", r.paid, "#8FD19E")}
              {chip("BAQI", r.dues, r.dues > 0 ? "#FF9A8A" : "#8FD19E")}
            </div>
            <div className="rb-wk-acts" style={{ display: "flex", gap: 6, marginBottom: 8 }}>
              {p.onAddWork ? <button onClick={function () { openWork(r.lb); }} style={actBtn(TC.garden)}>+ Kaam likhein</button> : null}
              {p.isAdmin ? <button onClick={function () { pay(r); }} style={actBtn(TC.stamp)}>Adaigi</button> : null}
              <button onClick={function () { if (p.onOpen) p.onOpen(r.lb.id); }} style={actBtn(TC.slab)}>Khata</button>
            </div>
            <div style={{ borderRadius: 9, overflow: "hidden", border: "1px solid #E6DCC0" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "auto", background: "#FBF8EE" }}>
              <thead><tr>
                <th style={Object.assign({}, hd, { textAlign: "left", width: "17%" })}>DATE</th>
                <th style={Object.assign({}, hd, { textAlign: "left" })}>KAAM</th>
                <th style={Object.assign({}, hd, { textAlign: "right", width: "18%" })}>MAZDOORI</th>
                <th style={Object.assign({}, hd, { textAlign: "right", width: "18%" })}>MILA</th>
                <th style={Object.assign({}, hd, { textAlign: "right", width: "18%" })}>BAQI</th>
              </tr></thead>
              <tbody>
                <tr><td style={c}>{rbDate(wk.from)}</td><td style={Object.assign({}, c, { fontWeight: 700, color: TC.inkSoft })}>Pichla baqi</td><td style={cr}></td><td style={cr}></td><td className="rb-mono" style={Object.assign({}, cr, { fontWeight: 800 })}>{rbMoney(r.carry)}</td></tr>
                {list.map(function (d, di) {
                  bal += d.work - d.cash - d.cut;
                  return (
                    <tr key={d.date} style={{ background: di % 2 ? "#F6F0DE" : "transparent" }}>
                      <td style={c}>{rbDate(d.date)}</td>
                      <td style={Object.assign({}, c, { wordBreak: "break-word", fontWeight: 700 })}>{kt(d.kinds) || ""}{(d.cash || d.cut) ? <div style={{ fontSize: 10, color: TC.success, fontWeight: 600 }}>{"Adaigi" + (d.cash ? ": naqad " + rbMoney(d.cash) : "") + (d.cut ? (d.cash ? ", " : ": ") + "advance se " + rbMoney(d.cut) : "")}</div> : null}</td>
                      <td className="rb-mono" style={Object.assign({}, cr, { fontWeight: 700 })}>{d.work ? rbMoney(d.work) : ""}</td>
                      <td className="rb-mono" style={Object.assign({}, cr, { color: TC.success, fontWeight: 700 })}>{(d.cash + d.cut) ? rbMoney(d.cash + d.cut) : ""}</td>
                      <td className="rb-mono" style={Object.assign({}, cr, { fontWeight: 800, color: bal > 0 ? TC.stamp : TC.success })}>{rbMoney(bal)}</td>
                    </tr>
                  );
                })}
                <tr style={{ background: "#FFE9B8" }}>
                  <td colSpan={2} style={Object.assign({}, c, { fontWeight: 900, borderBottom: "none" })}>Hafta total{Object.keys(wk2).length ? ": " + kt(wk2) : ""}</td>
                  <td className="rb-mono" style={Object.assign({}, cr, { fontWeight: 900, borderBottom: "none" })}>{rbMoney(r.work)}</td>
                  <td className="rb-mono" style={Object.assign({}, cr, { fontWeight: 900, borderBottom: "none", color: TC.success })}>{rbMoney(r.paid)}</td>
                  <td className="rb-mono" style={Object.assign({}, cr, { fontWeight: 900, borderBottom: "none", color: r.dues > 0 ? TC.stamp : TC.success })}>{rbMoney(r.dues)}</td>
                </tr>
              </tbody>
            </table>
            </div>
            {workFor && workFor.id === r.lb.id ? workForm() : null}
            {payFor && payFor.id === r.lb.id ? payForm() : null}
          </div>
        );
      })}
      {rows.length > 1 ? (
        <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 4 }}>
          <div style={{ width: "100%", fontSize: 11.5, fontWeight: 800, color: "#D9A441", marginBottom: 2 }}>Sab mazdoor (is hafta)</div>
          {chip("MAZDOORI", tW, "#E6C875")}
          {chip("MILA", tP, "#8FD19E")}
          {chip("BAQI", tD, tD > 0 ? "#FF9A8A" : "#8FD19E")}
        </div>
      ) : null}
      </div>
      </React.Fragment>) : (
        <div onClick={toggleL} style={{ display: "flex", gap: 5, flexWrap: "wrap", cursor: "pointer", marginTop: 8 }}>
          {chip("MAZDOORI", tW, "#E6C875")}
          {chip("MILA", tP, "#8FD19E")}
          {chip("BAQI", tD, tD > 0 ? "#FF9A8A" : "#8FD19E")}
        </div>
      )}
    </div>
  );
}
/* labour khate mein baqi / advance baqi ka Edit aur Delete (0) */
/* maal ka naam + unit likhne ki line (edit ya naya maal) */
function RbMatEditRow(p) {
  var v = p.value || {}, ok = String(v.name || "").trim().length > 0;
  var inp = { minWidth: 0, padding: "7px 9px", borderRadius: 7, border: "1.5px solid " + TC.paperLine, background: "#fff", color: TC.ink, fontSize: 13.5 };
  return (
    <div style={{ width: "100%", display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
      <input value={v.name || ""} autoFocus placeholder="Raw material ka naam (jaise Ret)" onChange={function (e) { p.onChange(Object.assign({}, v, { name: e.target.value })); }} style={Object.assign({}, inp, { flex: 2 })} />
      <input value={v.unit || ""} placeholder="Unit (Bag / Trolley)" onChange={function (e) { p.onChange(Object.assign({}, v, { unit: e.target.value })); }} style={Object.assign({}, inp, { flex: 1 })} />
      <div style={{ width: "100%", display: "flex", gap: 6 }}>
        <button type="button" disabled={!ok} onClick={p.onSave} style={{ flex: 1, padding: "8px", borderRadius: 7, border: "none", background: ok ? TC.garden : "#999", color: TC.cream, fontSize: 12.5, fontWeight: 700, cursor: ok ? "pointer" : "not-allowed" }}>Save</button>
        <button type="button" onClick={p.onCancel} style={{ flex: 1, padding: "8px", borderRadius: 7, border: "1px solid " + TC.paperLine, background: "transparent", color: TC.inkSoft, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>Cancel</button>
      </div>
    </div>
  );
}

function RbLabBalEdit(p) {
  var a = React.useState(false), open = a[0], setOpen = a[1];
  var b = React.useState(""), v = b[0], setV = b[1];
  var bt = { padding: "4px 10px", borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: "pointer" };
  var num = Number(v), ok = v !== "" && !isNaN(num) && (p.allowMinus || num >= 0);
  return (
    <div style={{ marginTop: 6, paddingTop: 6, borderTop: "1px dashed " + TC.paperLine }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
        <span style={{ fontSize: 11.5, fontWeight: 700, color: TC.ink }}>{p.label}: <span className="rb-mono" style={{ color: p.value > 0 ? TC.stamp : TC.success }}>{p.money === false ? "" : "Rs "}{(p.value < 0 ? "-" : "") + rbMoney(Math.abs(p.value || 0))}</span></span>
        {!open ? (
          <span style={{ display: "flex", gap: 5 }}>
            <button type="button" onClick={function () { setV(String(Math.round((p.value || 0) * 100) / 100)); setOpen(true); }} style={Object.assign({}, bt, { border: "1px solid #2A4FC9", background: "#E8EEFF", color: "#2A4FC9" })}>Edit</button>
            <button type="button" onClick={function () { if (window.confirm(p.label + " " + (p.money === false ? "" : "Rs ") + rbMoney(Math.abs(p.value || 0)) + " delete (0) karein?")) p.onSave(0); }} style={Object.assign({}, bt, { border: "1px solid #C0262D", background: "#FFECEC", color: "#C0262D" })}>Delete</button>
          </span>
        ) : null}
      </div>
      {open ? (
        <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
          <input type="number" inputMode="decimal" value={v} autoFocus onChange={function (e) { setV(e.target.value); }} style={{ flex: 1, minWidth: 0, padding: "7px 9px", borderRadius: 7, border: "1.5px solid " + TC.paperLine, background: "#fff", color: TC.ink, fontSize: 14 }} />
          <button type="button" disabled={!ok} onClick={function () { if (!window.confirm(p.label + " ab " + (p.money === false ? "" : "Rs ") + rbMoney(num) + " karein?")) return; p.onSave(num); setOpen(false); }} style={Object.assign({}, bt, { border: "none", background: ok ? TC.garden : "#999", color: TC.cream, padding: "7px 12px" })}>Save</button>
          <button type="button" onClick={function () { setOpen(false); }} style={Object.assign({}, bt, { border: "1px solid " + TC.paperLine, background: "transparent", color: TC.inkSoft, padding: "7px 10px" })}>Cancel</button>
        </div>
      ) : null}
    </div>
  );
}

/* Labour kholne par sada ledger: Wasooli, Extra kaam, aur har line par Edit / Delete (Admin) */
function RbLabourSimple(p) {
  var t = p.t, lb = p.labourer, tot = p.totals;
  var a = React.useState(""), mode = a[0], setMode = a[1];
  var b = React.useState(""), amt = b[0], setAmt = b[1];
  var c = React.useState(rbToday()), dt = c[0], setDt = c[1];
  var d = React.useState(""), note = d[0], setNote = d[1];
  var e = React.useState(null), editPay = e[0], setEditPay = e[1];
  var f = React.useState(null), editWork = f[0], setEditWork = f[1];
  var g = React.useState("advance"), advType = g[0], setAdvType = g[1];
  function open(m) { setMode(mode === m ? "" : m); setAmt(""); setNote(""); setDt(rbToday()); setEditPay(null); setAdvType("advance"); }
  function save() {
    var v = Number(amt) || 0; if (!(v > 0) || !note.trim()) return;
    if (editPay) { p.onEditPayment(editPay.id, v, dt, note.trim()); setEditPay(null); }
    else if (mode === "pay") p.onAddPayment(lb.id, v, dt, note.trim(), "wage");
    else if (mode === "work") p.onAddWork(lb.id, "custom", 0, 0, v, dt, note.trim(), 0);
    else if (mode === "adv") { if (advType === "advCut" && v > (Number(tot.advBal) || 0)) return; p.onAddPayment(lb.id, v, dt, note.trim(), advType); }
    setMode(""); setAmt(""); setNote("");
  }
  /* ledger: purana baqi, phir har kaam (+) aur har adaigi (-) tareekh se, saath baqi */
  var ents = (tot.works || []).map(function (x) { return { k: "work", x: x, date: x.date, at: x.createdAt || "" }; })
    .concat((tot.payments || []).map(function (x) { return { k: "pay", x: x, date: x.date, at: x.createdAt || "" }; }))
    .sort(function (m, n) { var c1 = String(m.date || "").localeCompare(String(n.date || "")); return c1 !== 0 ? c1 : String(m.at).localeCompare(String(n.at)); });
  var bal = Number(tot.opening) || 0;
  var rows0 = ents.map(function (r) { var v = Number(r.x.amount) || 0; bal += r.k === "work" ? v : -v; return Object.assign({}, r, { bal: bal }); });
  /* hafta war: har hafte (Jumma - Jumeraat) ke baad us ka total, phir ledger neeche jari */
  var rows = [], wkCur = null, wkW = 0, wkP = 0, wkBal = 0;
  function closeWk() { if (wkCur) rows.push({ week: true, from: wkCur.from, to: wkCur.to, w: wkW, p: wkP, bal: wkBal }); }
  rows0.forEach(function (r) {
    var w = rbWeekOf(r.date || rbToday());
    if (!wkCur || w.from !== wkCur.from) { closeWk(); wkCur = w; wkW = 0; wkP = 0; }
    var v = Number(r.x.amount) || 0; if (r.k === "work") wkW += v; else wkP += v; wkBal = r.bal;
    rows.push(r);
  });
  closeWk();
  function workText(x) {
    var kk = labourKind(x.kind);
    if (x.kind === "custom") return x.note || t(kk.labelKey);
    if (x.kind === "fitting") { var pr = String(x.note || "").split(" · "); var head = (pr.length >= 2 && /^#/.test(pr[1])) ? pr[1] + " " + pr[0] : ""; return (head ? head + " · " : "") + "Fotwari " + (Math.round((Number(x.qty) || 0) * 100) / 100) + " sq ft" + (x.rate ? " × " + x.rate : "") + (Number(x.extra) > 0 ? " + garder " + rbMoney(x.extra) : ""); }
    return t(kk.labelKey) + " " + (Math.round((Number(x.qty) || 0) * 100) / 100) + " " + t(kk.unitKey) + (x.rate ? " × " + x.rate : "") + (x.note ? " · " + x.note : "");
  }
  function payText(x) { return (x.type === "advCut" ? "Advance se kata" : "Wasooli") + (x.note ? " · " + x.note : ""); }
  var fld = { width: "100%", boxSizing: "border-box", padding: "11px 12px", borderRadius: 9, border: "1.5px solid #4A4436", background: "#1C1A15", color: TC.cream, fontSize: 15, outline: "none" };
  var lbl = { fontSize: 10, color: "#A39C8A", fontWeight: 700, marginBottom: 3 };
  var sb = { padding: "3px 8px", borderRadius: 5, fontSize: 10.5, fontWeight: 700, cursor: "pointer", background: "#fff" };
  var formOn = mode === "pay" || mode === "work" || mode === "adv" || !!editPay;
  var okF = Number(amt) > 0 && !!note.trim() && !(mode === "adv" && advType === "advCut" && Number(amt) > (Number(tot.advBal) || 0));
  /* bara advance ka hisab: diya (+), kata (-), theek kiya (+/-) */
  var advBal0 = 0;
  var advRows = (tot.advEntries || []).slice().sort(function (m, n) { var c1 = String(m.date || "").localeCompare(String(n.date || "")); return c1 !== 0 ? c1 : String(m.createdAt || "").localeCompare(String(n.createdAt || "")); })
    .map(function (x) { var v = Number(x.amount) || 0; advBal0 += x.type === "advCut" ? -v : v; return { x: x, bal: advBal0 }; });
  var c0 = { fontSize: 11.5, color: TC.ink, padding: "8px 6px", borderBottom: "1px solid #E6DCC0", verticalAlign: "top" };
  var cr = Object.assign({}, c0, { textAlign: "right", whiteSpace: "nowrap" });
  var hd = { fontSize: 9.5, color: "#7A7260", fontWeight: 800, padding: "7px 6px", background: "#EFE6CC", whiteSpace: "nowrap" };
  return (
    <div style={{ padding: "14px 14px 4px" }}>
      <button onClick={p.onBack} style={{ background: "none", border: "none", color: "#A39C8A", fontSize: 12.5, cursor: "pointer", padding: 0, marginBottom: 10 }}>&#8592; Labour</button>
      <div style={{ background: "linear-gradient(180deg, #312C24 0%, #26221C 100%)", borderRadius: 14, padding: 14, border: "1px solid #3A362C", marginBottom: 12, boxShadow: "0 4px 14px rgba(0,0,0,.28)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 19, fontWeight: 900, color: TC.cream }}>{lb.name}</div>
            <div style={{ fontSize: 11, color: "#A39C8A", marginTop: 2 }}>{labourKindsOf(lb).map(function (k) { return t(labourKind(k).labelKey); }).join(" · ")}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 10, color: "#A39C8A", fontWeight: 700 }}>BAQI</div>
            <div className="rb-mono" style={{ fontSize: 22, fontWeight: 900, color: tot.dues > 0 ? "#FF9A8A" : "#8FD19E" }}>Rs {rbMoney(tot.dues)}</div>
            {tot.advBal > 0 ? <div style={{ fontSize: 10, color: "#E6C875", fontWeight: 700 }}>Bara advance {rbMoney(tot.advBal)}</div> : null}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button onClick={function () { open("pay"); }} style={{ flex: 1, padding: "12px", borderRadius: 10, border: "none", background: mode === "pay" ? "#7E2A20" : TC.stamp, color: TC.cream, fontSize: 14, fontWeight: 800, cursor: "pointer" }}>Wasooli</button>
          <button onClick={function () { open("work"); }} style={{ flex: 1, padding: "12px", borderRadius: 10, border: "none", background: mode === "work" ? TC.gardenDark : TC.garden, color: TC.cream, fontSize: 14, fontWeight: 800, cursor: "pointer" }}>+ Extra kaam</button>
          <button onClick={function () { open("adv"); }} style={{ flex: 1, padding: "12px", borderRadius: 10, border: "none", background: mode === "adv" ? "#5A3A0E" : "#7A4E12", color: TC.cream, fontSize: 14, fontWeight: 800, cursor: "pointer" }}>Bara advance</button>
        </div>
        {formOn ? (
          <div style={{ marginTop: 12, background: "#1F1C16", borderRadius: 11, padding: 10, border: "1px solid " + (mode === "work" ? TC.garden : TC.stamp) }}>
            <div style={{ fontSize: 12.5, color: TC.cream, fontWeight: 800, marginBottom: 8 }}>{editPay ? "Edit" : (mode === "pay" ? "Wasooli (labour ko di gayi raqam)" : (mode === "adv" ? "Bara advance" : "Extra kaam (mazdoori jurh jaye gi)"))}</div>
            {mode === "adv" ? (
              <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                {[["advance", "Advance diya"], ["advCut", "Advance se kata"]].map(function (o) { var on = advType === o[0]; return <button key={o[0]} type="button" onClick={function () { setAdvType(o[0]); }} style={{ flex: 1, padding: "9px", borderRadius: 9, border: "1.5px solid " + (on ? "#D9A441" : "#4A4436"), background: on ? "#D9A441" : "transparent", color: on ? "#1C1A15" : "#D8CDA9", fontSize: 12.5, fontWeight: 800, cursor: "pointer" }}>{o[1]}</button>; })}
              </div>
            ) : null}
            {mode === "adv" ? <div style={{ fontSize: 11, color: "#E6C875", marginBottom: 6 }}>Bara advance baqi: Rs {rbMoney(tot.advBal || 0)}{advType === "advCut" ? " - is se zyada nahi kat sakta" : ""}</div> : null}
            <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
              <div style={{ flex: 1, minWidth: 0 }}><div style={lbl}>RAQAM (Rs)</div><input type="number" inputMode="numeric" value={amt} onChange={function (ev) { setAmt(ev.target.value); }} placeholder="0" style={Object.assign({}, fld, { fontWeight: 800, fontSize: 17 })} /></div>
              <div style={{ flex: 1, minWidth: 0 }}><div style={lbl}>DATE</div><input type="date" value={dt} onChange={function (ev) { setDt(ev.target.value); }} style={fld} /></div>
            </div>
            <div style={lbl}>TAFSEEL (lazmi)</div>
            <input value={note} onChange={function (ev) { setNote(ev.target.value); }} placeholder={mode === "work" ? "Jaise: maal utara, safai" : "Jaise: hafta, naqad"} style={Object.assign({}, fld, { marginBottom: 8, border: "1.5px solid " + (note.trim() ? "#4A4436" : TC.stamp) })} />
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={function () { setMode(""); setEditPay(null); }} style={{ flex: 1, padding: "11px", borderRadius: 9, border: "1.5px solid #6B6656", background: "transparent", color: "#D8CDA9", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Cancel</button>
              <button disabled={!okF} onClick={save} style={{ flex: 2, padding: "11px", borderRadius: 9, border: "none", background: okF ? (mode === "work" ? TC.garden : (mode === "adv" ? "#7A4E12" : TC.stamp)) : "#4A4638", color: TC.cream, fontWeight: 800, fontSize: 13.5, cursor: okF ? "pointer" : "not-allowed" }}>Save</button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Ledger tab wala Labour Ledger - yahin labour ke khate mein */}
      <RbLabourDayLedger inline={true} t={t} lb={lb} tot={tot} isAdmin={p.isAdmin}
        onEditEntry={function (k, x) { if (k === "work") setEditWork(x); else { setMode(""); setEditPay(x); setAmt(String(x.amount || "")); setDt(x.date || rbToday()); setNote(x.note || ""); try { window.scrollTo(0, 0); } catch (er) {} } }}
        onDelEntry={function (k, x) { p.onDeleteEntry(k === "work" ? "work" : "pay", x.id); }} />
      {editWork ? <LabourWorkEditModal t={t} entry={editWork} labourers={p.labourers} onSave={p.onEditWork} onClose={function () { setEditWork(null); }} /> : null}
    </div>
  );
}
function LabourTab(p) {
  var t = p.t, labourers = p.labourers || [], labourTotals = p.labourTotals;
  var pendingItems = p.pendingItems || [];
  var a = React.useState(null), openId = a[0], setOpenId = a[1];
  var b = React.useState(false), adding = b[0], setAdding = b[1];
  var n1 = React.useState(""), nm = n1[0], setNm = n1[1];
  var n2 = React.useState(""), mob = n2[0], setMob = n2[1];
  var n3 = React.useState(""), newOb = n3[0], setNewOb = n3[1];
  var n4 = React.useState("due"), newObDir = n4[0], setNewObDir = n4[1];
  var n5 = React.useState([]), newKinds = n5[0], setNewKinds = n5[1];
  var w1 = React.useState("garder"), wKind = w1[0], setWKind = w1[1];
  var w2 = React.useState(""), wQty = w2[0], setWQty = w2[1];
  var w3 = React.useState(""), wRate = w3[0], setWRate = w3[1];
  var w4 = React.useState(""), wAmt = w4[0], setWAmt = w4[1];
  var w5 = React.useState(rbToday()), wDate = w5[0], setWDate = w5[1];
  var w6 = React.useState(""), wNote = w6[0], setWNote = w6[1];
  var w7 = React.useState(""), wExtra = w7[0], setWExtra = w7[1];
  var d1 = React.useState(""), payAmt = d1[0], setPayAmt = d1[1];
  var d2 = React.useState(rbToday()), payDate = d2[0], setPayDate = d2[1];
  var d3 = React.useState(""), payNote = d3[0], setPayNote = d3[1];
  var d4 = React.useState("wage"), payType = d4[0], setPayType = d4[1];
  var o1 = React.useState(""), obAmt = o1[0], setObAmt = o1[1];
  var o2 = React.useState("due"), obDir = o2[0], setObDir = o2[1];
  var o3 = React.useState(rbToday()), obDate = o3[0], setObDate = o3[1];
  var o4 = React.useState(false), obOpen = o4[0], setObOpen = o4[1];
  var e1 = React.useState(null), editEntry = e1[0], setEditEntry = e1[1];
  var s1 = React.useState(false), settleAsk = s1[0], setSettleAsk = s1[1];
  var s2 = React.useState(false), showOld = s2[0], setShowOld = s2[1];
  var s3 = React.useState(false), khataOpen = s3[0], setKhataOpen = s3[1];
  var s4 = React.useState(false), dayLedgerOpen = s4[0], setDayLedgerOpen = s4[1];
  var s5 = React.useState({}), openGroups = s5[0], setOpenGroups = s5[1];
  var inp = { width: "100%", boxSizing: "border-box", padding: "9px 10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 13.5 };
  var current = null;
  labourers.forEach(function (x) { if (x.id === openId) current = x; });
  /* jis bande ke zimme jo kaam laga hai, kaam likhte waqt sirf wahi kaam nazar aaye */
  var curKinds = current ? labourKindsOf(current) : [];
  React.useEffect(function () { if (curKinds.length && curKinds.indexOf(wKind) < 0) setWKind(curKinds[0]); }, [openId, curKinds.join(",")]);

  if (current) return <RbLabourSimple t={t} labourer={current} totals={labourTotals(current.id)} labourers={labourers} isAdmin={p.isAdmin}
    onBack={function () { setOpenId(null); }} onAddPayment={p.onAddPayment} onEditPayment={p.onEditPayment} onAddWork={p.onAddWork} onEditWork={p.onEditWork} onDeleteEntry={p.onDeleteEntry} />;
  if (current) {
    var tot = labourTotals(current.id);
    var kindInfo = labourKind(wKind);
    var autoAmt = labourEntryAmount(wQty, wRate, wExtra, wAmt);
    var rows = tot.works.map(function (x) { return { k: "work", id: x.id, date: x.date, kind: x.kind, qty: x.qty, rate: x.rate, extra: x.extra, note: x.note, amount: x.amount, auto: x.auto, src: x.src, verified: x.verified, raw: x }; })
      .concat(tot.payments.map(function (x) { return { k: "pay", id: x.id, date: x.date, amount: x.amount, note: x.note }; }))
      .sort(function (m, n) { return String(n.date || "").localeCompare(String(m.date || "")); });
    var unver = tot.works.filter(function (x) { return !x.verified; }).length;
    return (
      <InlineShell title={current.name}>
        <button onClick={function () { setOpenId(null); }} style={{ background: "none", border: "none", color: "#A39C8A", fontSize: 12, cursor: "pointer", padding: 0, marginBottom: 10 }}>&#8592; {t("labourers")}</button>
        {p.isAdmin && p.onRenameLabourer ? <RbLabourerRename lb={current} onSave={p.onRenameLabourer} /> : null}
        {/* is bande ka poora ledger - seedha isi khate se */}
        <RbLedgerButton onClick={function () { setDayLedgerOpen(true); }} label={current.name + " ka ledger"} />
        {dayLedgerOpen ? <RbLabourDayLedger t={t} lb={current} tot={tot} onClose={function () { setDayLedgerOpen(false); }} /> : null}
        <button onClick={function () { setKhataOpen(true); }} style={{ width: "100%", marginBottom: 10, padding: "10px", borderRadius: 8, border: "none", background: "#128C7E", color: "#FFFFFF", fontSize: 12.5, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
          <Ico name="chat" size={14} /> {t("khataOpen")}
        </button>
        <div style={{ background: TC.paper, borderRadius: 8, padding: 10, marginBottom: 10 }}>
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 9.5, color: TC.inkSoft, marginBottom: 4 }}>{t("labourKindsLabel")}</div>
            {p.isAdmin
              ? <LabourKindChips t={t} value={labourKindsOf(current)} onChange={function (v) { p.onSetKinds(current.id, v); }} />
              : <LabourKindTags t={t} kinds={labourKindsOf(current)} />}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4 }}>
            <StatBlock label={t("labourWorkTotal")} value={"Rs " + rbMoney(tot.work)} bold />
            <StatBlock label={t("labourPaidTotal")} value={"Rs " + rbMoney(tot.paid)} bold color={TC.success} />
            <StatBlock label={t("labourBaqi")} value={"Rs " + rbMoney(tot.dues)} bold color={tot.dues > 0 ? TC.stamp : TC.success} />
          </div>
          {p.isAdmin && p.onSetBaqi ? <RbLabBalEdit label="Labour baqi (dena)" value={tot.dues} onSave={function (v) { p.onSetBaqi(current.id, v); }} allowMinus={true} /> : null}
          {p.isAdmin && p.onSetAdvBal ? <RbLabBalEdit label="Bara advance baqi" value={tot.advBal || 0} onSave={function (v) { p.onSetAdvBal(current.id, v); }} /> : null}
          {(tot.advGiven || 0) > 0 ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4, marginTop: 6, paddingTop: 6, borderTop: "1px dashed " + TC.paperLine }}>
              <StatBlock label="Bara advance diya" value={"Rs " + rbMoney(tot.advGiven)} bold />
              <StatBlock label="Advance se kata" value={"Rs " + rbMoney(tot.advCut)} bold color={TC.success} />
              <StatBlock label="Advance baqi" value={"Rs " + rbMoney(tot.advBal)} bold color={tot.advBal > 0 ? TC.stamp : TC.success} />
            </div>
          ) : null}
          {tot.opening ? (
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, marginTop: 6, borderTop: "1px dashed " + TC.paperLine, paddingTop: 5 }}>
              <span style={{ color: TC.inkSoft }}>{t("openingBalance")}{current.openingDate ? " · " + rbDate(current.openingDate) : ""}</span>
              <span className="rb-mono" style={{ fontWeight: 700, color: tot.opening > 0 ? TC.stamp : TC.success }}>{tot.opening < 0 ? "-" : ""}Rs {rbMoney(Math.abs(tot.opening))}</span>
            </div>
          ) : null}
          {Object.keys(tot.byKind).length > 0 ? (
            <div style={{ marginTop: 6, borderTop: "1px dashed " + TC.paperLine, paddingTop: 5 }}>
              {LABOUR_KINDS.map(function (k) {
                var v = tot.byKind[k.id];
                if (!v) return null;
                return (
                  <div key={k.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, padding: "1px 0" }}>
                    <span style={{ color: TC.inkSoft }}>{t(k.labelKey) + " · " + v.qty + " " + t(k.unitKey)}</span>
                    <span className="rb-mono" style={{ fontWeight: 700, color: TC.ink }}>Rs {rbMoney(v.amount)}</span>
                  </div>
                );
              })}
            </div>
          ) : null}
          {p.isAdmin && unver > 0 ? (
            <button onClick={function () { p.onVerifyAll(current.id); }} style={{ width: "100%", marginTop: 8, padding: "8px", borderRadius: 7, border: "none", background: TC.amber, color: TC.ink, fontWeight: 700, fontSize: 11.5, cursor: "pointer" }}>{t("labourVerifyAll")} ({unver})</button>
          ) : null}
          {tot.lastSettled ? (
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, marginTop: 6, borderTop: "1px dashed " + TC.paperLine, paddingTop: 5 }}>
              <span style={{ color: TC.inkSoft }}>{t("lastSettled")} &middot; {rbDate(tot.lastSettled.date)}</span>
              <span className="rb-mono" style={{ fontWeight: 700, color: TC.ink }}>Rs {rbMoney(tot.lastSettled.amount)}</span>
            </div>
          ) : null}
        </div>

        {false && p.onSettle ? (settleAsk ? (
          <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 10 }}>
            <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8, lineHeight: 1.5 }}>{t("settleHint")}</div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={function () { p.onSettle(current.id, rbToday()); setSettleAsk(false); }} style={{ flex: 1, padding: "10px", borderRadius: 7, border: "none", background: TC.stamp, color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>{t("settleLabour")}</button>
              <button onClick={function () { setSettleAsk(false); }} style={{ flex: 1, padding: "10px", borderRadius: 7, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>{t("cancel")}</button>
            </div>
          </div>
        ) : (
          <button onClick={function () { setSettleAsk(true); }} style={{ width: "100%", marginBottom: 10, padding: "9px", borderRadius: 8, border: "1.5px dashed " + TC.stamp, background: "transparent", color: TC.stamp, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{t("settleLabour")}</button>
        )) : null}

        {p.isAdmin ? (obOpen ? (
          <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 10 }}>
            <div style={{ fontSize: 11.5, color: TC.cream, fontWeight: 700, marginBottom: 6 }}>{t("openingBalance")}</div>
            <OpeningDirPicker value={obDir} onChange={setObDir} dueLabel={t("openingSuppDue")} advLabel={t("openingSuppAdv")} />
            <input type="number" inputMode="decimal" value={obAmt} onChange={function (e) { setObAmt(e.target.value); }} placeholder={t("openingAmount")} style={Object.assign({}, inp, { marginBottom: 6 })} />
            <input type="date" value={obDate} onChange={function (e) { setObDate(e.target.value); }} style={Object.assign({}, inp, { marginBottom: 8 })} />
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={function () { p.onSetOpening(current.id, obAmt, obDir, obDate); setObOpen(false); }} style={{ flex: 1, padding: "9px", borderRadius: 7, border: "none", background: TC.garden, color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>{t("save")}</button>
              <button onClick={function () { setObOpen(false); }} style={{ flex: 1, padding: "9px", borderRadius: 7, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>{t("cancel")}</button>
            </div>
          </div>
        ) : (
          <button onClick={function () { setObAmt(Math.max(0, Number(current.opening) || 0) ? String(Number(current.opening)) : ""); setObDir(current.openingDir === "adv" ? "adv" : "due"); setObDate(current.openingDate || rbToday()); setObOpen(true); }} style={{ width: "100%", marginBottom: 10, padding: "9px", borderRadius: 8, border: "1.5px dashed " + TC.concrete, background: "transparent", color: "#A39C8A", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>{tot.opening ? t("openingBalance") + " — " + t("edit") : "+ " + t("openingBalance")}</button>
        )) : null}

        <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 10 }}>
          <div style={{ fontSize: 11.5, color: TC.cream, fontWeight: 700, marginBottom: 8 }}>{t("addLabourWork")}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 8 }}>
            {LABOUR_KINDS.filter(function (k) { return !curKinds.length || curKinds.indexOf(k.id) >= 0; }).map(function (k) {
              var on = wKind === k.id;
              return (
                <button key={k.id} onClick={function () { setWKind(k.id); }} style={{
                  padding: "9px 6px", borderRadius: 7, border: "1.5px solid " + (on ? TC.amber : "#3A362C"),
                  background: on ? TC.amber : "transparent", color: on ? TC.ink : "#A39C8A",
                  fontSize: 11.5, fontWeight: 700, cursor: "pointer"
                }}>{t(k.labelKey)}<div style={{ fontSize: 9, fontWeight: 500, opacity: .8 }}>{t(k.unitKey)}</div></button>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
            <input type="number" inputMode="decimal" value={wQty} onChange={function (e) { setWQty(e.target.value); }} placeholder={t(kindInfo.unitKey)} style={Object.assign({}, inp, { flex: 1 })} />
            <input type="number" inputMode="decimal" value={wRate} onChange={function (e) { setWRate(e.target.value); }} placeholder={t("rate")} style={Object.assign({}, inp, { flex: 1 })} />
          </div>
          <input type="number" inputMode="decimal" value={wExtra} onChange={function (e) { setWExtra(e.target.value); }} placeholder={t("labourExtra")} style={Object.assign({}, inp, { marginBottom: 6 })} />
          <input type="number" inputMode="decimal" value={wAmt} onChange={function (e) { setWAmt(e.target.value); }} placeholder={t("purchaseTotal")} style={Object.assign({}, inp, { marginBottom: 6 })} />
          <input type="date" value={wDate} onChange={function (e) { setWDate(e.target.value); }} style={Object.assign({}, inp, { marginBottom: 6 })} />
          <input value={wNote} onChange={function (e) { setWNote(e.target.value); }} placeholder={wKind === "custom" ? t("labourCustomLabel") : t("labourNote")} style={Object.assign({}, inp, { marginBottom: 6 })} />
          <div style={{ fontSize: 10.5, color: "#A39C8A", marginBottom: 6 }}>{t("total")}: <span className="rb-mono" style={{ color: TC.cream, fontWeight: 700 }}>Rs {rbMoney(autoAmt)}</span></div>
          <button disabled={!(autoAmt > 0)} onClick={function () { p.onAddWork(current.id, wKind, wQty, wRate, wAmt, wDate, wNote, wExtra); setWQty(""); setWRate(""); setWAmt(""); setWNote(""); setWExtra(""); }} style={{ width: "100%", padding: "10px", borderRadius: 7, border: "none", background: autoAmt > 0 ? TC.garden : "#4A4638", color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: autoAmt > 0 ? "pointer" : "not-allowed" }}>{t("addLabourWork")}</button>
        </div>

        <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 12 }}>
          <div style={{ fontSize: 11.5, color: TC.cream, fontWeight: 700, marginBottom: 8 }}>Payment / Advance</div>
          <div style={{ display: "flex", gap: 4, marginBottom: 6 }}>
            {[["wage", "Mazdoori (naqad)"], ["advance", "Bara advance diya"], ["advCut", "Advance se kata"]].map(function (o) { var on = payType === o[0]; return <button key={o[0]} type="button" onClick={function () { setPayType(o[0]); }} style={{ flex: 1, padding: "7px 4px", borderRadius: 7, border: "1.5px solid " + (on ? TC.amber : "#3A362C"), background: on ? TC.amber : "transparent", color: on ? TC.ink : "#A39C8A", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>{o[1]}</button>; })}
          </div>
          <div style={{ fontSize: 10.5, color: "#A39C8A", marginBottom: 6 }}>{payType === "wage" ? "Mazdoori ke badle naqad paise diye." : (payType === "advance" ? "Bara advance (qarza) diya - mazdoori ke hisaab se alag rehta hai." : "Mazdoori mein se itne paise advance mein kaat liye (naqad nahi diye). Advance baqi: Rs " + rbMoney((tot && tot.advBal) || 0))}</div>
          <div style={{ display: "flex", gap: 6 }}>
            <input type="number" inputMode="decimal" value={payAmt} onChange={function (e) { setPayAmt(e.target.value); }} placeholder="Rs" style={Object.assign({}, inp, { flex: 1 })} />
            <input type="date" value={payDate} onChange={function (e) { setPayDate(e.target.value); }} style={Object.assign({}, inp, { flex: 1 })} />
          </div>
          <input value={payNote} onChange={function (e) { setPayNote(e.target.value); }} placeholder="Description - lazmi (jaise: advance, hafta, poori adaigi)" style={Object.assign({}, inp, { marginTop: 6, border: "2px solid " + (payNote.trim() ? "#3A362C" : TC.stamp) })} />
          {payType === "advCut" && Number(payAmt) > ((tot && tot.advBal) || 0) ? <div style={{ fontSize: 11, color: "#F0A08A", marginTop: 4 }}>Advance baqi se zyada nahi kaat sakte</div> : null}
          <button disabled={!(Number(payAmt) > 0 && payNote.trim() && !(payType === "advCut" && Number(payAmt) > ((tot && tot.advBal) || 0)))} onClick={function () { p.onAddPayment(current.id, payAmt, payDate, payNote.trim(), payType); setPayAmt(""); setPayNote(""); setPayType("wage"); }} style={{ width: "100%", marginTop: 6, padding: "10px", borderRadius: 7, border: "none", background: (Number(payAmt) > 0 && payNote.trim()) ? TC.stamp : "#4A4638", color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: Number(payAmt) > 0 ? "pointer" : "not-allowed" }}>{t("labourAdvance")}</button>
        </div>

        {rows.length === 0 ? (
          <div style={{ fontSize: 11.5, color: "#A39C8A", textAlign: "center", padding: "10px 0" }}>{t("noLabourEntries")}</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {(function () {
              /* ek din ka ek kism ka kaam (sab size) ek hi line mein: kul nagg x rate = raqam */
              function oneRow(r) {
              var kk = r.k === "work" ? labourKind(r.kind) : null;
              return (
                <div key={r.k + r.id} style={{ background: TC.paper, borderRadius: 7, padding: "8px 11px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    {(function () { var pr = (r.k === "work" && r.kind === "fitting") ? String(r.note || "").split(" · ") : null; return (pr && pr.length >= 2 && /^#/.test(pr[1])) ? <div style={{ fontSize: 15, fontWeight: 800, color: TC.ink, marginBottom: 2 }}>{pr[1]} · {pr[0]}</div> : null; })()}
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: r.k === "work" ? TC.ink : TC.success, display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
                      <span>{r.k === "work" ? t(kk.labelKey) : t("labourAdvance")}</span>
                      {r.k === "work" && r.auto ? <span style={{ fontSize: 8.5, fontWeight: 700, color: TC.cream, background: TC.garden, borderRadius: 20, padding: "1px 6px" }}>{r.src === "sale" ? t("labourFromSale") : t("labourFromStock")}</span> : null}
                      {r.k === "work" && !r.verified ? <span style={{ fontSize: 8.5, fontWeight: 700, color: TC.cream, background: TC.stamp, borderRadius: 20, padding: "1px 6px" }}>{t("labourUnverified")}</span> : null}
                    </div>
                    <div className="rb-mono" style={{ fontSize: 10, color: TC.inkSoft, marginTop: 1 }}>{rbDate(r.date)}{r.k === "work" && r.qty ? " · " + r.qty + " " + t(kk.unitKey) + (r.rate ? " × " + rbMoney(r.rate) : "") : ""}{r.k === "work" && Number(r.extra) > 0 ? " + " + rbMoney(r.extra) : ""}{r.note ? " · " + r.note : ""}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span className="rb-mono" style={{ fontSize: 12.5, fontWeight: 700, color: r.k === "work" ? TC.ink : TC.success, whiteSpace: "nowrap" }}>{r.k === "work" ? "" : "-"}Rs {rbMoney(r.amount)}</span>
                    {p.isAdmin && r.k === "work" ? (
                      <label title={t("labourVerify")} style={{ display: "flex", alignItems: "center", cursor: "pointer" }}>
                        <input type="checkbox" checked={!!r.verified} onChange={function (ev) { p.onVerifyWork(r.id, ev.target.checked); }} style={{ width: 16, height: 16, accentColor: TC.garden, cursor: "pointer" }} />
                      </label>
                    ) : null}
                    {p.isAdmin && r.k === "work" ? (
                      <button onClick={function () { setEditEntry(r.raw); }} style={{ background: "none", border: "none", cursor: "pointer", color: TC.inkSoft, padding: 0 }}><Ico name="pencil" size={14} /></button>
                    ) : null}
                    {p.isAdmin && p.onDeleteEntry ? (
                      <button onClick={function () { p.onDeleteEntry(r.k === "work" ? "work" : "pay", r.id); }} style={{ background: "none", border: "none", cursor: "pointer", color: TC.stamp, padding: 0 }}><Ico name="trash" size={14} /></button>
                    ) : null}
                  </div>
                </div>
              );
              }
              var groups = [], gIdx = {};
              rows.forEach(function (r) {
                if (r.k !== "work") { groups.push({ single: r }); return; }
                var gk = r.date + "|" + r.kind + "|" + (Number(r.rate) || 0);
                if (gIdx[gk] == null) { gIdx[gk] = groups.length; groups.push({ key: gk, items: [] }); }
                groups[gIdx[gk]].items.push(r);
              });
              return groups.map(function (g) {
                if (g.single) return oneRow(g.single);
                if (g.items.length === 1) return oneRow(g.items[0]);
                var f = g.items[0], kk = labourKind(f.kind);
                var qty = 0, amt = 0, allV = true, anyAuto = false;
                g.items.forEach(function (x) { qty += Number(x.qty) || 0; amt += Number(x.amount) || 0; if (!x.verified) allV = false; if (x.auto) anyAuto = true; });
                qty = Math.round(qty * 100) / 100;
                var isOpen = !!openGroups[g.key];
                return (
                  <div key={"g" + g.key} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <div style={{ background: TC.paper, borderRadius: 7, padding: "8px 11px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <div onClick={function () { var o = Object.assign({}, openGroups); o[g.key] = !isOpen; setOpenGroups(o); }} style={{ minWidth: 0, cursor: "pointer", flex: 1 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: TC.ink, display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
                          <span>{isOpen ? "\u25be" : "\u25b8"} {t(kk.labelKey)}</span>
                          {anyAuto ? <span style={{ fontSize: 8.5, fontWeight: 700, color: TC.cream, background: TC.garden, borderRadius: 20, padding: "1px 6px" }}>{f.src === "sale" ? t("labourFromSale") : t("labourFromStock")}</span> : null}
                          {!allV ? <span style={{ fontSize: 8.5, fontWeight: 700, color: TC.cream, background: TC.stamp, borderRadius: 20, padding: "1px 6px" }}>{t("labourUnverified")}</span> : null}
                        </div>
                        <div className="rb-mono" style={{ fontSize: 10.5, color: TC.inkSoft, marginTop: 1 }}>{rbDate(f.date)} · Kul {qty} {t(kk.unitKey)}{f.rate ? " × " + (Math.round(Number(f.rate) * 100) / 100).toLocaleString("en-US") : ""} = Rs {rbMoney(amt)}</div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span className="rb-mono" style={{ fontSize: 12.5, fontWeight: 700, color: TC.ink, whiteSpace: "nowrap" }}>Rs {rbMoney(amt)}</span>
                        {p.isAdmin ? (
                          <label title={t("labourVerify")} style={{ display: "flex", alignItems: "center", cursor: "pointer" }}>
                            <input type="checkbox" checked={allV} onChange={function (ev) { var on = ev.target.checked; g.items.forEach(function (x) { p.onVerifyWork(x.id, on); }); }} style={{ width: 16, height: 16, accentColor: TC.garden, cursor: "pointer" }} />
                          </label>
                        ) : null}
                        {p.isAdmin && p.onMergeGroup ? (
                          <button title="Kul nagg badlein" onClick={function () {
                            var v = window.prompt(t(kk.labelKey) + " " + rbDate(f.date) + "\nKul " + t(kk.unitKey) + " likhein:", String(qty));
                            if (v == null) return; var n = Number(String(v).trim());
                            if (!(n > 0)) { window.alert("Sahi ginti likhein"); return; }
                            if (n === qty) return;
                            p.onMergeGroup(g.items.map(function (x) { return x.id; }), n);
                          }} style={{ background: "none", border: "none", cursor: "pointer", color: TC.inkSoft, padding: 0 }}><Ico name="pencil" size={14} /></button>
                        ) : null}
                        {p.isAdmin && p.onDeleteGroup ? (
                          <button title="Sara kaam mitayein" onClick={function () {
                            if (!window.confirm(rbDate(f.date) + " ka sara " + t(kk.labelKey) + " (Kul " + qty + " " + t(kk.unitKey) + " = Rs " + rbMoney(amt) + ") mita dein?")) return;
                            p.onDeleteGroup(g.items.map(function (x) { return x.id; }));
                          }} style={{ background: "none", border: "none", cursor: "pointer", color: TC.stamp, padding: 0 }}><Ico name="trash" size={14} /></button>
                        ) : null}
                      </div>
                    </div>
                    {isOpen ? <div style={{ display: "flex", flexDirection: "column", gap: 4, paddingLeft: 14 }}>{g.items.map(oneRow)}</div> : null}
                  </div>
                );
              });
            })()}
          </div>
        )}
        {(tot.oldWorks.length + tot.oldPayments.length) > 0 ? (
          <div style={{ marginTop: 12 }}>
            <button onClick={function () { setShowOld(!showOld); }} style={{ width: "100%", padding: "9px", borderRadius: 8, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
              {t("oldLedger")} ({tot.oldWorks.length + tot.oldPayments.length}) {showOld ? "\u2212" : "+"}
            </button>
            {showOld ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
                {tot.oldWorks.map(function (x) { return { k: "work", id: x.id, date: x.date, kind: x.kind, qty: x.qty, amount: x.amount, settledAt: x.settledAt }; })
                  .concat(tot.oldPayments.map(function (x) { return { k: "pay", id: x.id, date: x.date, amount: x.amount, settledAt: x.settledAt }; }))
                  .sort(function (m, n) { return String(n.date || "").localeCompare(String(m.date || "")); })
                  .map(function (r) {
                    var kk = r.k === "work" ? labourKind(r.kind) : null;
                    return (
                      <div key={"o" + r.k + r.id} style={{ background: TC.paperDark, borderRadius: 7, padding: "7px 11px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, opacity: .75 }}>
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 700, color: TC.inkSoft }}>{r.k === "work" ? t(kk.labelKey) : t("labourAdvance")} <span style={{ fontSize: 8.5, background: TC.concrete, color: TC.cream, borderRadius: 20, padding: "1px 6px" }}>{t("settledTag")}</span></div>
                          <div className="rb-mono" style={{ fontSize: 9.5, color: TC.concrete, marginTop: 1 }}>{rbDate(r.date)}{r.k === "work" && r.qty ? " \u00b7 " + r.qty + " " + t(kk.unitKey) : ""}</div>
                        </div>
                        <span className="rb-mono" style={{ fontSize: 12, fontWeight: 700, color: TC.inkSoft }}>{r.k === "work" ? "" : "-"}Rs {rbMoney(r.amount)}</span>
                      </div>
                    );
                  })}
              </div>
            ) : null}
          </div>
        ) : null}
        {khataOpen ? (
          <LabourKhataModal t={t} labourer={current} totals={tot} showToast={p.showToast} onEdit={p.isAdmin ? function (w) { setEditEntry(w); } : null} onClose={function () { setKhataOpen(false); }} />
        ) : null}
        {editEntry ? (
          <LabourWorkEditModal t={t} entry={editEntry} labourers={labourers} onSave={p.onEditWork} onClose={function () { setEditEntry(null); }} />
        ) : null}
      </InlineShell>
    );
  }

  /* ---- sab bandon ka khulasa ---- */
  var sumWork = 0, sumPaid = 0, sumDues = 0, sumKind = {}, sumUnver = 0;
  labourers.forEach(function (lb) {
    var tt = labourTotals(lb.id);
    sumWork += tt.work; sumPaid += tt.paid; sumDues += tt.dues;
    tt.works.forEach(function (x) { if (!x.verified) sumUnver++; });
    Object.keys(tt.byKind).forEach(function (k) {
      if (!sumKind[k]) sumKind[k] = { qty: 0, amount: 0 };
      sumKind[k].qty += tt.byKind[k].qty; sumKind[k].amount += tt.byKind[k].amount;
    });
  });

  return (
    <InlineShell title={t("labourers")}>

      {labourers.length === 0 ? (
        <div style={{ fontSize: 12, color: "#A39C8A", textAlign: "center", padding: "16px 0" }}>{t("noLabourers")}</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 14 }}>
          {labourers.map(function (lb) {
            var tt = labourTotals(lb.id);
            var ks = labourKindsOf(lb);
            return (
              <div key={lb.id} onClick={function () { setOpenId(lb.id); try { window.scrollTo(0, 0); } catch (e) {} }} style={{ background: TC.paper, borderRadius: 12, padding: "12px 14px", cursor: "pointer", borderLeft: "5px solid " + (tt.dues > 0 ? TC.stamp : TC.success), boxShadow: "0 2px 10px rgba(0,0,0,.22)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 16, fontWeight: 900, color: TC.ink }}>{lb.name}<RbSupFix coll="labourers" item={lb} label={"Labour - " + lb.name} /></div>
                  <div style={{ fontSize: 12, color: TC.slab, fontWeight: 700, marginTop: 2 }}>Kaam: {ks.length ? ks.map(function (k) { return t(labourKind(k).labelKey); }).join(", ") : "-"}</div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ fontSize: 9.5, color: TC.inkSoft, fontWeight: 700 }}>BAQI</div>
                  <div className="rb-mono" style={{ fontSize: 15, fontWeight: 900, color: tt.dues > 0 ? TC.stamp : TC.success }}>Rs {rbMoney(tt.dues)}</div>
                  {p.onBalFix ? <div onClick={function (e) { e.stopPropagation(); }} style={{ marginTop: 4 }}><RbBalFix label="Baqi" value={tt.dues} onSave={function (v, del) { p.onBalFix(lb.id, tt.dues - v, del ? "Super Admin ne baqi delete kiya: Rs " + rbMoney(tt.dues) + " (0 kar diya)" : "Super Admin ne baqi edit kiya: Rs " + rbMoney(tt.dues) + " se Rs " + rbMoney(v)); }} /></div> : null}
                  <div style={{ fontSize: 11, color: TC.slab, fontWeight: 800 }}>Ledger {"\u203a"}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </InlineShell>
  );
}
/* ---------- Dusri factory: slab / garder ka len-den fotwari mein ----------
   garder: tadaad x lambai (jaise 2 garder x 16 ft = 32 ft). slab: lambai x chaurai (1.5, bacha 1) x tadaad */
function rbPartyFt(it) {
  var q = Number(it.qty) || 0;
  if (it.category === "garden") return q * (Number(rbVariantNum(it.category, it.variant)) || 0);
  return rbSlabFt(it.category, it.variant, q);
}
function rbR2(x) { return Math.round((Number(x) || 0) * 100) / 100; }
function rbPartyTotals(log, partyId) {
  var t = { gIn: 0, gOut: 0, sIn: 0, sOut: 0, gnIn: 0, gnOut: 0, snIn: 0, snOut: 0 };
  log.forEach(function (x) { if (x.partyId !== partyId) return; (x.items || []).forEach(function (it) { var f = rbPartyFt(it), q = Number(it.qty) || 0, inn = x.dir === "in";
    if (it.category === "garden") { if (inn) { t.gIn += f; t.gnIn += q; } else { t.gOut += f; t.gnOut += q; } }
    else { if (inn) { t.sIn += f; t.snIn += q; } else { t.sOut += f; t.snOut += q; } } }); });
  t.g = rbR2(t.gOut - t.gIn); t.s = rbR2(t.sOut - t.sIn); /* + = unhon ne humein dena hai, - = hum ne dena hai */
  t.gn = t.gnOut - t.gnIn; t.sn = t.snOut - t.snIn;
  return t;
}
function rbPartyBalTxt(v, unit) { if (!v) return "Barabar"; return rbMoney(Math.abs(v)) + " " + unit + (v > 0 ? " unhon ne dena hai" : " hum ne dena hai"); }
function RbPartyModal(p) {
  rbUseBack(true, p.onClose);
  var t = p.t, parties = p.parties, log = p.partyLog;
  var a = React.useState(null), openId = a[0], setOpenId = a[1];
  var b = React.useState(false), adding = b[0], setAdding = b[1];
  var c = React.useState(""), nm = c[0], setNm = c[1];
  var d = React.useState(""), mob = d[0], setMob = d[1];
  var e = React.useState(null), dir = e[0], setDir = e[1];
  var f = React.useState([]), rows = f[0], setRows = f[1];
  var g = React.useState(rbToday()), date = g[0], setDate = g[1];
  var h = React.useState(""), note = h[0], setNote = h[1];
  var cur = null; parties.forEach(function (x) { if (x.id === openId) cur = x; });
  var inp = { width: "100%", boxSizing: "border-box", padding: "9px 10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 14, marginBottom: 6 };
  var btn = function (on) { return { flex: 1, padding: "10px 8px", borderRadius: 8, border: "2px solid " + (on ? TC.amber : "#3A362C"), background: on ? TC.amber : "transparent", color: on ? TC.ink : "#D8CDA9", fontSize: 13, fontWeight: 700, cursor: "pointer" }; };
  function startEntry(dd) { setDir(dd); setRows([{ id: rbUid(), category: "garden", variant: String((p.variantsFor("garden") || [])[0] || ""), qty: "" }]); setDate(rbToday()); setNote(""); }
  function upd(id, patch) { setRows(rows.map(function (r) { if (r.id !== id) return r; var n = Object.assign({}, r, patch); if (patch.category) n.variant = String((p.variantsFor(patch.category) || [])[0] || ""); return n; })); }
  if (!cur) return (
    <ModalShell onClose={p.onClose} title="Dusri factory">
      <div style={{ fontSize: 11.5, color: "#A39C8A", marginBottom: 10 }}>Dusri factory se slab / garder liya ya unhon ne hum se liya - hisaab fotwari mein. Garder: tadaad x lambai (2 garder x 16 ft = 32 ft). Slab: lambai x chaurai.</div>
      {parties.length === 0 ? <div style={{ fontSize: 12, color: "#A39C8A", marginBottom: 10 }}>Abhi koi factory nahi</div> : parties.map(function (x) {
        var tt = rbPartyTotals(log, x.id);
        return (
          <button key={x.id} onClick={function () { setOpenId(x.id); setDir(null); }} style={{ width: "100%", textAlign: "left", padding: "11px 12px", marginBottom: 7, borderRadius: 8, border: "none", background: TC.paper, cursor: "pointer" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: TC.ink }}>{x.name}<RbSupFix coll="parties" item={x} label={"Factory - " + x.name} /></div>
            <div style={{ fontSize: 11, color: TC.inkSoft, marginTop: 3 }}>Garder: {rbPartyBalTxt(tt.g, "ft")} ({Math.abs(tt.gn)} nagg)</div>
            <div style={{ fontSize: 11, color: TC.inkSoft }}>Slab: {rbPartyBalTxt(tt.s, "fot")} ({Math.abs(tt.sn)} nagg)</div>
          </button>
        );
      })}
      {p.onAddParty ? (adding ? (
        <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10 }}>
          <input value={nm} onChange={function (ev) { setNm(ev.target.value); }} placeholder="Factory / party ka naam" style={inp} />
          <input type="tel" value={mob} onChange={function (ev) { setMob(ev.target.value); }} placeholder="Mobile (agar chahein)" style={inp} />
          <div style={{ display: "flex", gap: 6 }}>
            <button disabled={!nm.trim()} onClick={function () { p.onAddParty(nm, mob); setNm(""); setMob(""); setAdding(false); }} style={Object.assign({}, btn(true), { opacity: nm.trim() ? 1 : 0.5 })}>Save</button>
            <button onClick={function () { setAdding(false); }} style={btn(false)}>Cancel</button>
          </div>
        </div>
      ) : <button onClick={function () { setAdding(true); }} style={{ width: "100%", padding: "11px", borderRadius: 8, border: "1.5px dashed " + TC.amber, background: "transparent", color: TC.amber, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>+ Nayi factory add karein</button>) : null}
    </ModalShell>
  );
  var tt = rbPartyTotals(log, cur.id);
  var mine = log.filter(function (x) { return x.partyId === cur.id; }).slice().sort(function (m, n) { return String(m.date || "").localeCompare(String(n.date || "")) || String(m.createdAt || "").localeCompare(String(n.createdAt || "")); });
  var cell = { border: "1px solid #bbb", padding: "4px 4px", fontSize: 10.5, color: "#222", verticalAlign: "top" };
  var head = Object.assign({}, cell, { background: "#EFE9D6", fontWeight: 700 });
  var entryG = 0, entryS = 0; rows.forEach(function (r) { var f2 = rbPartyFt(r); if (r.category === "garden") entryG += f2; else entryS += f2; });
  return (
    <ModalShell onClose={p.onClose} title={cur.name}>
      <button onClick={function () { setOpenId(null); setDir(null); }} style={{ background: "none", border: "none", color: "#A39C8A", fontSize: 12, cursor: "pointer", padding: 0, marginBottom: 10 }}>&#8592; Sab factory</button>
      <div style={{ background: TC.paper, borderRadius: 8, padding: 10, marginBottom: 10, color: TC.ink }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 700 }}><span>Garder</span><span className="rb-mono" style={{ color: tt.g > 0 ? TC.success : (tt.g < 0 ? TC.stamp : TC.ink), textAlign: "right" }}>{rbPartyBalTxt(tt.g, "ft")}<br /><span style={{ fontSize: 11 }}>{Math.abs(tt.gn)} nagg</span></span></div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 700, marginTop: 4 }}><span>Slab</span><span className="rb-mono" style={{ color: tt.s > 0 ? TC.success : (tt.s < 0 ? TC.stamp : TC.ink), textAlign: "right" }}>{rbPartyBalTxt(tt.s, "fot")}<br /><span style={{ fontSize: 11 }}>{Math.abs(tt.sn)} nagg</span></span></div>
      </div>
      {p.onAddEntry && !dir ? (
        <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
          <button onClick={function () { startEntry("in"); }} style={btn(false)}>Hum ne liya (aaya)</button>
          <button onClick={function () { startEntry("out"); }} style={btn(false)}>Unhon ne liya (gaya)</button>
        </div>
      ) : null}
      {dir ? (
        <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 10 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: TC.cream, marginBottom: 8 }}>{dir === "in" ? "Hum ne " + cur.name + " se liya (stock mein aaye ga)" : cur.name + " ne hum se liya (stock se nikle ga)"}</div>
          {rows.map(function (r) {
            var vs = p.variantsFor(r.category) || [];
            return (
              <div key={r.id} style={{ display: "flex", gap: 5, alignItems: "center", marginBottom: 6 }}>
                <select value={r.category} onChange={function (ev) { upd(r.id, { category: ev.target.value }); }} style={Object.assign({}, inp, { flex: 1.1, marginBottom: 0, background: TC.appBg2, padding: "8px 4px" })}><option value="garden">{t("garden")}</option><option value="slab">{t("slab")}</option></select>
                <select value={r.variant} onChange={function (ev) { upd(r.id, { variant: ev.target.value }); }} style={Object.assign({}, inp, { flex: 1, marginBottom: 0, background: TC.appBg2, padding: "8px 4px" })}>{vs.map(function (v) { return <option key={v} value={String(v)}>{variantLabel(t, r.category, v)}{dir === "out" ? " (" + p.remainingFor(r.category, v) + ")" : ""}</option>; })}</select>
                <input type="number" inputMode="numeric" value={r.qty} onChange={function (ev) { upd(r.id, { qty: ev.target.value }); }} placeholder="Tadaad" style={Object.assign({}, inp, { flex: 0.9, marginBottom: 0, padding: "8px 6px" })} />
                <span className="rb-mono" style={{ minWidth: 48, fontSize: 11, color: "#D8CDA9", textAlign: "right" }}>{rbR2(rbPartyFt(r))} {r.category === "garden" ? "ft" : "fot"}</span>
                {rows.length > 1 ? <button onClick={function () { setRows(rows.filter(function (x) { return x.id !== r.id; })); }} style={{ background: "none", border: "none", color: TC.stamp, fontSize: 16, cursor: "pointer", padding: 0 }}>&#215;</button> : null}
              </div>
            );
          })}
          <button onClick={function () { setRows(rows.concat([{ id: rbUid(), category: "slab", variant: String((p.variantsFor("slab") || [])[0] || ""), qty: "" }])); }} style={{ width: "100%", padding: "8px", borderRadius: 7, border: "1.5px dashed #6B6656", background: "transparent", color: "#D8CDA9", fontSize: 12, fontWeight: 700, cursor: "pointer", marginBottom: 8 }}>+ Aur line</button>
          <div style={{ fontSize: 12, color: TC.cream, marginBottom: 8 }}>Garder kul: <b>{rbR2(entryG)} ft</b> · Slab kul: <b>{rbR2(entryS)} fot</b></div>
          <input type="date" value={date} onChange={function (ev) { setDate(ev.target.value); }} style={Object.assign({}, inp, { colorScheme: "dark" })} />
          <input value={note} onChange={function (ev) { setNote(ev.target.value); }} placeholder="Note (jaise trolley no, kis ke haath)" style={inp} />
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={function () { if (p.onAddEntry(cur.id, dir, rows, date, note)) setDir(null); }} style={btn(true)}>Save</button>
            <button onClick={function () { setDir(null); }} style={btn(false)}>Cancel</button>
          </div>
        </div>
      ) : null}
      <div style={{ background: "#fff", borderRadius: 6, padding: "8px 4px", overflowX: "auto" }}>
        <div style={{ textAlign: "center", fontSize: 14, fontWeight: 700, color: "#1F3F8A", marginBottom: 6 }}>Ledger - {cur.name}</div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr><th rowSpan={2} style={Object.assign({}, head, { width: "14%" })}>Date</th><th rowSpan={2} style={head}>Tafseel</th><th colSpan={2} style={Object.assign({}, head, { textAlign: "center" })}>Garder</th><th colSpan={2} style={Object.assign({}, head, { textAlign: "center" })}>Slab</th></tr>
            <tr><th style={Object.assign({}, head, { textAlign: "right" })}>Nagg</th><th style={Object.assign({}, head, { textAlign: "right" })}>Ft</th><th style={Object.assign({}, head, { textAlign: "right" })}>Nagg</th><th style={Object.assign({}, head, { textAlign: "right" })}>Fot</th></tr>
          </thead>
          <tbody>
            {mine.length === 0 ? <tr><td colSpan={6} style={Object.assign({}, cell, { textAlign: "center", color: "#888" })}>Koi entry nahi</td></tr> : mine.map(function (x) {
              var g2 = 0, s2 = 0, gq = 0, sq = 0; (x.items || []).forEach(function (it) { var f3 = rbPartyFt(it), q3 = Number(it.qty) || 0; if (it.category === "garden") { g2 += f3; gq += q3; } else { s2 += f3; sq += q3; } });
              var sgn = x.dir === "in" ? "+" : "-";
              function v(n, f) { return n ? sgn + rbR2(f) : ""; }
              return (
                <tr key={x.id}>
                  <td style={cell}>{rbDate(x.date)}</td>
                  <td style={Object.assign({}, cell, { wordBreak: "break-word" })}><b>{x.dir === "in" ? "Hum ne liya" : "Unhon ne liya"}</b>: {(x.items || []).map(function (it) { return it.qty + " x " + variantLabel(t, it.category, it.variant); }).join(", ")}{x.note ? " (" + x.note + ")" : ""}{x.byName ? <span style={{ color: "#777" }}>{" - " + x.byName}</span> : null}<RbSupFix coll="partyLog" item={x} label={"Factory len-den " + rbDate(x.date)} /></td>
                  <td style={Object.assign({}, cell, { textAlign: "right" })}>{v(gq, gq)}</td>
                  <td style={Object.assign({}, cell, { textAlign: "right" })}>{v(gq, g2)}</td>
                  <td style={Object.assign({}, cell, { textAlign: "right" })}>{v(sq, sq)}</td>
                  <td style={Object.assign({}, cell, { textAlign: "right" })}>{v(sq, s2)}</td>
                </tr>
              );
            })}
            <tr><td colSpan={2} style={Object.assign({}, head, { textAlign: "right" })}>Hum ne liya (aaya)</td><td style={Object.assign({}, head, { textAlign: "right" })}>{tt.gnIn}</td><td style={Object.assign({}, head, { textAlign: "right" })}>{rbR2(tt.gIn)}</td><td style={Object.assign({}, head, { textAlign: "right" })}>{tt.snIn}</td><td style={Object.assign({}, head, { textAlign: "right" })}>{rbR2(tt.sIn)}</td></tr>
            <tr><td colSpan={2} style={Object.assign({}, head, { textAlign: "right" })}>Unhon ne liya (gaya)</td><td style={Object.assign({}, head, { textAlign: "right" })}>{tt.gnOut}</td><td style={Object.assign({}, head, { textAlign: "right" })}>{rbR2(tt.gOut)}</td><td style={Object.assign({}, head, { textAlign: "right" })}>{tt.snOut}</td><td style={Object.assign({}, head, { textAlign: "right" })}>{rbR2(tt.sOut)}</td></tr>
            <tr><td colSpan={2} style={Object.assign({}, head, { textAlign: "right", color: "#B0262B" })}>Baqi</td><td colSpan={2} style={Object.assign({}, head, { textAlign: "right", color: "#B0262B" })}>{rbPartyBalTxt(tt.g, "ft")}<br />{Math.abs(tt.gn)} nagg</td><td colSpan={2} style={Object.assign({}, head, { textAlign: "right", color: "#B0262B" })}>{rbPartyBalTxt(tt.s, "fot")}<br />{Math.abs(tt.sn)} nagg</td></tr>
          </tbody>
        </table>
        <div style={{ fontSize: 10.5, color: "#555", marginTop: 6 }}>+ = hum ne liya (stock mein jama), - = unhon ne liya (stock se kam). Hisaab fotwari se barabar hota hai, nagg sirf maloomat ke liye.</div>
      </div>
    </ModalShell>
  );
}

/* Super Admin: aik din ki saari stock entries (Garder ya Slab) ek dafa mein dusri date par */
function RbShiftDayModal(p) {
  var t = p.t;
  function dayBack(d, n) { var x = new Date(d + "T00:00:00"); x.setDate(x.getDate() - n); return isoOf(x); }
  var a = React.useState(rbToday()), from = a[0], setFrom = a[1];
  var b = React.useState(dayBack(rbToday(), 1)), to = b[0], setTo = b[1];
  var list = (p.stockLog || []).filter(function (e) { return e && e.category === p.cat && !e.isOpening && e.date === from; });
  var tot = list.reduce(function (n, e) { return n + (Number(e.qty) || 0); }, 0);
  var catName = p.cat === "garden" ? "Garder" : "Slab";
  var ok = list.length > 0 && to && to !== from;
  var inp = Object.assign({}, rbInput(), { fontSize: 14 });
  return (
    <ModalShell onClose={p.onClose} title={catName + " - poora din dusri date par"}>
      <div style={{ fontSize: 12, color: "#D8CDA9", marginBottom: 10 }}>Jis din ghalat chadha (jaise aaj), us din ki saari {catName} entries, un ki mazdoori aur cement samait, sahi date par chali jayengi.</div>
      <Field label={"Ghalat date (abhi yahan hain)"}><input type="date" value={from} onChange={function (e) { setFrom(e.target.value); }} style={inp} /></Field>
      <Field label={"Sahi date (yahan le jayein)"}><input type="date" value={to} onChange={function (e) { setTo(e.target.value); }} style={inp} /></Field>
      <div style={{ background: TC.paper, borderRadius: 8, padding: "8px 10px", marginBottom: 10, color: TC.ink }}>
        <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 4 }}>{rbDate(from)} ki {catName} entries: {list.length} (kul {tot} nagg)</div>
        {list.length ? list.map(function (e) { return <div key={e.id} className="rb-mono" style={{ fontSize: 11.5, display: "flex", justifyContent: "space-between", borderTop: "1px solid #E4DCC5", padding: "2px 0" }}><span>{variantLabel(t, e.category, e.variant)}{e.byName ? " · " + e.byName : ""}</span><span>{e.qty}</span></div>; })
          : <div style={{ fontSize: 11.5, color: "#8A8170" }}>Is date par koi {catName} entry nahi</div>}
      </div>
      <button disabled={!ok} onClick={function () { if (window.confirm(list.length + " " + catName + " entries (" + tot + " nagg) " + rbDate(from) + " se " + rbDate(to) + " par le jayein?")) p.onShift(from, to); }}
        style={{ width: "100%", padding: "12px", borderRadius: 10, border: "none", background: ok ? TC.garden : "#5A5546", color: TC.cream, fontSize: 14, fontWeight: 800, cursor: ok ? "pointer" : "default" }}>{rbDate(to)} par le jayein</button>
    </ModalShell>
  );
}
function StockTab(p) {
  var t = p.t, stockLog = p.stockLog, stockTotals = p.stockTotals, remainingFor = p.remainingFor;
  var variantsFor = p.variantsFor, onAddStock = p.onAddStock, onAddVariant = p.onAddVariant, onEditStock = p.onEditStock, onDeleteStock = p.onDeleteStock;
  var evS = React.useState(null), editingVariant = evS[0], setEditingVariant = evS[1];
  var canEdit = p.canEdit !== false; /* sirf admin: size add, edit, delete */
  var canAdd = p.canAdd === undefined ? canEdit : !!p.canAdd; /* stock add karna - admin ya ijazat wala user */
  var cementTotals = p.cementTotals || { added: 0, used: 0, remaining: 0 };
  var sm = React.useState(false), supplierOpen = sm[0], setSupplierOpen = sm[1];
  var pfS = React.useState(false), partyOpen = pfS[0], setPartyOpen = pfS[1];
  var a = React.useState("garden"), cat = a[0], setCat = a[1];
  var b = React.useState(null), addingFor = b[0], setAddingFor = b[1];
  var h = React.useState(null), historyFor = h[0], setHistoryFor = h[1];
  var shS = React.useState(false), shiftOpen = shS[0], setShiftOpen = shS[1];
  var c = React.useState(false), addingVariant = c[0], setAddingVariant = c[1];
  var bk = React.useState(function () { return !!rbUiGet("open:bulkstock", false); }), bulkOpen = bk[0], setBulkOpen = bk[1];
  var osk = React.useState(false), openStockOpen = osk[0], setOpenStockOpen = osk[1];
  var mok = React.useState(false), matOpenOpen = mok[0], setMatOpenOpen = mok[1];
  var mte = React.useState(null), matEdit = mte[0], setMatEdit = mte[1]; /* {id, name, unit} ya {id:"__new"} */
  var sld = React.useState(false), stockLedger = sld[0], setStockLedger = sld[1];
  var svw = React.useState(function () { return rbUiGet("stockView", "list") || "list"; }), stockView = svw[0], setStockView = svw[1];
  var isSuperAdm = canEdit && rbIsSuper() && !!p.onAddOpeningStock;
  React.useEffect(function () { rbUiSet("open:bulkstock", bulkOpen ? 1 : null); if (!bulkOpen) rbDraftClear("bulkstock"); }, [bulkOpen]);
  var anyStock = Object.keys(stockTotals.added.garden).length > 0 || Object.keys(stockTotals.added.slab).length > 0;

  function categoryTotal(category) {
    var added = 0, sold = 0, remaining = 0;
    variantsFor(category).forEach(function (v) {
      added += stockTotals.added[category][v] || 0;
      sold += stockTotals.sold[category][v] || 0;
      remaining += remainingFor(category, v);
    });
    return { added: added, sold: sold, remaining: remaining };
  }

  if (p.mode === "extras") {
    return (
      <div>
      {p.canSupplier ? (
      <RbStCard accent="#7A5A3A" icon="grid" title={t("materials")} sub="Cement, ret, crush waghera - aayi, kharch, baqi">
        {isSuperAdm && p.onSaveMaterialOpening ? <button onClick={function () { setMatOpenOpen(true); }} style={{ width: "100%", marginBottom: 8, padding: "8px", borderRadius: 7, border: "1.5px dashed " + TC.amber, background: "transparent", color: "#8A5A10", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Maal ka purana stock (opening) - Super Admin</button> : null}
        {matOpenOpen ? <RbMaterialOpeningModal t={t} materials={p.materials || []} value={p.materialOpening || {}} onClose={function () { setMatOpenOpen(false); }} onSave={function (m, d) { p.onSaveMaterialOpening(m, d); setMatOpenOpen(false); }} /> : null}
        {(p.materials || []).map(function (m) {
          var mt = p.materialTotals ? p.materialTotals(m.id) : { added: 0, used: 0, remaining: 0 };
          return (
            <div key={m.id} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: "10px 10px", marginBottom: 8, borderRadius: 12, background: "#FFFDF6", border: "1px solid #E6DDC0", borderLeft: "4px solid " + rbStColor(mt.remaining) }}>
              <div style={{ minWidth: 74 }}>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: TC.ink }}>{m.name}</div>
                <div style={{ fontSize: 9.5, color: TC.concrete, fontWeight: 700 }}>{m.unit}</div>
              </div>
              <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 5 }}>
                <RbStTile label={t("bagsAdded")} value={mt.added} bg="#F7F1DF" />
                <RbStTile label={t("bagsUsed")} value={mt.used} bg="#F7F1DF" color={TC.amber} />
                <RbStTile label={t("bagsLeft")} value={mt.remaining} color={rbStColor(mt.remaining)} bg="#EAF3E4" line="#CFE0C4" />
              </div>
              {p.onEditMaterial && !(matEdit && matEdit.id === m.id) ? (
                <div style={{ width: "100%", display: "flex", gap: 6, justifyContent: "flex-end" }}>
                  <button type="button" onClick={function () { setMatEdit({ id: m.id, name: m.name, unit: m.unit === "-" ? "" : m.unit }); }} style={{ padding: "4px 10px", borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: "pointer", border: "1px solid #2A4FC9", background: "#E8EEFF", color: "#2A4FC9" }}>Edit</button>
                  {p.onDeleteMaterial && (m.id !== "cement" || rbIsSuper()) ? <button type="button" onClick={function () { if (window.confirm(m.name + " ko raw material ki list se delete kar dein?" + (m.id === "cement" ? "\n(Cement ka hisab app mein bohat jagah chalta hai - soch kar delete karein)" : "") + ((mt.added || mt.used) ? "\n(Is ki purani kharid ka hisab supplier mein rahega)" : ""))) p.onDeleteMaterial(m.id); }} style={{ padding: "4px 10px", borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: "pointer", border: "1px solid #C0262D", background: "#FFECEC", color: "#C0262D" }}>Delete</button> : null}
                </div>
              ) : null}
              {matEdit && matEdit.id === m.id ? <RbMatEditRow value={matEdit} onChange={setMatEdit} onCancel={function () { setMatEdit(null); }} onSave={function () { p.onEditMaterial(m.id, matEdit.name, matEdit.unit); setMatEdit(null); }} /> : null}
              {p.onSetMaterialStock ? <div style={{ width: "100%" }}><RbLabBalEdit label={m.name + " maujood (" + m.unit + ")"} value={mt.remaining} money={false} onSave={function (v) { p.onSetMaterialStock(m.id, v); }} /></div> : null}
            </div>
          );
        })}
        {p.onEditMaterial && p.onAddMaterial ? (matEdit && matEdit.id === "__new" ? (
          <div style={{ marginTop: 8 }}><RbMatEditRow value={matEdit} onChange={setMatEdit} onCancel={function () { setMatEdit(null); }} onSave={function () { p.onAddMaterial(matEdit.name, matEdit.unit); setMatEdit(null); }} /></div>
        ) : (
          <button type="button" onClick={function () { setMatEdit({ id: "__new", name: "", unit: "" }); }} style={{ width: "100%", marginTop: 8, padding: "9px", borderRadius: 8, border: "1.5px dashed " + TC.garden, background: "transparent", color: TC.garden, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>+ Naya raw material add karein</button>
        )) : null}
      </RbStCard>
      ) : null}

      </div>
    );
  }
  var variants = cat === "cement" ? [] : variantsFor(cat);
  return (
    <div style={{ padding: "14px 14px 4px" }}>
      {/* Stock: sirf 3 list - Garder, Slab, Cement (dabane se us ki list) */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
        {["garden", "slab", "cement"].map(function (cc) {
          var isCem = cc === "cement";
          var cm = isCem ? (p.materialTotals ? p.materialTotals("cement") : cementTotals) : null;
          var tot = isCem ? { remaining: cm.remaining, added: cm.added, sold: cm.used } : categoryTotal(cc);
          var on = cat === cc, cl = isCem ? "#7A5A3A" : (cc === "garden" ? TC.garden : TC.slab), dk = isCem ? "#4E3A24" : (cc === "garden" ? TC.gardenDark : TC.slabDark);
          return (
            <button key={cc} onClick={function () { setCat(cc); }} style={{ textAlign: "start", padding: "12px 10px 10px", borderRadius: 16, cursor: "pointer", border: "2.5px solid " + (on ? "#F2C46B" : "transparent"), background: "linear-gradient(140deg, " + cl + " 0%, " + dk + " 100%)", color: TC.cream, boxShadow: on ? "0 6px 16px rgba(0,0,0,0.35)" : "0 3px 8px rgba(0,0,0,0.2)", position: "relative", overflow: "hidden", opacity: on ? 1 : 0.85 }}>
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 0.5, textTransform: "uppercase" }}>{isCem ? "Cement" : t(cc)}</div>
              <div className="rb-mono" style={{ fontSize: 24, fontWeight: 800, lineHeight: 1.1, margin: "6px 0 2px", color: tot.remaining < 0 ? "#FFB4A8" : TC.cream }}>{tot.remaining}</div>
              <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.85 }}>{isCem ? "bori maujood" : "nagg maujood"}</div>
            </button>
          );
        })}
      </div>

      <button onClick={function () { setPartyOpen(true); }} style={{ width: "100%", marginBottom: 14, padding: "13px 14px", borderRadius: 14, border: "none", background: "linear-gradient(135deg, #D49A35 0%, #A9701A 100%)", color: TC.ink, fontSize: 14, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 10, boxShadow: "0 5px 14px rgba(0,0,0,0.25)", textAlign: "start" }}>
        <span style={{ width: 34, height: 34, borderRadius: 10, background: "rgba(255,255,255,0.28)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Ico name="swap" size={18} /></span>
        <span style={{ flex: 1 }}>Dusri factory - slab / garder len-den<div style={{ fontSize: 10.5, fontWeight: 600, opacity: 0.8 }}>Dusri factory ko diya / un se liya maal</div></span>
        <Ico name="chev" size={16} />
      </button>
      {partyOpen ? <RbPartyModal t={t} parties={p.parties || []} partyLog={p.partyLog || []} variantsFor={variantsFor} remainingFor={remainingFor} onAddParty={p.onAddParty} onAddEntry={p.onAddPartyEntry} onClose={function () { setPartyOpen(false); }} /> : null}
      {canAdd ? (
        <button onClick={function () { setBulkOpen(true); }} style={{
          width: "100%", marginBottom: 10, padding: "14px", borderRadius: 14, border: "none", background: "linear-gradient(135deg, #6E9150 0%, " + TC.gardenDark + " 100%)",
          color: TC.cream, fontSize: 14, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: "0 5px 14px rgba(0,0,0,0.28)", letterSpacing: 0.2
        }}><span style={{ width: 26, height: 26, borderRadius: 8, background: "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}><Ico name="plus" size={16} /></span> List se stock add karein (sab size ek saath)</button>
      ) : null}
      {isSuperAdm ? (
        <button onClick={function () { if (cat === "cement") { if (p.onSaveMaterialOpening) setMatOpenOpen(true); } else setOpenStockOpen(true); }} style={{ width: "100%", marginBottom: 10, padding: "11px", borderRadius: 14, border: "1.5px dashed " + TC.amber, background: "rgba(184,121,30,0.08)", color: TC.amber, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>Opening stock (purana stock) darj karein - {cat === "cement" ? "Cement" : t(cat)} - Super Admin</button>
      ) : null}
      {p.onShiftStockDay && cat !== "cement" ? (
        <button onClick={function () { setShiftOpen(true); }} style={{ width: "100%", marginBottom: 10, padding: "11px", borderRadius: 14, border: "1.5px dashed #9DB0D6", background: "rgba(157,176,214,0.08)", color: "#C9D6F0", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>Ghalat date wali entries - poora din dusri date par ({cat === "garden" ? "Garder" : "Slab"})</button>
      ) : null}
      {shiftOpen ? <RbShiftDayModal t={t} cat={cat} stockLog={stockLog} onClose={function () { setShiftOpen(false); }} onShift={function (f, to) { var n = p.onShiftStockDay(cat, f, to); if (n) setShiftOpen(false); }} /> : null}
      {openStockOpen ? <RbOpeningStockModal t={t} variantsFor={variantsFor} startCat={cat === "cement" ? "garden" : cat} onClose={function () { setOpenStockOpen(false); }} onSave={function (rows, d) { p.onAddOpeningStock(rows, d); rbDraftClear("openingstock"); setOpenStockOpen(false); }} /> : null}
      {matOpenOpen && p.onSaveMaterialOpening ? <RbMaterialOpeningModal only={cat === "cement" ? "cement" : null} t={t} materials={p.materials || []} value={p.materialOpening || {}} onClose={function () { setMatOpenOpen(false); }} onSave={function (m, d) { p.onSaveMaterialOpening(m, d); setMatOpenOpen(false); }} /> : null}
      {/* sirf list - seedhi khuli (Aaya, Gaya, Maujood); har size ke saath History */}
      {cat === "cement" ? (
        p.cementLedgerRows ? <RbStockLedger key="cement" inline={true} t={t} cat="cement" catName="Cement" unit="bori" sizeHead="" subA="Aaya" subB="Laagat" oneRowMaujood={true} noGayaDetail={true} labelA="Aaya" labelB="Laagat" headA="Aaya (supplier se kharid, purana stock)" headB="Laagat (har din slab par kitni, garder par kitni cement lagi)" rowsFor={function () { return p.cementLedgerRows(); }} /> : null
      ) : (
        p.stockLedgerRows ? <RbStockLedger key={cat} inline={true} t={t} cat={cat} variants={rbBachaLast(cat, variantsFor(cat))} rowsFor={p.stockLedgerRows} onHistory={function (v) { setHistoryFor(v); }} /> : null
      )}
      {editingVariant !== null ? (
        <EditVariantModal t={t} category={cat} variant={editingVariant}
          onSave={p.onEditVariant} onDelete={p.onDeleteVariant}
          onClose={function () { setEditingVariant(null); }} />
      ) : null}
      {addingFor !== null ? (
        <AddStockModal t={t} category={cat} variant={addingFor} canSupplier={p.canSupplier} suppliers={p.suppliers} onAddSupplier={p.onAddSupplier}
          onClose={function () { setAddingFor(null); }}
          onSave={function (qty, date, purchase) { onAddStock(cat, addingFor, qty, date, purchase); setAddingFor(null); }} />
      ) : null}
      {historyFor !== null ? (
        <StockHistoryModal t={t} canEdit={canEdit && rbIsSuper()} canVerify={canEdit && !rbIsSuper()} category={cat} variant={historyFor}
          entries={stockLog.filter(function (e) { return e.category === cat && e.variant === historyFor; }).sort(function (x, y) { return (y.date || "").localeCompare(x.date || ""); })}
          onClose={function () { setHistoryFor(null); }}
          onVerifyStock={p.onVerifyStock}
          onEdit={function (id, qty, date) { onEditStock(id, qty, date); }}
          onDelete={function (id) { onDeleteStock(id); }} />
      ) : null}
      {bulkOpen ? (
        <BulkStockModal t={t} startCat={cat} variantsFor={variantsFor} labourPreview={p.labourPreview} canSupplier={p.canSupplier} suppliers={p.suppliers} onAddSupplier={p.onAddSupplier}
          onClose={function () { setBulkOpen(false); }}
          onSave={function (rows, date, sup) {
            rows.forEach(function (r) { onAddStock(r.category, r.variant, r.qty, date, sup ? { supplierId: sup.supplierId, amount: Math.round((Number(r.rate) || 0) * r.qty * 100) / 100, store: sup.store } : null, sup ? null : r.bags); });
            setBulkOpen(false);
          }} />
      ) : null}
      {addingVariant ? (
        <AddVariantModal t={t} category={cat} onClose={function () { setAddingVariant(false); }}
          onSave={function (v, label) { onAddVariant(cat, v, label); setAddingVariant(false); }} />
      ) : null}
      {supplierOpen ? (
        <SupplierModal t={t} suppliers={p.suppliers} supplierTotals={p.supplierTotals} materials={p.materials} isAdmin={p.isAdmin} onAddMaterial={p.onAddMaterial}
          onAddSupplier={p.onAddSupplier} onAddPurchase={p.onAddPurchase} onPaySupplier={p.onPaySupplier} onRenameSupplier={p.onRenameSupplier}
          onClose={function () { setSupplierOpen(false); }} />
      ) : null}
    </div>
  );
}
/* ---------------- wastage ---------------- */
function rbStripW(e) { var o = Object.assign({}, e); delete o._site; delete o._yard; return o; }
function WastageSummaryCard(p) {
  var t = p.t, wastageLog = p.wastageLog, siteWaste = p.siteWaste || [];
  var a = React.useState({ preset: "today" }), range = a[0], setRange = a[1];
  var r = resolveRange(range);
  var filtered = wastageLog.filter(function (e) { return inDateRange(e.date, r.from, r.to); });
  var totalGarden = filtered.filter(function (e) { return e.category === "garden"; }).reduce(function (s, e) { return s + Number(e.qty || 0); }, 0);
  var totalSlab = filtered.filter(function (e) { return e.category === "slab"; }).reduce(function (s, e) { return s + Number(e.qty || 0); }, 0);
  var siteF = siteWaste.filter(function (e) { return inDateRange(e.date, r.from, r.to); });
  var siteGarden = siteF.filter(function (e) { return e.category === "garden"; }).reduce(function (s, e) { return s + Number(e.qty || 0); }, 0);
  var siteSlab = siteF.filter(function (e) { return e.category === "slab"; }).reduce(function (s, e) { return s + Number(e.qty || 0); }, 0);
  var sorted = filtered.map(function (e) { return Object.assign({ _yard: true }, e); }).concat(siteF.map(function (e) { return Object.assign({ _site: true }, e); })).sort(function (x, y) { return String(y.date || "").localeCompare(String(x.date || "")); });
  var lbl = { fontSize: 11, fontWeight: 700, color: TC.ink, margin: "4px 0 4px" };
  return (
    <div style={{ background: TC.paper, borderRadius: 10, padding: 12, marginBottom: 14 }}>
      <div className="rb-display" style={{ fontSize: 12, color: TC.inkSoft, fontWeight: 600, marginBottom: 8 }}>{t("wastageSummary")}</div>
      <RangeFilter t={t} range={range} onChange={setRange} />
      {siteWaste.length ? <div style={lbl}>{t("yardWaste")}</div> : null}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4, marginBottom: 8 }}>
        <StatBlock label={t("garden")} value={totalGarden} color={TC.stamp} />
        <StatBlock label={t("slab")} value={totalSlab} color={TC.stamp} />
        <StatBlock label={t("total")} value={totalGarden + totalSlab} bold color={TC.stamp} />
      </div>
      {siteWaste.length ? <div style={lbl}>{t("siteWasteSum")}</div> : null}
{siteWaste.length ? (<div>      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4, marginBottom: 8 }}>
        <StatBlock label={t("garden")} value={siteGarden} color={TC.stamp} />
        <StatBlock label={t("slab")} value={siteSlab} color={TC.stamp} />
        <StatBlock label={t("total")} value={siteGarden + siteSlab} bold color={TC.stamp} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid " + TC.paperLine, paddingTop: 6, marginBottom: 8, fontSize: 12, fontWeight: 700, color: TC.ink }}>
        <span>{t("total")} ({t("garden")} {totalGarden + siteGarden} · {t("slab")} {totalSlab + siteSlab})</span>
        <span className="rb-mono" style={{ color: TC.stamp }}>{totalGarden + totalSlab + siteGarden + siteSlab}</span>
      </div></div>) : null}
      {sorted.length > 0 ? (
        <div style={{ maxHeight: 150, overflowY: "auto", borderTop: "1px dashed " + TC.paperLine, paddingTop: 8 }}>
          {sorted.map(function (e) {
            return (
              <div key={e.id} style={{ padding: "3px 0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: TC.inkSoft }}>
                  <span>{rbDate(e.date)} · {variantLabel(t, e.category, e.variant)} · {e._site ? ("Site: #" + (e.serial || "-") + " " + (e.customerName || "")) : "Yard"}</span>
                  <span className="rb-mono" style={{ fontWeight: 700, color: TC.stamp }}>-{e.qty}<RbSupFix coll={e._site ? "siteWaste" : "wastageLog"} item={rbStripW(e)} label={"Wastage " + rbDate(e.date) + " - " + variantLabel(t, e.category, e.variant)} /></span>
                </div>
                {e.reason ? <div style={{ fontSize: 10, color: TC.concrete, marginTop: 1 }}>{e.reason}</div> : null}
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ fontSize: 11, color: TC.concrete, textAlign: "center", padding: "6px 0" }}>{t("noEntriesRange")}</div>
      )}
    </div>
  );
}

function LogWastageModal(p) {
  var t = p.t;
  var a = React.useState(""), qty = a[0], setQty = a[1];
  var b = React.useState(rbToday()), date = b[0], setDate = b[1];
  var c = React.useState(""), reason = c[0], setReason = c[1];
  var avail = Math.max(0, Number(p.remaining) || 0);
  var over = Number(qty) > avail;
  var canSave = Number(qty) > 0 && !over;
  return (
    <ModalShell onClose={p.onClose} title={t("logWastage")}>
      <div style={{ marginBottom: 4, fontSize: 13, color: TC.cream, fontWeight: 600 }}>{variantLabel(t, p.category, p.variant)}</div>
      <div style={{ marginBottom: 12, fontSize: 11.5, color: "#9FBE8A" }}>{t("available")}: {avail}</div>
      {over ? <div style={{ background: TC.stamp, color: TC.cream, borderRadius: 7, padding: "7px 10px", fontSize: 11.5, fontWeight: 700, marginBottom: 10 }}>{t("stockShort")} &mdash; {t("onlyLeft")}: {avail}</div> : null}
      <Field label={t("qty")}>
        <input type="number" inputMode="numeric" autoFocus value={qty} onChange={function (e) { setQty(e.target.value); }}
          placeholder={t("enterQty")} style={Object.assign({}, rbInput(), { fontSize: 16 })} />
      </Field>
      <Field label={t("date")}>
        <input type="date" value={date} onChange={function (e) { setDate(e.target.value); }} style={rbInput()} />
      </Field>
      <Field label={t("reason")}>
        <input value={reason} onChange={function (e) { setReason(e.target.value); }} placeholder={t("reason")} style={rbInput()} />
      </Field>
      <button disabled={!canSave} onClick={function () { p.onSave(qty, date, reason); }} style={{
        width: "100%", marginTop: 6, padding: "12px", borderRadius: 8, border: "none",
        background: canSave ? TC.stamp : "#4A4638", color: TC.cream, fontSize: 13.5, fontWeight: 700,
        cursor: canSave ? "pointer" : "not-allowed"
      }}>{t("logWastage")}</button>
    </ModalShell>
  );
}

function ConvertStockModal(p) {
  var t = p.t;
  var a = React.useState(""), toVariant = a[0], setToVariant = a[1];
  var b = React.useState(""), qty = b[0], setQty = b[1];
  var c = React.useState(rbToday()), date = c[0], setDate = c[1];
  var options = p.variants.filter(function (v) { return v !== p.fromVariant; });
  var avail = Math.max(0, (p.remainingFor(p.category, p.fromVariant) || 0));
  var over = Number(qty) > avail;
  var canSave = Number(qty) > 0 && toVariant !== "" && !over;
  return (
    <ModalShell onClose={p.onClose} title={t("convertStock")}>
      <div style={{ marginBottom: 4, fontSize: 13, color: TC.cream, fontWeight: 600 }}>{variantLabel(t, p.category, p.fromVariant)}</div>
      <div style={{ marginBottom: 12, fontSize: 11.5, color: "#9FBE8A" }}>{t("available")}: {avail}</div>
      {over ? <div style={{ background: TC.stamp, color: TC.cream, borderRadius: 7, padding: "7px 10px", fontSize: 11.5, fontWeight: 700, marginBottom: 10 }}>{t("stockShort")} &mdash; {t("onlyLeft")}: {avail}</div> : null}
      <Field label={t("qty")}>
        <input type="number" inputMode="numeric" autoFocus value={qty} onChange={function (e) { setQty(e.target.value); }}
          placeholder={t("enterQty")} style={Object.assign({}, rbInput(), { fontSize: 16 })} />
      </Field>
      <Field label={t("convertTo")}>
        <select value={toVariant} onChange={function (e) { setToVariant(e.target.value); }} style={rbInput()}>
          <option value="">—</option>
          {options.map(function (v) {
            return <option key={v} value={v}>{p.category === "garden" ? v + " ft" : v} ({p.remainingFor(p.category, v)} {t("inStock")})</option>;
          })}
        </select>
      </Field>
      <Field label={t("date")}>
        <input type="date" value={date} onChange={function (e) { setDate(e.target.value); }} style={rbInput()} />
      </Field>
      <button disabled={!canSave} onClick={function () { p.onSave(Number(toVariant), qty, date); }} style={{
        width: "100%", marginTop: 6, padding: "12px", borderRadius: 8, border: "none",
        background: canSave ? TC.slab : "#4A4638", color: TC.cream, fontSize: 13.5, fontWeight: 700,
        cursor: canSave ? "pointer" : "not-allowed"
      }}>{t("convertStock")}</button>
    </ModalShell>
  );
}

function WastageTab(p) {
  var t = p.t, stockTotals = p.stockTotals, remainingFor = p.remainingFor, variantsFor = p.variantsFor;
  var wastageLog = p.wastageLog, onLogWastage = p.onLogWastage, onConvertStock = p.onConvertStock;
  var a = React.useState("garden"), cat = a[0], setCat = a[1];
  var b = React.useState(null), wastingFor = b[0], setWastingFor = b[1];
  var c = React.useState(null), convertingFor = c[0], setConvertingFor = c[1];
  var variants = variantsFor(cat);
  return (
    <div style={{ padding: "14px 14px 4px" }}>
      <WastageSummaryCard t={t} wastageLog={wastageLog} siteWaste={p.siteWaste} />
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {[["garden", t("garden"), TC.garden], ["slab", t("slab"), TC.slab]].map(function (o) {
          var id = o[0], label = o[1], color = o[2], on = cat === id;
          return (
            <button key={id} onClick={function () { setCat(id); }} style={{
              flex: 1, padding: "10px 8px", borderRadius: 8, border: "2px solid " + (on ? color : "#3A362C"),
              background: on ? color : "transparent", color: on ? TC.cream : "#A39C8A",
              fontSize: 13, fontWeight: 600, cursor: "pointer"
            }}>{label}</button>
          );
        })}
      </div>
      <div style={{ fontSize: 11, color: TC.concrete, marginBottom: 10 }}>{t("convertHint")}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {variants.map(function (v) {
          var remaining = remainingFor(cat, v);
          var wasted = stockTotals.wasted[cat][v] || 0;
          return (
            <div key={v} style={{ background: TC.paper, borderRadius: 8, padding: "10px 12px", display: "flex", alignItems: "center", gap: 8 }}>
              <div className="rb-mono" style={{ minWidth: 50, fontSize: 14, fontWeight: 700, color: TC.ink }}>{rbVariantNum(cat, v)}{cat === "garden" ? " ft" : ""}{variantCustomLabel(cat, v) ? " " + variantCustomLabel(cat, v) : ""}</div>
              <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
                <StatBlock label={t("remaining")} value={remaining} bold color={remaining > 0 ? TC.success : (remaining < 0 ? TC.stamp : TC.inkSoft)} />
                <StatBlock label={t("wasted")} value={wasted} color={wasted > 0 ? TC.stamp : TC.inkSoft} />
              </div>
              <button onClick={function () { setConvertingFor(v); }} title={t("convertStock")} style={{
                width: 32, height: 32, borderRadius: 8, border: "none", background: TC.slab,
                color: TC.cream, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0
              }}>
                <Ico name="swap" size={14} />
              </button>
              <button onClick={function () { setWastingFor(v); }} title={t("logWastage")} style={{
                width: 32, height: 32, borderRadius: 8, border: "none", background: TC.stamp,
                color: TC.cream, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0
              }}>
                <Ico name="trash" size={15} />
              </button>
            </div>
          );
        })}
      </div>
      {wastingFor !== null ? (
        <LogWastageModal t={t} category={cat} variant={wastingFor} remaining={remainingFor(cat, wastingFor)}
          onClose={function () { setWastingFor(null); }}
          onSave={function (qty, date, reason) { onLogWastage(cat, wastingFor, qty, date, reason); setWastingFor(null); }} />
      ) : null}
      {convertingFor !== null ? (
        <ConvertStockModal t={t} category={cat} fromVariant={convertingFor} variants={variants} remainingFor={remainingFor}
          onClose={function () { setConvertingFor(null); }}
          onSave={function (toVariant, qty, date) { onConvertStock(cat, convertingFor, toVariant, qty, date); setConvertingFor(null); }} />
      ) : null}
    </div>
  );
}
/* ---------------- dues ---------------- */
function PaymentsSummaryCard(p) {
  var t = p.t, sales = p.sales;
  var a = React.useState({ preset: "today" }), range = a[0], setRange = a[1];
  /* User: sirf apni wasooli aur sirf pichle 7 din */
  var isUser = p.role === "accountant";
  var r = isUser ? getRangeBounds("7d") : resolveRange(range);
  var meN = rbNm(rbSessionName());
  var all = [];
  sales.forEach(function (s) {
    (s.payments || []).forEach(function (pay) {
      /* advance receipt se laga paisa: naqad advance wale din aa chuka (neeche), yahan dobara nahi */
      if (pay.fromAdvance) return;
      var by = pay.by || s.createdBy, byN = pay.byName || (pay.by ? "" : s.createdByName);
      if (isUser) {
        if (by !== "accountant") return;
        if (meN && byN && rbNm(byN) !== meN) return;
      }
      all.push({ id: pay.id, amount: pay.amount, date: pay.date, customerName: s.customerName, serial: s.serial, who: rbWhoLabel(by, byN) });
    });
  });
  /* advance: jis din liya usi din, jis ne liya us ke naam ke saath */
  (p.advances || []).forEach(function (x) {
    if (isUser) {
      if ((x.by || "admin") !== "accountant") return;
      if (meN && x.byName && rbNm(x.byName) !== meN) return;
    }
    all.push({ id: "adv" + x.id, amount: x.amount, date: x.date, customerName: x.name, adv: "Advance #" + (x.no || "-"), who: rbWhoLabel(x.by, x.byName) });
  });
  var filtered = all.filter(function (x) { return inDateRange(x.date, r.from, r.to); });
  var total = filtered.reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);
  var sorted = filtered.slice().sort(function (x, y) { return String(y.date || "").localeCompare(String(x.date || "")); });
  return (
    <div style={{ background: TC.paper, borderRadius: 10, padding: 12, marginBottom: 14 }}>
      <div className="rb-display" style={{ fontSize: 12, color: TC.inkSoft, fontWeight: 600, marginBottom: 8 }}>{t("paymentsSummary")}</div>
      {isUser ? <div style={{ fontSize: 11, color: TC.inkSoft, marginBottom: 8 }}>Sirf aap ki wasooli - pichle 7 din ({rbDate(r.from)} se {rbDate(r.to)})</div> : <RangeFilter t={t} range={range} onChange={setRange} />}
      <div style={{ textAlign: "center", marginBottom: 8 }}>
        <div style={{ fontSize: 10, color: TC.inkSoft }}>{t("totalReceived")}</div>
        <div className="rb-mono" style={{ fontSize: 20, fontWeight: 700, color: TC.success }}>Rs {rbMoney(total)}</div>
      </div>
      {sorted.length > 0 ? (
        <div style={{ maxHeight: 150, overflowY: "auto", borderTop: "1px dashed " + TC.paperLine, paddingTop: 8 }}>
          {sorted.map(function (x, i) {
            return (
              <div key={x.id || i} style={{ display: "flex", justifyContent: "space-between", fontSize: 11, padding: "3px 0", color: TC.inkSoft }}>
                <span>{rbDate(x.date)} · {x.customerName}{x.adv ? <b style={{ color: "#1E6B33" }}>{" · " + x.adv}</b> : null}{x.who && x.who !== "-" ? " · " + x.who : ""}</span>
                <span className="rb-mono" style={{ fontWeight: 700, color: TC.success }}>Rs {rbMoney(x.amount)}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ fontSize: 11, color: TC.concrete, textAlign: "center", padding: "6px 0" }}>{t("noEntriesRange")}</div>
      )}
    </div>
  );
}

function CollectPaymentModal(p) {
  var t = p.t, sale = p.sale;
  var a = React.useState(String(Math.round(Number(sale.dues) || 0))), amount = a[0], setAmount = a[1];
  var b = React.useState(rbToday()), date = b[0], setDate = b[1];
  var dsc = React.useState(""), discountInput = dsc[0], setDiscountInput = dsc[1];
  var nt = React.useState(""), note = nt[0], setNote = nt[1];
  var discAmt = Math.max(0, Number(discountInput) || 0);
  var canSave = (Number(amount) > 0 || discAmt > 0) && (Number(amount) || 0) + discAmt <= Math.round(Number(sale.dues) || 0) + 0.999 && !!note.trim();
  return (
    <ModalShell onClose={p.onClose} title={t("collectPayment")}>
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: TC.cream }}>{sale.customerName}</div>
        <div style={{ fontSize: 11.5, color: "#A39C8A", marginTop: 2 }}>{sale.isOpening ? t("openingTag") : "#" + sale.serial}</div>
      </div>
      <Field label={t("date")}>
        <input type="date" value={date} onChange={function (e) { setDate(e.target.value); }} style={rbInput()} />
      </Field>
      {(function () {
        var tot = Number(sale.dues) || 0, w = Number(amount) || 0;
        var b1 = tot - w, b2 = tot - w - discAmt;
        function Line(q) { return (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: TC.appBg2, borderRadius: 8, padding: "10px 12px", marginBottom: 10, border: "1.5px solid " + (q.bad ? TC.stamp : "#3A362C") }}>
            <span style={{ fontSize: 12.5, color: "#D8CDA9", fontWeight: 700 }}>{q.label}</span>
            <span className="rb-mono" style={{ fontSize: q.big ? 17 : 14.5, fontWeight: 700, color: q.color || TC.cream }}>Rs {rbMoney(q.value)}</span>
          </div>
        ); }
        return (
          <div>
            <Line label={t("rcTotalBaqaya")} value={tot} big />
            <Field label={t("rcWasooli")}>
              <input type="number" inputMode="decimal" autoFocus value={amount} onChange={function (e) { setAmount(e.target.value); }}
                style={Object.assign({}, rbInput(), { fontSize: 16 })} />
            </Field>
            <Line label={t("rcBaqaya")} value={b1} bad={b1 < 0} color={b1 < 0 ? TC.stamp : "#E6C875"} />
            <Field label={t("rcDiscount")}>
              <input type="number" inputMode="decimal" value={discountInput} onChange={function (e) { setDiscountInput(e.target.value); }} placeholder="0" style={rbInput()} />
            </Field>
            <Line label={t("rcBaqaya")} value={b2} big bad={b2 < 0} color={b2 < 0 ? TC.stamp : (b2 > 0 ? "#E6C875" : "#9FBE8A")} />
            {b2 < 0 ? <div style={{ fontSize: 11.5, color: TC.stamp, fontWeight: 700, marginBottom: 10 }}>Wasooli + discount baqaya se ziada hai</div> : null}
          </div>
        );
      })()}
      <Field label="Description (lazmi)">
        <input value={note} onChange={function (e) { setNote(e.target.value); }} placeholder="Jaise: cash, bank, JazzCash, kis ke haath" style={Object.assign({}, rbInput(), { border: "2px solid " + (note.trim() ? "#3A362C" : TC.stamp) })} />
      </Field>
      <button disabled={!canSave} onClick={function () { p.onCollect(amount, date, discountInput, note.trim()); }} style={{
        width: "100%", marginTop: 6, padding: "12px", borderRadius: 8, border: "none",
        background: canSave ? TC.success : "#4A4638", color: TC.cream, fontSize: 13.5, fontWeight: 700,
        cursor: canSave ? "pointer" : "not-allowed"
      }}>{t("recordPayment")}</button>
    </ModalShell>
  );
}

function CustomerOpeningModal(p) {
  var t = p.t;
  /* list-wise: bohat se customers ka purana baqi ek dafa mein (adhoori list isi phone par yaad rehti hai) */
  function blank() { return { id: rbUid(), nm: "", mob: "", amt: "", dirn: "due" }; }
  var a = rbUseDraft("opening", "rows", function () { return [blank(), blank(), blank(), blank(), blank()]; }), rows = a[0], setRows = a[1];
  var d = React.useState(rbToday()), dt = d[0], setDt = d[1];
  var names = {};
  (p.sales || []).forEach(function (x) { var n = String(x.customerName || "").trim(); if (n) names[n.toLowerCase()] = n; });
  var nameList = Object.keys(names).map(function (k) { return names[k]; }).sort();
  var openings = (p.sales || []).filter(function (x) { return x.isOpening; })
    .slice().sort(function (m, n) { return String(n.date || "").localeCompare(String(m.date || "")); });
  var hasOpening = {}; openings.forEach(function (x) { hasOpening[String(x.customerName || "").trim().toLowerCase()] = 1; });
  function upd(id, patch) { setRows(rows.map(function (r) { return r.id === id ? Object.assign({}, r, patch) : r; })); }
  var ready = rows.filter(function (r) { return String(r.nm).trim() && Number(r.amt) > 0; });
  var half = rows.filter(function (r) { return (String(r.nm).trim() && !(Number(r.amt) > 0)) || (!String(r.nm).trim() && Number(r.amt) > 0); });
  var totDue = ready.reduce(function (n, r) { return n + (r.dirn === "adv" ? 0 : Number(r.amt)); }, 0);
  var totAdv = ready.reduce(function (n, r) { return n + (r.dirn === "adv" ? Number(r.amt) : 0); }, 0);
  var canSave = ready.length > 0 && half.length === 0;
  function saveAll() {
    if (!canSave) return;
    ready.forEach(function (r) { p.onAdd(String(r.nm).trim(), r.amt, r.dirn, dt, r.mob); });
    rbDraftClear("opening"); setRows([blank(), blank(), blank(), blank(), blank()]);
  }
  var inS = { width: "100%", boxSizing: "border-box", padding: "8px 9px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 14, marginBottom: 0 };
  return (
    <ModalShell onClose={p.onClose} title={t("openingBalance")}>
      <div style={{ fontSize: 10.5, color: "#A39C8A", marginBottom: 10 }}>{t("openingHintCust")} Neeche list mein jitne customer chahein likh dein, phir ek dafa save karein.</div>
      <datalist id="rb-cust-names">{nameList.map(function (n) { return <option key={n} value={n} />; })}</datalist>
      {rows.map(function (r, idx) {
        var dup = String(r.nm).trim() && hasOpening[String(r.nm).trim().toLowerCase()];
        var bad = half.indexOf(r) >= 0;
        return (
          <div key={r.id} style={{ background: TC.appBg2, borderRadius: 8, padding: 8, marginBottom: 8, border: "1.5px solid " + (bad ? TC.stamp : "transparent") }}>
            <div style={{ display: "flex", gap: 6, marginBottom: 6, alignItems: "center" }}>
              <div style={{ width: 18, fontSize: 11, color: "#A39C8A", textAlign: "center" }}>{idx + 1}</div>
              <input list="rb-cust-names" value={r.nm} onChange={function (e) { upd(r.id, { nm: e.target.value }); }} placeholder={t("openingCustomer")} style={Object.assign({}, inS, { flex: 2 })} />
              <input type="tel" inputMode="numeric" value={r.mob} onChange={function (e) { upd(r.id, { mob: e.target.value }); }} placeholder="Mobile" style={Object.assign({}, inS, { flex: 1.3 })} />
              <button onClick={function () { setRows(rows.length > 1 ? rows.filter(function (x) { return x.id !== r.id; }) : [blank()]); }} style={{ background: "none", border: "none", cursor: "pointer", color: TC.stamp, padding: 0 }}><Ico name="x" size={15} /></button>
            </div>
            <div style={{ display: "flex", gap: 6, alignItems: "center", paddingLeft: 24 }}>
              <input type="number" inputMode="decimal" value={r.amt} onChange={function (e) { upd(r.id, { amt: e.target.value }); }} placeholder={t("openingAmount")} style={Object.assign({}, inS, { flex: 1 })} />
              {[["due", "Baqi"], ["adv", "Advance"]].map(function (o) { var on = r.dirn === o[0]; return (
                <button key={o[0]} onClick={function () { upd(r.id, { dirn: o[0] }); }} style={{ padding: "8px 8px", borderRadius: 7, border: "1.5px solid " + (on ? TC.amber : "#3A362C"), background: on ? TC.amber : "transparent", color: on ? TC.ink : "#A39C8A", fontSize: 11, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>{o[1]}</button>); })}
            </div>
            {dup ? <div style={{ fontSize: 10.5, color: "#E6C875", marginTop: 4, paddingLeft: 24 }}>Is customer ka purana baqi pehle se darj hai - dobara to nahi?</div> : null}
            {bad ? <div style={{ fontSize: 10.5, color: "#F0A08A", marginTop: 4, paddingLeft: 24 }}>Naam aur raqam dono likhein</div> : null}
          </div>
        );
      })}
      <button onClick={function () { setRows(rows.concat([blank(), blank(), blank()])); }} style={{ width: "100%", padding: "9px", borderRadius: 8, border: "1.5px dashed #6B6656", background: "transparent", color: "#A39C8A", fontSize: 12.5, fontWeight: 600, cursor: "pointer", marginBottom: 10 }}>+ Aur customer (3 line)</button>
      <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 4 }}>Date (sab ke liye)</div>
      <input type="date" value={dt} onChange={function (e) { setDt(e.target.value); }} style={Object.assign({}, inS, { marginBottom: 10 })} />
      {ready.length ? (
        <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 10, fontSize: 12.5, color: "#D8CDA9" }}>
          <div>Customer: <b>{ready.length}</b></div>
          <div>Kul baqi (customers ne dena hai): <b style={{ color: "#F0A08A" }}>Rs {rbMoney(totDue)}</b></div>
          {totAdv ? <div>Kul advance (customers ka jama): <b style={{ color: "#9FBE8A" }}>Rs {rbMoney(totAdv)}</b></div> : null}
        </div>
      ) : null}
      <button disabled={!canSave} onClick={saveAll}
        style={{ width: "100%", padding: "12px", borderRadius: 8, border: "none", background: canSave ? TC.garden : "#4A4638", color: TC.cream, fontWeight: 700, fontSize: 13.5, cursor: canSave ? "pointer" : "not-allowed", marginBottom: 14 }}>{ready.length ? "Sab save karein (" + ready.length + " customer)" : t("save")}</button>
      {openings.length === 0 ? (
        <div style={{ fontSize: 12, color: "#A39C8A", textAlign: "center", padding: "12px 0" }}>{t("openingNone")}</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
          {openings.map(function (x) {
            var adv = x.openingDir === "adv";
            var val = adv ? (Number(x.advance) || 0) : (Number(x.dues) || 0);
            return (
              <div key={x.id} style={{ background: TC.paper, borderRadius: 7, padding: "9px 11px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: TC.ink }}>{x.customerName}</div>
                  <div className="rb-mono" style={{ fontSize: 10, color: TC.inkSoft, marginTop: 1 }}>{rbDate(x.date)} · {adv ? t("openingCustAdv") : t("openingCustDue")}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="rb-mono" style={{ fontSize: 12.5, fontWeight: 700, color: adv ? TC.success : TC.stamp, whiteSpace: "nowrap" }}>Rs {rbMoney(Math.abs(val))}</span>
                  {p.canDelete ? (
                    <button onClick={function () { p.onDelete(x.id); }} style={{ background: "none", border: "none", cursor: "pointer", color: TC.stamp, padding: 0 }}><Ico name="trash" size={14} /></button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
}
/* ---------------- customer list (dono store) ---------------- */
function rbStoreSales(st) {
  try { var r = localStorage.getItem(st === "himmat" ? "rb2:sales" : "rb2:" + st + ":sales"); var a = r ? JSON.parse(r) : []; return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function rbCustKey(n) { return String(n || "").trim().toLowerCase().replace(/\s+/g, " "); }
function rbAllCustomers(curSales) {
  var map = {};
  RB_STORES.forEach(function (st) {
    var list = (st[0] === RB_STORE && curSales) ? curSales : rbStoreSales(st[0]);
    list.forEach(function (s) {
      var k = rbCustKey(s.customerName); if (!k) return;
      var c = map[k] || (map[k] = { key: k, name: String(s.customerName).trim(), mobile: "", stores: {}, total: 0, dues: 0, bills: [] });
      if (!c.mobile && s.mobile) c.mobile = s.mobile;
      var sd = c.stores[st[0]] || (c.stores[st[0]] = { count: 0, total: 0, dues: 0 });
      var tot = Number(s.totalBill) || 0, du = Number(s.dues) || 0;
      if (!s.isOpening) sd.count++;
      sd.total += tot; sd.dues += du; c.total += tot; c.dues += du;
      c.bills.push({ store: st[1], serial: s.serial, date: s.date, total: tot, dues: du, opening: !!s.isOpening });
    });
    /* advance dene wale bhi customer list / talash mein aayen (chahe abhi bill na bana ho) */
    rbLsList(st[0], "advances").forEach(function (x) {
      var k = rbCustKey(x.name); if (!k) return;
      var c = map[k] || (map[k] = { key: k, name: String(x.name).trim(), mobile: "", stores: {}, total: 0, dues: 0, bills: [] });
      if (!c.mobile && x.mobile) c.mobile = x.mobile;
      c.advLeft = (c.advLeft || 0) + Math.max(0, rbAdvLeftOf(x));
      c.advCount = (c.advCount || 0) + 1;
    });
  });
  return Object.keys(map).map(function (k) { var c = map[k]; c.bills.sort(function (x, y) { return String(y.date || "").localeCompare(String(x.date || "")); }); return c; })
    .sort(function (x, y) { return y.bills.length - x.bills.length || x.name.localeCompare(y.name); });
}
var RB_CUST_CACHE = null;
function rbCustomerMobile(name) {
  if (!RB_CUST_CACHE) RB_CUST_CACHE = rbAllCustomers(null);
  var k = rbCustKey(name);
  for (var i = 0; i < RB_CUST_CACHE.length; i++) { if (RB_CUST_CACHE[i].key === k) return RB_CUST_CACHE[i].mobile || ""; }
  return "";
}
function RbCustomerDatalist() {
  var names = React.useMemo(function () { RB_CUST_CACHE = rbAllCustomers(null); return RB_CUST_CACHE.map(function (c) { return c.name; }); }, []);
  return <datalist id="rb-cust-list">{names.map(function (n, i) { return <option key={i} value={n} />; })}</datalist>;
}
function RbCustomerSuggest(p) {
  var all = React.useMemo(function () { RB_CUST_CACHE = rbAllCustomers(null); return RB_CUST_CACHE; }, []);
  var sh = React.useState(false), showB = sh[0], setShowB = sh[1];
  var qk = rbCustKey(p.value);
  if (qk.length < 2) return null;
  var exact = null, list = [];
  all.forEach(function (c) { if (c.key === qk) exact = c; else if (c.key.indexOf(qk) >= 0) list.push(c); });
  if (exact) {
    return (
      <div style={{ marginTop: 6, padding: "8px 10px", borderRadius: 7, background: "#E6F2E1", border: "1.5px solid " + TC.success, fontSize: 11.5, color: TC.ink }}>
        <b>Purana customer hai</b> - {exact.bills.length} bill{exact.mobile ? " · " + exact.mobile : ""} · baqi Rs {rbMoney(exact.dues)}
        {exact.advLeft > 0 ? <div style={{ marginTop: 4, fontWeight: 700, color: "#1E6B33" }}>Advance jama: Rs {rbMoney(exact.advLeft)} (bill banne par khud lag jaye ga)</div> : null}
        <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
          {RB_STORES.map(function (st) { var d = exact.stores[st[0]] || { count: 0, total: 0, dues: 0 }; return <span key={st[0]} style={{ fontSize: 10.5, padding: "3px 8px", borderRadius: 10, background: "#fff", border: "1px solid #B9D7AE" }}>{st[1]}: {d.count} bill · Rs {rbMoney(d.total)} · baqi {rbMoney(d.dues)}</span>; })}
        </div>
        <button type="button" onClick={function () { setShowB(!showB); }} style={{ marginTop: 6, padding: "5px 10px", borderRadius: 6, border: "1px solid " + TC.success, background: "transparent", color: TC.success, fontSize: 11, fontWeight: 700, cursor: "pointer" }}>{showB ? "Bill band karein" : "Purane bill dekhein"}</button>
        {showB ? (
          <div style={{ marginTop: 6, borderTop: "1px dashed #B9D7AE", paddingTop: 4 }}>
            {exact.bills.map(function (b, i) {
              return (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 11, padding: "3px 0" }}>
                  <span>{b.store} · {b.opening ? "Opening" : "#" + b.serial} · {rbDate(b.date)}</span>
                  <span className="rb-mono" style={{ whiteSpace: "nowrap" }}>Rs {rbMoney(b.total)}{b.dues > 0 ? " (baqi " + rbMoney(b.dues) + ")" : ""}</span>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    );
  }
  if (!list.length) return null;
  return (
    <div style={{ marginTop: 6, borderRadius: 7, border: "1.5px solid " + TC.amber, background: "#FFF8E6", overflow: "hidden" }}>
      <div style={{ padding: "6px 10px", fontSize: 11, fontWeight: 700, color: TC.ink, background: "#F6E3B0" }}>Ye naam pehle se hain - in mein se chunein:</div>
      {list.slice(0, 6).map(function (c) {
        return (
          <div key={c.key} onClick={function () { p.onPick(c); }} style={{ padding: "8px 10px", borderTop: "1px solid #EAD9A8", cursor: "pointer", display: "flex", justifyContent: "space-between", gap: 8 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: TC.ink }}>{c.name}</div>
              <div style={{ fontSize: 10, color: TC.inkSoft }}>{(c.mobile ? c.mobile + " · " : "") + c.bills.length + " bill"}{c.advLeft > 0 ? <b style={{ color: "#1E6B33" }}>{" · Advance Rs " + rbMoney(c.advLeft)}</b> : null}</div>
            </div>
            <div className="rb-mono" style={{ fontSize: 11.5, fontWeight: 700, color: c.dues > 0 ? TC.stamp : TC.success, whiteSpace: "nowrap" }}>Rs {rbMoney(c.dues)}</div>
          </div>
        );
      })}
    </div>
  );
}
function CustomerListView(p) {
  var q = React.useState(""), query = q[0], setQuery = q[1];
  var o = React.useState(""), open = o[0], setOpen = o[1];
  var lgN = React.useState(""), ledgerName = lgN[0], setLedgerName = lgN[1];
  var list = React.useMemo(function () { return rbAllCustomers(p.sales); }, [p.sales]);
  var qk = rbCustKey(query);
  var shown = list.filter(function (c) { return !qk || c.key.indexOf(qk) >= 0 || String(c.mobile || "").indexOf(query.trim()) >= 0; });
  return (
    <div>
      {ledgerName ? <RbCustomerLedger t={p.t} name={ledgerName} onClose={function () { setLedgerName(""); }} /> : null}
      <input value={query} onChange={function (e) { setQuery(e.target.value); }} placeholder={p.t("searchCustomer")}
        style={Object.assign({}, rbInput(), { background: TC.appBg2, color: TC.cream, border: "1.5px solid #3A362C", marginBottom: 8 })} />
      <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8 }}>Kul customer: {shown.length}</div>
      {shown.length === 0 ? (
        <EmptyState icon={<Ico name="wallet" size={28} color={TC.concrete} />} text={p.t("searchNoResults")} />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {shown.slice(0, 300).map(function (c) {
            var isOpen = open === c.key;
            return (
              <div key={c.key} style={{ background: TC.paper, borderRadius: 8, padding: "12px 14px" }}>
                <div onClick={function () { setOpen(isOpen ? "" : c.key); }} style={{ display: "flex", justifyContent: "space-between", cursor: "pointer", gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: TC.ink }}>{c.name}</div>
                    <div style={{ fontSize: 10.5, color: TC.inkSoft, marginTop: 2 }}>{(c.mobile ? c.mobile + " · " : "") + c.bills.length + " bill · kul Rs " + rbMoney(c.total)}</div>
                  </div>
                  <div style={{ textAlign: "end" }}>
                    <div className="rb-mono" style={{ fontSize: 13, fontWeight: 700, color: c.dues > 0 ? TC.stamp : TC.success }}>Rs {rbMoney(c.dues)}</div>
                    <div style={{ fontSize: 10, color: TC.concrete, marginTop: 2 }}>{c.dues > 0 ? p.t("due") : p.t("paid")}</div>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 8 }}>
                  {RB_STORES.map(function (st) {
                    var d = c.stores[st[0]] || { count: 0, total: 0, dues: 0 };
                    return (
                      <div key={st[0]} style={{ border: "1px solid " + TC.paperLine, borderRadius: 6, padding: "6px 8px" }}>
                        <div style={{ fontSize: 10.5, fontWeight: 700, color: TC.inkSoft }}>{st[1]} se</div>
                        <div className="rb-mono" style={{ fontSize: 12.5, fontWeight: 700, color: TC.ink }}>Rs {rbMoney(d.total)}</div>
                        <div style={{ fontSize: 9.5, color: TC.concrete }}>{d.count} bill · baqi Rs {rbMoney(d.dues)}</div>
                      </div>
                    );
                  })}
                </div>
                <button onClick={function () { setLedgerName(c.name); }} style={{ width: "100%", marginTop: 8, padding: "8px", borderRadius: 7, border: "1.5px solid " + TC.amber, background: "transparent", color: TC.amber, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>&#128210; Ledger</button>
                {isOpen ? (
                  <div style={{ marginTop: 8, borderTop: "1px dashed " + TC.paperLine, paddingTop: 6 }}>
                    {c.bills.map(function (b, i) {
                      return (
                        <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 11, color: TC.ink, padding: "3px 0" }}>
                          <span>{b.store} · {b.opening ? p.t("openingTag") : "#" + b.serial} · {rbDate(b.date)}</span>
                          <span className="rb-mono" style={{ whiteSpace: "nowrap" }}>Rs {rbMoney(b.total)}{b.dues > 0 ? " (baqi " + rbMoney(b.dues) + ")" : ""}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
function DuesTab(p) {
  var t = p.t, sales = p.sales, onOpen = p.onOpen, onCollect = p.onCollect, onReceipt = p.onReceipt;
  var a = React.useState("dues"), filter = a[0], setFilter = a[1];
  var b = React.useState(""), query = b[0], setQuery = b[1];
  var c = React.useState(null), collectingFor = c[0], setCollectingFor = c[1];
  var ob = React.useState(false), obOpen = ob[0], setObOpen = ob[1];
  var cv = React.useState("bills"), dView = cv[0], setDView = cv[1];
  var filtered = sales.filter(function (s) {
    if (filter === "dues" && (s.dues || 0) <= 0) return false;
    if (query && String(s.customerName).toLowerCase().indexOf(query.toLowerCase()) < 0) return false;
    return true;
  });
  function handleCollect(amount, date, discount, note) {
    var updated = onCollect(collectingFor.id, amount, date, discount, note);
    setCollectingFor(null);
    if (updated) onReceipt({ sale: updated, amount: Number(amount) || 0, date: date, discount: Number(discount) || 0 });
  }
  return (
    <div style={{ padding: "14px 14px 4px" }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        {[["bills", "Bill wise"], ["customers", "Customer List"], ["advance", "Advance"]].map(function (o) {
          var on = dView === o[0];
          return <button key={o[0]} onClick={function () { setDView(o[0]); }} style={{ flex: 1, padding: "10px 8px", borderRadius: 8, border: "2px solid " + (on ? TC.amber : "#3A362C"), background: on ? TC.amber : "transparent", color: on ? TC.ink : "#A39C8A", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>{o[1]}</button>;
        })}
      </div>
      {(function () {
        var tot = 0, n = 0, names = {};
        sales.forEach(function (x) { var d = Number(x.dues) || 0; if (d > 0) { tot += d; n++; names[rbCustKey(x.customerName)] = 1; } });
        return (
          <div style={{ background: TC.stamp, borderRadius: 10, padding: "12px 14px", marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <div>
              <div style={{ fontSize: 12, color: "#F3D9CF", fontWeight: 700 }}>Kul baqi (dues)</div>
              <div style={{ fontSize: 10.5, color: "#F3D9CF", marginTop: 2 }}>{Object.keys(names).length} customer · {n} bill</div>
            </div>
            <div className="rb-mono" style={{ fontSize: 22, fontWeight: 800, color: TC.cream }}>Rs {rbMoney(tot)}</div>
          </div>
        );
      })()}
      {dView === "advance" ? <RbAdvanceView t={t} advances={p.advances || []} sales={sales} onAdd={p.onAddAdvance} onReturn={p.onReturnAdvance} onApply={p.onApplyAdvance} /> : dView === "customers" ? <CustomerListView t={t} sales={sales} /> : (<React.Fragment>
      <PaymentsSummaryCard t={t} sales={sales} advances={p.advances || []} role={p.role} />
      {p.onAddOpening ? (
        <button onClick={function () { setObOpen(true); }} style={{
          width: "100%", marginBottom: 10, padding: "10px", borderRadius: 8,
          border: "1.5px dashed " + TC.concrete, background: "transparent", color: "#A39C8A",
          fontSize: 12.5, fontWeight: 600, cursor: "pointer"
        }}>+ {t("openingAdd")}</button>
      ) : null}
      {/* Bill Ledger jaisi list - Baqi wale khane par dabane se Wasooli payment */}
      <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 6 }}>Baqi (laal khane) par dabayein - wasooli payment khul jaye gi. Hari wasooli raqam par dabayein - jis ne wasool ki us ki Day Book khul jaye gi</div>
      <RbBillWasooliLedger t={t} sales={sales} all={p.personAll} baqayaOnly={true} onBaqi={function (s) { setCollectingFor(s); }} onMobile={p.onSetMobile}
        onDelOpening={p.role === "admin" ? p.onDeleteOpening : null} onDelBill={p.onDeleteBill || null} onDelPay={p.onDeletePay || null} onGoDayBook={p.onGoDayBook || null} />
      </React.Fragment>)}
      {collectingFor ? (
        <CollectPaymentModal t={t} sale={collectingFor} onClose={function () { setCollectingFor(null); }} onCollect={handleCollect} />
      ) : null}
      {obOpen ? (
        <CustomerOpeningModal t={t} sales={sales} canDelete={p.role === "admin"}
          onAdd={function (nm, amt, dirn, dt, mob) { p.onAddOpening(nm, amt, dirn, dt, mob); }}
          onDelete={p.onDeleteOpening}
          onClose={function () { setObOpen(false); }} />
      ) : null}
    </div>
  );
}
/* ---------------- gate pass folder ---------------- */
function GatePassSummaryCard(p) {
  var t = p.t, gatePasses = p.gatePasses;
  var a = React.useState({ preset: "7d" }), range = a[0], setRange = a[1];
  var r = resolveRange(range);
  var filtered = gatePasses.filter(function (g) { return inDateRange(g.date, r.from, r.to); });
  var byVariant = { garden: {}, slab: {} };
  filtered.forEach(function (g) {
    (g.items || []).forEach(function (it) {
      if (it.category === "garden" || it.category === "slab") {
        byVariant[it.category][it.variant] = (byVariant[it.category][it.variant] || 0) + Number(it.qty || 0);
      }
    });
  });
  function sumOf(obj) { return Object.keys(obj).reduce(function (s, k) { return s + obj[k]; }, 0); }
  var gardenEntries = Object.keys(byVariant.garden).sort(function (x, y) { return Number(x) - Number(y); });
  var slabEntries = Object.keys(byVariant.slab).sort(function (x, y) { return Number(x) - Number(y); });
  return (
    <div style={{ background: TC.paper, borderRadius: 10, padding: 12, marginBottom: 14 }}>
      <div className="rb-display" style={{ fontSize: 12, color: TC.inkSoft, fontWeight: 600, marginBottom: 8 }}>{t("gatePassSummary")}</div>
      <RangeFilter t={t} range={range} onChange={setRange} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, marginBottom: 8 }}>
        <StatBlock label={t("garden")} value={sumOf(byVariant.garden)} bold color={TC.gardenDark} />
        <StatBlock label={t("slab")} value={sumOf(byVariant.slab)} bold color={TC.slabDark} />
      </div>
      {(gardenEntries.length > 0 || slabEntries.length > 0) ? (
        <div style={{ maxHeight: 150, overflowY: "auto", borderTop: "1px dashed " + TC.paperLine, paddingTop: 8, display: "flex", flexDirection: "column", gap: 3 }}>
          {gardenEntries.map(function (v) {
            return (
              <div key={"g" + v} style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: TC.inkSoft }}>
                <span>{t("garden")} {v} ft</span>
                <span className="rb-mono" style={{ fontWeight: 700, color: TC.ink }}>{byVariant.garden[v]}</span>
              </div>
            );
          })}
          {slabEntries.map(function (v) {
            return (
              <div key={"s" + v} style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: TC.inkSoft }}>
                <span>{t("slab")} {v}</span>
                <span className="rb-mono" style={{ fontWeight: 700, color: TC.ink }}>{byVariant.slab[v]}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ fontSize: 11, color: TC.concrete, textAlign: "center", padding: "6px 0" }}>{t("noEntriesRange")}</div>
      )}
    </div>
  );
}

function GatePassTab(p) {
  var t = p.t, gatePasses = p.gatePasses, onOpen = p.onOpen;
  var a = React.useState(""), query = a[0], setQuery = a[1];
  var filtered = gatePasses.filter(function (g) {
    return !query || String(g.customerName).toLowerCase().indexOf(query.toLowerCase()) >= 0;
  });
  /* gate pass S/No (bill number) ki tarteeb mein - bara number upar, aik bill ke gate pass (-2, -3) saath saath */
  var gpSn = function (g) { var n = parseInt(String(g.serial == null ? "" : g.serial).replace(/[^0-9]/g, ""), 10); return isNaN(n) ? -1 : n; };
  filtered = filtered.slice().sort(function (m, n) { return (gpSn(n) - gpSn(m)) || ((Number(m.trip) || 1) - (Number(n.trip) || 1)) || String(n.date || "").localeCompare(String(m.date || "")); });
  return (
    <div style={{ padding: "14px 14px 4px" }}>
      <GatePassSummaryCard t={t} gatePasses={gatePasses} />
      <div style={{ position: "relative", marginBottom: 12 }}>
        <span style={{ position: "absolute", left: 12, top: 11, color: TC.concrete }}><Ico name="search" size={15} /></span>
        <input value={query} onChange={function (e) { setQuery(e.target.value); }} placeholder={t("searchCustomer")}
          style={Object.assign({}, rbInput(), { background: TC.appBg2, color: TC.cream, border: "1.5px solid #3A362C", paddingInlineStart: 34 })} />
      </div>
      {filtered.length === 0 ? (
        <EmptyState icon={<Ico name="truck" size={28} color={TC.concrete} />} text={gatePasses.length === 0 ? t("noGatePasses") : t("searchNoResults")} />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {filtered.map(function (g) {
            return (
              <div key={g.id} onClick={function () { onOpen(g); }} style={{ background: TC.paper, borderRadius: 8, padding: "12px 14px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 700, color: TC.ink }}>{g.customerName}</span>
                    <span style={{
                      fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase",
                      background: g.type === "cash" ? TC.stamp : TC.slab, color: TC.cream
                    }}>{g.type === "cash" ? t("cashSale") : t("customizedSale")}</span>
                  </div>
                  <div style={{ fontSize: 10.5, color: TC.inkSoft, marginTop: 2 }}>#{rbGpNo(g)} · {rbDate(g.date)} · {(g.items || []).length} {t("items")}</div>
                  <RbSupFix inline={false} coll="gatePasses" item={g} label={"Gate pass #" + rbGpNo(g) + " - " + (g.customerName || "")} />
                </div>
                <Ico name="chev" size={17} color={TC.concrete} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------------- settings ---------------- */
function SettingsBlock(p) { return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 8 }}>
        {p.icon}
        <span className="rb-display" style={{ color: TC.cream, fontSize: 13, fontWeight: 600 }}>{p.title}</span>
      </div>
      {p.children}
    </div>
  );
}

function PermissionCheckRow(p) { var label = p.label, checked = p.checked, onChange = p.onChange; return ( <label style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 2px", cursor: "pointer" }}> <input type="checkbox" checked={!!checked} onChange={function (ev) { onChange(ev.target.checked); }} style={{ width: 17, height: 17, accentColor: TC.slab, flexShrink: 0 }} /> <span style={{ fontSize: 12.5, color: TC.cream }}>{label}</span> </label> ); } function UserPinSetter(p) { var s1 = React.useState(""), val = s1[0], setVal = s1[1]; var hasPin = !!(p.security && p.security.userPin); function save() { if (val.length < 4) return; p.onSetPin(val); setVal(""); } return (<div><div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8 }}>{hasPin ? "User PIN set hai. Naya PIN dalkar change kar sakte hain." : "Abhi koi PIN set nahi - User role kisi bhi mobile pe bina roktok mil jata hai."}</div><div style={{ display: "flex", gap: 8 }}><input type="password" inputMode="numeric" maxLength={6} value={val} onChange={function (e) { setVal(e.target.value.replace(/\D/g, "")); }} placeholder="4-6 digit PIN" style={{ flex: 1, padding: "9px 10px", borderRadius: 8, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 14 }} /><button onClick={save} style={{ padding: "9px 14px", borderRadius: 8, border: "none", background: TC.stamp, color: TC.cream, fontWeight: 700, fontSize: 12.5 }}>{hasPin ? "Change" : "Set"}</button></div></div>); } function RbBioSetting(p) {
  var s = React.useState(function () { return rbBioGet(); }), bio = s[0], setBio = s[1];
  var m = React.useState(""), msg = m[0], setMsg = m[1];
  if (!rbBioSupported()) return <div style={{ fontSize: 11.5, color: "#A39C8A" }}>Ye phone ya browser fingerprint login support nahi karta. PIN se login karein.</div>;
  function label(b) { return (b.name ? b.name + " - " : "") + (b.role === "admin" ? (b.super ? "Super Admin" : "Admin") : "User"); }
  function turnOn() { setMsg("Phone par fingerprint lagayein..."); rbBioRegister(p.role, p.role === "admin" && rbIsSuper()).then(function (b) { setBio(b); setMsg("Fingerprint on ho gaya"); }).catch(function (e) { setMsg("Fingerprint on nahi hua (" + ((e && e.name) || "error") + "). Phone mein fingerprint ya screen lock laga hona chahiye."); }); }
  function turnOff() { rbBioClear(); setBio(null); setMsg("Fingerprint band kar diya"); }
  return (
    <div>
      <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8 }}>{bio ? ("Is phone par fingerprint on hai - " + label(bio) + " ke liye. App kholte waqt Fingerprint se login dabayein.") : "Is phone par fingerprint on karein, phir PIN ki jagah fingerprint se login ho jaye ga. Jis role se abhi login hain usi role ke liye on hoga."}</div>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={turnOn} style={{ flex: 1, padding: "10px", borderRadius: 8, border: "none", background: TC.stamp, color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>{bio ? "Dobara on karein" : "Fingerprint on karein"}</button>
        {bio ? <button onClick={turnOff} style={{ flex: 1, padding: "10px", borderRadius: 8, border: "2px solid #3A362C", background: "transparent", color: "#A39C8A", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>Band karein</button> : null}
      </div>
      {msg ? <div style={{ fontSize: 11.5, color: TC.cream, marginTop: 6 }}>{msg}</div> : null}
    </div>
  );
}
function RbPeopleManager(p) {
  var all = (p.security && p.security.people) || [];
  var isSup = rbIsSuper() || !(p.security && p.security.superPin);
  var list = isSup ? all : all.filter(function (x) { return x.role !== "admin" && (x.store || "himmat") === RB_STORE; });
  var a = React.useState(""), nm = a[0], setNm = a[1];
  var b = React.useState(""), mob = b[0], setMob = b[1];
  var c = React.useState(""), pin = c[0], setPin = c[1];
  var d = React.useState(""), msg = d[0], setMsg = d[1];
  var f = React.useState(RB_STORE), st = f[0], setSt = f[1];
  function stName(x) { return x === "rangpur" ? "Rangpur" : "Himmat"; }
  function add(role) {
    var name = nm.trim();
    if (!isSup) return; /* naya User / Admin sirf Super Admin bana sakta hai */
    if (!name) { setMsg("Naam likhein"); return; }
    if (pin.length < 4) { setMsg("PIN kam az kam 4 hindson ka ho"); return; }
    var sec = p.security || {};
    var used = all.some(function (x) { return x.pin === pin; }) || pin === sec.adminPin || pin === sec.userPin || pin === sec.superPin;
    if (used) { setMsg("Ye PIN pehle se kisi aur ka hai - alag PIN rakhein"); return; }
    var store = isSup ? st : RB_STORE;
    p.onSave(all.concat([{ id: rbUid(), name: name, mobile: mob.trim(), store: store, role: role, pin: pin, createdBy: rbSessionName() || (rbIsSuper() ? "Super Admin" : "Admin"), createdAt: new Date().toISOString() }]));
    setNm(""); setMob(""); setPin(""); setMsg(name + " (" + (role === "admin" ? "Admin" : "User") + " - " + stName(store) + ") save ho gaya");
  }
  function remove(x) { if (window.confirm(x.name + " ko hata dein?")) p.onSave(all.filter(function (y) { return y.id !== x.id; })); }
  var g = React.useState(""), pinFor = g[0], setPinFor = g[1];
  var h = React.useState(""), newPin = h[0], setNewPin = h[1];
  function changePin(x) {
    if (!isSup) return;
    if (newPin.length < 4) { setMsg("PIN kam az kam 4 hindson ka ho"); return; }
    var sec = p.security || {};
    var used = all.some(function (y) { return y.id !== x.id && y.pin === newPin; }) || newPin === sec.adminPin || newPin === sec.userPin || newPin === sec.superPin;
    if (used) { setMsg("Ye PIN pehle se kisi aur ka hai - alag PIN rakhein"); return; }
    p.onSave(all.map(function (y) { return y.id === x.id ? Object.assign({}, y, { pin: newPin, pinChangedAt: new Date().toISOString() }) : y; }));
    setPinFor(""); setNewPin(""); setMsg(x.name + " ka PIN badal gaya");
  }
  var inp = { padding: "9px 10px", borderRadius: 8, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 13.5, minWidth: 0, boxSizing: "border-box" };
  function btn(on) { return { flex: 1, padding: "9px 8px", borderRadius: 8, border: "2px solid " + (on ? "#D9A441" : "#3A362C"), background: on ? "#D9A441" : "transparent", color: on ? "#1C1A15" : "#D8CDA9", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }; }
  return (
    <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px dashed #3A362C" }}>
      <div style={{ fontSize: 11.5, color: TC.cream, fontWeight: 700, marginBottom: 4 }}>{isSup ? "Users aur Admins" : "Users (" + stName(RB_STORE) + ")"}</div>
      <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8 }}>{isSup ? "Super Admin naye User aur Admin bana sakta hai, aur har bande ka PIN badal sakta hai." : "Naya User banana aur PIN badalna sirf Super Admin kar sakta hai."} Login par naam chun kar apna PIN darj karein. Har entry par us ka naam likha jaye ga.</div>
      {list.map(function (x) {
        return (
          <React.Fragment key={x.id}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "7px 10px", marginBottom: 6, borderRadius: 8, background: TC.appBg, color: TC.cream, fontSize: 13 }}>
            <span style={{ minWidth: 0 }}><b>{x.name}</b> <span style={{ color: "#A39C8A", fontSize: 11 }}>({x.role === "admin" ? "Admin" : "User"} · {stName(x.store || "himmat")}{x.mobile ? " · " + x.mobile : ""})</span></span>
            <span style={{ display: "flex", gap: 6, flexShrink: 0 }}>
              {isSup ? <button onClick={function () { setPinFor(pinFor === x.id ? "" : x.id); setNewPin(""); setMsg(""); }} style={{ padding: "5px 10px", borderRadius: 6, border: "none", background: TC.stamp, color: TC.cream, fontSize: 11, fontWeight: 700, cursor: "pointer" }}>PIN badlein</button> : null}
              <button onClick={function () { remove(x); }} style={{ padding: "5px 10px", borderRadius: 6, border: "1.5px solid #6B6656", background: "transparent", color: "#D8CDA9", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>Hatayein</button>
            </span>
          </div>
          {isSup && pinFor === x.id ? (
            <div style={{ display: "flex", gap: 6, margin: "-2px 0 8px" }}>
              <input type="password" inputMode="numeric" maxLength={6} value={newPin} onChange={function (e) { setNewPin(e.target.value.replace(/\D/g, "")); }} placeholder={"Naya PIN - " + x.name} style={Object.assign({}, inp, { flex: 1 })} />
              <button type="button" onClick={function () { changePin(x); }} style={{ padding: "9px 14px", borderRadius: 8, border: "none", background: TC.success, color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>Save</button>
            </div>
          ) : null}
          </React.Fragment>
        );
      })}
      {isSup ? (<React.Fragment>
      <input value={nm} onChange={function (e) { setNm(e.target.value); }} placeholder="Naam (jaise Ali)" style={Object.assign({}, inp, { width: "100%", marginBottom: 6 })} />
      <input type="tel" value={mob} onChange={function (e) { setMob(e.target.value); }} placeholder="Mobile number (03xx xxxxxxx)" style={Object.assign({}, inp, { width: "100%", marginBottom: 6 })} />
      {isSup ? (
        <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
          {RB_STORES.map(function (o) { return <button key={o[0]} type="button" onClick={function () { setSt(o[0]); }} style={btn(st === o[0])}>{o[1]} Store</button>; })}
        </div>
      ) : <div style={{ fontSize: 11.5, color: "#D8CDA9", marginBottom: 6 }}>Store: {stName(RB_STORE)}</div>}
      <input type="password" inputMode="numeric" maxLength={6} value={pin} onChange={function (e) { setPin(e.target.value.replace(/\D/g, "")); }} placeholder="PIN (4-6 digit)" style={Object.assign({}, inp, { width: "100%", marginBottom: 6 })} />
      <div style={{ display: "flex", gap: 6 }}>
        <button type="button" onClick={function () { add("accountant"); }} style={{ flex: 1, padding: "10px", borderRadius: 8, border: "none", background: TC.stamp, color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>+ Add User</button>
        {isSup ? <button type="button" onClick={function () { add("admin"); }} style={{ flex: 1, padding: "10px", borderRadius: 8, border: "none", background: "#7A4E12", color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>+ Add Admin</button> : null}
      </div>
      </React.Fragment>) : null}
      {msg ? <div style={{ fontSize: 11.5, color: TC.cream, marginTop: 6 }}>{msg}</div> : null}
    </div>
  );
}
function SuperPinSetter(p) {
  var s1 = React.useState(""), val = s1[0], setVal = s1[1];
  var hasPin = !!(p.security && p.security.superPin);
  function save() { if (val.length < 4) return; if (p.security && (val === p.security.adminPin || val === p.security.userPin)) { window.alert("Super Admin PIN, Admin aur User PIN se alag rakhein"); return; } p.onSetPin(val); setVal(""); }
  return (
    <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px dashed #3A362C" }}>
      <div style={{ fontSize: 11.5, color: TC.cream, fontWeight: 700, marginBottom: 4 }}>Super Admin PIN</div>
      <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8 }}>Super Admin dono store (Himmat aur Rangpur) dekh sakta hai. Ye PIN set hone ke baad Admin sirf apna store dekhega.{hasPin ? " (PIN set hai)" : ""}</div>
      <div style={{ display: "flex", gap: 6 }}>
        <input type="password" inputMode="numeric" maxLength={6} value={val} onChange={function (e) { setVal(e.target.value.replace(/\D/g, "")); }} placeholder="4-6 digit" style={{ flex: 1, minWidth: 0, padding: "9px 10px", borderRadius: 8, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 14 }} />
        <button onClick={save} style={{ padding: "9px 14px", borderRadius: 8, border: "none", background: TC.stamp, color: TC.cream, fontWeight: 700, fontSize: 12.5 }}>{hasPin ? "Change" : "Set"}</button>
      </div>
    </div>
  );
}
function AdminPinSetter(p) { var s1 = React.useState(""), val = s1[0], setVal = s1[1]; var hasPin = !!(p.security && p.security.adminPin); function save() { if (val.length < 4) return; p.onSetPin(val); setVal(""); } return (<div><div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8 }}>{hasPin ? "Admin PIN set hai. Naya PIN dalkar change kar sakte hain." : "Abhi koi Admin PIN set nahi - naye mobile par Admin bhi bina roktok mil jata hai."}</div><div style={{ display: "flex", gap: 8 }}><input type="password" inputMode="numeric" maxLength={6} value={val} onChange={function (e) { setVal(e.target.value.replace(/\D/g, "")); }} placeholder="4-6 digit PIN" style={{ flex: 1, padding: "9px 10px", borderRadius: 8, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 14 }} /><button onClick={save} style={{ padding: "9px 14px", borderRadius: 8, border: "none", background: TC.stamp, color: TC.cream, fontWeight: 700, fontSize: 12.5 }}>{hasPin ? "Change" : "Set"}</button></div></div>); }

function NextSerialSetter(p) {
  var t = p.t;
  var a = React.useState(""), val = a[0], setVal = a[1];
  var n = Number(val);
  return (
    <div>
      <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8 }}>{t("nextBillNo")}: <span className="rb-mono" style={{ color: TC.cream, fontWeight: 700 }}>#{p.nextSerial}</span></div>
      <div style={{ display: "flex", gap: 8 }}>
        <input type="number" inputMode="numeric" value={val} onChange={function (e) { setVal(e.target.value.replace(/[^0-9]/g, "")); }} placeholder={String(p.nextSerial || 1)}
          style={{ flex: 1, padding: "9px 10px", borderRadius: 8, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 14 }} />
        <button onClick={function () { if (n > 0) { p.onSet(n); setVal(""); } }} style={{ padding: "9px 16px", borderRadius: 8, border: "none", background: n > 0 ? TC.stamp : "#4A4638", color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: n > 0 ? "pointer" : "not-allowed" }}>{t("setBtn")}</button>
      </div>
    </div>
  );
}
/* ---- Day Book Report (classic format) ---- */
var DB_MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
function dbDateLabel(d) {
  var m = String(d || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(d || "");
  return m[3] + "-" + DB_MON[Number(m[2]) - 1] + "-" + m[1].slice(2);
}
/* balance ka rang: musbat (plus) = green, manfi (minus) = red */
function rbSignClr(v) { return (Number(v) || 0) < 0 ? "#C0262D" : "#1E7A3C"; }
var DB_C = { red: "#C0262D", blue: "#2A4FC9", head: "#9CC3EA", line: "#555", ink: "#111" };
var dbCell = { border: "1px solid " + DB_C.line, padding: "4px 6px", fontSize: 11.5, color: DB_C.ink, verticalAlign: "top" };
function DbSection(p) {
  var cols = p.cols, rows = p.rows, total = p.total;
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", border: "1px solid " + DB_C.line, borderBottom: "none" }}>
        <div style={{ flex: 1, padding: "4px 6px", fontSize: 12, fontWeight: 700, color: DB_C.red }}>{p.title}</div>
        <div style={{ width: 46, borderLeft: "1px solid " + DB_C.line, padding: "4px 6px", fontSize: 11, fontWeight: 700, color: DB_C.blue, textAlign: "center" }}>{p.tag}</div>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
        <thead>
          <tr>
            {cols.map(function (c, i) {
              return <th key={i} style={Object.assign({}, dbCell, { background: DB_C.head, fontWeight: 700, textAlign: c.right ? "right" : "left", width: c.w || "auto" })}>{c.label}</th>;
            })}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={cols.length} style={Object.assign({}, dbCell, { textAlign: "center", color: "#888" })}>-</td></tr>
          ) : rows.map(function (r, ri) {
            var on = p.hl && p.hl[ri];
            return (
              <tr key={ri} className={on ? "rb-db-hl" : undefined}>
                {r.map(function (v, ci) {
                  return <td key={ci} style={Object.assign({}, dbCell, { textAlign: cols[ci].right ? "right" : "left", wordBreak: "break-word" }, on ? { background: "#FFE97A", fontWeight: 700 } : null)}>{v}</td>;
                })}
              </tr>
            );
          })}
          <tr>
            <td colSpan={cols.length - 1} style={Object.assign({}, dbCell, { textAlign: "right", fontWeight: 700 })}>Sub Total:</td>
            <td style={Object.assign({}, dbCell, { textAlign: "right", fontWeight: 700 })}>{rbMoney(total)}</td>
          </tr>
          <tr>
            <td colSpan={cols.length - 1} style={Object.assign({}, dbCell, { textAlign: "right", fontWeight: 700, color: DB_C.blue })}>Grand Total:</td>
            <td style={Object.assign({}, dbCell, { textAlign: "right", fontWeight: 700, color: DB_C.blue })}>{rbMoney(total)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
function DbSumRow(p) {
  return (
    <tr>
      <td style={{ padding: "5px 6px", fontSize: 12, fontWeight: 700, color: p.color || DB_C.ink, borderBottom: "1px solid " + DB_C.line, borderRight: "1px solid " + DB_C.line }}>{p.label}</td>
      <td style={{ padding: "5px 6px", fontSize: 12, fontWeight: 700, color: p.color || DB_C.ink, borderBottom: "1px solid " + DB_C.line, textAlign: "right", width: "40%" }}>{p.value}</td>
    </tr>
  );
}
/* ---------- har bande (login wale naam) ki apni Day Book ---------- */
function rbNm(s) { return String(s || "").trim().toLowerCase(); }
function rbPersonTag(x) { if (!x) return ""; return (x.role === "admin" ? "Admin" : "User") + (x.name ? " " + x.name : ""); }
function rbStoreOf(st) { return st === "rangpur" ? "Rangpur" : "Himmat"; }
/* sab login wale naam (dono store). purani entries (jin par naam nahi) har role ke pehle bande ki book mein */
/* Naya hisab Bill #482 (13/12/2026) se: is se pehle sab Admin / User (Rafiq, Fayyaz, Sajid, Mehboob...) ka cash nil.
   Purani entries mehfooz hain, sirf Day Book / bande ke ledger mein shumar nahi hotin.
   Opening: Sajid 1,000 (Super Admin ne set kiya tha) - sirf us ke apne store mein */
var RB_CASH_FROM = "2026-12-13";
var RB_CASH_OPEN = { "sajid": 1000 };
function rbCashOpenFor(name) { return Number(RB_CASH_OPEN[rbNm(name)]) || 0; }
/* bande ka cash hisab dono store (Himmat + Rangpur) ka ikatha - kisi bhi store se kholen ek hi hisab.
   Is store ka live data + dusre store ka mehfooz data; transfers aur supplier payments pehle hi dono store ke */
function rbBothStoresAll(all) {
  all = all || {};
  var other = RB_STORE === "rangpur" ? "himmat" : "rangpur";
  function both(cur, key) { return (cur || []).concat(rbLsList(other, key)); }
  return Object.assign({}, all, {
    sales: both(all.sales, "sales"), advances: both(all.advances, "advances"), returnLog: both(all.returnLog, "returns"),
    expenses: both(all.expenses, "expenses"), labourPayments: both(all.labourPayments, "labour-payments"),
    labourers: both(all.labourers, "labourers"), cashAdjust: both(all.cashAdjust, "cash-adjust"),
    supplierPayments: rbLsList(RB_STORE, "supplier-payments").length ? rbLsList(RB_STORE, "supplier-payments") : (all.supplierPayments || [])
  });
}
function rbMakeBooks() {
  var people = ((rbGet("security", {}) || {}).people || []).filter(function (x) { return x && String(x.name || "").trim(); });
  if (!people.length) return [{ key: "~admin", name: "", role: "admin", legacy: true }, { key: "~accountant", name: "", role: "accountant", legacy: true }];
  var books = people.map(function (x) { return { key: "p" + (x.id || x.name), name: String(x.name).trim(), role: x.role === "admin" ? "admin" : "accountant", store: x.store || "himmat", legacy: false }; });
  ["admin", "accountant"].forEach(function (rl) {
    var own = null;
    books.forEach(function (b) { if (!own && b.role === rl && b.store === RB_STORE) own = b; });
    books.forEach(function (b) { if (!own && b.role === rl) own = b; });
    if (own) own.legacy = true;
  });
  return books.sort(function (m, n) { return (m.role === n.role ? 0 : (m.role === "admin" ? -1 : 1)) || (m.store === n.store ? 0 : (m.store === RB_STORE ? -1 : 1)) || m.name.localeCompare(n.name); });
}
function rbBookMine(book, byName, byRole) {
  if (!book) return false;
  var bn = rbNm(byName);
  if (bn && book.name) return bn === rbNm(book.name);
  return book.legacy && (byRole || "admin") === book.role;
}
function RbTransferModal(p) {
  rbUseBack(true, p.onClose);
  var books = p.books.filter(function (b) { return b.name; });
  /* dene wala: jo login hai (naam se). naam ke baghair login ho to pehle apna naam chunein */
  var a = React.useState(p.from ? p.from.key : ""), fromKey = a[0], setFromKey = a[1];
  var b = React.useState(""), toKey = b[0], setToKey = b[1];
  var c = React.useState(""), amt = c[0], setAmt = c[1];
  var d = React.useState(rbToday()), date = d[0], setDate = d[1];
  var e = React.useState(""), note = e[0], setNote = e[1];
  var from = null, to = null; books.forEach(function (x) { if (x.key === fromKey) from = x; if (x.key === toKey) to = x; });
  var ok = from && to && from.key !== to.key && Number(amt) > 0;
  var inp = { width: "100%", boxSizing: "border-box", padding: "10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 15, marginBottom: 8 };
  function row(x, click) { return <button key={x.key} type="button" onClick={click} style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", textAlign: "left", padding: "12px 14px", marginBottom: 7, borderRadius: 8, border: "none", background: TC.paper, color: TC.ink, fontSize: 14.5, fontWeight: 700, cursor: "pointer" }}><span>{rbPersonTag(x)}</span><span style={{ fontSize: 11.5, fontWeight: 600, color: TC.inkSoft }}>{rbStoreOf(x.store) + " store"}</span></button>; }
  var body;
  if (books.length < 2) body = <div style={{ fontSize: 12.5, color: "#E6C875" }}>Pehle Settings mein Admin / User ke naam aur PIN banayein - phir yahan un ke naam aayen ge.</div>;
  else if (!from) body = (
    <div>
      <div style={{ fontSize: 12.5, color: "#E6C875", marginBottom: 8 }}>Aap naam se login nahi hain - pehle apna naam chunein (paise kis ke paas se ja rahe hain):</div>
      {books.map(function (x) { return row(x, function () { setFromKey(x.key); }); })}
    </div>
  );
  else if (!to) body = (
    <div>
      <div style={{ fontSize: 12, color: "#A39C8A", marginBottom: 8 }}>{rbPersonTag(from)} - kis ko raqam deni hai? Naam chunein:</div>
      {books.filter(function (x) { return x.key !== from.key; }).map(function (x) { return row(x, function () { setToKey(x.key); }); })}
    </div>
  );
  else body = (
    <div>
      <div style={{ background: TC.paper, borderRadius: 8, padding: "12px 14px", marginBottom: 10, color: TC.ink }}>
        <div style={{ fontSize: 11.5, color: TC.inkSoft }}>{rbPersonTag(from)} se</div>
        <div style={{ fontSize: 16, fontWeight: 700 }}>{rbPersonTag(to)} <span style={{ fontSize: 11.5, fontWeight: 600, color: TC.inkSoft }}>({rbStoreOf(to.store)} store)</span></div>
        <button type="button" onClick={function () { setToKey(""); }} style={{ marginTop: 6, padding: "4px 10px", borderRadius: 6, border: "1.5px solid " + TC.paperLine, background: "transparent", color: TC.inkSoft, fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}>Naam badlein</button>
      </div>
      <input type="number" inputMode="numeric" autoFocus value={amt} onChange={function (ev) { setAmt(ev.target.value); }} placeholder="Raqam (Rs)" style={inp} />
      <input type="date" value={date} onChange={function (ev) { setDate(ev.target.value); }} style={Object.assign({}, inp, { colorScheme: "dark" })} />
      <input value={note} onChange={function (ev) { setNote(ev.target.value); }} placeholder="Note (agar chahein)" style={inp} />
      <button disabled={!ok} onClick={function () { if (!window.confirm(rbPersonTag(to) + " ko Rs " + rbMoney(amt) + " transfer karein?")) return; p.onSave(from, to, amt, date, note); p.onClose(); }} style={{ width: "100%", padding: "12px", borderRadius: 8, border: "none", background: ok ? TC.amber : "#4A4638", color: TC.ink, fontWeight: 700, fontSize: 14.5, cursor: ok ? "pointer" : "not-allowed" }}>Raqam transfer karein</button>
    </div>
  );
  return <ModalShell onClose={p.onClose} title="Cash Transfer">{body}</ModalShell>;
}

/* Super Admin: Day Book ke opening / closing balance ka Edit aur Delete (0) */
function RbBalFix(p) {
  var a = React.useState(false), open = a[0], setOpen = a[1];
  var b = React.useState(""), v = b[0], setV = b[1];
  var n = Number(v), ok = v !== "" && !isNaN(n);
  var bt = { padding: "3px 9px", borderRadius: 5, fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "Arial, sans-serif" };
  return (
    <div data-supfix="1" style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 6, margin: "-6px 0 10px", flexWrap: "wrap" }}>
      <span style={{ fontSize: 10.5, color: "#666" }}>{p.label}:</span>
      {open ? (
        <span style={{ display: "inline-flex", gap: 5 }}>
          <input type="number" inputMode="decimal" autoFocus value={v} onChange={function (e) { setV(e.target.value); }} style={{ width: 110, padding: "4px 6px", border: "1px solid #999", borderRadius: 5, fontSize: 13 }} />
          <button type="button" disabled={!ok} onClick={function () { if (!window.confirm(p.label + " Rs " + rbMoney(n) + " karein?")) return; p.onSave(n); setOpen(false); }} style={Object.assign({}, bt, { border: "none", background: ok ? "#2E7D32" : "#999", color: "#fff" })}>Save</button>
          <button type="button" onClick={function () { setOpen(false); }} style={Object.assign({}, bt, { border: "1px solid #999", background: "#fff", color: "#444" })}>Cancel</button>
        </span>
      ) : (
        <span style={{ display: "inline-flex", gap: 5 }}>
          <button type="button" onClick={function () { setV(String(Math.round((p.value || 0) * 100) / 100)); setOpen(true); }} style={Object.assign({}, bt, { border: "1px solid #2A4FC9", background: "#E8EEFF", color: "#2A4FC9" })}>Edit</button>
          <button type="button" onClick={function () { if (window.confirm(p.label + " Rs " + rbMoney(p.value) + " delete (0) karein?")) p.onSave(0, true); }} style={Object.assign({}, bt, { border: "1px solid #C0262D", background: "#FFECEC", color: "#C0262D" })}>Delete</button>
        </span>
      )}
    </div>
  );
}

function DayBookReport(p) {
  var all = rbBothStoresAll(p.all), r = p.range, storeAll = p.all;
  function before(d) { return r.from ? String(d || "") < r.from : false; }
  function inR(d) { return inDateRange(d, r.from, r.to); }
  function byDate(m, n) { return String(m.date || "").localeCompare(String(n.date || "")); }
  var num = function (v) { return Number(v) || 0; };
  var supName = {}; (all.suppliers || []).forEach(function (x) { supName[x.id] = x.name; });
  var labName = {}; (all.labourers || []).forEach(function (x) { labName[x.id] = x.name; });

  var book = p.book;
  function mine(nm, who) { return rbBookMine(book, nm, who); }
  var opening = 0;
  var rec = [];
  var out = [];
  /* naya hisab RB_CASH_FROM (Bill #482) se - us se pehle ki entries shumar nahi */
  function addIn(d, row) { if (String(d || "") < RB_CASH_FROM) return; if (before(d)) opening += row.amt; else if (inR(d)) rec.push(row); }
  function addOut(d, row) { if (String(d || "") < RB_CASH_FROM) return; if (before(d)) opening -= row.amt; else if (inR(d)) out.push(row); }
  if (book && book.name && rbCashOpenFor(book.name)) addIn(RB_CASH_FROM, { date: RB_CASH_FROM, title: "Opening", part: "Naya hisab (Bill #482 se)", vno: "", amt: rbCashOpenFor(book.name) });
  /* advance: jis ne liya us ki day book mein aaya; wapas kiya to jis ne diya us ki book se gaya.
     bill mein advance lagne par naqad nahi aata, is liye wo yahan dobara shumar nahi hota */
  (all.advances || []).forEach(function (x) {
    if (mine(x.byName, x.by)) addIn(x.date, { tm: x.createdAt || x.at || "", advNo: String(x.no || ""), date: x.date, title: x.name || "-", part: "Advance mila (receipt #" + (x.no || "-") + ")" + (x.byName ? " - " + x.byName : ""), vno: "", amt: num(x.amount), fix: <RbSupFix coll="advances" item={x} label={"Advance receipt #" + (x.no || "-") + " - " + (x.name || "")} /> });
    (x.returns || []).forEach(function (rt, ri) { if (mine(rt.byName, rt.by)) addOut(rt.date, { tm: rt.createdAt || rt.at || "", date: rt.date, title: x.name || "-", part: "Advance wapas (receipt #" + (x.no || "-") + ")" + (rt.byName ? " - " + rt.byName : ""), amt: num(rt.amount), fix: <RbSupFix item={rt} noAdvanced={true} label={"Advance wapas - " + (x.name || "")} onSave={function (n) { window.rbSuperApi.advReturn(x.id, ri, n); }} onDel={function () { window.rbSuperApi.advReturn(x.id, ri, null); }} /> }); });
  });
  (all.returnLog || []).forEach(function (x) { if (num(x.refund) > 0 && mine(x.byName, x.createdBy)) addOut(x.date, { tm: x.createdAt || x.at || "", date: x.date, title: x.customerName || "-", part: "Maal wapsi - paise wapas (bill #" + (x.serial || "-") + ")" + (x.byName ? " - " + x.byName : ""), amt: num(x.refund), fix: <RbSupFix coll="returnLog" item={x} /> }); });
  (all.sales || []).forEach(function (s) { (s.payments || []).forEach(function (pay) { if (pay.fromAdvance) return; if (mine(pay.byName || (pay.by ? "" : s.createdByName), pay.by || s.createdBy)) addIn(pay.date, { sn: String(s.serial), date: pay.date, title: s.customerName || "-", part: "Cash Received" + (pay.note ? " (" + pay.note + ")" : "") + (pay.byName ? " - " + pay.byName : "") + (pay.cutFrom != null ? " [bill edit: Rs " + rbMoney(pay.cutFrom) + " se kam kiya" + (pay.cutBy ? " - " + pay.cutBy : "") + "]" : ""), vno: s.serial, amt: num(pay.amount), fix: pay.id ? <RbSupFix item={pay} noAdvanced={true} label={"Bill #" + s.serial + " wasooli - " + (s.customerName || "")} onSave={function (n) { window.rbSuperApi.salePay(s.id, pay.id, n); }} onDel={function () { window.rbSuperApi.salePay(s.id, pay.id, null); }} /> : null }); }); });
  (all.supplierPayments || []).forEach(function (x) { if (mine(x.byName, x.by)) addOut(x.date, { tm: x.createdAt || x.at || "", date: x.date, title: supName[x.supplierId] || "-", part: (x.note || "Supplier Payment") + (x.byName ? " - " + x.byName : ""), amt: num(x.amount), fix: <RbSupFix coll="supplierPayments" item={x} label={"Supplier payment - " + (supName[x.supplierId] || "")} /> }); });
  (all.expenses || []).forEach(function (x) {
    if (x.transfer) {
      var tfix = <RbSupFix coll="expenses" item={x} label={"Cash transfer Rs " + rbMoney(x.amount)} />;
      if (mine(x.name, x.to)) addIn(x.date, { tm: x.createdAt || x.at || "", date: x.date, title: x.from === "admin" ? "Admin" : "User", part: "Cash Transfer" + (x.name ? " (" + x.name + ")" : ""), vno: "", amt: num(x.amount), fix: tfix });
      else if (mine(x.byName, x.from)) addOut(x.date, { tm: x.createdAt || x.at || "", date: x.date, title: x.to === "admin" ? "Admin" : "User", part: "Cash Transfer" + (x.name ? " (" + x.name + ")" : ""), amt: num(x.amount), fix: tfix });
      return;
    }
    if (mine(x.byName, x.by)) addOut(x.date, { tm: x.createdAt || x.at || "", date: x.date, title: x.detail || "-", part: "Kharcha" + (x.byName ? " - " + x.byName : ""), amt: num(x.amount), fix: <RbSupFix coll="expenses" item={x} label={"Kharcha - " + (x.detail || "")} /> });
  });
  (all.labourPayments || []).forEach(function (x) { if (x.type === "advCut" || x.noCash) return; if (mine(x.byName, x.by)) addOut(x.date, { tm: x.createdAt || x.at || "", date: x.date, title: labName[x.labourerId] || "-", part: (x.type === "advance" ? "Labour bara advance" : "Labour payment") + (x.note ? " (" + x.note + ")" : "") + (x.byName ? " - " + x.byName : ""), amt: num(x.amount), fix: <RbSupFix coll="labourPayments" item={x} label={"Labour payment - " + (labName[x.labourerId] || "")} /> }); });
  /* Super Admin ke balance theek karne wali entries */
  (all.cashAdjust || []).forEach(function (x) {
    if (!mine(x.name, x.role)) return;
    var fx = <RbSupFix coll="cashAdjust" item={x} label={"Balance theek - Rs " + rbMoney(x.amount)} />;
    var nn = (x.note || "Super Admin ne balance badla") + " - farq Rs " + rbMoney(Math.abs(num(x.amount))) + (num(x.amount) > 0 ? " jama" : " kam");
    if (num(x.amount) > 0) addIn(x.date, { tm: x.createdAt || x.at || "", date: x.date, title: "Super Admin", part: <b style={{ color: "#B0262B" }}>{nn}</b>, vno: "", amt: num(x.amount), fix: fx });
    else addOut(x.date, { tm: x.createdAt || x.at || "", date: x.date, title: "Super Admin", part: <b style={{ color: "#B0262B" }}>{nn}</b>, amt: -num(x.amount), fix: fx });
  });
  /* naam wale cash transfer (dono store) */
  (all.transfers || []).forEach(function (x) {
    var nt = <RbSupFix coll="transfers" item={x} label={"Cash transfer " + x.fromName + " > " + x.toName} />;
    var nn = x.note ? " (" + x.note + ")" : "";
    if (book && book.name && rbNm(x.toName) === rbNm(book.name)) addIn(x.date, { tm: x.createdAt || x.at || "", date: x.date, title: (x.fromRole === "admin" ? "Admin " : "User ") + x.fromName, part: "Cash Transfer mila - " + rbStoreOf(x.fromStore) + nn, vno: "", amt: num(x.amount), fix: nt });
    else if (book && book.name && rbNm(x.fromName) === rbNm(book.name)) addOut(x.date, { tm: x.createdAt || x.at || "", date: x.date, title: (x.toRole === "admin" ? "Admin " : "User ") + x.toName, part: "Cash Transfer diya - " + rbStoreOf(x.toStore) + nn, amt: num(x.amount), fix: nt });
  });
  /* Version 356: aik din ke andar - pehle saare bill number tarteeb se (490, 491, 492...), phir baqi entries
     (kharcha, advance, transfer) jis waqt dali usi tarteeb se, upar neeche na hon */
  function dayOrder(list) {
    list.forEach(function (x, ix) { x._ix = ix; });
    list.sort(function (m, n) {
      /* har din: upar se neeche bill number ki tarteeb (496, 497 ... 500), phir baqi entries; phir agla din */
      var d = String(m.date || "").localeCompare(String(n.date || "")); if (d) return d;
      var mb = m.sn ? 1 : 0, nb = n.sn ? 1 : 0;
      if (mb !== nb) return nb - mb;
      if (mb) return (Number(m.sn) || 0) - (Number(n.sn) || 0) || (m._ix - n._ix);
      var mt = String(m.tm || ""), nt = String(n.tm || "");
      if (mt && nt && mt !== nt) return mt.localeCompare(nt);
      return m._ix - n._ix;
    });
  }
  dayOrder(rec);
  dayOrder(out);
  var cs = (storeAll.sales || []).filter(function (x) { return !x.isOpening && inR(x.date) && mine(x.createdByName, x.createdBy); }).sort(function (m, n) { return byDate(m, n) || ((Number(m.serial) || 0) - (Number(n.serial) || 0)); });
  var cp = (storeAll.purchases || []).filter(function (x) { return inR(x.date) && mine(x.byName, x.by); }).sort(function (m, n) { return byDate(m, n) || String(m.createdAt || "").localeCompare(String(n.createdAt || "")); });

  var recT = rec.reduce(function (n, x) { return n + x.amt; }, 0);
  var outT = out.reduce(function (n, x) { return n + x.amt; }, 0);
  var csT = cs.reduce(function (n, x) { return n + num(x.totalBill); }, 0);
  var cpT = cp.reduce(function (n, x) { return n + num(x.amount); }, 0);
  var income = opening + recT;
  var closing = income - outT;
  var multi = !r.from || r.from !== r.to;
  var dated = !r.from && !r.to ? "All Dates" : (multi ? dbDateLabel(r.from) + "  to  " + dbDateLabel(r.to || rbToday()) : dbDateLabel(r.from));
  var showDate = multi;

  function printIt() {
    var el = document.getElementById("rb-daybook");
    if (!el) return;
    var w = window.open("", "_blank");
    if (!w) { window.print(); return; }
    var cl = el.cloneNode(true); Array.prototype.forEach.call(cl.querySelectorAll("[data-supfix]"), function (n) { n.parentNode.removeChild(n); });
    w.document.write("<html><head><title>Day Book Report</title><meta name='viewport' content='width=device-width,initial-scale=1'></head><body style='margin:12px;font-family:Arial,sans-serif;background:#fff'>" + cl.outerHTML + "</body></html>");
    w.document.close();
    w.focus();
    setTimeout(function () { w.print(); }, 400);
  }

  var dCol = showDate ? [{ label: "Date", w: "16%" }] : [];
  function dCell(x) { return showDate ? [rbDateDin(x.date)] : []; }

  return (
    <div>
      <button onClick={printIt} style={{ width: "100%", marginBottom: 8, padding: "9px", borderRadius: 7, border: "none", background: TC.amber, color: TC.ink, fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>Print / PDF</button>
      <RbShotBtn targetId="rb-daybook" name="day-book" wrapStyle={{ display: "flex", width: "100%", marginBottom: 8 }} style={{ width: "100%" }} />
      <div id="rb-daybook" style={{ background: "#fff", color: DB_C.ink, borderRadius: 6, padding: "14px 10px", fontFamily: "Arial, Helvetica, sans-serif" }}>
        <div style={{ textAlign: "center", fontSize: 22, fontWeight: 700, color: DB_C.red }}>{p.t("appName")} - {rbStoreName()}</div>
        <RbTagline color="#9A6A12" size={13} />
        <div style={{ textAlign: "center", fontSize: 19, fontWeight: 700, fontStyle: "italic", color: DB_C.blue, margin: "10px 0 6px" }}>Day Book</div>
        <div style={{ textAlign: "center", fontSize: 13.5, fontWeight: 700, color: DB_C.ink, marginBottom: 6 }}>{book && book.name ? rbPersonTag(book) + " - Cash" : (book && book.role === "accountant" ? "User Cash" : "Admin Cash")}</div>
        <div style={{ textAlign: "center", fontSize: 12.5, fontFamily: "Courier New, monospace", fontWeight: 700, marginBottom: 12 }}>Dated: {dated}</div>
        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: rbSignClr(opening) }}>Cash Opening</span>
          <span style={{ minWidth: 110, border: "1px solid " + DB_C.line, padding: "4px 8px", textAlign: "right", fontSize: 13, fontWeight: 700, color: rbSignClr(opening) }}>{rbMoney(opening)}</span>
        </div>
        {p.onCashAdjust && r.from ? <RbBalFix label="Opening Balance" value={opening} onSave={function (v, del) { var x = new Date(r.from + "T00:00:00"); x.setDate(x.getDate() - 1); p.onCashAdjust(book, isoOf(x), v - opening, del ? "Super Admin ne opening balance delete kiya: Rs " + rbMoney(opening) + " (0 kar diya)" : "Super Admin ne opening balance edit kiya: Rs " + rbMoney(opening) + " se Rs " + rbMoney(v)); }} /> : null}

        <DbSection title="Cash Received / Recovery" tag="RV" total={recT}
          hl={rec.map(function (x) { var h = p.hl; return !!(h && ((x.sn && (h.serials || []).indexOf(x.sn) >= 0) || (x.advNo && (h.advNos || []).indexOf(x.advNo) >= 0))); })}
          cols={[{ label: "V.No", w: "12%" }].concat(dCol, [{ label: "Title of Account", w: showDate ? "30%" : "34%" }, { label: "Particular" }, { label: "Amount", w: "22%", right: true }])}
          rows={rec.map(function (x) { return [x.vno ? "#" + x.vno : "-"].concat(dCell(x), [x.title, <span>{x.part}{x.fix}</span>, rbMoney(x.amt)]); })} />

        <DbSection title="Payments / Expenses" tag="PV" total={outT}
          cols={dCol.concat([{ label: "Title of Account", w: showDate ? "34%" : "40%" }, { label: "Particular" }, { label: "Amount", w: "24%", right: true }])}
          rows={out.map(function (x) { return dCell(x).concat([x.title, <span>{x.part}{x.fix}</span>, rbMoney(x.amt)]); })} />

        <DbSection title="Credit Sale / Return" tag="SI" total={csT}
          cols={dCol.concat([{ label: "Inv No", w: "16%" }, { label: "Customer Name" }, { label: "Amount", w: "26%", right: true }])}
          rows={cs.map(function (x) { return dCell(x).concat([x.serial || "-", <span>{x.customerName || "-"}<RbSupFix item={x} noConfirm={true} onEditClick={function () { window.rbSuperApi.editBill(x); }} onDel={function () { window.rbSuperApi.delBill(x); }} /></span>, rbMoney(x.totalBill)]); })} />

        <DbSection title="Credit Purchase (Maal)" tag="PI" total={cpT}
          cols={dCol.concat([{ label: "Supplier", w: "32%" }, { label: "Detail" }, { label: "Amount", w: "24%", right: true }])}
          rows={cp.map(function (x) { return dCell(x).concat([supName[x.supplierId] || "-", <span>{(x.materialName || "Cement") + " " + rbQtyOf(x) + " " + (x.unit || "") + (Number(x.rate) ? " x " + rbMoney(x.rate) : "")}<RbSupFix coll="purchases" item={x} label={"Khareedari - " + (supName[x.supplierId] || "")} /></span>, rbMoney(x.amount)]); })} />

        <div style={{ margin: "18px auto 14px", width: "60%", border: "2px solid #222", textAlign: "center", padding: "6px 0", fontSize: 17, fontWeight: 700, color: DB_C.red, letterSpacing: 1 }}>SUMMARY</div>
        <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 16 }}>
          <tbody>
            <DbSumRow label="Opening Balance" value={rbMoney(opening)} color={rbSignClr(opening)} />
            <DbSumRow label="Total Cash Received" value={rbMoney(recT)} />
            <DbSumRow label="Total Income" value={rbMoney(income)} color={DB_C.blue} />
          </tbody>
        </table>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <tbody>
            <DbSumRow label="Payments/Expenses" value={rbMoney(outT)} />
            <DbSumRow label="Total Expense" value={rbMoney(outT)} />
            <DbSumRow label="Closing Balance" value={rbMoney(closing)} color={rbSignClr(closing)} />
          </tbody>
        </table>
        {p.onCashAdjust ? <RbBalFix label="Closing Balance" value={closing} onSave={function (v, del) { p.onCashAdjust(book, r.to || rbToday(), v - closing, del ? "Super Admin ne closing balance delete kiya: Rs " + rbMoney(closing) + " (0 kar diya)" : "Super Admin ne closing balance edit kiya: Rs " + rbMoney(closing) + " se Rs " + rbMoney(v)); }} /> : null}
      </div>
    </div>
  );
}

var RB_DEFAULT_HEADS = ["Tractor diesel", "Petrol", "Chai", "Khana", "Bijli bill", "Kiraya", "Marammat", "Gari kiraya", "Mobile / Internet", "Mutafarriq"];
function RbExpenseHeads(p) {
  var h = React.useState(function () { var x = rbGet("expense-heads", null); return (Array.isArray(x) && x.length) ? x : RB_DEFAULT_HEADS; }), heads = h[0], setHeads = h[1];
  var a = React.useState(false), adding = a[0], setAdding = a[1];
  var e = React.useState(false), editing = e[0], setEditing = e[1];
  var n = React.useState(""), nm = n[0], setNm = n[1];
  var s1 = React.useState(""), sel = s1[0], setSel = s1[1];
  var s2 = React.useState(""), newName = s2[0], setNewName = s2[1];
  function save(list) { setHeads(list); rbSet("expense-heads", list); }
  function add() { var v = nm.trim(); if (!v) return; if (heads.indexOf(v) < 0) save(heads.concat([v])); p.onPick(v); setNm(""); setAdding(false); }
  function rename() { var v = newName.trim(); if (!v || !sel) return; if (v !== sel && heads.indexOf(v) >= 0) { window.alert("Ye naam pehle se list mein hai"); return; } save(heads.map(function (x) { return x === sel ? v : x; })); if (p.value === sel) p.onPick(v); setSel(""); setNewName(""); }
  function remove() { if (!sel) return; if (window.confirm(sel + " list se hata dein?")) { save(heads.filter(function (y) { return y !== sel; })); setSel(""); setNewName(""); } }
  function chip(on) { return { padding: "6px 10px", borderRadius: 14, border: "1.5px solid " + (on ? "#D9A441" : "#3A362C"), background: on ? "#D9A441" : "transparent", color: on ? "#1C1A15" : "#D8CDA9", fontSize: 12, fontWeight: 700, cursor: "pointer" }; }
  var inp = { flex: 1, minWidth: 0, padding: "8px 10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 13 };
  var sb = { padding: "8px 12px", borderRadius: 7, border: "none", background: TC.stamp, color: TC.cream, fontWeight: 700, fontSize: 12, cursor: "pointer" };
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ fontSize: 10.5, color: "#A39C8A", marginBottom: 5 }}>{editing ? "Jis qism ka naam badalna hai us par dabayein:" : "Kharche ki qism chunein:"}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {heads.map(function (hd) {
          var on = editing ? sel === hd : p.value === hd;
          return <button key={hd} type="button" onClick={function () { if (editing) { setSel(hd); setNewName(hd); } else p.onPick(hd); }} style={chip(on)}>{hd}{editing ? " ✎" : ""}</button>;
        })}
        {p.isAdmin ? <button type="button" onClick={function () { setAdding(!adding); setEditing(false); setSel(""); }} style={chip(false)}>+ Nayi qism</button> : null}
        {p.isAdmin ? <button type="button" onClick={function () { setEditing(!editing); setAdding(false); setSel(""); }} style={chip(editing)}>{editing ? "Bas" : "Edit"}</button> : null}
      </div>
      {p.isAdmin && adding ? (
        <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
          <input value={nm} onChange={function (ev) { setNm(ev.target.value); }} placeholder="Nayi qism ka naam" style={inp} />
          <button type="button" onClick={add} style={sb}>Add</button>
        </div>
      ) : null}
      {p.isAdmin && editing && sel ? (
        <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
          <input value={newName} onChange={function (ev) { setNewName(ev.target.value); }} placeholder="Naya naam" style={inp} />
          <button type="button" onClick={rename} style={sb}>Save</button>
          <button type="button" onClick={remove} style={Object.assign({}, sb, { background: "transparent", border: "1.5px solid #6B6656", color: "#D8CDA9" })}>Hatayein</button>
        </div>
      ) : null}
    </div>
  );
}
function ReportsTab(p) {
  var t = p.t;
  /* Baqaya ki wasooli raqam se aaye: us bande ki Day Book, usi date par */
  var jS = React.useState(function () { var j = window.rbDbJump || null; window.rbDbJump = null; return j; }), jump = jS[0], setJump = jS[1];
  var a = React.useState(function () { return jump ? { preset: "custom", from: jump.from, to: jump.to } : { preset: "today" }; }), range = a[0], setRange = a[1];
  var v = React.useState("book"), view = v[0], setView = v[1];
  var plS = React.useState(false), personLedger = plS[0], setPersonLedger = plS[1];
  var e1 = React.useState(""), expDetail = e1[0], setExpDetail = e1[1];
  var e2 = React.useState(""), expAmt = e2[0], setExpAmt = e2[1];
  var e3 = React.useState(rbToday()), expDate = e3[0], setExpDate = e3[1];
  var r = resolveRange(range);
  var isAdmin = p.role !== "accountant";
  var books = rbMakeBooks();
  var meName = rbNm(rbSessionName());
  var meBook = null; books.forEach(function (b) { if (!meBook && meName && rbNm(b.name) === meName) meBook = b; });
  if (!meBook) books.forEach(function (b) { if (!meBook && !meName && b.legacy && b.role === p.role) meBook = b; });
  var bk = React.useState(""), bookKey = bk[0], setBookKey = bk[1];
  var book = null;
  /* sirf Super Admin sab ke naam dekh kar kisi ki bhi Day Book khol sakta hai; Admin / User ko sirf apni Day Book */
  var canPick = isAdmin && rbIsSuper();
  if (canPick) { books.forEach(function (b) { if (b.key === bookKey) book = b; }); if (!book) book = books[0]; }
  else if (isAdmin) book = meBook || { key: "~me", name: rbSessionName(), role: "admin", legacy: !rbSessionName() };
  else book = meBook || { key: "~me", name: rbSessionName(), role: "accountant", legacy: !rbSessionName() };
  /* jump: jis ne wasool kiya us ki book. Admin har kisi ki dekh sakta hai, User sirf apni */
  var jBook = null, jDenied = false;
  if (jump) {
    books.forEach(function (b) { if (!jBook && rbNm(b.name) === rbNm(jump.who)) jBook = b; });
    if (jBook && !isAdmin && !(meBook && jBook.key === meBook.key)) { jDenied = true; jBook = null; }
    if (jBook) book = jBook;
  }
  React.useEffect(function () {
    if (!jump || jDenied) return;
    var tm = setTimeout(function () { var el = document.querySelector(".rb-db-hl"); if (el && el.scrollIntoView) el.scrollIntoView({ block: "center" }); }, 350);
    return function () { clearTimeout(tm); };
  }, [jump]);
  var tfS = React.useState(false), tfOpen = tfS[0], setTfOpen = tfS[1];
  function inR(d) { return inDateRange(d, r.from, r.to); }
  var supName = {};
  (p.suppliers || []).forEach(function (x) { supName[x.id] = x.name; });

  var sales = (p.sales || []).filter(function (x) { return !x.isOpening && inR(x.date); });
  var payments = [];
  (p.sales || []).forEach(function (s) {
    (s.payments || []).forEach(function (pay) {
      if (inR(pay.date)) payments.push({ date: pay.date, amount: Number(pay.amount) || 0, name: s.customerName, serial: s.serial });
    });
  });
  var purchases = (p.purchases || []).filter(function (x) { return inR(x.date); });
  var supPays = (p.supplierPayments || []).filter(function (x) { return inR(x.date); });
  var stockAdds = (p.stockLog || []).filter(function (x) { return inR(x.date); });
  var wast = (p.wastageLog || []).filter(function (x) { return inR(x.date); });
  var exps = (p.expenses || []).filter(function (x) { return !x.transfer && inR(x.date); });
  var labName = {};
  (p.labourers || []).forEach(function (x) { labName[x.id] = x.name; });
  var labWork = (p.labourWork || []).filter(function (x) { return inR(x.date); });
  var labPays = (p.labourPayments || []).filter(function (x) { return !x.noCash && inR(x.date); });
  var labourCost = labWork.reduce(function (n, x) { return n + (Number(x.amount) || 0); }, 0);

  var salesTotal = sales.reduce(function (n, x) { return n + (Number(x.totalBill) || 0); }, 0);
  var received = payments.reduce(function (n, x) { return n + x.amount; }, 0);
  var cementCost = purchases.reduce(function (n, x) { return n + (Number(x.amount) || 0); }, 0);
  var expTotal = exps.reduce(function (n, x) { return n + (Number(x.amount) || 0); }, 0);
  var paidOut = supPays.reduce(function (n, x) { return n + (Number(x.amount) || 0); }, 0);
  var net = salesTotal - cementCost - expTotal - labourCost;

  var rows = [];
  sales.forEach(function (x) { rows.push({ id: "s" + x.id, date: x.date, kind: t("saleAmount"), title: x.customerName + " · #" + x.serial, val: Number(x.totalBill) || 0, dir: "in", soft: true }); });
  payments.forEach(function (x, i) { rows.push({ id: "p" + i + x.date, date: x.date, kind: t("receivedAmount"), title: x.name + " · #" + x.serial, val: x.amount, dir: "in" }); });
  purchases.forEach(function (x) { rows.push({ id: "c" + x.id, date: x.date, kind: rbMaterialOf(x) === "cement" ? t("buyCement") : t("buyMaterial"), title: (supName[x.supplierId] || "-") + " · " + (x.materialName || t("cement")) + " " + rbQtyOf(x) + " " + (x.unit || ""), val: Number(x.amount) || 0, dir: "out", soft: true }); });
  supPays.forEach(function (x) { rows.push({ id: "sp" + x.id, date: x.date, kind: t("payToSupplier"), title: supName[x.supplierId] || "-", val: Number(x.amount) || 0, dir: "out" }); });
  exps.forEach(function (x) { rows.push({ id: "e" + x.id, date: x.date, kind: t("expenses"), title: x.detail || "-", val: Number(x.amount) || 0, dir: "out" }); });
  labWork.forEach(function (x) { var kk = labourKind(x.kind); rows.push({ id: "lw" + x.id, date: x.date, kind: t("labourWork"), title: (labName[x.labourerId] || "-") + " \u00b7 " + t(kk.labelKey) + (x.qty ? " " + x.qty + " " + t(kk.unitKey) : ""), val: Number(x.amount) || 0, dir: "out", soft: true }); });
  labPays.forEach(function (x) { rows.push({ id: "lp" + x.id, date: x.date, kind: t("labourAdvance"), title: labName[x.labourerId] || "-", val: Number(x.amount) || 0, dir: "out" }); });
  stockAdds.forEach(function (x) { rows.push({ id: "st" + x.id, date: x.date, kind: t("stockMade"), title: variantLabel(t, x.category, x.variant) + " +" + x.qty + ((Number(x.cementBags) || 0) > 0 ? " · " + t("cement") + " " + x.cementBags : ""), val: null }); });
  wast.forEach(function (x) { rows.push({ id: "w" + x.id, date: x.date, kind: t("wastageOut"), title: variantLabel(t, x.category, x.variant) + " -" + x.qty, val: null }); });
  rows.forEach(function (x, i) { x._i = i; x._sn = /^[sp]/.test(x.id) ? (Number(String(x.title).split("#").pop()) || 0) : 0; });
  /* Version 358: din upar se neeche, har din mein bill number ki tarteeb (496 ... 500), phir baqi */
  rows.sort(function (m, n) { return String(m.date || "").localeCompare(String(n.date || "")) || ((m._sn > 0) !== (n._sn > 0) ? (m._sn > 0 ? -1 : 1) : (m._sn - n._sn)) || (m._i - n._i); });

  return (
    <div style={{ padding: "14px 14px 4px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <div className="rb-display" style={{ fontSize: 22, fontWeight: 700, color: TC.amber }}>Day Book</div>
        {personLedger ? <RbPersonLedgerModal t={t} onCashAdjust={p.onCashAdjust} all={p.role === "accountant" ? Object.assign({}, p, { onlyMe: true }) : p} onClose={function () { setPersonLedger(false); }} /> : null}
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: TC.cream, fontWeight: 700 }}>Date
          <input type="date" value={range.preset === "custom" && range.from && range.from === range.to ? range.from : (range.preset === "today" ? rbToday() : "")} onChange={function (ev) { var d = ev.target.value; if (d) setRange({ preset: "custom", from: d, to: d }); }} style={{ padding: "7px 8px", borderRadius: 7, border: "2px solid " + TC.amber, background: "transparent", color: TC.cream, fontSize: 13.5, colorScheme: "dark" }} />
        </label>
      </div>
      {jump ? (
        <div style={{ background: jDenied ? "#5A1E1E" : "#FFE97A", color: jDenied ? TC.cream : TC.ink, borderRadius: 8, padding: "9px 11px", marginBottom: 10, fontSize: 12.5, fontWeight: 700, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <span>{jDenied ? (jump.who + " ki Day Book sirf Admin dekh sakta hai") : (jump.who + " ki Day Book - " + rbDate(jump.from) + (jump.to && jump.to !== jump.from ? " se " + rbDate(jump.to) : "") + (jump.name ? " · " + jump.name + " ki wasooli peeli line mein" : ""))}</span>
          <button onClick={function () { setJump(null); setRange({ preset: "today" }); }} style={{ padding: "4px 9px", borderRadius: 6, border: "none", background: TC.ink, color: TC.cream, fontSize: 12, fontWeight: 700, cursor: "pointer", flexShrink: 0 }}>&#10005;</button>
        </div>
      ) : null}
      {isAdmin && p.userDayItems ? <RbUserDayVerify dayVerify={p.dayVerify || {}} items={p.userDayItems} onVerify={p.onVerifyUserDay} /> : null}
      <RbLedgerButton onClick={function () { setPersonLedger(true); }} label={isAdmin ? "Har bande ka ledger (User / Admin)" : "Mera ledger"} />
      {canPick ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
          {books.map(function (o) {
            var on = book && book.key === o.key;
            return <button key={o.key} onClick={function () { setBookKey(o.key); setJump(null); }} style={{ flex: "1 1 45%", padding: "9px 8px", borderRadius: 8, border: "2px solid " + (on ? TC.amber : "#3A362C"), background: on ? TC.amber : "transparent", color: on ? TC.ink : "#D8CDA9", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>{(o.name ? rbPersonTag(o) : (o.role === "admin" ? "Admin" : "User")) + " Cash"}{o.name && o.store !== RB_STORE ? <span style={{ fontSize: 10.5, fontWeight: 600 }}>{" (" + rbStoreOf(o.store) + ")"}</span> : null}</button>;
          })}
        </div>
      ) : null}
      {p.onPersonTransfer ? (
        <button onClick={function () { setTfOpen(true); }} style={{ width: "100%", marginBottom: 14, padding: "11px", borderRadius: 8, border: "none", background: TC.amber, color: TC.ink, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>Cash Transfer</button>
      ) : null}
      {tfOpen ? <RbTransferModal books={books} from={isAdmin ? (meBook && meBook.name ? meBook : null) : meBook} lockFrom={!isAdmin} onSave={p.onPersonTransfer} onClose={function () { setTfOpen(false); }} /> : null}

      <div style={{ background: TC.paper, borderRadius: 10, padding: 12, marginBottom: 14 }}>
        <RangeFilter t={t} range={range} onChange={setRange} />
        {view === "pl" ? (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, marginBottom: 8 }}>
              <StatBlock label={t("saleAmount")} value={"Rs " + rbMoney(salesTotal)} bold />
              <StatBlock label={t("receivedAmount")} value={"Rs " + rbMoney(received)} bold color={TC.success} />
              <StatBlock label={t("purchases")} value={"Rs " + rbMoney(cementCost)} color={TC.stamp} />
              <StatBlock label={t("labourWork")} value={"Rs " + rbMoney(labourCost)} color={TC.stamp} />
              <StatBlock label={t("expenses")} value={"Rs " + rbMoney(expTotal)} color={TC.stamp} />
            </div>
            <div style={{ borderTop: "2px dashed " + TC.paperLine, paddingTop: 8, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <span className="rb-display" style={{ fontSize: 13, fontWeight: 700, color: TC.inkSoft }}>{net >= 0 ? t("netProfit") : t("netLoss")}</span>
              <span className="rb-mono" style={{ fontSize: 17, fontWeight: 700, color: net >= 0 ? TC.success : TC.stamp }}>Rs {rbMoney(Math.abs(net))}</span>
            </div>
            <div style={{ fontSize: 9.5, color: TC.concrete, marginTop: 6 }}>{t("saleAmount")} &minus; {t("purchases")} &minus; {t("labourWork")} &minus; {t("expenses")}</div>
          </div>
        ) : !isAdmin ? null : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4 }}>
            <StatBlock label={t("receivedAmount")} value={"Rs " + rbMoney(received)} bold color={TC.success} />
            <StatBlock label={t("expenseTotal")} value={"Rs " + rbMoney(expTotal + paidOut + labPays.reduce(function (n, x) { return n + (Number(x.amount) || 0); }, 0))} bold color={TC.stamp} />
            <StatBlock label={t("saleAmount")} value={"Rs " + rbMoney(salesTotal)} bold />
          </div>
        )}
      </div>

      {p.canAddExpense ? (
        <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 14 }}>
          <div style={{ fontSize: 11.5, color: TC.cream, fontWeight: 700, marginBottom: 8 }}>{t("addExpense")}</div>
          <RbExpenseHeads value={expDetail} onPick={setExpDetail} isAdmin={isAdmin} />
          <input value={expDetail} onChange={function (ev) { setExpDetail(ev.target.value); }} placeholder={t("expenseDetail")} style={{ width: "100%", boxSizing: "border-box", padding: "9px 10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 13.5, marginBottom: 6 }} />
          <div style={{ display: "flex", gap: 6 }}>
            <input type="number" inputMode="numeric" value={expAmt} onChange={function (ev) { setExpAmt(ev.target.value); }} placeholder="Rs" style={{ flex: 1, padding: "9px 10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 13.5 }} />
            <input type="date" value={expDate} onChange={function (ev) { setExpDate(ev.target.value); }} style={{ flex: 1, padding: "9px 10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 13.5 }} />
          </div>
          <button disabled={!(Number(expAmt) > 0 && expDetail.trim())} onClick={function () { p.onAddExpense(expDetail, expAmt, expDate); setExpDetail(""); setExpAmt(""); }} style={{ width: "100%", marginTop: 6, padding: "9px", borderRadius: 7, border: "none", background: (Number(expAmt) > 0 && expDetail.trim()) ? TC.stamp : "#4A4638", color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: (Number(expAmt) > 0 && expDetail.trim()) ? "pointer" : "not-allowed" }}>{t("addExpense")}</button>
          {(function () {
            var myExps = exps.filter(function (x) { return rbBookMine(book, x.byName, x.by); }).slice().sort(function (m, n) { return String(n.date || "").localeCompare(String(m.date || "")); });
            var tot = myExps.reduce(function (n, x) { return n + (Number(x.amount) || 0); }, 0);
            return (
              <div style={{ marginTop: 10, borderTop: "1px dashed #3A362C", paddingTop: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, fontWeight: 700, color: TC.cream, marginBottom: 6 }}>
                  <span>Likhe hue kharche ({myExps.length})</span>
                  <span className="rb-mono">Rs {rbMoney(tot)}</span>
                </div>
                {myExps.length === 0 ? <div style={{ fontSize: 11, color: "#A39C8A" }}>Is date mein koi kharcha nahi</div> : myExps.map(function (x) {
                  return (
                    <div key={x.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "5px 0", borderBottom: "1px solid #2E2B23", fontSize: 12, color: "#D8CDA9" }}>
                      <span style={{ minWidth: 0 }}>{rbDate(x.date)} · {x.detail || "-"}{x.byName ? <span style={{ color: "#A39C8A" }}> · {x.byName}</span> : null}</span>
                      <span className="rb-mono" style={{ whiteSpace: "nowrap", fontWeight: 700 }}>Rs {rbMoney(x.amount)}<RbSupFix coll="expenses" item={x} label={"Kharcha - " + (x.detail || "")} /></span>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      ) : null}

      {view === "book" ? (
        <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 10 }}>
          <div style={{ fontSize: 12.5, color: TC.cream, fontWeight: 700, marginBottom: 6 }}>Day Book ki date (custom)</div>
          <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
            {[["Aaj", function () { var d = rbToday(); return { preset: "custom", from: d, to: d }; }],
              ["Kal", function () { var x = new Date(); x.setDate(x.getDate() - 1); var d = isoOf(x); return { preset: "custom", from: d, to: d }; }],
              ["Is mahina", function () { var m = rbToday().slice(0, 7); return { preset: "custom", from: m + "-01", to: rbMonthEnd(m) }; }],
              ["Sab", function () { return { preset: "all" }; }]].map(function (o) {
              return <button key={o[0]} onClick={function () { setRange(o[1]()); }} style={{ flex: 1, padding: "7px 6px", borderRadius: 7, border: "1.5px solid #6B6656", background: "transparent", color: "#D8CDA9", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{o[0]}</button>;
            })}
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <span style={{ fontSize: 11.5, color: "#A39C8A" }}>Se</span>
            <input type="date" value={r.from || ""} onChange={function (ev) { var v = ev.target.value; setRange({ preset: "custom", from: v || null, to: r.to && v && r.to < v ? v : (r.to || v) }); }} style={{ flex: 1, minWidth: 0, padding: "8px", borderRadius: 7, border: "2px solid " + TC.amber, background: "transparent", color: TC.cream, fontSize: 13.5, colorScheme: "dark" }} />
            <span style={{ fontSize: 11.5, color: "#A39C8A" }}>Tak</span>
            <input type="date" value={r.to || ""} onChange={function (ev) { var v = ev.target.value; setRange({ preset: "custom", from: r.from && v && r.from > v ? v : r.from, to: v || null }); }} style={{ flex: 1, minWidth: 0, padding: "8px", borderRadius: 7, border: "2px solid " + TC.amber, background: "transparent", color: TC.cream, fontSize: 13.5, colorScheme: "dark" }} />
          </div>
        </div>
      ) : null}
      {view === "book" ? <DayBookReport t={t} range={r} all={p} book={book} hl={jump && !jDenied ? jump : null} onCashAdjust={p.onCashAdjust} /> : rows.length === 0 ? (
        <EmptyState icon={<Ico name="grid" size={28} color={TC.concrete} />} text={t("noEntriesRange")} />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
          {rows.map(function (x) {
            return (
              <div key={x.id} style={{ background: TC.paper, borderRadius: 8, padding: "9px 12px", display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: TC.ink }}>{x.kind}</div>
                  <div style={{ fontSize: 10, color: TC.inkSoft, marginTop: 1 }}>{rbDate(x.date)} &middot; {x.title}</div>
                </div>
                {x.val === null ? null : (
                  <span className="rb-mono" style={{ fontSize: 12.5, fontWeight: 700, whiteSpace: "nowrap", color: x.dir === "in" ? (x.soft ? TC.inkSoft : TC.success) : TC.stamp }}>
                    {x.dir === "in" ? "+" : "-"}{rbMoney(x.val)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
  var RB_CLEAR_KEYS = ["labourers", "labour-work", "labour-payments", "stock-log", "sales", "next-serial", "gate-passes", "wastage-log", "conversion-log", "activity-log", "suppliers", "purchases", "supplier-payments", "advances", "expenses", "returns", "site-wastage", "trash", "material-opening", "day-verify", "cash-transfers", "parties", "party-log", "cash-adjust"];
function rbMakeBackup() { return rbMakeBackupFor(RB_STORE); }
function rbMakeBackupFor(st) { var d = {}; RB_CLEAR_KEYS.forEach(function (k) { var v = localStorage.getItem(rbKeyFor(st, k)); if (v !== null) d[k] = v; }); return { app: "raees-builder", store: st, at: new Date().toISOString(), data: d }; }
/* ---------- Super Admin: har store ka alag alag, jo hissa chunein sirf wohi saaf (phir wahin se naya shuru) ---------- */
var RB_CLEAR_PARTS = [
  ["bills", "Bills", "sab bill, gate pass, maal wapsi, site wastage - bill number 1 se"],
  ["baqaya", "Baqaya", "customers ka purana baqi"],
  ["advance", "Advance", "advance receipts"],
  ["stock", "Stock", "stock nil - opening, stock entries, wastage, conversion"],
  ["labour", "Labour", "mazdoor, kaam, payments"],
  ["daybook", "Day Book", "kharche, cash transfer, roz ka verify"],
  ["party", "Dusri factory", "factory ke naam aur slab / garder len-den"],
  ["logs", "Activity log + Recycle Bin", ""]
];
function rbClearStoreParts(st, parts) {
  function get(k, d) { try { var r = localStorage.getItem(rbKeyFor(st, k)); return r === null ? d : JSON.parse(r); } catch (e) { return d; } }
  function put(k, v) { localStorage.setItem(rbKeyFor(st, k), JSON.stringify(v)); }
  function stOf(x) { return (x && x.store) || "himmat"; }
  var on = {}; parts.forEach(function (p) { on[p] = true; });
  if (on.bills) {
    var keep = get("sales", []).filter(function (s) { return s && s.isOpening; });
    put("sales", keep); put("gate-passes", []); put("returns", []); put("site-wastage", []); put("next-serial", 1);
    if (!on.advance) {
      var ids = {}; keep.forEach(function (s) { ids[s.id] = 1; });
      put("advances", get("advances", []).map(function (x) {
        var uses = (x.uses || []).filter(function (u) { return ids[u.saleId]; });
        var used = uses.reduce(function (n, u) { return n + (Number(u.amount) || 0); }, 0);
        var nx = Object.assign({}, x, { uses: uses, used: used });
        var left = (Number(nx.amount) || 0) - used - (Number(nx.returnedAmt) || 0);
        nx.status = left > 0 ? "open" : (used > 0 ? "used" : "returned");
        return nx;
      }));
    }
  }
  if (on.baqaya) put("sales", get("sales", []).filter(function (s) { return !(s && s.isOpening); }));
  if (on.advance) put("advances", []);
  if (on.stock) {
    put("stock-log", []); put("wastage-log", []); put("conversion-log", []); put("material-opening", {});
    if (!on.bills) {
      put("gate-passes", get("gate-passes", []).map(function (g) { return Object.assign({}, g, { stockCut: true }); }));
      put("returns", get("returns", []).map(function (r) { return Object.assign({}, r, { stockCut: true }); }));
    }
    if (!on.party) put("party-log", get("party-log", []).map(function (x) { return Object.assign({}, x, { stockCut: true }); }));
  }
  /* Supplier ka koi data (khata, kharid, adaigi) - Himmat ho ya Rangpur - clear data se kabhi nahi mitta */
  if (on.labour) { put("labourers", []); put("labour-work", []); put("labour-payments", []); }
  if (on.daybook) {
    put("expenses", []); put("day-verify", {}); put("cash-adjust", []);
    put("cash-transfers", get("cash-transfers", []).filter(function (x) { return stOf(x) !== st; }));
  }
  if (on.party) { put("parties", []); put("party-log", []); }
  if (on.logs) { put("activity-log", []); put("trash", []); }
}
function rbSaveLocalBackup(b) { try { localStorage.setItem("raees-backup-" + b.store, JSON.stringify(b)); return true; } catch (e) { return false; } }
function rbGetLocalBackup() { try { var r = localStorage.getItem("raees-backup-" + RB_STORE); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
/* Mehfooz backup: dono store ka data, Super Admin PIN se taala-band (AES-256). File sirf phone / computer par - GitHub ya kisi aur jagah nahi jati. */
function rbMakeFullBackup() { var st = {}; RB_STORES.forEach(function (x) { var d = {}; RB_CLEAR_KEYS.forEach(function (k) { var v = localStorage.getItem(rbKeyFor(x[0], k)); if (v !== null) d[k] = v; }); st[x[0]] = d; }); return { app: "raees-builder", v: 2, at: new Date().toISOString(), stores: st }; }
function rbB64(buf) { var b = new Uint8Array(buf), s = ""; for (var i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); }
function rbUnB64(str) { var s = atob(str), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
function rbBackupKey(pin, salt) { var enc = new TextEncoder(); return crypto.subtle.importKey("raw", enc.encode("rb-backup:" + pin), "PBKDF2", false, ["deriveKey"]).then(function (base) { return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: 600000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); }); }
function rbEncryptBackup(obj, pin) { var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); return rbBackupKey(pin, salt).then(function (key) { return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, new TextEncoder().encode(JSON.stringify(obj))); }).then(function (ct) { return { app: "raees-builder", enc: 1, at: obj.at, salt: rbB64(salt), iv: rbB64(iv), data: rbB64(ct) }; }); }
function rbDecryptBackup(file, pin) { return rbBackupKey(pin, rbUnB64(file.salt)).then(function (key) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: rbUnB64(file.iv) }, key, rbUnB64(file.data)); }).then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); }); }
function rbDownloadSafeBackup(pin, done) {
  if (!(window.crypto && crypto.subtle)) { done("Is phone par mehfooz backup nahi ban sakta"); return; }
  var full = rbMakeFullBackup();
  rbEncryptBackup(full, pin).then(function (f) {
    var blob = new Blob([JSON.stringify(f)], { type: "application/json" }); var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "raees-backup-" + String(full.at).slice(0, 10) + ".json"; document.body.appendChild(a); a.click(); a.remove();
    done("Backup file download ho gayi (dono store). Ye file Super Admin PIN ke baghair nahi khulti. Ise apne phone / computer / USB par rakhein - GitHub ya WhatsApp group par na dalein.");
  }).catch(function () { done("Backup nahi ban saka"); });
}
function rbDownloadBackup(b) { try { var blob = new Blob([JSON.stringify(b)], { type: "application/json" }); var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "raees-backup-" + b.store + "-" + String(b.at).slice(0, 10) + ".json"; document.body.appendChild(a); a.click(); a.remove(); } catch (e) { window.alert("Download nahi ho saka"); } }
/* is phone ke backups mein jo supplier / kharid / adaigi hain magar ab app mein nahi - unhein wapas lane ke liye */
function rbMissingFromBackups(key) {
  var cur = {}; (rbGet(key, []) || []).forEach(function (s) { if (s && s.id) cur[s.id] = 1; });
  var found = {};
  function take(arr) { (Array.isArray(arr) ? arr : []).forEach(function (s) { if (s && s.id && !cur[s.id] && !found[s.id]) found[s.id] = s; }); }
  function parse(v) { try { return typeof v === "string" ? JSON.parse(v) : v; } catch (e) { return null; } }
  try {
    Object.keys(localStorage).forEach(function (k) {
      if (k.indexOf("raees-backup-") !== 0) return;
      var b = parse(localStorage.getItem(k)); if (!b) return;
      if (b.data && b.data[key]) take(parse(b.data[key]));
      if (b.stores) Object.keys(b.stores).forEach(function (st) { var d = b.stores[st]; if (d && d[key]) take(parse(d[key])); });
    });
  } catch (e) {}
  return Object.keys(found).map(function (id) { return found[id]; });
}
function rbMissingSuppliers() { return rbMissingFromBackups("suppliers").filter(function (s) { return s.name; }); }
function RbMissingSuppliers() {
  var a = React.useState(function () { return rbMissingSuppliers(); }), list = a[0], setList = a[1];
  var b = React.useState(""), msg = b[0], setMsg = b[1];
  var c = React.useState(function () { return rbMissingFromBackups("purchases").map(function (x) { return { key: "purchases", x: x }; }).concat(rbMissingFromBackups("supplier-payments").map(function (x) { return { key: "supplier-payments", x: x }; })); }), ents = c[0];
  var supName = {}; (rbGet("suppliers", []) || []).concat(list).forEach(function (s) { if (s && s.id) supName[s.id] = s.name; });
  if (!list.length && !ents.length && !msg) return null;
  function bringEntry(it) {
    var x = it.x, buy = it.key === "purchases";
    var nm = supName[x.supplierId] || "Supplier";
    if (!window.confirm(nm + ": " + (buy ? "kharid" : "adaigi") + " Rs " + rbMoney(x.amount) + " (" + rbDate(x.date) + ") wapas layein?")) return;
    var cur = rbGet(it.key, []) || [];
    if (cur.some(function (y) { return y && y.id === x.id; })) { setMsg("Ye pehle se maujood hai"); return; }
    window.rbClearing = true;
    try { localStorage.setItem(rbKey(it.key), JSON.stringify([x].concat(cur))); } catch (e) { window.rbClearing = false; setMsg("Wapas nahi aa saka"); return; }
    setMsg("Wapas aa gaya. App dobara khul rahi hai...");
    setTimeout(function () { location.reload(); }, 2500);
  }
  function bring(s) {
    if (!window.confirm(s.name + " ka khata (purana baqi Rs " + rbMoney(s.opening) + ") wapas layein?")) return;
    var cur = rbGet("suppliers", []) || [];
    if (cur.some(function (x) { return x && x.id === s.id; })) { setList(rbMissingSuppliers()); return; }
    window.rbClearing = true; /* app ki purani halat beech mein dobara na likhi jaye */
    try { localStorage.setItem(rbKey("suppliers"), JSON.stringify(cur.concat([s]))); } catch (e) { window.rbClearing = false; setMsg("Wapas nahi aa saka"); return; }
    setMsg(s.name + " wapas aa gaya. App dobara khul rahi hai...");
    setTimeout(function () { location.reload(); }, 2500);
  }
  return (
    <div style={{ marginTop: 14, paddingTop: 10, borderTop: "1px dashed #3A362C" }}>
      <div style={{ fontSize: 12, color: TC.cream, fontWeight: 700, marginBottom: 4 }}>Ghaib supplier data wapas layein</div>
      <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8 }}>Ye supplier pehle the (backup mein hain) magar ab list mein nahi. Wapas lane se kuch nahi mitta.</div>
      {list.map(function (s) {
        return (
          <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, background: "#2A2620", borderRadius: 8, padding: "8px 10px", marginBottom: 6 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, color: TC.cream, fontWeight: 700 }}>{s.name}</div>
              <div style={{ fontSize: 11, color: "#A39C8A" }}>Purana baqi Rs {rbMoney(s.opening)}{s.openingDate ? " · " + rbDate(s.openingDate) : ""}</div>
            </div>
            <button onClick={function () { bring(s); }} style={{ padding: "8px 12px", borderRadius: 8, border: "none", background: TC.success, color: TC.cream, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Wapas layein</button>
          </div>
        );
      })}
      {ents.length ? <div style={{ fontSize: 12, color: TC.cream, fontWeight: 700, margin: "10px 0 6px" }}>Ghaib supplier entries (kharid / adaigi)</div> : null}
      {ents.map(function (it) {
        var x = it.x, buy = it.key === "purchases";
        return (
          <div key={it.key + x.id} style={{ display: "flex", alignItems: "center", gap: 8, background: "#2A2620", borderRadius: 8, padding: "8px 10px", marginBottom: 6, borderLeft: "4px solid " + (buy ? TC.garden : TC.stamp) }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12.5, color: TC.cream, fontWeight: 700 }}>{supName[x.supplierId] || "Supplier"} · {buy ? "Kharid" : "Adaigi"} Rs {rbMoney(x.amount)}</div>
              <div style={{ fontSize: 11, color: "#A39C8A" }}>{rbDate(x.date)}{x.store ? " · " + (x.store === "rangpur" ? "Rangpur" : "Himmat") : ""}{buy && x.materialName ? " · " + rbQtyOf(x) + " " + (x.unit || "") + " " + x.materialName : ""}{!buy && x.note ? " · " + x.note : ""}</div>
            </div>
            <button onClick={function () { bringEntry(it); }} style={{ padding: "8px 12px", borderRadius: 8, border: "none", background: TC.success, color: TC.cream, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Wapas layein</button>
          </div>
        );
      })}
      {msg ? <div style={{ fontSize: 12, color: "#E8C9B8", marginTop: 6 }}>{msg}</div> : null}
    </div>
  );
}
/* ---------- DATA WAPSI (Version 275) ----------
   Clear data ya "Pichla backup wapas layein" se gum hua data wapas: is phone par pade backup (clear se pehle wala)
   aur cloud ki rozana copy (~bk) - sab mila kar jo entry abhi app mein nahi woh wapas (bill poore, wasooli ke sath).
   abhi wali koi entry kabhi nahi hatti. */
var RB_WAPSI_LISTS = ["sales", "gate-passes", "labourers", "labour-work", "labour-payments", "advances", "expenses", "cash-adjust", "cash-transfers", "parties", "party-log", "stock-log", "returns", "site-wastage", "wastage-log", "conversion-log", "suppliers", "purchases", "supplier-payments"];
var RB_WAPSI_COLL = { sales: "sales", "stock-log": "stockLog", suppliers: "suppliers", purchases: "purchases", "supplier-payments": "supplierPayments", advances: "advances", expenses: "expenses", "cash-transfers": "transfers", "cash-adjust": "cashAdjust", parties: "parties", "party-log": "partyLog", labourers: "labourers", "labour-work": "labourWork", "labour-payments": "labourPayments", "gate-passes": "gatePasses", "wastage-log": "wastageLog", "conversion-log": "conversionLog", returns: "returnLog", "site-wastage": "siteWaste" };
function rbWJ(s) { try { return typeof s === "string" ? JSON.parse(s) : s; } catch (e) { return null; } }
function rbWapsiSummary(get) {
  function arr(n) { var a = rbWJ(get(n)); return Array.isArray(a) ? a : []; }
  var sales = arr("sales"), baq = 0, top = 0;
  sales.forEach(function (s) { if (!s) return; baq += Math.max(0, Number(s.dues) || 0); top = Math.max(top, Number(s.serial) || 0); });
  return { bills: sales.length, baqaya: baq, lastBill: top, labour: arr("labour-work").length, labourPay: arr("labour-payments").length, expenses: arr("expenses").length, advances: arr("advances").length };
}
/* sab copies (is phone ke backup + cloud ki rozana copy) mila kar: jo entry abhi app mein nahi woh wapas.
   abhi wali (clear / restore ke baad ki nayi) entry kabhi nahi hatti; ek hi bill do copy mein ho to dono ki wasooli rahe */
function rbWapsiSources(st) {
  var out = [];
  try {
    var ks = []; for (var i = 0; i < localStorage.length; i++) ks.push(localStorage.key(i));
    ks.forEach(function (k) {
      if (!k || k.indexOf("raees-backup-") !== 0) return;
      var b = rbWJ(localStorage.getItem(k)); if (!b || typeof b !== "object") return;
      var d = null;
      if (b.data && (b.store || "himmat") === st) d = b.data;
      if (b.stores && b.stores[st]) d = b.stores[st];
      if (!d) return;
      var data = {}; Object.keys(d).forEach(function (n) { data[rbKeyFor(st, n)] = typeof d[n] === "string" ? d[n] : JSON.stringify(d[n]); });
      out.push({ id: "L" + k, label: "Is phone ka backup", at: Date.parse(b.at) || 0, day: String(b.at || "").slice(0, 10), data: data });
    });
  } catch (e) {}
  return out;
}
function rbWapsiPlan(st, sources, merge3) {
  var writes = {}, tombD = [], back = 0, backBy = {};
  var src = sources.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); }); /* nayi copy pehle */
  RB_WAPSI_LISTS.concat(["day-verify"]).forEach(function (n) {
    var k = rbKeyFor(st, n), acc = null;
    src.forEach(function (c) { var v = c.data[k]; if (typeof v !== "string") return; acc = acc === null ? v : merge3(null, acc, v); });
    if (acc === null) return;
    var C = localStorage.getItem(k);
    if (n === "day-verify") { var dv = merge3(null, C === null ? "{}" : C, acc); if (dv !== C) writes[k] = dv; return; }
    var out = merge3(null, C === null ? "[]" : C, acc);
    var Ca = rbWJ(C) || [], Oa = rbWJ(out);
    if (!Array.isArray(Oa) || !Array.isArray(Ca)) return;
    var cm = {}; Ca.forEach(function (x) { if (x && x.id != null) cm[String(x.id)] = 1; });
    Oa.forEach(function (x) { if (x && x.id != null && !cm[String(x.id)]) { back++; backBy[n] = (backBy[n] || 0) + 1; tombD.push(n + "|" + x.id); } });
    if (out !== C) writes[k] = out;
  });
  var mo = rbKeyFor(st, "material-opening"), moC = rbWJ(localStorage.getItem(mo));
  if (!moC || !Object.keys(moC).length) { for (var i = 0; i < src.length; i++) { var m = rbWJ(src[i].data[mo]); if (m && typeof m === "object" && Object.keys(m).length) { writes[mo] = JSON.stringify(m); break; } } }
  var sk = rbKeyFor(st, "sales"), fs = rbWJ(writes[sk] || localStorage.getItem(sk)), mx = 0, seen = {}, dup = [];
  if (Array.isArray(fs)) fs.forEach(function (s) { var x = Number(s && s.serial) || 0; if (!x || (s && s.isOpening)) return; mx = Math.max(mx, x); if (seen[x] && dup.indexOf(x) < 0) dup.push(x); seen[x] = 1; });
  var ns = Number(rbWJ(localStorage.getItem(rbKeyFor(st, "next-serial")))) || 1;
  if (mx + 1 > ns) writes[rbKeyFor(st, "next-serial")] = JSON.stringify(mx + 1);
  return { writes: writes, tombDel: tombD, back: back, backBy: backBy, dup: dup };
}
/* Version 276: Himmat store mein 11 Dec ko "Sab kuch" clear hua - app khulte hi khud (bina button) gum data wapas.
   har phone par: is phone ka backup (clear se pehle) + cloud ki rozana copy. sirf 11-12 Dec tak, har phone ek dafa. */
window.rbAutoWapsi = function (note) {
  var FLAG = "rbsync:auto-wapsi-himmat-1211", st = "himmat";
  if (localStorage.getItem(FLAG)) return;
  var d = new Date(), today = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  if (today > "2026-12-12") return;
  if (typeof window.rbCloudCopies !== "function" || typeof window.rbWapsiPut !== "function") return;
  if (document.querySelector("input:focus, textarea:focus, select:focus")) { setTimeout(function () { window.rbAutoWapsi(note); }, 20000); return; }
  window.rbCloudCopies().then(function (l) {
    var cloud = (l || []).map(function (cp) { return { id: "C" + cp.slot, at: cp.at, day: cp.day, data: cp.data }; });
    var all = rbWapsiSources(st).concat(cloud);
    if (!all.length) return;
    var plan = rbWapsiPlan(st, all, window.rbMerge3);
    try { localStorage.setItem(FLAG, JSON.stringify({ at: Date.now(), back: plan.back })); } catch (e) {}
    if (!plan.back && !Object.keys(plan.writes).length) return;
    try { localStorage.setItem("raees-backup-pre-wapsi-" + st, JSON.stringify(rbMakeBackupFor(st))); } catch (e) {}
    window.rbClearing = true;
    window.rbWapsiPut(plan.writes, [], plan.tombDel);
    var bb = plan.backBy;
    if (note) note("Himmat: " + (bb.sales || 0) + " bill, " + ((bb["labour-work"] || 0) + (bb["labour-payments"] || 0)) + " labour entry aur baqi " + Math.max(0, plan.back - (bb.sales || 0) - (bb["labour-work"] || 0) - (bb["labour-payments"] || 0)) + " entry wapas aa gayi. App dobara khul rahi hai...");
    setTimeout(function () { location.reload(); }, 6000);
  }).catch(function () {});
};
function RbDataWapsi() {
  var a = React.useState(null), copies = a[0], setCopies = a[1];
  var b = React.useState(""), msg = b[0], setMsg = b[1];
  var c = React.useState(false), busy = c[0], setBusy = c[1];
  var st = RB_STORE, stName = st === "rangpur" ? "Rangpur" : "Himmat";
  var local = rbWapsiSources(st);
  React.useEffect(function () {
    if (typeof window.rbCloudCopies !== "function") { setCopies([]); return; }
    window.rbCloudCopies().then(function (l) { setCopies((l || []).map(function (cp) { return { id: "C" + cp.slot, label: "Cloud copy", at: cp.at, day: cp.day, data: cp.data }; })); }).catch(function () { setCopies([]); });
  }, []);
  var all = local.concat(copies || []);
  function apply() {
    if (copies === null) { setMsg("Cloud ki copy aa rahi hai - thora intezar karein"); return; }
    if (!all.length) { setMsg("Koi backup ya cloud copy nahi mili"); return; }
    var plan = rbWapsiPlan(st, all, window.rbMerge3);
    if (!plan.back && !Object.keys(plan.writes).length) { setMsg("Koi gum entry nahi mili - sab pehle se app mein hai"); return; }
    var bb = plan.backBy;
    if (!window.confirm(stName + " store mein ye wapas aaye ga:\n\nBills " + (bb.sales || 0) + "\nLabour kaam " + (bb["labour-work"] || 0) + ", Labour adaigi " + (bb["labour-payments"] || 0) + ", Mazdoor " + (bb.labourers || 0) + "\nKharcha " + (bb.expenses || 0) + ", Advance " + (bb.advances || 0) + "\nGate pass " + (bb["gate-passes"] || 0) + ", Stock " + (bb["stock-log"] || 0) + "\n\nAbhi wali koi entry nahi mitti. Wapas layein?")) return;
    try { localStorage.setItem("raees-backup-pre-wapsi-" + st, JSON.stringify(rbMakeBackupFor(st))); } catch (e) {}
    window.rbClearing = true; /* app ki purani halat beech mein dobara na likhi jaye */
    try { window.rbWapsiPut(plan.writes, [], plan.tombDel); }
    catch (e) { window.rbClearing = false; setMsg("Data wapas nahi aa saka"); return; }
    setBusy(true);
    setMsg(plan.back + " entry wapas aa gayi" + (plan.dup.length ? ". Dhyan: in bill number par do bill hain (clear ke baad naye bill bhi 1 se bane): #" + plan.dup.join(", #") : "") + ". App dobara khul rahi hai...");
    setTimeout(function () { location.reload(); }, plan.dup.length ? 15000 : 4000);
  }
  var now = rbWapsiSummary(function (n) { return localStorage.getItem(rbKeyFor(st, n)); });
  function box(title, sm, color) {
    return (
      <div style={{ fontSize: 11.5, color: "#D8CDA9", lineHeight: 1.6 }}>
        <div style={{ fontSize: 12.5, color: color, fontWeight: 800 }}>{title}</div>
        Bills {sm.bills} (aakhri #{sm.lastBill}) · Baqaya Rs {rbMoney(sm.baqaya)}<br />
        Labour kaam {sm.labour} · Labour adaigi {sm.labourPay} · Kharcha {sm.expenses} · Advance {sm.advances}
      </div>
    );
  }
  return (
    <div style={{ marginTop: 14, paddingTop: 10, borderTop: "1px dashed #3A362C" }}>
      <div style={{ fontSize: 12.5, color: TC.cream, fontWeight: 800, marginBottom: 4 }}>Data wapsi ({stName} store) - gum hua data wapas</div>
      <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8 }}>Clear ya restore se gum hue bills (poore, wasooli ke sath), baqaya, labour khata, day book - is phone ke backup aur cloud ki rozana copy se. Abhi wali koi entry nahi mitti.</div>
      <div style={{ background: "#2A2620", borderRadius: 8, padding: 10, marginBottom: 8 }}>{box("Abhi app mein", now, TC.cream)}</div>
      {all.map(function (cp) {
        var sm = rbWapsiSummary(function (n) { return cp.data[rbKeyFor(st, n)]; });
        var tm = cp.at ? new Date(cp.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "";
        return <div key={cp.id} style={{ background: "#2A2620", borderRadius: 8, padding: 10, marginBottom: 8, borderLeft: "4px solid " + TC.success }}>{box(cp.label + ": " + rbDate(cp.day) + (tm ? " · " + tm : ""), sm, "#C9D6B8")}</div>;
      })}
      {copies === null ? <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8 }}>Cloud ki copy dhoond raha hai...</div> : null}
      <button disabled={busy || copies === null} onClick={apply} style={{ width: "100%", padding: "12px", borderRadius: 8, border: "none", background: TC.success, color: TC.cream, fontSize: 13, fontWeight: 800, cursor: "pointer", opacity: copies === null ? 0.6 : 1 }}>Sab gum data wapas layein</button>
      {msg ? <div style={{ fontSize: 12, color: "#E8C9B8", marginTop: 6 }}>{msg}</div> : null}
    </div>
  );
}
/* Admin ke liye alert: User ne bill edit kiya - pehle kya tha, ab kya hai (bill + gate pass) */
function RbEditAlerts(p) {
  var list = (p.alerts || []).filter(function (a) { return a && !a.seen; });
  var o = React.useState(false), open = o[0], setOpen = o[1];
  if (!list.length) return null;
  function itemLine(it) {
    var size = (it.length || it.width) ? (it.length || "") + (it.width ? " \u00d7 " + it.width : "") : "";
    return (it.desc || "Item") + " \u00b7 " + (it.qty || 0) + (size ? " \u00b7 " + size : "") + (Number(it.rate) ? " \u00d7 " + rbMoney(it.rate) : "");
  }
  function side(title, color, snap, gps) {
    return (
      <div style={{ flex: 1, minWidth: 240, background: TC.paper, borderRadius: 10, padding: 10, borderTop: "4px solid " + color }}>
        <div style={{ fontSize: 11, fontWeight: 800, color: color, marginBottom: 6, letterSpacing: 0.4 }}>{title}</div>
        {snap ? (
          <div>
            <div style={{ fontSize: 10.5, color: TC.inkSoft, marginBottom: 4 }}>Bill · {rbDate(snap.date)} · {snap.customerName}</div>
            {(snap.items || []).map(function (it, i) {
              return (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 11.5, color: TC.ink, padding: "3px 0", borderBottom: "1px dashed " + TC.paperLine }}>
                  <span style={{ minWidth: 0 }}>{itemLine(it)}</span><span className="rb-mono" style={{ fontWeight: 700, whiteSpace: "nowrap" }}>Rs {rbMoney(it.amount)}</span>
                </div>
              );
            })}
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 800, color: TC.ink, marginTop: 5 }}><span>Total bill</span><span className="rb-mono">Rs {rbMoney(snap.totalBill)}</span></div>
            {snap.discount ? <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: TC.inkSoft }}><span>Discount</span><span className="rb-mono">Rs {rbMoney(snap.discount)}</span></div> : null}
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: TC.inkSoft }}><span>Wasooli</span><span className="rb-mono">Rs {rbMoney(snap.advance)}</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: TC.inkSoft }}><span>Baqaya</span><span className="rb-mono">Rs {rbMoney(snap.dues)}</span></div>
          </div>
        ) : null}
        <div style={{ fontSize: 10.5, fontWeight: 800, color: TC.inkSoft, margin: "8px 0 3px" }}>GATE PASS</div>
        {gps === null ? <div style={{ fontSize: 11, color: TC.inkSoft }}>...</div> : (gps || []).length === 0 ? <div style={{ fontSize: 11, color: TC.inkSoft }}>Koi gate pass nahi</div> : (gps || []).map(function (g, i) {
          return (
            <div key={i} style={{ fontSize: 11, color: TC.ink, marginBottom: 4 }}>
              <b>#{g.no}</b> · {rbDate(g.date)}
              {(g.items || []).map(function (it, j) { return <div key={j} style={{ paddingLeft: 8 }}>{(it.desc || it.variant || "") + " \u00b7 " + (it.qty || 0)}</div>; })}
            </div>
          );
        })}
      </div>
    );
  }
  return (
    <div style={{ margin: "10px 12px 0", background: "#3A2A22", border: "2px solid " + TC.stamp, borderRadius: 12, padding: 10 }}>
      <button onClick={function () { setOpen(!open); }} style={{ width: "100%", background: "none", border: "none", padding: 0, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 13, color: TC.cream, fontWeight: 800, textAlign: "left" }}>{"\u26a0"} Alert: User ne {list.length} bill edit {list.length > 1 ? "kiye" : "kiya"}</span>
        <span style={{ fontSize: 12, color: "#E8C9B8", fontWeight: 700 }}>{open ? "Band karein" : "Dekhein"}</span>
      </button>
      {open ? list.map(function (a) {
        var tm = String(a.at || "");
        var tmTxt = rbDate(tm.slice(0, 10)) + " " + (tm ? new Date(tm).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "");
        if (a.kind === "fot") return (
          <div key={a.id} style={{ marginTop: 10, background: TC.appBg2, borderRadius: 10, padding: 10 }}>
            <div style={{ fontSize: 12.5, color: TC.cream, fontWeight: 800, marginBottom: 2 }}>Chhat fotwari · Bill #{a.serial} · {a.customerName}</div>
            <div style={{ fontSize: 11, color: "#E8C9B8", marginBottom: 8 }}>User {a.byName} ne set ki · {tmTxt}</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 120, background: TC.paper, borderRadius: 10, padding: 10, borderTop: "4px solid " + TC.concrete }}><div style={{ fontSize: 11, fontWeight: 800, color: TC.inkSoft }}>PEHLE</div><div className="rb-mono" style={{ fontSize: 16, fontWeight: 800, color: TC.ink }}>{rbMoney2(a.beforeFt)} sq ft</div></div>
              <div style={{ flex: 1, minWidth: 120, background: TC.paper, borderRadius: 10, padding: 10, borderTop: "4px solid " + TC.stamp }}><div style={{ fontSize: 11, fontWeight: 800, color: TC.stamp }}>AB</div><div className="rb-mono" style={{ fontSize: 16, fontWeight: 800, color: TC.ink }}>{rbMoney2(a.afterFt)} sq ft</div></div>
            </div>
            {a.billFt ? <div style={{ fontSize: 11.5, color: Number(a.afterFt) > Number(a.billFt) ? "#FF8A80" : "#C9D6B8", marginTop: 6, fontWeight: 700 }}>Bill fotwari {rbMoney2(a.billFt)} sq ft{Number(a.afterFt) > Number(a.billFt) ? " - labour fot bill se ziada!" : ""}</div> : null}
            <button onClick={function () { p.onSeen(a.id); }} style={{ width: "100%", marginTop: 8, padding: "10px", borderRadius: 8, border: "none", background: TC.success, color: TC.cream, fontSize: 12.5, fontWeight: 800, cursor: "pointer" }}>Dekh liya</button>
          </div>
        );
        return (
          <div key={a.id} style={{ marginTop: 10, background: TC.appBg2, borderRadius: 10, padding: 10 }}>
            <div style={{ fontSize: 12.5, color: TC.cream, fontWeight: 800, marginBottom: 2 }}>Bill #{a.serial} · {a.customerName}</div>
            <div style={{ fontSize: 11, color: "#E8C9B8", marginBottom: 8 }}>User {a.byName} ne edit kiya · {rbDate(tm.slice(0, 10))} {tm ? new Date(tm).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : ""}</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {side("PEHLE (edit se pehle)", TC.concrete, a.before, a.beforeGps)}
              {side("AB (edit ke baad)", TC.stamp, a.after, a.afterGps)}
            </div>
            <button onClick={function () { p.onSeen(a.id); }} style={{ width: "100%", marginTop: 8, padding: "10px", borderRadius: 8, border: "none", background: TC.success, color: TC.cream, fontSize: 12.5, fontWeight: 800, cursor: "pointer" }}>Dekh liya</button>
          </div>
        );
      }) : null}
    </div>
  );
}
function RbSuperDataTools(p) {
  var a = React.useState(0), step = a[0], setStep = a[1];
  var b = React.useState(""), pin1 = b[0], setPin1 = b[1];
  var c = React.useState(""), pin2 = c[0], setPin2 = c[1];
  var d = React.useState(""), msg = d[0], setMsg = d[1];
  var e = React.useState(""), rpin = e[0], setRpin = e[1];
  var f = React.useState(false), restoring = f[0], setRestoring = f[1];
  var bk = rbGetLocalBackup();
  function superPin() { return (rbGet("security", {}) || {}).superPin || ""; }
  function reset() { setStep(0); setPin1(""); setPin2(""); }
  function next1() { if (!pin1 || pin1 !== superPin()) { setMsg("Galat PIN"); setPin1(""); return; } setMsg(""); setStep(2); }
  var g = React.useState(RB_STORE), cst = g[0], setCst = g[1];
  var h = React.useState({}), sel = h[0], setSel = h[1];
  var picked = RB_CLEAR_PARTS.filter(function (x) { return sel[x[0]]; }).map(function (x) { return x[0]; });
  var allOn = picked.length === RB_CLEAR_PARTS.length;
  function doClear() {
    if (!pin2 || pin2 !== superPin() || pin1 !== pin2) { setMsg("Doosri dafa PIN galat - data saaf nahi hua"); reset(); return; }
    if (!picked.length) { setMsg("Pehle chunein kya saaf karna hai"); reset(); return; }
    var backup = rbMakeBackupFor(cst);
    try { localStorage.setItem("raees-backup-" + cst, JSON.stringify(backup)); } catch (e) {}
    window.rbClearing = true;
    rbClearStoreParts(cst, picked);
    setRestoring(true);
    setMsg((cst === "rangpur" ? "Rangpur" : "Himmat") + " store: " + RB_CLEAR_PARTS.filter(function (x) { return sel[x[0]]; }).map(function (x) { return x[1]; }).join(", ") + " saaf ho gaya. Backup isi phone par hai. App dobara khul rahi hai...");
    setTimeout(function () { location.reload(); }, 5000);
  }
  function restore(backup) {
    if (backup && backup.stores) { var sd = backup.stores[RB_STORE]; if (!sd) { setMsg("Is backup mein is store ka data nahi"); return; } backup = { at: backup.at, store: RB_STORE, data: sd }; }
    if (!backup || !backup.data) { setMsg("Backup sahi nahi"); return; }
    if (backup.store && backup.store !== RB_STORE) { setMsg("Ye backup " + (backup.store === "rangpur" ? "Rangpur" : "Himmat") + " store ka hai - pehle wo store kholein"); return; }
    if (!window.confirm("Backup (" + rbDate(String(backup.at).slice(0, 10)) + ") ka data wapas layein? Abhi wala data us se badal jaye ga.")) return;
    Object.keys(backup.data).forEach(function (k) { localStorage.setItem(rbKey(k), backup.data[k]); });
    setRestoring(true); setMsg("Data wapas aa raha hai... thora intezar karein");
    setTimeout(function () { location.reload(); }, 6000);
  }
  function restoreLocal() { if (rpin !== superPin()) { setMsg("Galat PIN"); setRpin(""); return; } setRpin(""); restore(bk); }
  function restoreFile(ev) {
    var file = ev.target.files && ev.target.files[0]; if (!file) return;
    if (rpin !== superPin()) { setMsg("Pehle Super Admin PIN darj karein"); ev.target.value = ""; return; }
    var rd = new FileReader();
    var pinNow = rpin;
    rd.onload = function () { var obj = null; try { obj = JSON.parse(rd.result); } catch (x) { setMsg("File sahi nahi"); return; } setRpin("");
      if (obj && obj.enc) { setMsg("Backup khul raha hai..."); rbDecryptBackup(obj, pinNow).then(function (plain) { restore(plain); }).catch(function () { setMsg("Ye backup is PIN se nahi khula (shayad purane PIN se bana tha)"); }); return; }
      restore(obj); };
    rd.readAsText(file); ev.target.value = "";
  }
  var inp = { width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: 8, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 16, letterSpacing: 4, textAlign: "center", marginBottom: 8 };
  var red = { width: "100%", padding: "11px", borderRadius: 8, border: "none", background: TC.stamp, color: TC.cream, fontSize: 13, fontWeight: 700, cursor: "pointer" };
  var ghost = { width: "100%", padding: "10px", borderRadius: 8, border: "1.5px solid #6B6656", background: "transparent", color: "#D8CDA9", fontSize: 12.5, fontWeight: 700, cursor: "pointer", marginTop: 6 };
  return (
    <div style={{ background: TC.appBg2, borderRadius: 8, padding: 12 }}>
      <div style={{ fontSize: 12, color: TC.cream, fontWeight: 700, marginBottom: 8 }}>Data (sirf Super Admin)</div>
      <div style={{ marginBottom: 12 }}><RbDataWapsi /></div>
      {step === 0 ? (
        <div style={{ background: "#2A2620", borderRadius: 8, padding: 10 }}>
          <div style={{ fontSize: 12.5, color: TC.cream, fontWeight: 700, marginBottom: 6 }}>Data saaf karein (Clear data)</div>
          <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 6 }}>Kis store ka?</div>
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
            {RB_STORES.map(function (o) { var on = cst === o[0]; return <button key={o[0]} type="button" onClick={function () { setCst(o[0]); }} style={{ flex: 1, padding: "9px", borderRadius: 8, border: "2px solid " + (on ? TC.amber : "#3A362C"), background: on ? TC.amber : "transparent", color: on ? TC.ink : "#D8CDA9", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>{o[1]} Store</button>; })}
          </div>
          <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 6 }}>Kya saaf karna hai? (sirf jis par tick ho wohi saaf hoga, phir wahin se naya shuru)</div>
          <label style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 4px", color: TC.cream, fontSize: 13, fontWeight: 700, borderBottom: "1px solid #3A362C", cursor: "pointer" }}>
            <input type="checkbox" checked={allOn} onChange={function (ev) { var n = {}; if (ev.target.checked) RB_CLEAR_PARTS.forEach(function (x) { n[x[0]] = true; }); setSel(n); }} style={{ width: 18, height: 18, accentColor: TC.stamp }} /> Sab kuch
          </label>
          {RB_CLEAR_PARTS.map(function (x) {
            return (
              <label key={x[0]} style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "7px 4px", color: TC.cream, fontSize: 13, cursor: "pointer" }}>
                <input type="checkbox" checked={!!sel[x[0]]} onChange={function (ev) { var n = Object.assign({}, sel); n[x[0]] = ev.target.checked; setSel(n); }} style={{ width: 18, height: 18, marginTop: 1, accentColor: TC.stamp }} />
                <span><b>{x[1]}</b>{x[2] ? <span style={{ display: "block", fontSize: 10.5, color: "#A39C8A" }}>{x[2]}</span> : null}</span>
              </label>
            );
          })}
          <button disabled={!picked.length} onClick={function () { setMsg(""); setStep(1); }} style={{ width: "100%", marginTop: 8, padding: "12px", borderRadius: 8, border: "1.5px solid " + TC.stamp, background: picked.length ? TC.stamp : "transparent", color: TC.cream, fontSize: 13, fontWeight: 700, cursor: picked.length ? "pointer" : "not-allowed", opacity: picked.length ? 1 : 0.5 }}>Saaf karein ({picked.length})</button>
        </div>
      ) : null}
      {step === 1 ? (
        <div style={{ background: "#3A2A22", borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: "#E8C9B8", marginBottom: 8 }}>Super Admin PIN darj karein (1/2)</div>
          <input type="password" inputMode="numeric" maxLength={6} value={pin1} onChange={function (ev) { setPin1(ev.target.value.replace(/\D/g, "")); }} style={inp} />
          <button onClick={next1} style={red}>Aage</button>
          <button onClick={reset} style={ghost}>Cancel</button>
        </div>
      ) : null}
      {step === 2 ? (
        <div style={{ background: "#3A2A22", borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: "#E8C9B8", marginBottom: 8 }}>Pakka? {cst === "rangpur" ? "Rangpur" : "Himmat"} Store ka ye saaf ho jaye ga: <b>{RB_CLEAR_PARTS.filter(function (x) { return sel[x[0]]; }).map(function (x) { return x[1]; }).join(", ")}</b>. Dobara Super Admin PIN darj karein (2/2)</div>
          <input type="password" inputMode="numeric" maxLength={6} value={pin2} onChange={function (ev) { setPin2(ev.target.value.replace(/\D/g, "")); }} style={inp} />
          <button disabled={restoring} onClick={doClear} style={red}>Haan, saaf karein</button>
          <button onClick={reset} style={ghost}>Cancel</button>
        </div>
      ) : null}
      <div style={{ marginTop: 14, paddingTop: 10, borderTop: "1px dashed #3A362C" }}>
        <div style={{ fontSize: 12, color: TC.cream, fontWeight: 700, marginBottom: 6 }}>Recover data (data wapas layein)</div>
        <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8 }}>{bk ? ("Is phone par backup mehfooz hai: " + rbDate(String(bk.at).slice(0, 10))) : "Is phone par abhi koi backup nahi."} Abhi ka backup file bhi download kar sakte hain.</div>
        <input type="password" inputMode="numeric" maxLength={6} value={rpin} onChange={function (ev) { setRpin(ev.target.value.replace(/\D/g, "")); }} placeholder="Super Admin PIN" style={Object.assign({}, inp, { fontSize: 14, letterSpacing: 2 })} />
        {bk ? <button disabled={restoring} onClick={restoreLocal} style={red}>Pichla backup wapas layein</button> : null}
        <label style={Object.assign({}, ghost, { display: "block", textAlign: "center", boxSizing: "border-box" })}>Backup file se wapas layein<input type="file" accept=".json,application/json" onChange={restoreFile} style={{ display: "none" }} /></label>
        <button onClick={function () { if (rpin !== superPin()) { setMsg("Backup ke liye pehle upar Super Admin PIN darj karein"); return; } var pn = rpin; setRpin(""); setMsg("Mehfooz backup ban raha hai..."); rbDownloadSafeBackup(pn, setMsg); }} style={Object.assign({}, red, { background: TC.success, marginTop: 6 })}>Backup download (mehfooz, taala-band)</button>
      </div>
      <RbMissingSuppliers />
      {msg ? <div style={{ fontSize: 12, color: "#E8C9B8", marginTop: 8 }}>{msg}</div> : null}
    </div>
  );
}
/* Settings: Labour - naya banda aur rate (Labour page par sirf bandon ki list) */
function RbLabourSettings(p) {
  var t = p.t;
  var b = React.useState(false), adding = b[0], setAdding = b[1];
  var n1 = React.useState(""), nm = n1[0], setNm = n1[1];
  var n2 = React.useState(""), mob = n2[0], setMob = n2[1];
  var n3 = React.useState(""), newOb = n3[0], setNewOb = n3[1];
  var n4 = React.useState("due"), newObDir = n4[0], setNewObDir = n4[1];
  var n5 = React.useState([]), newKinds = n5[0], setNewKinds = n5[1];
  var inp = { width: "100%", boxSizing: "border-box", padding: "9px 10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 13.5 };
  return (
    <div>
      {adding ? (
        <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 12 }}>
          <input value={nm} onChange={function (e) { setNm(e.target.value); }} placeholder={t("labourerName")} style={Object.assign({}, inp, { marginBottom: 6 })} />
          <input type="tel" value={mob} onChange={function (e) { setMob(e.target.value); }} placeholder="03xx xxxxxxx" style={Object.assign({}, inp, { marginBottom: 8 })} />
          <div style={{ fontSize: 10.5, color: "#A39C8A", marginBottom: 5 }}>{t("labourPickKinds")}</div>
          <div style={{ marginBottom: 8 }}><LabourKindChips t={t} value={newKinds} onChange={setNewKinds} /></div>
          <div style={{ fontSize: 10.5, color: "#A39C8A", marginBottom: 5 }}>{t("openingBalance")}</div>
          <OpeningDirPicker value={newObDir} onChange={setNewObDir} dueLabel={t("openingSuppDue")} advLabel={t("openingSuppAdv")} />
          <input type="number" inputMode="decimal" value={newOb} onChange={function (e) { setNewOb(e.target.value); }} placeholder={t("openingAmount")} style={Object.assign({}, inp, { marginBottom: 8 })} />
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={function () { p.onAddLabourer(nm, mob, newOb, newObDir, rbToday(), newKinds); setNm(""); setMob(""); setNewOb(""); setNewObDir("due"); setNewKinds([]); setAdding(false); }} disabled={!nm.trim()} style={{ flex: 1, padding: "9px", borderRadius: 7, border: "none", background: nm.trim() ? TC.garden : "#4A4638", color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: nm.trim() ? "pointer" : "not-allowed" }}>{t("save")}</button>
            <button onClick={function () { setAdding(false); }} style={{ flex: 1, padding: "9px", borderRadius: 7, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>{t("cancel")}</button>
          </div>
        </div>
      ) : (
        <button onClick={function () { setAdding(true); }} style={{ width: "100%", marginBottom: 12, padding: "10px", borderRadius: 8, border: "1.5px dashed " + TC.concrete, background: "transparent", color: "#A39C8A", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>+ {t("addLabourer")}</button>
      )}
      {(p.labourers || []).length && p.onRename && p.onSetKinds ? (
        <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 10 }}>
          <div style={{ fontSize: 11.5, color: TC.cream, fontWeight: 700, marginBottom: 8 }}>Bande ka naam / kaam tabdeel karein</div>
          {(p.labourers || []).map(function (lb) { return <RbLabourEditRow key={lb.id} t={t} lb={lb} onRename={p.onRename} onSetKinds={p.onSetKinds} />; })}
        </div>
      ) : null}
      <LabourConfigCard t={t} labourers={p.labourers || []} config={p.labourConfig} onSave={p.onSaveConfig} />
    </div>
  );
}
/* Super Admin: har bande ka naam, mobile aur kaam (Garder bharai, Slab bharai, Ring bandai, Chhat fitting) badlein */
function RbLabourEditRow(p) {
  var t = p.t, lb = p.lb;
  var a = React.useState(false), open = a[0], setOpen = a[1];
  var b = React.useState(lb.name || ""), nm = b[0], setNm = b[1];
  var c = React.useState(lb.mobile || ""), mob = c[0], setMob = c[1];
  var d = React.useState(labourKindsOf(lb)), ks = d[0], setKs = d[1];
  var inp = { width: "100%", boxSizing: "border-box", padding: "9px 10px", borderRadius: 7, border: "2px solid #3A362C", background: "transparent", color: TC.cream, fontSize: 13.5, marginBottom: 6 };
  function start() { setNm(lb.name || ""); setMob(lb.mobile || ""); setKs(labourKindsOf(lb)); setOpen(true); }
  function save() { if (!nm.trim()) return; p.onRename(lb.id, nm.trim(), mob); p.onSetKinds(lb.id, ks); setOpen(false); }
  var cur = labourKindsOf(lb);
  return (
    <div style={{ borderTop: "1px solid #3A362C", padding: "8px 0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: TC.cream }}>{lb.name}</div>
          <div style={{ fontSize: 10.5, color: "#A39C8A" }}>Kaam: {cur.length ? cur.map(function (k) { return t(labourKind(k).labelKey); }).join(", ") : "-"}</div>
        </div>
        {open ? null : <button onClick={start} style={{ padding: "6px 12px", borderRadius: 7, border: "none", background: TC.amber, color: TC.ink, fontSize: 12, fontWeight: 700, cursor: "pointer", flexShrink: 0 }}>Tabdeel</button>}
      </div>
      {open ? (
        <div style={{ marginTop: 8 }}>
          <input value={nm} onChange={function (e) { setNm(e.target.value); }} placeholder={t("labourerName")} style={inp} />
          <input type="tel" value={mob} onChange={function (e) { setMob(e.target.value); }} placeholder="03xx xxxxxxx" style={inp} />
          <div style={{ fontSize: 10.5, color: "#A39C8A", marginBottom: 5 }}>{t("labourPickKinds")}</div>
          <div style={{ marginBottom: 8 }}><LabourKindChips t={t} value={ks} onChange={setKs} /></div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={save} disabled={!nm.trim()} style={{ flex: 2, padding: "9px", borderRadius: 7, border: "none", background: nm.trim() ? TC.success : "#4A4638", color: TC.cream, fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>Save</button>
            <button onClick={function () { setOpen(false); }} style={{ flex: 1, padding: "9px", borderRadius: 7, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>Cancel</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
/* Entry hifazat: jo entry kisi list se hati - Super Admin dekhe aur wapas laye */
var RB_GONE_NAMES = { "sales": "Bill", "expenses": "Kharcha", "advances": "Advance", "cash-transfers": "Cash transfer", "cash-adjust": "Cash adjust", "labour-work": "Labour kaam", "labour-payments": "Labour payment", "labourers": "Labour", "purchases": "Supplier kharid", "supplier-payments": "Supplier payment", "suppliers": "Supplier", "stock-log": "Stock", "gate-passes": "Gate pass", "returns": "Wapsi", "parties": "Party", "party-log": "Party lain-dain", "site-wastage": "Site wastage", "wastage-log": "Wastage", "conversion-log": "Conversion" };
function rbGoneWhat(r) {
  var k = String(r.key || ""), st = k.indexOf("rb2:rangpur:") === 0 ? "Rangpur" : "Himmat";
  var nm = k.replace(/^rb2:(rangpur:)?/, "");
  return (RB_GONE_NAMES[nm] || nm) + " · " + st;
}
function rbGoneDesc(x) {
  if (!x) return "";
  var parts = [];
  if (x.serial != null && x.serial !== "") parts.push("#" + x.serial);
  var nm = x.customerName || x.name || x.supplierName || x.labourerName || x.toName || x.byName || "";
  if (nm) parts.push(nm);
  var d = x.note || x.desc || x.detail || x.reason || "";
  if (d) parts.push(String(d).slice(0, 40));
  var amt = x.totalBill != null ? x.totalBill : (x.amount != null ? x.amount : null);
  if (amt != null) parts.push("Rs " + rbMoney(amt));
  else if (x.qty != null) parts.push("Qty " + x.qty);
  if (x.date) parts.push(rbDate(x.date));
  return parts.join(" · ");
}
function RbGonePanel() {
  var a = React.useState("wapas"), tab = a[0], setTab = a[1];
  var b = React.useState(0), tick = b[0], setTick = b[1];
  var api = window.rbGone;
  if (!api) return <div style={{ fontSize: 12.5, color: TC.concrete }}>Cloud se judne ke baad ye list nazar aaye gi.</div>;
  var all = api.list().slice().reverse();
  var auto = all.filter(function (r) { return r.st === "wapas" && r.item; });
  var dels = all.filter(function (r) { return r.how === "delete" && r.item && !api.present(r.key, r.item.id); });
  var seen = {}; dels = dels.filter(function (r) { var k = r.key + "|" + r.item.id; if (seen[k]) return false; seen[k] = 1; return true; });
  var list = tab === "wapas" ? auto : dels;
  function when(ms) { try { var d = new Date(ms); return rbDate(isoOf(d)) + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); } catch (e) { return ""; } }
  function restore(r) {
    if (!window.confirm(rbGoneWhat(r) + "\n" + rbGoneDesc(r.item) + "\n\nYe entry wapas lani hai?")) return;
    api.restore(r.id); setTick(tick + 1);
    setTimeout(function () { location.reload(); }, 900);
  }
  var pill = function (on) { return { flex: 1, padding: "8px 6px", borderRadius: 8, border: "1.5px solid " + (on ? TC.amber : "#3A362C"), background: on ? TC.amber : "transparent", color: on ? TC.ink : "#D8CDA9", fontSize: 12, fontWeight: 700, cursor: "pointer" }; };
  return (
    <div>
      <div style={{ fontSize: 12, color: TC.concrete, marginBottom: 8, lineHeight: 1.45 }}>Jo entry bina delete kiye ghaib ho, woh khud wapas aa jati hai. Jo delete ki gayi hon, woh yahan se wapas la sakte hain.</div>
      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
        <button onClick={function () { setTab("wapas"); }} style={pill(tab === "wapas")}>Khud wapas aayi ({auto.length})</button>
        <button onClick={function () { setTab("del"); }} style={pill(tab === "del")}>Delete ki gayi ({dels.length})</button>
      </div>
      {list.length === 0 ? <div style={{ fontSize: 12.5, color: TC.concrete, padding: "6px 2px" }}>Koi entry nahi</div> : list.slice(0, 200).map(function (r) {
        return (
          <div key={r.id} style={{ display: "flex", gap: 8, alignItems: "center", padding: "7px 2px", borderBottom: "1px solid #2E2A22" }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: TC.cream }}>{rbGoneWhat(r)}</div>
              <div style={{ fontSize: 11.5, color: "#D8CDA9", wordBreak: "break-word" }}>{rbGoneDesc(r.item)}</div>
              <div style={{ fontSize: 10.5, color: TC.concrete }}>{tab === "wapas" ? "Ghaib hui " + when(r.at) + " · wapas " + when(r.back) : "Delete " + when(r.at)}</div>
            </div>
            {tab === "del" ? <button onClick={function () { restore(r); }} style={{ padding: "7px 10px", borderRadius: 7, border: "none", background: TC.success, color: TC.cream, fontSize: 12, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>Wapas lao</button> : <span style={{ fontSize: 11, color: "#7FD39A", fontWeight: 700 }}>&#10003; Wapas</span>}
          </div>
        );
      })}
    </div>
  );
}
function SettingsTab(p) {
  var t = p.t, lang = p.lang, role = p.role, onLang = p.onLang, onRole = p.onRole, onClear = p.onClear, activityLog = p.activityLog; var permissions = p.permissions || DEFAULT_PERMISSIONS, onTogglePermission = p.onTogglePermission; var security = p.security || {}, onSetUserPin = p.onSetUserPin; var nextSerial = p.nextSerial, onSetNextSerial = p.onSetNextSerial; var onSetAdminPin = p.onSetAdminPin; var onLockDevice = p.onLockDevice;
  var a = React.useState(false), confirming = a[0], setConfirming = a[1];
  return (
    <div style={{ padding: "14px 14px 4px", display: "flex", flexDirection: "column", gap: 18 }}>
      {p.stockExtras ? <div>{p.stockExtras}</div> : null}
      {role === "admin" && rbIsSuper() && p.superData ? (
        <button onClick={function () { window.dispatchEvent(new Event("rb-open-trash")); setTimeout(function () { var el = document.getElementById("rb-trash"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); }} style={{ width: "100%", padding: "13px", borderRadius: 10, border: "none", background: "#B0262B", color: "#fff", fontSize: 14, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <Ico name="trash" size={16} color="#fff" /> Recycle Bin ({(p.superData.trash || []).length}) - Wapas layein / Reback
        </button>
      ) : null}
      {role === "admin" && rbIsSuper() ? (
        <SettingsBlock icon={<Ico name="history" size={16} color={TC.cream} />} title="Entry Hifazat - koi entry gum na ho">
          <RbGonePanel />
        </SettingsBlock>
      ) : null}
      {role === "admin" && onSetNextSerial ? (
        <SettingsBlock icon={<Ico name="receipt" size={16} color={TC.cream} />} title={t("nextBillNo")}>
          <NextSerialSetter t={t} nextSerial={nextSerial} onSet={onSetNextSerial} />
        </SettingsBlock>
      ) : null}
      {role === "admin" ? null : (
      <SettingsBlock icon={<Ico name="usercog" size={16} color={TC.cream} />} title="Fingerprint Login">
        <RbBioSetting role={role} />
      </SettingsBlock>
      )}
      <SettingsBlock icon={<Ico name="globe" size={16} color={TC.cream} />} title={t("language")}>
        <div style={{ display: "flex", gap: 8 }}>
          {[["en", "English"], ["ur", "اردو"]].map(function (o) {
            var id = o[0], label = o[1], on = lang === id;
            return (
              <button key={id} onClick={function () { onLang(id); }} style={{
                flex: 1, padding: "10px", borderRadius: 8, border: "2px solid " + (on ? TC.stamp : "#3A362C"),
                background: on ? TC.stamp : "transparent", color: on ? TC.cream : "#A39C8A",
                fontSize: 13, fontWeight: 600, cursor: "pointer"
              }}>{label}</button>
            );
          })}
        </div>
      </SettingsBlock>

      {role === "admin" && p.onSaveCatNames ? (
        <SettingsBlock icon={<Ico name="pkg" size={16} color={TC.cream} />} title={t("catNamesTitle")}>
          <CatNamesSetter t={t} names={p.catNames} onSave={p.onSaveCatNames} />
        </SettingsBlock>
      ) : null}

      {window.RB_LOCK_ROLE ? null : (
      <SettingsBlock icon={<Ico name="usercog" size={16} color={TC.cream} />} title={t("role")}>
        <div style={{ display: "flex", gap: 8 }}>
          {[["admin", t("admin")], ["accountant", t("accountant")]].map(function (o) {
            var id = o[0], label = o[1], on = role === id;
            return (
              <button key={id} onClick={function () { onRole(id); }} style={{
                flex: 1, padding: "10px", borderRadius: 8, border: "2px solid " + (on ? TC.slab : "#3A362C"),
                background: on ? TC.slab : "transparent", color: on ? TC.cream : "#A39C8A",
                fontSize: 13, fontWeight: 600, cursor: "pointer"
              }}>{label}</button>
            );
          })}
        </div>
      </SettingsBlock>
      )}

      {role === "admin" && rbIsSuper() && p.labourSettings ? (
        <SettingsBlock icon={<Ico name="usercog" size={16} color={TC.cream} />} title="Labour (naya banda, kaam aur rate) - Super Admin">
          <RbLabourSettings t={t} labourers={p.labourSettings.labourers} labourConfig={p.labourSettings.labourConfig} onSaveConfig={p.labourSettings.onSaveConfig} onAddLabourer={p.labourSettings.onAddLabourer} onRename={p.labourSettings.onRename} onSetKinds={p.labourSettings.onSetKinds} />
        </SettingsBlock>
      ) : null}
      {role === "admin" ? ( <SettingsBlock icon={<Ico name="usercog" size={16} color={TC.cream} />} title={t("permissions")}> <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 4 }}>{t("permissionsHint")}</div> <div style={{ background: TC.appBg2, borderRadius: 8, padding: "2px 10px" }}> <PermissionCheckRow label={t("userCanTabSale")} checked={permissions.tabSale !== false} onChange={function (v) { onTogglePermission("tabSale", v); }} /> <PermissionCheckRow label={t("userCanTabBills")} checked={permissions.tabBills !== false} onChange={function (v) { onTogglePermission("tabBills", v); }} /> <PermissionCheckRow label={t("userCanTabGatePass")} checked={permissions.tabGatePass !== false} onChange={function (v) { onTogglePermission("tabGatePass", v); }} /> <PermissionCheckRow label={t("userCanTabDues")} checked={permissions.tabDues !== false} onChange={function (v) { onTogglePermission("tabDues", v); }} /> <PermissionCheckRow label={t("userCanStockAdd")} checked={permissions.stockAdd} onChange={function (v) { onTogglePermission("stockAdd", v); }} /> <PermissionCheckRow label={t("userCanSupplier")} checked={permissions.supplier} onChange={function (v) { onTogglePermission("supplier", v); }} /> <PermissionCheckRow label={t("userCanLabour")} checked={permissions.labour} onChange={function (v) { onTogglePermission("labour", v); }} /> <PermissionCheckRow label={t("userCanReports")} checked={permissions.reports} onChange={function (v) { onTogglePermission("reports", v); }} /> <PermissionCheckRow label={t("userCanWastage")} checked={permissions.wastage} onChange={function (v) { onTogglePermission("wastage", v); }} /> <PermissionCheckRow label={t("userCanEditSale")} checked={permissions.editSale} onChange={function (v) { onTogglePermission("editSale", v); }} /> <PermissionCheckRow label={t("userCanGatePass")} checked={permissions.gatePass} onChange={function (v) { onTogglePermission("gatePass", v); }} /> <PermissionCheckRow label={t("userCanBillsSummary")} checked={permissions.billsSummary} onChange={function (v) { onTogglePermission("billsSummary", v); }} /> </div> </SettingsBlock> ) : null} {role === "admin" ? (
        <SettingsBlock icon={<Ico name="usercog" size={16} color={TC.cream} />} title="PIN Security">
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {rbIsSuper() || !security.superPin ? <AdminPinSetter security={security} onSetPin={onSetAdminPin} /> : null}
            {rbIsSuper() || !security.superPin ? <UserPinSetter security={security} onSetPin={onSetUserPin} /> : <div style={{ fontSize: 11, color: "#A39C8A" }}>PIN badalna aur naya User banana sirf Super Admin kar sakta hai.</div>}
            {p.onSetSuperPin && (rbIsSuper() || !security.superPin) ? <SuperPinSetter security={security} onSetPin={p.onSetSuperPin} /> : null}
            {p.onSetPeople ? <RbPeopleManager security={security} onSave={p.onSetPeople} /> : null}
            
          </div>
        </SettingsBlock>
      ) : null}

            {role === "admin" && onLockDevice ? (
        <SettingsBlock icon={<Ico name="usercog" size={16} color={TC.cream} />} title="Device Security">
          {security.adminPin ? (
            <div>
              <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8 }}>
                Ye phone jis worker ke pas rahega, us pe Admin access poori tarah band karne ke liye ye device lock kar dein — is ke baad is phone par sirf User PIN kaam karega, Admin PIN nahi (Admin PIN se bhi wapas unlock kiya ja sakta hai).
              </div>
              <button onClick={function () { if (window.confirm("Is device ko sirf User tak mehdood kar dein? Is phone par Admin PIN se login nahi ho sakega jab tak aap Admin PIN se dobara unlock na karein.")) onLockDevice(); }} style={{
                width: "100%", padding: "10px", borderRadius: 8, border: "1.5px solid " + TC.stamp,
                background: "transparent", color: TC.stamp, fontSize: 12.5, fontWeight: 600, cursor: "pointer"
              }}>Is device ko sirf User tak mehdood karein</button>
            </div>
          ) : (
            <div style={{ fontSize: 11, color: "#A39C8A" }}>
              Pehle upar Admin PIN set karein — device lock karne ke baad usi Admin PIN se dobara unlock hota hai, is liye PIN set kiye baghair lock karna mumkin nahi.
            </div>
          )}
        </SettingsBlock>
      ) : null}

      {role === "admin" ? (
        <SettingsBlock icon={<Ico name="history" size={16} color={TC.cream} />} title={t("activityLog")}>
          {activityLog.length === 0 ? (
            <div style={{ fontSize: 11.5, color: TC.concrete, textAlign: "center", padding: "10px 0" }}>{t("noActivityYet")}</div>
          ) : (
            <div style={{ maxHeight: 220, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
              {activityLog.slice(0, 60).map(function (e) {
                return (
                  <div key={e.id} style={{ background: TC.appBg2, borderRadius: 7, padding: "7px 10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontSize: 11.5, color: TC.cream }}>{t(ACTION_LABELS[e.type] || e.type)}</div>
                      <div style={{ fontSize: 10, color: "#8B8577", marginTop: 1 }}>{e.detail}</div>
                    </div>
                    <div style={{ textAlign: "end" }}>
                      <div style={{ fontSize: 9, fontWeight: 700, color: e.role === "admin" ? TC.stamp : TC.slab }}>{e.role === "admin" ? t("admin") : t("accountant")}</div>
                      <div style={{ fontSize: 9, color: "#6B6656", marginTop: 1 }}>{rbDate(e.date)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SettingsBlock>
      ) : null}

      <div style={{ background: TC.appBg2, borderRadius: 8, padding: 12, fontSize: 11.5, color: "#A39C8A" }}>{t("dataShared")}</div>

      {role === "admin" && rbIsSuper() && p.superData ? <RbLostWasooli d={p.superData} log={p.activityLog} /> : null}
      {role === "admin" && rbIsSuper() && p.superData ? <RbSuperRecords d={p.superData} /> : null}
      {role === "admin" && rbIsSuper() && p.superData ? <RbSuperTrash d={p.superData} /> : null}
      {role === "admin" && rbIsSuper() ? <RbSuperDataTools onClear={onClear} /> : null}
    </div>
  );
}

/* ---------- Super Admin: gum hui wasooli - Activity log mein likhi hai magar kisi bill mein nahi ---------- */
function rbParseWasooliLog(e) {
  if (!e || e.type !== "payment_collected") return null;
  var amt = Number(e.amount);
  var nm = String(e.detail || "");
  var m = nm.match(/^(.*?)\s+—\s+Rs\s+([0-9,\.]+)\s*$/);
  if (!(amt > 0) && m) amt = Number(String(m[2]).replace(/,/g, "")) || 0;
  if (!(amt > 0)) return null;
  return { id: e.id, name: m ? m[1].trim() : nm, amount: amt, date: e.payDate || e.date, at: e.createdAt || "", role: e.role, byName: e.byName || "", saleId: e.saleId || "", serial: e.serial };
}
function RbLostWasooli(p) {
  var d = p.d;
  var op = React.useState(false), open = op[0], setOpen = op[1];
  var pk = React.useState({}), pick = pk[0], setPick = pk[1];
  var sales = (d.colls && d.colls.sales && d.colls.sales.list) || [];
  var people = rbMakeBooks().filter(function (b) { return b.name; });
  var lost = React.useMemo(function () {
    var logs = (p.log || []).map(rbParseWasooliLog).filter(Boolean);
    /* har customer + raqam: log mein kitni dafa, bill mein kitni dafa */
    var have = {};
    sales.forEach(function (s) { (s.payments || []).forEach(function (py) { if (py.fromAdvance || !(Number(py.amount) > 0)) return; var k = rbCustKey(s.customerName) + "|" + Math.round(Number(py.amount)); (have[k] = have[k] || []).push(py); }); });
    var out = [];
    logs.slice().sort(function (m, n) { return String(m.at).localeCompare(String(n.at)); }).forEach(function (x) {
      var k = rbCustKey(x.name) + "|" + Math.round(x.amount);
      if (have[k] && have[k].length) { have[k].shift(); return; }
      out.push(x);
    });
    return out.reverse();
  }, [p.log, sales]);
  function billsOf(x) { var k = rbCustKey(x.name); return sales.filter(function (s) { return !s.isOpening && rbCustKey(s.customerName) === k; }).sort(function (m, n) { return (Number(n.serial) || 0) - (Number(m.serial) || 0); }); }
  function restore(x, saleId, who) {
    var s0 = null; sales.forEach(function (s) { if (s.id === saleId) s0 = s; }); if (!s0) return;
    var bk = null; people.forEach(function (b) { if (b.key === who) bk = b; });
    var pay = { id: "rw" + x.id, amount: x.amount, discount: 0, date: x.date, by: bk ? bk.role : (x.role || "admin"), byName: bk ? bk.name : x.byName, note: "Wapas lai gayi (gum hui wasooli)" };
    if ((s0.payments || []).some(function (py) { return py.id === pay.id; })) return;
    var tb = Number(s0.totalBill) || 0, na = Math.min(tb, (Number(s0.advance) || 0) + x.amount);
    if (!window.confirm("Bill #" + s0.serial + " (" + s0.customerName + ") mein Rs " + rbMoney(x.amount) + " wasooli (" + rbDate(x.date) + ", " + (pay.byName || "") + ") wapas daalein?")) return;
    d.onSave("sales", Object.assign({}, s0, { payments: (s0.payments || []).concat([pay]), advance: na, dues: Math.max(0, tb - na), paidInFull: tb - na <= 0 }));
  }
  var box = { background: TC.appBg2, border: "1.5px solid " + TC.stamp, borderRadius: 10, padding: 12, marginBottom: 12 };
  var sel = { width: "100%", padding: "8px", borderRadius: 7, border: "1.5px solid #3A362C", background: TC.paper, color: TC.ink, fontSize: 12.5, marginTop: 6 };
  return (
    <div style={box}>
      <div onClick={function () { setOpen(!open); }} style={{ fontSize: 12.5, color: TC.cream, fontWeight: 700, cursor: "pointer" }}>{open ? "▾" : "▸"} Gum hui wasooli ({lost.length}) - Activity log mein hai, bill mein nahi</div>
      {open ? (
        <div style={{ marginTop: 8 }}>
          <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8 }}>Jo wasooli kisi ne ki (Activity log mein likhi) magar kisi bill mein nazar nahi aati. Bill aur bande ka naam chun kar "Wapas daalein" dabayein. Agar ye wasooli jaan boojh kar delete ki gayi thi to isay chhor dein.</div>
          {lost.length === 0 ? <div style={{ fontSize: 12, color: "#9FBE8A" }}>Koi gum hui wasooli nahi mili</div> : lost.map(function (x) {
            var bl = billsOf(x), cur = pick[x.id] || {};
            var saleId = cur.sale || x.saleId || (bl[0] ? bl[0].id : "");
            var defWho = ""; people.forEach(function (b) { if (!defWho && x.byName && rbNm(b.name) === rbNm(x.byName)) defWho = b.key; });
            var who = cur.who != null ? cur.who : defWho;
            var ok = saleId && who;
            return (
              <div key={x.id} style={{ background: TC.paper, borderRadius: 8, padding: "9px 10px", marginBottom: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: TC.ink }}>{x.name}</span>
                  <span className="rb-mono" style={{ fontSize: 13, fontWeight: 800, color: TC.stamp }}>Rs {rbMoney(x.amount)}</span>
                </div>
                <div style={{ fontSize: 10.5, color: TC.inkSoft }}>{rbDate(x.date)} · {x.role === "accountant" ? "User" : "Admin"}{x.byName ? " " + x.byName : ""}{x.serial ? " · bill #" + x.serial : ""}</div>
                <select value={saleId} onChange={function (e) { var v = e.target.value; setPick(Object.assign({}, pick, { [x.id]: Object.assign({}, cur, { sale: v }) })); }} style={sel}>
                  <option value="">- Bill chunein -</option>
                  {bl.map(function (s) { return <option key={s.id} value={s.id}>{"#" + s.serial + " · " + rbDate(s.date) + " · baqaya Rs " + rbMoney(s.dues)}</option>; })}
                </select>
                <select value={who} onChange={function (e) { var v = e.target.value; setPick(Object.assign({}, pick, { [x.id]: Object.assign({}, cur, { who: v }) })); }} style={sel}>
                  <option value="">- Wasooli kis ne ki -</option>
                  {people.map(function (b) { return <option key={b.key} value={b.key}>{(b.role === "admin" ? "Admin " : "User ") + b.name}</option>; })}
                </select>
                <button disabled={!ok} onClick={function () { restore(x, saleId, who); }} style={{ width: "100%", marginTop: 8, padding: "8px", borderRadius: 7, border: "none", background: ok ? TC.success : "#4A4638", color: TC.cream, fontSize: 12.5, fontWeight: 700, cursor: ok ? "pointer" : "not-allowed" }}>Wapas daalein</button>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
/* ---------- Super Admin: sab records edit / delete, aur Recycle Bin ---------- */
var RB_SUM_NAME = ["customerName", "name", "supplierName", "labourerName", "person", "head", "title", "variantLabel", "note"];
var RB_SUM_AMT = ["total", "amount", "amt", "qty", "paid", "rate"];
function rbRecSummary(x) {
  if (!x || typeof x !== "object") return String(x);
  var parts = [];
  if (x.serial != null) parts.push("#" + x.serial);
  var dt = x.date || x.at || x.createdAt; if (dt) parts.push(rbDate(String(dt).slice(0, 10)));
  for (var i = 0; i < RB_SUM_NAME.length; i++) { var v = x[RB_SUM_NAME[i]]; if (v != null && v !== "" && typeof v !== "object") { parts.push(String(v)); break; } }
  if (x.category) parts.push(String(x.category) + (x.variant ? " " + x.variant : ""));
  for (var j = 0; j < RB_SUM_AMT.length; j++) { var w = x[RB_SUM_AMT[j]]; if (typeof w === "number") { parts.push(RB_SUM_AMT[j] + ": " + rbMoney(w)); break; } }
  return parts.join(" · ") || ("id " + x.id);
}
var rbSupBox = { background: TC.appBg2, borderRadius: 8, padding: 12, marginBottom: 12 };
var rbSupIn = { width: "100%", boxSizing: "border-box", padding: "8px 10px", borderRadius: 7, border: "1.5px solid #3A362C", background: "#1A1813", color: TC.cream, fontSize: 14, marginBottom: 6 };
var rbSupBtn = { padding: "7px 10px", borderRadius: 7, border: "1.5px solid #6B6656", background: "transparent", color: "#D8CDA9", fontSize: 12, fontWeight: 700, cursor: "pointer" };
var rbSupRed = Object.assign({}, rbSupBtn, { border: "none", background: TC.stamp, color: TC.cream });
var rbSupRow = { background: "#1F1C16", borderRadius: 7, padding: "8px 10px", marginBottom: 6, fontSize: 12.5, color: TC.cream };

/* ---------- Super Admin: kisi bhi entry ke saath chhote Edit / Delete buttons ----------
   <RbSupFix coll="expenses" item={x} />  ya nested ke liye onSave / onDel khud dein */
var RB_FIX_FIELDS = [["date", "Date", "date"], ["amount", "Raqam (Rs)", "num"], ["discount", "Discount (Rs)", "num"], ["detail", "Tafseel", "text"], ["name", "Naam", "text"], ["customerName", "Customer", "text"], ["mobile", "Mobile", "text"], ["note", "Note", "text"], ["qty", "Tadaad", "num"], ["bags", "Bags", "num"], ["cementBags", "Cement (bags)", "num"], ["rate", "Rate", "num"], ["kiraya", "Kiraya (Rs)", "num"], ["totalBill", "Bill raqam", "num"]];
function RbSupFixModal(p) {
  var item = p.item;
  var fields = RB_FIX_FIELDS.filter(function (f) { return Object.prototype.hasOwnProperty.call(item, f[0]) && (item[f[0]] == null || typeof item[f[0]] !== "object"); });
  var s0 = {}; fields.forEach(function (f) { s0[f[0]] = item[f[0]] == null ? "" : String(item[f[0]]); });
  var a = React.useState(s0), vals = a[0], setVals = a[1];
  var b = React.useState(false), adv = b[0], setAdv = b[1];
  var c = React.useState(""), err = c[0], setErr = c[1];
  /* gate pass / factory len-den: har size ki tadaad edit (stock khud theek ho jata hai) */
  var itemsOk = Array.isArray(item.items) && item.items.length > 0 && item.items.every(function (it) { return it && it.qty != null && it.amount == null && (it.category === "garden" || it.category === "slab"); });
  var dq = React.useState(itemsOk ? item.items.map(function (it) { return String(it.qty); }) : []), iq = dq[0], setIq = dq[1];
  function save() {
    var out = Object.assign({}, item);
    if (itemsOk) {
      var ni = [];
      for (var j = 0; j < item.items.length; j++) { var qn = Number(iq[j]); if (iq[j] === "" || isNaN(qn) || qn < 0) { setErr("Tadaad: sahi number likhein"); return; } if (qn > 0) ni.push(Object.assign({}, item.items[j], { qty: qn })); }
      out.items = ni;
    }
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i], v = vals[f[0]];
      if (f[2] === "num") { var n = Number(v); if (v === "" || isNaN(n) || n < 0) { setErr(f[1] + ": sahi number likhein"); return; } out[f[0]] = n; }
      else out[f[0]] = v;
    }
    /* supplier maal kharid: tadaad / rate / kiraya badle aur raqam khud na badli ho to raqam dobara = tadaad x rate + kiraya */
    if (Object.prototype.hasOwnProperty.call(item, "kiraya") && item.supplierId && Number(out.amount) === Number(item.amount)) {
      var nq = Number(out.qty != null ? out.qty : item.qty) || 0, nr = Number(out.rate != null ? out.rate : item.rate) || 0, nk = Number(out.kiraya) || 0;
      if (nq !== (Number(item.qty) || 0) || nr !== (Number(item.rate) || 0) || nk !== (Number(item.kiraya) || 0)) { out.amount = Math.round((nq * nr + nk) * 100) / 100; if (item.material === "cement" && out.bags != null) out.bags = nq; }
    }
    p.onSave(out);
  }
  var box = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
  return (
    <div data-supfix="1" style={box} onClick={function (e) { if (e.target === e.currentTarget) p.onClose(); }}>
      <div style={{ background: TC.appBg2, borderRadius: 10, padding: 14, width: "100%", maxWidth: 420, maxHeight: "85vh", overflowY: "auto", textAlign: "left", fontFamily: "inherit" }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: TC.cream, marginBottom: 2 }}>Entry edit karein (Super Admin)</div>
        <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 10 }}>{p.label || rbRecSummary(item)}{item.byName ? " · " + item.byName : ""}</div>
        {adv ? <RbRecordEditor item={item} onCancel={function () { setAdv(false); }} onSave={p.onSave} /> : (
          <div>
            {fields.length === 0 && !itemsOk ? <div style={{ fontSize: 12, color: "#A39C8A", marginBottom: 8 }}>Is entry mein seedhe fields nahi - "Poori entry" se edit karein.</div> : null}
            {itemsOk ? <div style={{ fontSize: 11, color: "#E6C875", fontWeight: 700, margin: "2px 0 4px" }}>Maal (tadaad badlein - 0 = hata dein; stock khud theek ho jaye ga)</div> : null}
            {itemsOk ? item.items.map(function (it, j) {
              return (
                <div key={j} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ flex: 1, fontSize: 12, color: TC.cream }}>{(it.category === "garden" ? "Garder " + it.variant + " ft" : "Slab " + it.variant) + (it.extra ? " (Extra)" : "")}</div>
                  <input inputMode="decimal" value={iq[j]} onChange={function (e) { var n = iq.slice(); n[j] = e.target.value; setIq(n); }} style={Object.assign({}, rbSupIn, { width: 90 })} />
                </div>
              );
            }) : null}
            {fields.map(function (f) {
              return (
                <div key={f[0]}>
                  <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 2 }}>{f[1]}</div>
                  <input type={f[2] === "date" ? "date" : "text"} inputMode={f[2] === "num" ? "decimal" : "text"} value={vals[f[0]]} onChange={function (e) { var n = Object.assign({}, vals); n[f[0]] = e.target.value; setVals(n); }} style={rbSupIn} />
                </div>
              );
            })}
            {err ? <div style={{ fontSize: 12, color: "#F0A08A", marginBottom: 6 }}>{err}</div> : null}
            <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
              <button onClick={save} style={Object.assign({}, rbSupRed, { flex: 1 })}>Save</button>
              <button onClick={p.onClose} style={Object.assign({}, rbSupBtn, { flex: 1 })}>Cancel</button>
            </div>
            {p.noAdvanced ? null : <button onClick={function () { setAdv(true); }} style={Object.assign({}, rbSupBtn, { width: "100%", marginTop: 8, fontSize: 11 })}>Poori entry (sab fields) edit karein</button>}
          </div>
        )}
      </div>
    </div>
  );
}
function RbSupFix(p) {
  var a = React.useState(false), open = a[0], setOpen = a[1];
  var api = window.rbSuperApi;
  if (!api || !p.item) return null;
  function doSave(n) { if (p.onSave) p.onSave(n); else api.save(p.coll, n); setOpen(false); }
  function doDel() {
    if (!p.noConfirm && !window.confirm("Ye entry delete karein?\n" + (p.label || rbRecSummary(p.item)) + "\n(Is ka asar bhi wapas: maal stock mein / raqam khate mein. Recycle Bin se wapas la sakte hain)")) return;
    if (p.onDel) p.onDel(); else api.del(p.coll, p.item.id);
  }
  var btn = { padding: "2px 7px", borderRadius: 5, fontSize: 10.5, fontWeight: 700, cursor: "pointer", lineHeight: 1.4, fontFamily: "Arial, sans-serif" };
  return (
    <span data-supfix="1" style={{ display: "inline-flex", gap: 4, marginLeft: p.inline === false ? 0 : 6, marginTop: p.inline === false ? 4 : 0, verticalAlign: "middle", whiteSpace: "nowrap" }} onClick={function (e) { e.stopPropagation(); }}>
      <button type="button" onClick={function () { if (p.onEditClick) p.onEditClick(); else setOpen(true); }} style={Object.assign({}, btn, { border: "1px solid #2A4FC9", background: "#E8EEFF", color: "#2A4FC9" })}>Edit</button>
      <button type="button" onClick={doDel} style={Object.assign({}, btn, { border: "1px solid #C0262D", background: "#FFECEC", color: "#C0262D" })}>Delete</button>
      {open ? ReactDOM.createPortal(<RbSupFixModal item={p.item} label={p.label} noAdvanced={p.noAdvanced} onSave={doSave} onClose={function () { setOpen(false); }} />, document.body) : null}
    </span>
  );
}

function RbRecordEditor(p) {
  var item = p.item;
  var keys = Object.keys(item).filter(function (k) { return k !== "id"; });
  var s0 = {}; keys.forEach(function (k) { var v = item[k]; s0[k] = (v !== null && typeof v === "object") ? JSON.stringify(v, null, 1) : (v == null ? "" : String(v)); });
  var a = React.useState(s0), vals = a[0], setVals = a[1];
  var b = React.useState(""), err = b[0], setErr = b[1];
  function save() {
    var out = { id: item.id };
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], orig = item[k], v = vals[k];
      if (typeof orig === "number") { var n = Number(v); if (v === "" || isNaN(n)) { setErr(k + ": number likhein"); return; } out[k] = n; }
      else if (typeof orig === "boolean") out[k] = v === "true";
      else if (orig !== null && typeof orig === "object") { try { out[k] = JSON.parse(v); } catch (e) { setErr(k + ": format sahi nahi"); return; } }
      else if (orig === null) out[k] = v === "" ? null : v;
      else out[k] = v;
    }
    p.onSave(out);
  }
  return (
    <div data-nocap="1" style={{ background: "#3A2A22", borderRadius: 8, padding: 10, marginBottom: 8 }}>
      {keys.map(function (k) {
        var orig = item[k];
        var label = <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 2 }}>{k}</div>;
        if (typeof orig === "boolean") return <div key={k}>{label}<select value={vals[k]} onChange={function (e) { var n = Object.assign({}, vals); n[k] = e.target.value; setVals(n); }} style={rbSupIn}><option value="true">Haan (true)</option><option value="false">Nahi (false)</option></select></div>;
        if (orig !== null && typeof orig === "object") return <div key={k}>{label}<textarea rows={4} value={vals[k]} onChange={function (e) { var n = Object.assign({}, vals); n[k] = e.target.value; setVals(n); }} style={Object.assign({}, rbSupIn, { fontSize: 12, fontFamily: "monospace" })} /></div>;
        return <div key={k}>{label}<input inputMode={typeof orig === "number" ? "decimal" : "text"} value={vals[k]} onChange={function (e) { var n = Object.assign({}, vals); n[k] = e.target.value; setVals(n); }} style={rbSupIn} /></div>;
      })}
      {err ? <div style={{ fontSize: 12, color: "#F0A08A", marginBottom: 6 }}>{err}</div> : null}
      <div style={{ display: "flex", gap: 6 }}>
        <button onClick={save} style={Object.assign({}, rbSupRed, { flex: 1 })}>Save</button>
        <button onClick={p.onCancel} style={Object.assign({}, rbSupBtn, { flex: 1 })}>Cancel</button>
      </div>
    </div>
  );
}

function RbSuperRecords(p) {
  var d = p.d, colls = d.colls;
  var a = React.useState(false), open = a[0], setOpen = a[1];
  var b = React.useState("sales"), coll = b[0], setColl = b[1];
  var c = React.useState(""), q = c[0], setQ = c[1];
  var e = React.useState(null), editId = e[0], setEditId = e[1];
  var f = React.useState(30), lim = f[0], setLim = f[1];
  var list = ((colls[coll] && colls[coll].list) || []).filter(function (x) { return x && x.id != null; });
  var qq = q.trim().toLowerCase();
  var shown = qq ? list.filter(function (x) { return JSON.stringify(x).toLowerCase().indexOf(qq) >= 0; }) : list;
  return (
    <div style={rbSupBox}>
      <div onClick={function () { setOpen(!open); }} style={{ fontSize: 12.5, color: TC.cream, fontWeight: 700, cursor: "pointer" }}>{open ? "▾" : "▸"} Sab records - Edit / Delete (sirf Super Admin)</div>
      {open ? (
        <div style={{ marginTop: 10 }}>
          <select value={coll} onChange={function (ev) { setColl(ev.target.value); setEditId(null); setLim(30); }} style={rbSupIn}>
            {Object.keys(colls).map(function (k) { return <option key={k} value={k}>{colls[k].label + " (" + ((colls[k].list || []).length) + ")"}</option>; })}
          </select>
          <input value={q} onChange={function (ev) { setQ(ev.target.value); setLim(30); }} placeholder="Talash karein (naam, bill no, raqam...)" style={rbSupIn} />
          {shown.length === 0 ? <div style={{ fontSize: 12, color: "#A39C8A" }}>Koi record nahi</div> : null}
          {shown.slice(0, lim).map(function (x) {
            if (editId === x.id) return <RbRecordEditor key={x.id} item={x} onCancel={function () { setEditId(null); }} onSave={function (n) { d.onSave(coll, n); setEditId(null); }} />;
            return (
              <div key={x.id} style={rbSupRow}>
                <div style={{ marginBottom: 6 }}>{rbRecSummary(x)}</div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={function () { setEditId(x.id); }} style={rbSupBtn}>Edit</button>
                  <button onClick={function () { if (window.confirm("Ye record delete karein? (Recycle Bin se wapas la sakte hain)")) d.onDelete(coll, x.id); }} style={Object.assign({}, rbSupBtn, { borderColor: TC.stamp, color: TC.stamp })}>Delete</button>
                </div>
              </div>
            );
          })}
          {shown.length > lim ? <button onClick={function () { setLim(lim + 30); }} style={Object.assign({}, rbSupBtn, { width: "100%" })}>Aur dikhayein</button> : null}
        </div>
      ) : null}
    </div>
  );
}

function RbSuperTrash(p) {
  var d = p.d, colls = d.colls, trash = d.trash || [];
  var a = React.useState(false), open = a[0], setOpen = a[1];
  var b = React.useState(30), lim = b[0], setLim = b[1];
  React.useEffect(function () { function h() { setOpen(true); } window.addEventListener("rb-open-trash", h); return function () { window.removeEventListener("rb-open-trash", h); }; }, []);
  function when(s) { try { var dt = new Date(s); return rbDate(String(s).slice(0, 10)) + " " + dt.toTimeString().slice(0, 5); } catch (e) { return ""; } }
  return (
    <div id="rb-trash" style={rbSupBox}>
      <div onClick={function () { setOpen(!open); }} style={{ fontSize: 12.5, color: TC.cream, fontWeight: 700, cursor: "pointer" }}>{open ? "▾" : "▸"} Recycle Bin - Wapas layein / Reback ({trash.length})</div>
      {open ? (
        <div style={{ marginTop: 10 }}>
          <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8 }}>Jo bhi record delete ya edit hua (kisi ne bhi kiya ho), us ki purani halat yahan hai. "Wapas layein" dabayein to wo purani halat wapas aa jaye gi.</div>
          {trash.length === 0 ? <div style={{ fontSize: 12, color: "#A39C8A" }}>Abhi kuch nahi</div> : null}
          {trash.slice(0, lim).map(function (x) {
            return (
              <div key={x.id} style={rbSupRow}>
                <div style={{ fontSize: 11, color: x.kind === "delete" ? "#F0A08A" : "#E6C875", fontWeight: 700 }}>{(x.kind === "delete" ? "DELETE hua" : "EDIT hua (purani halat)") + " · " + ((colls[x.coll] && colls[x.coll].label) || x.coll)}</div>
                <div style={{ margin: "3px 0 6px" }}>{rbRecSummary(x.item)}</div>
                <div style={{ fontSize: 10.5, color: "#A39C8A", marginBottom: 6 }}>{when(x.at) + (x.by ? " · " + x.by : "")}</div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={function () { if (window.confirm(x.kind === "delete" ? "Ye record wapas layein?" : "Is record ki ye purani halat wapas layein?")) d.onRestore(x); }} style={rbSupRed}>Wapas layein</button>
                  <button onClick={function () { if (window.confirm("Recycle Bin se hamesha ke liye hata dein?")) d.onForget(x.id); }} style={rbSupBtn}>Bin se hatayein</button>
                </div>
              </div>
            );
          })}
          {trash.length > lim ? <button onClick={function () { setLim(lim + 30); }} style={Object.assign({}, rbSupBtn, { width: "100%" })}>Aur dikhayein</button> : null}
          {trash.length ? <button onClick={function () { if (window.confirm("Poora Recycle Bin khali karein? Phir kuch wapas nahi aa sake ga.")) d.onForget("ALL"); }} style={Object.assign({}, rbSupBtn, { width: "100%", marginTop: 6 })}>Recycle Bin khali karein</button> : null}
        </div>
      ) : null}
    </div>
  );
}

/* ================= LEDGER: har customer, supplier, labour aur har banda (User/Admin) =================
   rows: { date, detail, a (baqi mein izafa), b (baqi mein kami) }  -> har line ke baad chalta hua baqi */
function rbLsList(st, key) { try { var v = localStorage.getItem(rbKeyFor(st, key)); var a = v ? JSON.parse(v) : []; return Array.isArray(a) ? a : []; } catch (e) { return []; } }
/* ledger mein tareekh ke saath din (Urdu mein) */
var RB_DIN_UR = ["اتوار", "پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ"];
function rbDinUr(d) { var m = String(d || "").match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return ""; var dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])); return RB_DIN_UR[dt.getDay()] || ""; }
function rbDateDin(d) { var dn = rbDinUr(d); return <span>{rbDate(d)}{dn ? <span style={{ display: "block", fontSize: "1.05em", color: "#1F3F8A", fontWeight: 700, direction: "rtl", textAlign: "left", fontFamily: "'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', Arial, sans-serif", lineHeight: 1.6 }}>{dn}</span> : null}</span>; }
/* Version 358: aik din ke andar bill number ki tarteeb (496, 497, 498, 499, 500 - upar se neeche), phir baqi entries jis tarteeb se dali */
function rbLedgerSort(rows) { return rows.map(function (r, i) { r._i = i; return r; }).sort(function (m, n) {
  var d = String(m.date || "").localeCompare(String(n.date || "")); if (d) return d;
  var ms = Number(m.serial) || 0, ns = Number(n.serial) || 0;
  if ((ms > 0) !== (ns > 0)) return ms > 0 ? -1 : 1;
  if (ms > 0) return (ms - ns) || (m._i - n._i);
  return m._i - n._i;
}); }

/* customer: dono store ke bill, wasooli, advance, purana baqi, maal wapsi */
function rbCustomerLedgerRows(name) {
  var key = rbCustKey(name), rows = [];
  RB_STORES.forEach(function (st) {
    var tag = st[1] + ": ";
    var advs = rbLsList(st[0], "advances"), mineAdv = {};
    advs.forEach(function (x) {
      if (rbCustKey(x.name) !== key) return;
      mineAdv[x.id] = 1;
      rows.push({ date: x.date, detail: tag + "Advance mila (receipt #" + (x.no || "-") + ")", b: Number(x.amount) || 0 });
      (x.returns || []).forEach(function (rt) { rows.push({ date: rt.date, detail: tag + "Advance wapas diya (receipt #" + (x.no || "-") + ")", a: Number(rt.amount) || 0 }); });
    });
    rbLsList(st[0], "sales").forEach(function (s) {
      if (rbCustKey(s.customerName) !== key) return;
      if (s.isOpening) {
        var amt = Math.abs(Number(s.openingDir === "adv" ? s.advance : s.dues) || 0);
        rows.push(s.openingDir === "adv" ? { date: s.date, detail: tag + "Purana advance (jama)", b: amt } : { date: s.date, detail: tag + "Purana baqi", a: amt });
        (s.payments || []).forEach(function (pay) { if (Number(pay.amount) > 0) rows.push({ date: pay.date, detail: tag + "Wasooli (purana baqi)" + (pay.note ? " - " + pay.note : ""), b: Number(pay.amount) }); if (Number(pay.discount) > 0) rows.push({ date: pay.date, detail: tag + "Riayat (discount)", b: Number(pay.discount) }); });
        return;
      }
      var payDisc = (s.payments || []).reduce(function (n, pay) { return n + (Number(pay.discount) || 0); }, 0);
      var orig = (Number(s.totalBill) || 0) + (Number(s.returnedTotal) || 0) + payDisc;
      rows.push({ date: s.date, detail: tag + "Bill #" + s.serial + " (" + (s.type === "cash" ? "Cash" : "Pemaishe") + ")", a: orig });
      (s.payments || []).forEach(function (pay) {
        var amt = Number(pay.amount) || 0;
        if (pay.fromAdvance && mineAdv[pay.fromAdvance]) { /* advance pehle hi jama ho chuka */ }
        else if (amt > 0) rows.push({ date: pay.date, detail: tag + (pay.fromAdvance ? "Advance se (bill #" + s.serial + ")" : "Wasooli (bill #" + s.serial + ")") + (pay.note && !pay.fromAdvance ? " - " + pay.note : ""), b: amt });
        if (Number(pay.discount) > 0) rows.push({ date: pay.date, detail: tag + "Riayat (bill #" + s.serial + ")", b: Number(pay.discount) });
      });
    });
    rbLsList(st[0], "returns").forEach(function (r) {
      if (rbCustKey(r.customerName) !== key) return;
      rows.push({ date: r.date, detail: tag + "Maal wapsi (bill #" + (r.serial || "-") + ")", b: Number(r.amount) || 0 });
      if (Number(r.refund) > 0) rows.push({ date: r.date, detail: tag + "Maal wapsi ke paise wapas diye", a: Number(r.refund) });
    });
  });
  return rbLedgerSort(rows);
}
function rbSupplierLedgerRows(sup, tot) {
  var rows = [];
  var oa = Math.max(0, Number(sup.opening) || 0);
  if (oa) rows.push(sup.openingDir === "adv" ? { date: sup.openingDate || "", detail: "Purana advance (hum ne diya hua)", b: oa } : { date: sup.openingDate || "", detail: "Purana baqi", a: oa });
  (tot.purchases || []).forEach(function (x) { rows.push({ date: x.date, detail: (x.store === "rangpur" ? "Rangpur: " : "Himmat: ") + (x.materialName || "Maal") + " " + rbQtyOf(x) + " " + (x.unit || "") + (Number(x.rate) ? " x " + rbMoney(x.rate) : "") + (Number(x.kiraya) > 0 ? " + Kiraya " + rbMoney(x.kiraya) : "") + (Number(x.rate) || Number(x.kiraya) > 0 ? " = " + rbMoney(x.amount) : ""), a: Number(x.amount) || 0 }); });
  (tot.payments || []).forEach(function (x) { rows.push({ date: x.date, detail: "Payment di" + (x.note ? " - " + x.note : "") + (x.byName ? " (" + x.byName + ")" : ""), b: Number(x.amount) || 0 }); });
  return rbLedgerSort(rows);
}
function rbLabourLedgerRows(t, lb, tot) {
  var rows = [];
  var oa = Math.max(0, Number(lb.opening) || 0);
  if (oa) rows.push(lb.openingDir === "adv" ? { date: lb.openingDate || "", detail: "Purana advance (diya hua)", b: oa } : { date: lb.openingDate || "", detail: "Purana baqi", a: oa });
  (tot.works || []).forEach(function (x) { rows.push({ date: x.date, detail: t(labourKind(x.kind).labelKey) + (x.note ? " - " + x.note : "") + (x.qty ? " (" + x.qty + (x.rate ? " x " + rbMoney(x.rate) : "") + ")" : ""), a: Number(x.amount) || 0 }); });
  (tot.payments || []).forEach(function (x) { rows.push({ date: x.date, detail: "Payment di" + (x.note ? " - " + x.note : "") + (x.byName ? " (" + x.byName + ")" : ""), b: Number(x.amount) || 0 }); });
  return rbLedgerSort(rows);
}
/* har banda (User/Admin): us ke haath mein kitne paise aaye aur kitne gaye */
function rbPersonKey(nm, role) { var n = String(nm || "").trim(); return n ? rbCustKey(n) : "~" + (role === "admin" ? "admin" : "user"); }
function rbPersonLabel(nm, role) { var n = String(nm || "").trim(); return n || ("(" + (role === "admin" ? "Admin" : "User") + " - naam ke baghair)"); }
function rbPeopleLedgers(all) {
  all = rbBothStoresAll(all);
  var map = {};
  var junk = { rows: [] };
  /* purani entries (naam wale login se pehle, sirf PIN se) - Day Book ki tarah us role ke pehle bande (jaise Admin Rafiq) ke khate mein */
  var legacyName = {}; rbMakeBooks().forEach(function (b) { if (b.legacy && b.name) legacyName[b.role] = b.name; });
  function P(nm, role) { if (!String(nm || "").trim()) nm = legacyName[role === "admin" ? "admin" : "accountant"] || nm; if (String(nm || "").trim() && rbNm(nm) === rbNm(RB_SUPER_NAME)) { junk.rows = []; return junk; } /* Super Admin ka ledger nahi banta */
    var k = rbPersonKey(nm, role); if (!map[k]) map[k] = { key: k, name: rbPersonLabel(nm, role), role: role, rows: [] }; return map[k]; }
  ((rbGet("security", {}) || {}).people || []).forEach(function (x) { P(x.name, x.role).role = x.role; });
  (all.sales || []).forEach(function (s) { (s.payments || []).forEach(function (pay) { if (pay.fromAdvance || !(Number(pay.amount) > 0)) return; var r = pay.by || s.createdBy || "admin"; P(pay.byName || (pay.by ? "" : s.createdByName), r).rows.push({ date: pay.date, serial: s.isOpening ? "" : s.serial, cust: s.customerName || "", detail: (s.isOpening ? "Purana baqi wasool" : "Wasooli bill #" + s.serial) + " - " + (s.customerName || "") + (pay.note ? " (" + pay.note + ")" : ""), a: Number(pay.amount), fix: pay.id ? <RbSupFix item={pay} noAdvanced={true} label={"Bill #" + s.serial + " wasooli - " + (s.customerName || "")} onSave={function (n) { window.rbSuperApi.salePay(s.id, pay.id, n); }} onDel={function () { window.rbSuperApi.salePay(s.id, pay.id, null); }} /> : null }); }); });
  (all.advances || []).forEach(function (x) {
    P(x.byName, x.by || "admin").rows.push({ date: x.date, detail: "Advance liya #" + (x.no || "-") + " - " + (x.name || ""), a: Number(x.amount) || 0, fix: <RbSupFix coll="advances" item={x} label={"Advance receipt #" + (x.no || "-") + " - " + (x.name || "")} /> });
    (x.returns || []).forEach(function (rt, ri) { P(rt.byName, rt.by || "admin").rows.push({ date: rt.date, detail: "Advance wapas diya #" + (x.no || "-") + " - " + (x.name || ""), b: Number(rt.amount) || 0, fix: <RbSupFix item={rt} noAdvanced={true} label={"Advance wapas - " + (x.name || "")} onSave={function (n) { window.rbSuperApi.advReturn(x.id, ri, n); }} onDel={function () { window.rbSuperApi.advReturn(x.id, ri, null); }} /> }); });
  });
  (all.returnLog || []).forEach(function (x) { if (Number(x.refund) > 0) P(x.byName, x.createdBy || "admin").rows.push({ date: x.date, detail: "Maal wapsi ke paise diye - " + (x.customerName || ""), b: Number(x.refund), fix: <RbSupFix coll="returnLog" item={x} /> }); });
  (all.expenses || []).forEach(function (x) {
    if (x.transfer) {
      var tf = <RbSupFix coll="expenses" item={x} label={"Cash transfer Rs " + rbMoney(x.amount)} />;
      P(x.byName, x.from || x.by || "admin").rows.push({ date: x.date, detail: "Cash diya " + (x.to === "admin" ? "Admin" : "User") + (x.name ? " (" + x.name + ")" : ""), b: Number(x.amount) || 0, fix: tf });
      P(x.name, x.to || "admin").rows.push({ date: x.date, detail: "Cash mila " + (x.from === "admin" ? "Admin" : "User") + (x.byName ? " (" + x.byName + ")" : ""), a: Number(x.amount) || 0, fix: tf });
      return;
    }
    P(x.byName, x.by || "admin").rows.push({ date: x.date, detail: "Kharcha - " + (x.detail || ""), b: Number(x.amount) || 0, fix: <RbSupFix coll="expenses" item={x} label={"Kharcha - " + (x.detail || "")} /> });
  });
  (all.cashAdjust || []).forEach(function (x) { var am = Number(x.amount) || 0; var row = { date: x.date, detail: x.note || "Balance theek kiya (Super Admin)", fix: <RbSupFix coll="cashAdjust" item={x} /> }; if (am > 0) row.a = am; else row.b = -am; P(x.name, x.role || "admin").rows.push(row); });
  (all.transfers || []).forEach(function (x) {
    var nf = <RbSupFix coll="transfers" item={x} label={"Cash transfer " + x.fromName + " > " + x.toName} />;
    P(x.fromName, x.fromRole || "admin").rows.push({ date: x.date, detail: "Cash diya " + rbPersonTag({ name: x.toName, role: x.toRole }) + " (" + rbStoreOf(x.toStore) + ")" + (x.note ? " - " + x.note : ""), b: Number(x.amount) || 0, fix: nf });
    P(x.toName, x.toRole || "admin").rows.push({ date: x.date, detail: "Cash mila " + rbPersonTag({ name: x.fromName, role: x.fromRole }) + " (" + rbStoreOf(x.fromStore) + ")" + (x.note ? " - " + x.note : ""), a: Number(x.amount) || 0, fix: nf });
  });
  var supName = {}; (all.suppliers || []).forEach(function (x) { supName[x.id] = x.name; });
  (all.supplierPayments || []).forEach(function (x) { P(x.byName, x.by || "admin").rows.push({ date: x.date, detail: "Supplier ko payment - " + (supName[x.supplierId] || "") + (x.note ? " (" + x.note + ")" : ""), b: Number(x.amount) || 0, fix: <RbSupFix coll="supplierPayments" item={x} label={"Supplier payment - " + (supName[x.supplierId] || "")} /> }); });
  var labName = {}; (all.labourers || []).forEach(function (x) { labName[x.id] = x.name; });
  (all.labourPayments || []).forEach(function (x) { if (x.type === "advCut" || x.noCash) return; P(x.byName, x.by || "admin").rows.push({ date: x.date, detail: (x.type === "advance" ? "Labour ko bara advance - " : "Labour ko payment - ") + (labName[x.labourerId] || ""), b: Number(x.amount) || 0, fix: <RbSupFix coll="labourPayments" item={x} label={"Labour payment - " + (labName[x.labourerId] || "")} /> }); });
  return Object.keys(map).map(function (k) {
    var rws = map[k].rows.filter(function (r) { return !r.date || String(r.date) >= RB_CASH_FROM; });
    var op = rbCashOpenFor(map[k].name);
    if (op) rws.push({ date: RB_CASH_FROM, detail: "Opening - naya hisab (Bill #482 se)", a: op > 0 ? op : 0, b: op < 0 ? -op : 0 });
    map[k].rows = rbLedgerSort(rws); return map[k]; })
    .sort(function (m, n) { return String(m.name).localeCompare(String(n.name)); });
}

/* ek jaisa ledger safha - tareekh, tafseel, do khane, aur har line ke baad baqi */
/* ledger / day book ki tasveer save karne ka button */
function RbShotBtn(p) {
  var a = React.useState(""), msg = a[0], setMsg = a[1];
  function go() { var el = document.getElementById(p.targetId); if (!el) return; rbSaveNode(el, (p.name || "ledger") + ".png", function (k) { setMsg(k === "busy" ? "Tasveer ban rahi hai..." : (k === "saved" ? "Tasveer save ho gayi" : "Tasveer nahi bani - dobara try karein")); setTimeout(function () { setMsg(""); }, 3000); }); }
  return (
    <span style={Object.assign({ display: "inline-flex", flexDirection: "column", alignItems: "stretch" }, p.wrapStyle || {})}>
      <button onClick={go} style={Object.assign({ padding: "8px 12px", borderRadius: 7, border: "1.5px solid " + TC.amber, background: "transparent", color: TC.amber, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }, p.style || {})}>Tasveer save karein</button>
      {msg ? <span style={{ fontSize: 11, color: TC.cream, textAlign: "center", marginTop: 3 }}>{msg}</span> : null}
    </span>
  );
}
function RbLedgerModal(p) {
  rbUseBack(true, p.onClose);
  /* fixedRange: tareekh band (jaise User ke liye supplier ka sirf 1 hafta) - us se pehle ka sab "Pichla baqi" mein */
  var a = React.useState(p.fixedRange ? { preset: "custom", from: p.fixedRange.from, to: p.fixedRange.to || null } : { preset: "all" }), range = a[0], setRange = a[1];
  var r = resolveRange(range);
  var rows = p.rows || [];
  var opening = 0, shown = [];
  rows.forEach(function (x) { var d = String(x.date || ""); var v = (Number(x.a) || 0) - (Number(x.b) || 0); if (r.from && d < r.from) opening += v; else if (!r.to || !d || d <= r.to) shown.push(x); });
  var bal = opening, totA = 0, totB = 0;
  var lines = shown.map(function (x) { bal += (Number(x.a) || 0) - (Number(x.b) || 0); totA += Number(x.a) || 0; totB += Number(x.b) || 0; return { x: x, bal: bal }; });
  var idRef = React.useRef("rbl" + rbUid());
  function printIt() {
    var el = document.getElementById(idRef.current); if (!el) return;
    var w = window.open("", "_blank"); if (!w) { window.print(); return; }
    var cl = el.cloneNode(true); Array.prototype.forEach.call(cl.querySelectorAll("[data-supfix]"), function (n) { n.parentNode.removeChild(n); });
    w.document.write("<html><head><title>Ledger</title><meta name='viewport' content='width=device-width,initial-scale=1'></head><body style='margin:12px;font-family:Arial,sans-serif;background:#fff'>" + cl.outerHTML + "</body></html>");
    w.document.close(); w.focus(); setTimeout(function () { w.print(); }, 400);
  }
  var cell = { border: "1px solid #bbb", padding: "3px 3px", fontSize: 10.5, color: "#222", verticalAlign: "top", whiteSpace: "nowrap" };
  var head = Object.assign({}, cell, { background: "#EFE9D6", fontWeight: 700, whiteSpace: "normal" });
  function balTxt(v) { return (v < 0 ? "-" : "") + rbMoney(Math.abs(v)); }
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", zIndex: 9500, overflowY: "auto" }}>
      <div style={{ maxWidth: 560, margin: "0 auto", minHeight: "100vh", padding: "12px 6px", background: TC.appBg }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <button onClick={p.onClose} style={{ background: "none", border: "none", color: TC.cream, fontSize: 13, cursor: "pointer", padding: 0 }}>&#8592; Wapas</button>
          <span style={{ display: "flex", gap: 6, alignItems: "flex-start" }}><RbShotBtn targetId={idRef.current} name="ledger" /><button onClick={printIt} style={{ padding: "8px 14px", borderRadius: 7, border: "none", background: TC.amber, color: TC.ink, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>Print / PDF</button></span>
        </div>
        {p.top || null}
        {p.fixedRange ? null : <RangeFilter t={p.t} range={range} onChange={setRange} />}
        <div id={idRef.current} data-shot="1" style={{ background: "#fff", borderRadius: 6, padding: "10px 4px", overflowX: "auto", fontFamily: "Arial, Helvetica, sans-serif" }}>
          <div style={{ textAlign: "center", fontSize: 18, fontWeight: 700, color: "#B0262B" }}>{p.t("appName")}</div>
          <RbTagline color="#9A6A12" size={12} />
          <div style={{ textAlign: "center", fontSize: 15, fontWeight: 700, color: "#1F3F8A", margin: "4px 0" }}>Ledger - {p.title}</div>
          {p.subtitle ? <div style={{ textAlign: "center", fontSize: 11.5, color: "#555", marginBottom: 4 }}>{p.subtitle}</div> : null}
          <div style={{ textAlign: "center", fontSize: 11.5, color: "#333", marginBottom: 8 }}>{!r.from && !r.to ? "Shuru se ab tak" : (r.from ? rbDate(r.from) : "") + " - " + (r.to ? rbDate(r.to) : rbDate(rbToday()))}</div>
          <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "auto" }}>
            <thead><tr>
              <th style={Object.assign({}, head, { width: "17%" })}>Date</th>
              <th style={head}>Tafseel</th>
              <th style={Object.assign({}, head, { width: "17%", textAlign: "right" })}>{p.colA}</th>
              <th style={Object.assign({}, head, { width: "17%", textAlign: "right" })}>{p.colB}</th>
              <th style={Object.assign({}, head, { width: "18%", textAlign: "right" })}>{p.balLabel || "Baqi"}</th>
            </tr></thead>
            <tbody>
              {r.from ? (
                <tr><td style={cell}>{rbDateDin(r.from)}</td><td style={Object.assign({}, cell, { fontWeight: 700, whiteSpace: "normal" })}>Pichla baqi</td><td style={cell}></td><td style={cell}></td><td style={Object.assign({}, cell, { textAlign: "right", fontWeight: 700 }, p.signColors ? { color: rbSignClr(opening) } : null)}>{balTxt(opening)}</td></tr>
              ) : null}
              {lines.length === 0 ? <tr><td colSpan={5} style={Object.assign({}, cell, { textAlign: "center", color: "#888" })}>Koi entry nahi</td></tr> : lines.map(function (l, i) {
                return (
                  <tr key={i}>
                    <td style={cell}>{l.x.date ? rbDateDin(l.x.date) : "-"}</td>
                    <td style={Object.assign({}, cell, { wordBreak: "break-word", whiteSpace: "normal" })}>{l.x.detail}{l.x.fix || null}</td>
                    <td style={Object.assign({}, cell, { textAlign: "right" })}>{l.x.a ? rbMoney(l.x.a) : ""}</td>
                    <td style={Object.assign({}, cell, { textAlign: "right" })}>{l.x.b ? rbMoney(l.x.b) : ""}</td>
                    <td style={Object.assign({}, cell, { textAlign: "right", fontWeight: 700, color: p.signColors ? rbSignClr(l.bal) : (l.bal < 0 ? "#1E7A3C" : "#222") })}>{balTxt(l.bal)}</td>
                  </tr>
                );
              })}
              <tr>
                <td colSpan={2} style={Object.assign({}, cell, { textAlign: "right", fontWeight: 700 })}>Kul</td>
                <td style={Object.assign({}, cell, { textAlign: "right", fontWeight: 700 })}>{rbMoney(totA)}</td>
                <td style={Object.assign({}, cell, { textAlign: "right", fontWeight: 700 })}>{rbMoney(totB)}</td>
                <td style={Object.assign({}, cell, { textAlign: "right", fontWeight: 700, color: p.signColors ? rbSignClr(bal) : "#B0262B" })}>{balTxt(bal)}</td>
              </tr>
            </tbody>
          </table>
          {p.showBaqaya ? <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, padding: "7px 8px", border: "2px solid #B0262B", borderRadius: 5, fontSize: 13, fontWeight: 800, color: "#B0262B" }}><span>Baqaya</span><span>Rs {balTxt(bal)}</span></div> : null}
          {p.note ? <div style={{ fontSize: 10.5, color: "#555", marginTop: 6 }}>{p.note}</div> : null}
          {p.footer ? <div data-supfix="1" style={{ marginTop: 10 }}>{p.footer}</div> : null}
        </div>
      </div>
    </div>
  );
}
function RbLedgerButton(p) {
  return <button onClick={p.onClick} className="no-print" style={Object.assign({ width: "100%", padding: "11px", borderRadius: 8, border: "none", background: TC.amber, color: TC.ink, fontSize: 13, fontWeight: 700, cursor: "pointer", marginBottom: 10 }, p.style || {})}>&#128210; {p.label || "Ledger dekhein"}</button>;
}
function RbCustomerLedger(p) {
  var rows = React.useMemo(function () { return rbCustomerLedgerRows(p.name); }, [p.name]);
  return <RbLedgerModal t={p.t} title={p.name} subtitle="Customer (Himmat + Rangpur dono store)" rows={rows} colA="Bill / Diya" colB="Wasool / Jama" balLabel="Baqi" onClose={p.onClose}
    note="Baqi = customer ne dena hai. Minus (-) = customer ka advance/jama hamare paas hai." />;
}
function RbPersonLedgerModal(p) {
  var list = React.useMemo(function () {
    var l = rbPeopleLedgers(p.all);
    if (p.all.onlyMe) { var me = rbPersonKey(rbSessionName(), "accountant"); l = l.filter(function (x) { return x.key === me; }); }
    /* Admin: sab Admin aur User ke ledger. User: sirf apna */
    return l;
  }, [p.all]);
  var a = React.useState(""), sel = a[0], setSel = a[1];
  var cur = null; list.forEach(function (x) { if (x.key === sel) cur = x; });
  if (sel === "__all" && list.length) {
    var allRows = [];
    list.forEach(function (x) { x.rows.forEach(function (r) { allRows.push(Object.assign({}, r, { detail: (x.name ? x.name + ": " : "") + r.detail })); }); });
    cur = { key: "__all", name: "Sab ikatha", role: "", rows: rbLedgerSort(allRows) };
  }
  /* Super Admin: is bande ka closing balance 0 / edit (Day Book balance theek ki entry, aaj ki date) */
  var curBal = cur ? cur.rows.reduce(function (n, r) { return n + (Number(r.a) || 0) - (Number(r.b) || 0); }, 0) : 0;
  var balFix = (cur && cur.key !== "__all" && String(cur.key).charAt(0) !== "~" && p.onCashAdjust) ? <RbBalFix label={"Closing Balance (" + cur.name + ")"} value={curBal} onSave={function (v, del) { p.onCashAdjust({ name: cur.name, role: cur.role || "admin" }, rbToday(), v - curBal, del ? "Super Admin ne closing balance delete kiya: Rs " + rbMoney(curBal) + " (0 kar diya)" : "Super Admin ne closing balance edit kiya: Rs " + rbMoney(curBal) + " se Rs " + rbMoney(v)); }} /> : null;
  if (cur) return <RbLedgerModal footer={balFix} t={p.t} title={cur.name} subtitle={(cur.key === "__all" ? "Admin + User ikatha" : (cur.role === "admin" ? "Admin" : "User")) + " - " + rbStoreName() + " store"} rows={cur.rows} colA="Aaya" colB="Gaya" balLabel="Paas mein" signColors={true} onClose={function () { setSel(""); }}
    note="Aaya = is bande ne paise liye (wasooli, advance, cash mila). Gaya = is ne paise diye (kharcha, payment, wapsi, cash diya)." />;
  return (
    <ModalShell onClose={p.onClose} title="Har bande ka ledger">
      <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 10 }}>Kis ka ledger dekhna hai? (har bande ke haath mein aaye aur gaye paise)</div>
      {list.length > 1 ? <button onClick={function () { setSel("__all"); }} style={{ width: "100%", padding: "11px 12px", marginBottom: 9, borderRadius: 8, border: "none", background: TC.amber, color: TC.ink, fontSize: 13.5, fontWeight: 700, cursor: "pointer" }}>Sab ikatha dekhein (Admin + User)</button> : null}
      {list.length === 0 ? <div style={{ fontSize: 12, color: "#A39C8A" }}>Abhi koi entry nahi</div> : list.map(function (x) {
        var bal = x.rows.reduce(function (n, r) { return n + (Number(r.a) || 0) - (Number(r.b) || 0); }, 0);
        return (
          <button key={x.key} onClick={function () { setSel(x.key); }} style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 12px", marginBottom: 7, borderRadius: 8, border: "none", background: TC.paper, cursor: "pointer", textAlign: "start" }}>
            <span><span style={{ fontSize: 13.5, fontWeight: 700, color: TC.ink }}>{x.name}</span><span style={{ fontSize: 10.5, color: TC.inkSoft, marginLeft: 6 }}>{x.role === "admin" ? "Admin" : "User"} · {x.rows.length} entry</span></span>
            <span className="rb-mono" style={{ fontSize: 12.5, fontWeight: 700, color: bal < 0 ? TC.stamp : TC.success }}>Rs {(bal < 0 ? "-" : "") + rbMoney(Math.abs(bal))}</span>
          </button>
        );
      })}
    </ModalShell>
  );
}

/* ---------- Advance: lena (customer se, sale se pehle) aur wapas dena ---------- */
function rbAdvLeftOf(x) { return (Number(x.amount) || 0) - (Number(x.used) || 0) - (Number(x.returnedAmt) || 0); }
function RbAdvanceView(p) {
  var t = p.t, advances = p.advances || [];
  var m = React.useState(""), mode = m[0], setMode = m[1]; /* "" | "take" | id (wapsi) */
  var a = React.useState(""), nm = a[0], setNm = a[1];
  var b = React.useState(""), mob = b[0], setMob = b[1];
  var c = React.useState(""), amt = c[0], setAmt = c[1];
  var d = React.useState(rbToday()), dt = d[0], setDt = d[1];
  var e = React.useState(""), note = e[0], setNote = e[1];
  var f = React.useState("open"), filter = f[0], setFilter = f[1];
  var g = React.useState(""), q = g[0], setQ = g[1];
  /* advance baad mein kisi bill mein lagana */
  var ap = React.useState(""), applyFor = ap[0], setApplyFor = ap[1];
  var ab = React.useState(""), apBill = ab[0], setApBill = ab[1];
  var aa = React.useState(""), apAmt = aa[0], setApAmt = aa[1];
  function dueBillsFor(x) {
    var k = rbCustKey(x.name);
    return (p.sales || []).filter(function (s) { return !s.isOpening && (Number(s.dues) || 0) > 0; })
      .slice().sort(function (m, n) { var mm = rbCustKey(m.customerName) === k ? 0 : 1, nn = rbCustKey(n.customerName) === k ? 0 : 1; return (mm - nn) || ((Number(n.serial) || 0) - (Number(m.serial) || 0)); });
  }
  function openApply(x) {
    if (applyFor === x.id) { setApplyFor(""); return; }
    var bl = dueBillsFor(x), first = bl.length && rbCustKey(bl[0].customerName) === rbCustKey(x.name) ? bl[0] : null;
    setApplyFor(x.id); setApBill(first ? first.id : "");
    setApAmt(first ? String(Math.min(rbAdvLeftOf(x), Number(first.dues) || 0)) : "");
  }
  var names = {}; (p.sales || []).forEach(function (x) { var n = String(x.customerName || "").trim(); if (n) names[n.toLowerCase()] = n; }); advances.forEach(function (x) { var n = String(x.name || "").trim(); if (n) names[n.toLowerCase()] = n; });
  var nameList = Object.keys(names).map(function (k) { return names[k]; }).sort();
  var totLeft = advances.reduce(function (n, x) { return n + Math.max(0, rbAdvLeftOf(x)); }, 0);
  var openCount = advances.filter(function (x) { return rbAdvLeftOf(x) > 0; }).length;
  var qk = q.trim().toLowerCase();
  var list = advances.filter(function (x) { if (filter === "open" && rbAdvLeftOf(x) <= 0) return false; if (qk && String(x.name || "").toLowerCase().indexOf(qk) < 0 && String(x.mobile || "").indexOf(q.trim()) < 0) return false; return true; })
    .slice().sort(function (x, y) { return String(y.date || "").localeCompare(String(x.date || "")) || ((Number(y.no) || 0) - (Number(x.no) || 0)); });
  function reset() { setMode(""); setNm(""); setMob(""); setAmt(""); setNote(""); setDt(rbToday()); }
  var inS = Object.assign({}, rbInput(), { background: TC.appBg2, color: TC.cream, border: "1.5px solid #3A362C", marginBottom: 8 });
  var big = { flex: 1, padding: "14px 8px", borderRadius: 10, border: "none", fontSize: 14, fontWeight: 800, cursor: "pointer", color: TC.cream };
  var takeOk = nm.trim() && Number(amt) > 0;
  var cur = null; advances.forEach(function (x) { if (x.id === mode) cur = x; });
  var curLeft = cur ? rbAdvLeftOf(cur) : 0;
  var retOk = cur && Number(amt) > 0 && Number(amt) <= curLeft;
  return (
    <div>
      <div style={{ background: TC.paper, borderRadius: 10, padding: 12, marginBottom: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
        <StatBlock label="Advance jama (hamare paas)" value={"Rs " + rbMoney(totLeft)} bold color={TC.stamp} />
        <StatBlock label="Khule advance" value={openCount} bold />
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <button onClick={function () { reset(); setMode("take"); }} style={Object.assign({}, big, { background: TC.garden })}>+ Advance lein</button>
        <button onClick={function () { reset(); setMode("pick"); }} style={Object.assign({}, big, { background: TC.stamp })}>− Advance wapas dein</button>
      </div>

      {mode === "take" ? (
        <div style={{ background: "#26301F", border: "1.5px solid " + TC.garden, borderRadius: 10, padding: 12, marginBottom: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: TC.cream, marginBottom: 8 }}>Advance lein (customer se, sale se pehle)</div>
          <input list="rb-adv-names" value={nm} onChange={function (ev) { setNm(ev.target.value); }} placeholder="Customer ka naam" style={inS} />
          <datalist id="rb-adv-names">{nameList.map(function (n) { return <option key={n} value={n} />; })}</datalist>
          <input type="tel" inputMode="numeric" value={mob} onChange={function (ev) { setMob(ev.target.value); }} placeholder="Mobile (zaroori nahi)" style={inS} />
          <input type="number" inputMode="decimal" value={amt} onChange={function (ev) { setAmt(ev.target.value); }} placeholder="Raqam (Rs)" style={Object.assign({}, inS, { fontSize: 18, fontWeight: 700 })} />
          <input type="date" value={dt} onChange={function (ev) { setDt(ev.target.value); }} style={inS} />
          <input value={note} onChange={function (ev) { setNote(ev.target.value); }} placeholder="Note (zaroori nahi)" style={inS} />
          <div style={{ fontSize: 10.5, color: "#A39C8A", marginBottom: 8 }}>Is customer ka bill banega to ye advance khud us bill mein lag jaye ga. Raqam aap ki Day Book mein aaye gi.</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={reset} style={{ flex: 1, padding: 11, borderRadius: 8, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontWeight: 700, cursor: "pointer" }}>Cancel</button>
            <button disabled={!takeOk} onClick={function () { if (p.onAdd(nm, mob, amt, dt, note)) reset(); }} style={{ flex: 2, padding: 11, borderRadius: 8, border: "none", background: takeOk ? TC.garden : "#4A4638", color: TC.cream, fontWeight: 800, cursor: takeOk ? "pointer" : "not-allowed" }}>Advance save karein</button>
          </div>
        </div>
      ) : null}

      {mode === "pick" ? (
        <div style={{ background: "#3A2A22", border: "1.5px solid " + TC.stamp, borderRadius: 10, padding: 12, marginBottom: 12, fontSize: 12.5, color: "#E8C9B8" }}>
          Neeche list mein jis customer ko advance wapas dena hai us ke aage <b>"Wapas dein"</b> dabayein.
          <button onClick={reset} style={{ display: "block", marginTop: 8, background: "none", border: "none", color: "#A39C8A", cursor: "pointer", padding: 0, fontSize: 12 }}>Band karein</button>
        </div>
      ) : null}

      {cur ? (
        <div style={{ background: "#3A2A22", border: "1.5px solid " + TC.stamp, borderRadius: 10, padding: 12, marginBottom: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: TC.cream, marginBottom: 4 }}>Advance wapas dein - {cur.name}</div>
          <div style={{ fontSize: 11.5, color: "#E8C9B8", marginBottom: 8 }}>Receipt #{cur.no} · baqi advance: Rs {rbMoney(curLeft)}</div>
          <input type="number" inputMode="decimal" value={amt} onChange={function (ev) { setAmt(ev.target.value); }} placeholder="Kitne wapas diye (Rs)" style={Object.assign({}, inS, { fontSize: 18, fontWeight: 700 })} />
          <button onClick={function () { setAmt(String(curLeft)); }} style={{ background: "none", border: "none", color: TC.amber, cursor: "pointer", padding: 0, fontSize: 12, marginBottom: 8 }}>Poora (Rs {rbMoney(curLeft)})</button>
          <input type="date" value={dt} onChange={function (ev) { setDt(ev.target.value); }} style={inS} />
          {Number(amt) > curLeft ? <div style={{ fontSize: 11.5, color: "#F0A08A", marginBottom: 8 }}>Baqi advance se zyada nahi de sakte</div> : null}
          <div style={{ fontSize: 10.5, color: "#A39C8A", marginBottom: 8 }}>Ye raqam aap ki Day Book se kam ho gi.</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={reset} style={{ flex: 1, padding: 11, borderRadius: 8, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontWeight: 700, cursor: "pointer" }}>Cancel</button>
            <button disabled={!retOk} onClick={function () { if (window.confirm("Rs " + rbMoney(amt) + " " + cur.name + " ko wapas dein?")) { p.onReturn(cur.id, amt, dt); reset(); } }} style={{ flex: 2, padding: 11, borderRadius: 8, border: "none", background: retOk ? TC.stamp : "#4A4638", color: TC.cream, fontWeight: 800, cursor: retOk ? "pointer" : "not-allowed" }}>Wapas de diye</button>
          </div>
        </div>
      ) : null}

      <input value={q} onChange={function (ev) { setQ(ev.target.value); }} placeholder="Naam / mobile se talash" style={inS} />
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        {[["open", "Khule advance"], ["all", "Sab"]].map(function (o) { var on = filter === o[0]; return <button key={o[0]} onClick={function () { setFilter(o[0]); }} style={{ flex: 1, padding: "8px", borderRadius: 7, border: "1.5px solid " + (on ? TC.amber : "#3A362C"), background: on ? TC.amber : "transparent", color: on ? TC.ink : "#A39C8A", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{o[1]}</button>; })}
      </div>
      {list.length === 0 ? <div style={{ fontSize: 12, color: "#A39C8A", textAlign: "center", padding: "16px 0" }}>Koi advance nahi</div> : list.map(function (x) {
        var left = rbAdvLeftOf(x);
        return (
          <div key={x.id} style={{ background: TC.paper, borderRadius: 8, padding: "10px 12px", marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: TC.ink }}>{x.name}<RbSupFix coll="advances" item={x} label={"Advance receipt #" + x.no + " - " + x.name} /></div>
                <div className="rb-mono" style={{ fontSize: 10.5, color: TC.inkSoft, marginTop: 2 }}>#{x.no} · {rbDate(x.date)}{x.mobile ? " · " + x.mobile : ""}</div>
                <div style={{ fontSize: 11, color: TC.ink, fontWeight: 700, marginTop: 2 }}>Advance liya: {rbWhoLabel(x.by, x.byName)}</div>
                {x.note ? <div style={{ fontSize: 10.5, color: TC.inkSoft }}>{x.note}</div> : null}
              </div>
              <div style={{ textAlign: "end" }}>
                <div className="rb-mono" style={{ fontSize: 13, fontWeight: 700, color: left > 0 ? TC.stamp : TC.success }}>Rs {rbMoney(Math.max(0, left))}</div>
                <div style={{ fontSize: 9.5, color: TC.concrete }}>{left > 0 ? "baqi advance" : "khatam"}</div>
              </div>
            </div>
            <div style={{ fontSize: 10.5, color: TC.inkSoft, marginTop: 4 }}>Liya: Rs {rbMoney(x.amount)}{Number(x.used) ? " · bill mein laga: Rs " + rbMoney(x.used) : ""}{Number(x.returnedAmt) ? " · wapas diya: Rs " + rbMoney(x.returnedAmt) : ""}</div>
            {(x.uses || []).length ? <div style={{ fontSize: 10.5, color: "#1E6B33", marginTop: 2 }}>{(x.uses || []).map(function (u) { return "Bill #" + (u.serial || "-") + " mein Rs " + rbMoney(u.amount) + " (" + rbDate(u.date) + ")"; }).join(" · ")}</div> : null}
            {left > 0 ? (
              <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                {p.onApply ? <button onClick={function () { openApply(x); }} style={{ flex: 1, padding: "8px", borderRadius: 7, border: "1.5px solid " + TC.garden, background: applyFor === x.id ? TC.garden : "transparent", color: applyFor === x.id ? TC.cream : TC.garden, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>+ Bill mein lagayein</button> : null}
                <button onClick={function () { reset(); setMode(x.id); window.scrollTo(0, 0); }} style={{ flex: 1, padding: "8px", borderRadius: 7, border: "1.5px solid " + TC.stamp, background: "transparent", color: TC.stamp, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>− Wapas dein</button>
              </div>
            ) : null}
            {applyFor === x.id && left > 0 ? (function () {
              var bl = dueBillsFor(x), sel = null; bl.forEach(function (b0) { if (b0.id === apBill) sel = b0; });
              var mx = sel ? Math.min(left, Number(sel.dues) || 0) : 0, n = Number(apAmt) || 0, ok = sel && n > 0 && n <= mx + 0.001;
              return (
                <div style={{ marginTop: 8, background: "#26301F", border: "1.5px solid " + TC.garden, borderRadius: 8, padding: 10 }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: TC.cream, marginBottom: 6 }}>Advance #{x.no} kis bill mein lagana hai?</div>
                  {bl.length === 0 ? <div style={{ fontSize: 11.5, color: "#E6C875" }}>Koi baqaya wala bill nahi</div> : (
                    <select value={apBill} onChange={function (ev) { var id = ev.target.value; setApBill(id); var b1 = null; bl.forEach(function (b0) { if (b0.id === id) b1 = b0; }); setApAmt(b1 ? String(Math.min(left, Number(b1.dues) || 0)) : ""); }} style={inS}>
                      <option value="">- Bill chunein -</option>
                      {bl.map(function (b0) { return <option key={b0.id} value={b0.id}>{"#" + b0.serial + " · " + (b0.customerName || "-") + " · " + rbDate(b0.date) + " · baqaya Rs " + rbMoney(b0.dues)}</option>; })}
                    </select>
                  )}
                  {sel ? <input type="number" inputMode="decimal" value={apAmt} onChange={function (ev) { setApAmt(ev.target.value); }} placeholder="Kitna lagana hai (Rs)" style={Object.assign({}, inS, { fontSize: 16, fontWeight: 700 })} /> : null}
                  {sel && n > mx + 0.001 ? <div style={{ fontSize: 11, color: "#F0A08A", marginBottom: 6 }}>Zyada se zyada Rs {rbMoney(mx)}</div> : null}
                  <div style={{ fontSize: 10.5, color: "#A39C8A", marginBottom: 8 }}>Bill ka baqaya kam ho ga. Naqad raqam advance wale din ({rbDate(x.date)}) Day Book mein aa chuki, dobara nahi aaye gi.</div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={function () { setApplyFor(""); }} style={{ flex: 1, padding: 10, borderRadius: 8, border: "1.5px solid #3A362C", background: "transparent", color: "#A39C8A", fontWeight: 700, cursor: "pointer" }}>Cancel</button>
                    <button disabled={!ok} onClick={function () { if (!window.confirm("Advance #" + x.no + " se Rs " + rbMoney(n) + " bill #" + sel.serial + " (" + (sel.customerName || "") + ") mein lagayein?")) return; if (p.onApply(x.id, sel.id, n)) setApplyFor(""); }} style={{ flex: 2, padding: 10, borderRadius: 8, border: "none", background: ok ? TC.garden : "#4A4638", color: TC.cream, fontWeight: 800, cursor: ok ? "pointer" : "not-allowed" }}>Bill mein lagayein</button>
                  </div>
                </div>
              );
            })() : null}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Labour ledger: din-wise list (har din ka kaam), har hafte ka total: mazdoori, mila, baqi ---------- */
function rbLabourQty(x) {
  if (x.kind === "garder") return Number(x.pieces) || 0;
  return Number(x.qty) || 0;
}
function rbLabourUnitWord(t, kind) { return kind === "garder" ? "garder" : (kind === "slab" ? "slab" : (kind === "ring" ? "ring" : (kind === "fitting" ? "sq ft" : ""))); }
/* labour ledger line: ek line, ek Edit / Delete; kai size hon to "Edit" se size-wise list khulti hai */
function RbLedEdBtns(p) {
  var a = React.useState(false), open = a[0], setOpen = a[1];
  var xs = p.xs.filter(function (o) { return o && o.x; }), eb = p.eb;
  if (!xs.length) return null;
  var many = xs.length > 1;
  function lbl(x) { return (x.variant ? x.variant + " · " : "") + (Math.round((Number(x.qty) || 0) * 100) / 100) + (x.rate ? " × " + x.rate : "") + " = " + rbMoney(x.amount); }
  function delAll() {
    var tot = xs.reduce(function (n, o) { return n + (Number(o.x.amount) || 0); }, 0);
    if (!window.confirm((many ? "Is din ki poori line (" + xs.length + " entries)" : (xs[0].k === "work" ? "Ye kaam" : "Ye entry")) + " delete karein? Rs " + rbMoney(tot) + " (" + rbDate(xs[0].x.date) + ")")) return;
    xs.forEach(function (o) { p.onDel(o.k, o.x); });
  }
  return (
    <div className="no-print" data-html2canvas-ignore="true" style={{ marginTop: 3 }}>
      <div style={{ display: "flex", gap: 4 }}>
        {xs[0].noEdit && !many ? null : <button type="button" onClick={function () { if (many) setOpen(!open); else p.onEdit(xs[0].k, xs[0].x); }} style={Object.assign({}, eb, { border: "1px solid #1F3F8A", color: "#1F3F8A" })}>{many ? (open ? "Band" : "Edit") : "Edit"}</button>}
        <button type="button" onClick={delAll} style={Object.assign({}, eb, { border: "1px solid #B0262B", color: "#B0262B" })}>Delete</button>
      </div>
      {many && open ? xs.map(function (o, oi) { return (
        <div key={o.x.id || oi} style={{ display: "flex", gap: 4, alignItems: "center", marginTop: 3 }}>
          <span style={{ fontSize: 9.5, color: "#555" }}>{lbl(o.x)}</span>
          <button type="button" onClick={function () { p.onEdit(o.k, o.x); }} style={Object.assign({}, eb, { border: "1px solid #1F3F8A", color: "#1F3F8A" })}>Edit</button>
          <button type="button" onClick={function () { if (window.confirm("Ye entry delete karein? Rs " + rbMoney(o.x.amount))) p.onDel(o.k, o.x); }} style={Object.assign({}, eb, { border: "1px solid #B0262B", color: "#B0262B" })}>Delete</button>
        </div>
      ); }) : null}
    </div>
  );
}
function RbLabourDayLedger(p) {
  rbUseBack(!p.inline, p.onClose);
  var t = p.t, lb = p.lb, tot = p.tot;
  var a = React.useState({ preset: "all" }), range = a[0], setRange = a[1];
  var r = resolveRange(range);
  var oa = Math.max(0, Number(lb.opening) || 0), opening = lb.openingDir === "adv" ? -oa : oa;
  var days = {};
  function D(d) { var k = String(d || ""); if (!days[k]) days[k] = { date: k, kinds: {}, parts: {}, fits: [], pays: [], work: 0, paid: 0, notes: [] }; return days[k]; }
  (tot.works || []).forEach(function (x) {
    var d = D(x.date); var q = rbLabourQty(x); d.kinds[x.kind] = (d.kinds[x.kind] || 0) + q; d.work += Number(x.amount) || 0;
    /* hisab dikhane ke liye: kaam x rate = raqam (har kism aur rate alag) */
    var rt = Number(x.rate) || 0, pk = x.kind + "|" + rt;
    /* chhat fitting: har customer alag line - naam, slab fotwari, extra garder */
    if (x.kind === "fitting") { var segs = String(x.note || "").split(" \u00b7 "); var gm = String(x.note || "").match(/extra garder (\d+) x ([\d.]+)/); d.fits.push({ saleId: x.src === "sale" ? x.srcId : null, cust: segs.slice(0, 2).join(" \u00b7 ") || "-", qty: Number(x.qty) || 0, rate: rt, slabAmt: (Number(x.qty) || 0) * rt, extra: Number(x.extra) || 0, gN: gm ? Number(gm[1]) : 0, gR: gm ? Number(gm[2]) : 0, amt: Number(x.amount) || 0, x: x }); return; }
    /* extra kaam: apni tafseel ke saath alag line */
    if (x.kind === "custom") { d.fits.push({ custom: true, cust: "-", note: x.note || "Extra kaam", amt: Number(x.amount) || 0, x: x }); return; }
    var pt = d.parts[pk] || (d.parts[pk] = { kind: x.kind, rate: rt, qty: 0, mult: 0, amt: 0, xs: [] });
    pt.xs.push(x); pt.qty += q; pt.mult += Number(x.qty) || 0; pt.amt += Number(x.amount) || 0;
  });
  (tot.payments || []).forEach(function (x) { var d = D(x.date); d.paid += Number(x.amount) || 0; d.pays.push({ amount: Number(x.amount) || 0, note: x.note || "", by: x.byName || (x.by === "admin" ? "Admin" : (x.by === "accountant" ? "User" : "")), type: x.type, x: x }); if (x.type === "advCut") d.notes.push("advance se kata " + rbMoney(x.amount)); else if (x.note) d.notes.push(x.note); });
  var list = Object.keys(days).sort().map(function (k) { return days[k]; });
  /* range se pehle ka sab "pichla baqi" */
  var carry = opening, shown = [];
  list.forEach(function (d) { if (r.from && d.date < r.from) carry += d.work - d.paid; else if (!r.to || d.date <= r.to) shown.push(d); });
  function kindsText(kinds) { return Object.keys(kinds).map(function (k) { return kinds[k] + " " + (rbLabourUnitWord(t, k) || t(labourKind(k).labelKey)); }).join(", "); }
  /* lines + hafta total */
  var lines = [], bal = carry, wk = null, wAgg = null, gW = 0, gP = 0;
  function closeWeek() { if (!wAgg) return; lines.push({ week: true, from: wk.from, to: wk.to, kinds: wAgg.kinds, work: wAgg.work, paid: wAgg.paid, bal: bal }); }
  shown.forEach(function (d) {
    var w = rbWeekOf(d.date || rbToday());
    if (!wk || w.from !== wk.from) { closeWeek(); wk = w; wAgg = { kinds: {}, work: 0, paid: 0 }; }
    gW += d.work; gP += d.paid;
    Object.keys(d.kinds).forEach(function (k) { wAgg.kinds[k] = (wAgg.kinds[k] || 0) + d.kinds[k]; });
    wAgg.work += d.work; wAgg.paid += d.paid;
    /* har cheez alag line: customer + fotwari tafseel + raqam, phir payment (received) - har line ke baad balance */
    var pk0 = Object.keys(d.parts);
    if (pk0.length) { var pAmt = 0; var pTx = pk0.map(function (pk) { var pt = d.parts[pk]; pAmt += pt.amt; var unit = rbLabourUnitWord(t, pt.kind) || t(labourKind(pt.kind).labelKey); var rr = (Math.round(pt.rate * 100) / 100).toLocaleString("en-US"); return (pt.kind === "garder" ? pt.qty + " " + unit + " (" + pt.mult + " bharai \u00d7 " + rr + ")" : pt.qty + " " + unit + " \u00d7 " + rr) + " = " + rbMoney(pt.amt); }); bal += pAmt; var pXs = []; pk0.forEach(function (pk) { pXs = pXs.concat(d.parts[pk].xs || []); }); lines.push({ date: d.date, cust: "-", tx: pTx, work: pAmt, paid: 0, bal: bal, xs: pXs.map(function (x) { return { k: "work", x: x }; }) }); }
    d.fits.forEach(function (f) { if (f.custom) { bal += f.amt; lines.push({ date: d.date, cust: "-", tx: ["Extra kaam \u2014 " + f.note], work: f.amt, paid: 0, bal: bal, xs: [{ k: "work", x: f.x }] }); return; } var tx = ["Fotwari " + f.qty + " sq ft \u00d7 " + (Math.round(f.rate * 100) / 100).toLocaleString("en-US") + " = " + rbMoney(f.slabAmt)]; if (f.extra > 0) tx.push("Extra garder " + (f.gN ? f.gN + " \u00d7 " + rbMoney(f.gR) + " " : "") + "= " + rbMoney(f.extra)); bal += f.amt; lines.push({ date: d.date, cust: f.cust, saleId: f.saleId, tx: tx, work: f.amt, paid: 0, bal: bal, xs: [{ k: "work", x: f.x }] }); });
    d.pays.forEach(function (py) { bal -= py.amount; lines.push({ date: d.date, cust: "-", pay: true, tx: [(py.type === "advCut" ? "Advance se kata" : (py.type === "advance" ? "Advance diya" : "Payment di")) + (py.note ? " \u2014 " + py.note : "") + (py.by ? " (dene wala: " + py.by + ")" : "")], work: 0, paid: py.amount, bal: bal, xs: [{ k: "pay", x: py.x }] }); });
  });
  closeWeek();
  /* maujooda (aakhri) hafta: labour ka khata kholte hi seedha usi hafte par aaye - scroll na karna pare */
  var curWkFrom = wk ? wk.from : null, curIdx = -1;
  lines.forEach(function (l, i) { if (curIdx < 0 && !l.week && l.date && curWkFrom && rbWeekOf(l.date).from === curWkFrom) curIdx = i; });
  var cwRef = React.useRef(null);
  React.useEffect(function () {
    /* app mein smooth scroll laga hai - us se do scroll aapas mein kat jate the; is liye seedha (bina aahista) usi jagah le jate hain */
    var placed = -1;
    function go(again) {
      var el = cwRef.current; if (!el) return;
      try {
        var de = document.documentElement, old = de.style.scrollBehavior; de.style.scrollBehavior = "auto";
        var par = p.inline ? null : el.closest("[data-rbll-scroll]");
        if (par) { if (!again || par.scrollTop === placed) { par.scrollTop = Math.max(0, par.scrollTop + el.getBoundingClientRect().top - par.getBoundingClientRect().top - 60); placed = par.scrollTop; } }
        else if (!again || Math.abs(window.pageYOffset - placed) < 3) { window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.pageYOffset - 70)); placed = window.pageYOffset; }
        de.style.scrollBehavior = old;
      } catch (e) {}
    }
    var t1 = setTimeout(function () { go(false); }, 400);
    var t2 = setTimeout(function () { go(true); }, 1200); /* font / tasveer der se aaye to dobara theek jagah (agar banda ne khud scroll na kiya ho) */
    return function () { clearTimeout(t1); clearTimeout(t2); };
  }, [lb.id]);
  var idRef = React.useRef("rbll" + rbUid());
  function printIt() {
    var el = document.getElementById(idRef.current); if (!el) return;
    var w = window.open("", "_blank"); if (!w) { window.print(); return; }
    var cl = el.cloneNode(true); Array.prototype.forEach.call(cl.querySelectorAll("[data-html2canvas-ignore]"), function (n) { n.remove(); });
    w.document.write("<html><head><title>Labour Ledger</title><meta name='viewport' content='width=device-width,initial-scale=1'></head><body style='margin:12px;font-family:Arial,sans-serif;background:#fff'>" + cl.outerHTML + "</body></html>");
    w.document.close(); w.focus(); setTimeout(function () { w.print(); }, 400);
  }
  var cell = { border: "1px solid #bbb", padding: "3px 3px", fontSize: 10.5, color: "#222", verticalAlign: "top", whiteSpace: "nowrap" };
  var head = Object.assign({}, cell, { background: "#EFE9D6", fontWeight: 700, whiteSpace: "normal" });
  var wkC = Object.assign({}, cell, { background: "#FFF3D6", fontWeight: 700 });
  function m(v) { return v ? rbMoney(v) : ""; }
  function bt(v) { return (v < 0 ? "-" : "") + rbMoney(Math.abs(v)); }
  /* Admin: har line par chhota Edit / Delete (tasveer / print mein nahi aata) */
  var canEd = !!(p.isAdmin && p.onEditEntry && p.onDelEntry);
  var eb = { padding: "0 6px", borderRadius: 4, background: "#fff", fontSize: 9.5, fontWeight: 700, cursor: "pointer", lineHeight: 1.5 };
  function edBtns(xs) {
    if (!canEd || !xs || !xs.length) return null;
    return <RbLedEdBtns xs={xs} eb={eb} onEdit={p.onEditEntry} onDel={p.onDelEntry} />;
  }
  var inl = !!p.inline;
  return (
    <div data-rbll-scroll="1" style={inl ? {} : { position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", zIndex: 9500, overflowY: "auto" }}>
      <div style={inl ? {} : { maxWidth: 560, margin: "0 auto", minHeight: "100vh", padding: "12px 6px", background: TC.appBg }}>
        <div style={{ display: "flex", justifyContent: inl ? "flex-end" : "space-between", alignItems: "center", marginBottom: 10 }}>
          {inl ? null : <button onClick={p.onClose} style={{ background: "none", border: "none", color: TC.cream, fontSize: 13, cursor: "pointer", padding: 0 }}>&#8592; Wapas</button>}
          <span style={{ display: "flex", gap: 6, alignItems: "flex-start" }}><RbShotBtn targetId={idRef.current} name="ledger" /><button onClick={printIt} style={{ padding: "8px 14px", borderRadius: 7, border: "none", background: TC.amber, color: TC.ink, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>Print / PDF</button></span>
        </div>
        <RangeFilter t={t} range={range} onChange={setRange} />
        <div id={idRef.current} data-shot="1" style={{ background: "#fff", borderRadius: 6, padding: "10px 4px", overflowX: "auto", fontFamily: "Arial, Helvetica, sans-serif" }}>
          <div style={{ textAlign: "center", fontSize: 18, fontWeight: 700, color: "#B0262B" }}>{t("appName")}</div>
          <RbTagline color="#9A6A12" size={12} />
          <div style={{ textAlign: "center", fontSize: 15, fontWeight: 700, color: "#1F3F8A", margin: "4px 0" }}>Labour Ledger - {lb.name}</div>
          <div style={{ textAlign: "center", fontSize: 11.5, color: "#333", marginBottom: 8 }}>{!r.from && !r.to ? "Shuru se ab tak" : (r.from ? rbDate(r.from) : "") + " - " + (r.to ? rbDate(r.to) : rbDate(rbToday()))}</div>
          <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "auto" }}>
            <thead><tr>
              <th style={Object.assign({}, head, { width: "12%" })}>Date</th>
              <th style={Object.assign({}, head, { width: "20%" })}>Customer</th>
              <th style={head}>Fotwari / Tafseel</th>
              <th style={Object.assign({}, head, { width: "13%", textAlign: "right" })}>Total amount</th>
              <th style={Object.assign({}, head, { width: "12%", textAlign: "right" })}>Received</th>
              <th style={Object.assign({}, head, { width: "13%", textAlign: "right" })}>Balance</th>
            </tr></thead>
            <tbody>
              {carry ? <tr><td style={cell}>{r.from ? rbDateDin(r.from) : (lb.openingDate ? rbDate(lb.openingDate) : "-")}</td><td style={cell}>-</td><td style={Object.assign({}, cell, { fontWeight: 700 })}>{r.from ? "Pichla baqi" : "Purana baqi"}</td><td style={cell}></td><td style={cell}></td><td style={Object.assign({}, cell, { textAlign: "right", fontWeight: 700 })}>{bt(carry)}</td></tr> : null}
              {lines.length === 0 ? <tr><td colSpan={6} style={Object.assign({}, cell, { textAlign: "center", color: "#888" })}>Koi entry nahi</td></tr> : lines.map(function (l, i) {
                if (l.week) return (
                  <tr key={i}>
                    <td colSpan={3} style={Object.assign({}, wkC, { whiteSpace: "normal" })}>Hafta {rbDate(l.from)} - {rbDate(l.to)}{Object.keys(l.kinds).length ? ": " + kindsText(l.kinds) : ""}</td>
                    <td style={Object.assign({}, wkC, { textAlign: "right" })}>{rbMoney(l.work)}</td>
                    <td style={Object.assign({}, wkC, { textAlign: "right" })}>{rbMoney(l.paid)}</td>
                    <td style={Object.assign({}, wkC, { textAlign: "right", color: "#B0262B" })}>{bt(l.bal)}</td>
                  </tr>
                );
                return (
                  <tr key={i} ref={i === curIdx ? cwRef : undefined}>
                    <td style={cell}>{l.date ? rbDateDin(l.date) : "-"}</td>
                    <td style={Object.assign({}, cell, { whiteSpace: "normal", fontWeight: l.cust !== "-" ? 700 : 400, color: l.cust !== "-" ? "#1F3F8A" : "#888" })}>{l.cust}</td>
                    <td style={Object.assign({}, cell, { wordBreak: "break-word", whiteSpace: "normal", color: l.pay ? "#1E7A3C" : "#222" })}>{l.tx.map(function (x, xi) { return <div key={xi}>{x}{xi === 0 && l.saleId ? <RbChhatFotEdit inline={true} allowUser={inl} saleId={l.saleId} /> : null}</div>; })}{edBtns(l.xs)}</td>
                    <td style={Object.assign({}, cell, { textAlign: "right", fontWeight: 700 })}>{m(l.work)}</td>
                    <td style={Object.assign({}, cell, { textAlign: "right", color: "#1E7A3C", fontWeight: 700 })}>{m(l.paid)}</td>
                    <td style={Object.assign({}, cell, { textAlign: "right", fontWeight: 700, color: l.bal < 0 ? "#1E7A3C" : "#222" })}>{bt(l.bal)}</td>
                  </tr>
                );
              })}
              <tr>
                <td colSpan={3} style={Object.assign({}, cell, { textAlign: "right", fontWeight: 700 })}>Kul</td>
                <td style={Object.assign({}, cell, { textAlign: "right", fontWeight: 700 })}>{rbMoney(gW)}</td>
                <td style={Object.assign({}, cell, { textAlign: "right", fontWeight: 700 })}>{rbMoney(gP)}</td>
                <td style={Object.assign({}, cell, { textAlign: "right", fontWeight: 700, color: "#B0262B" })}>{bt(bal)}</td>
              </tr>
            </tbody>
          </table>
          <div style={{ marginTop: 10, padding: "10px 12px", border: "2px solid #B0262B", borderRadius: 6, display: "flex", justifyContent: "space-between", alignItems: "center", background: "#FFF6F6" }}>
            <span style={{ fontSize: 15, fontWeight: 800, color: "#222" }}>Total Balance</span>
            <span style={{ fontSize: 17, fontWeight: 800, color: bal < 0 ? "#1E7A3C" : "#B0262B" }}>Rs {bt(bal)}</span>
          </div>
          <div style={{ fontSize: 10.5, color: "#555", marginTop: 6 }}>Hafta Jumma se Jumeraat tak. Baqi = hum ne labour ko dena hai. Minus (-) = labour ko zyada diya hua (advance).</div>
          {(tot.advEntries || []).length ? (function () {
            var ab = 0;
            var list = (tot.advEntries || []).slice().sort(function (m, n) { return String(m.date || "").localeCompare(String(n.date || "")) || String(m.createdAt || "").localeCompare(String(n.createdAt || "")); });
            return (
              <div style={{ marginTop: 14 }}>
                <div style={{ textAlign: "center", fontSize: 14, fontWeight: 700, color: "#1F3F8A", marginBottom: 6 }}>Bara advance (alag hisaab)</div>
                <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "auto" }}>
                  <thead><tr>
                    <th style={Object.assign({}, head, { width: "16%" })}>Date</th>
                    <th style={head}>Tafseel</th>
                    <th style={Object.assign({}, head, { width: "17%", textAlign: "right" })}>Diya</th>
                    <th style={Object.assign({}, head, { width: "17%", textAlign: "right" })}>Kata</th>
                    <th style={Object.assign({}, head, { width: "17%", textAlign: "right" })}>Baqi</th>
                  </tr></thead>
                  <tbody>
                    {list.map(function (x, i) {
                      var aj = x.type === "advAdj" ? Number(x.amount) || 0 : 0;
                      var given = x.type === "advance" ? Number(x.amount) || 0 : (aj > 0 ? aj : 0), cut = x.type === "advCut" ? Number(x.amount) || 0 : (aj < 0 ? -aj : 0);
                      ab += given - cut;
                      return (
                        <tr key={i}>
                          <td style={cell}>{rbDateDin(x.date)}</td>
                          <td style={Object.assign({}, cell, { wordBreak: "break-word", whiteSpace: "normal" })}>{(x.type === "advance" ? "Advance diya" : (x.type === "advAdj" ? "Advance theek kiya" : "Mazdoori se kata")) + (x.note ? " - " + x.note : "")}{edBtns([{ k: "pay", x: x, noEdit: x.type === "advAdj" }])}</td>
                          <td style={Object.assign({}, cell, { textAlign: "right" })}>{given ? rbMoney(given) : ""}</td>
                          <td style={Object.assign({}, cell, { textAlign: "right" })}>{cut ? rbMoney(cut) : ""}</td>
                          <td style={Object.assign({}, cell, { textAlign: "right", fontWeight: 700, color: "#B0262B" })}>{rbMoney(ab)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })() : null}
        </div>
      </div>
    </div>
  );
}

/* ---------- Stock: is tareekh se us tareekh tak - bana, bika, wastage, maujood ---------- */
function RbStockRangeReport(p) {
  var t = p.t;
  var a = React.useState({ preset: "7d" }), range = a[0], setRange = a[1];
  var c = React.useState("slab"), cat = c[0], setCat = c[1];
  var r = resolveRange(range);
  var rep = p.report(r.from, r.to);
  function rowsFor(cc) {
    var seen = {}, list = [];
    rbBachaLast(cc, p.variantsFor(cc)).forEach(function (v) { seen[String(v)] = 1; list.push(v); });
    Object.keys(rep[cc] || {}).forEach(function (k) { if (!seen[k]) list.push(rep[cc][k].variant); });
    return list.map(function (v) { var x = (rep[cc] || {})[String(v)] || { made: 0, sold: 0, wasted: 0, closing: 0, opening: 0, conv: 0 }; return { v: v, x: x }; })
      .filter(function (o) { return o.x.made || o.x.sold || o.x.wasted || o.x.closing || o.x.conv; });
  }
  function tot(cc) { return rowsFor(cc).reduce(function (n, o) { n.made += o.x.made; n.sold += o.x.sold; n.wasted += o.x.wasted; n.closing += o.x.closing; return n; }, { made: 0, sold: 0, wasted: 0, closing: 0 }); }
  var rows = rowsFor(cat), T = tot(cat);
  var th = { fontSize: 10.5, color: TC.inkSoft, fontWeight: 700, textAlign: "right", padding: "5px 4px", borderBottom: "1.5px solid " + TC.paperLine };
  var td = { fontSize: 12.5, color: TC.ink, textAlign: "right", padding: "6px 4px", borderBottom: "1px dashed " + TC.paperLine, whiteSpace: "nowrap" };
  var label = !r.from && !r.to ? "Shuru se ab tak" : (r.from ? rbDate(r.from) : "") + " se " + (r.to ? rbDate(r.to) : rbDate(rbToday())) + " tak";
  var col = cat === "garden" ? TC.garden : TC.slab;
  var th = { fontSize: 10, letterSpacing: 0.4, textTransform: "uppercase", color: TC.cream, fontWeight: 800, textAlign: "right", padding: "8px 6px", background: col };
  var td = { fontSize: 12.5, color: TC.ink, textAlign: "right", padding: "7px 6px", borderBottom: "1px solid #EEE5CB", whiteSpace: "nowrap" };
  return (
    <RbStCard accent={TC.amber} icon="history" title="Stock hisaab - date se date" sub={label}>
      <RangeFilter t={t} range={range} onChange={setRange} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
        {["garden", "slab"].map(function (cc) { var x = tot(cc), on = cat === cc, cl = cc === "garden" ? TC.garden : TC.slab, dk = cc === "garden" ? TC.gardenDark : TC.slabDark; return (
          <button key={cc} onClick={function () { setCat(cc); }} style={{ textAlign: "start", padding: "11px 12px", borderRadius: 14, border: "2px solid " + (on ? "#F2C46B" : "transparent"), background: on ? "linear-gradient(135deg, " + cl + " 0%, " + dk + " 100%)" : "#FFFDF6", color: on ? TC.cream : TC.ink, cursor: "pointer", boxShadow: on ? "0 4px 12px rgba(0,0,0,0.22)" : "none", outline: on ? "none" : "1px solid #E6DDC0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
              <span style={{ fontSize: 13.5, fontWeight: 800 }}>{t(cc)}</span>
              <span className="rb-mono" style={{ fontSize: 20, fontWeight: 800, color: on ? TC.cream : rbStColor(x.closing) }}>{x.closing}</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4, fontSize: 10, opacity: on ? 0.95 : 1 }}>
              <span>Bana <b className="rb-mono">{x.made}</b></span><span>Bika <b className="rb-mono">{x.sold}</b></span><span>Wast. <b className="rb-mono">{x.wasted}</b></span>
            </div>
          </button>); })}
      </div>
      <div style={{ borderRadius: 12, overflow: "hidden", border: "1px solid #E6DDC0", background: "#FFFDF6" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr>
          <th style={Object.assign({}, th, { textAlign: "left" })}>Size</th>
          <th style={th}>Bana</th><th style={th}>Bika</th><th style={th}>Wastage</th><th style={th}>Maujood</th>
        </tr></thead>
        <tbody>
          {rows.length === 0 ? <tr><td colSpan={5} style={Object.assign({}, td, { textAlign: "center", color: TC.concrete })}>Is waqt mein koi hisaab nahi</td></tr> : rows.map(function (o, i) {
            var bacha = rbIsBacha(cat, o.v);
            return (
              <tr key={String(o.v)} style={{ background: bacha ? "rgba(110,198,255,0.13)" : (i % 2 ? "#F7F1DF" : "transparent") }}>
                <td className="rb-mono" style={Object.assign({}, td, { textAlign: "left", fontWeight: 800, color: bacha ? "#1C6FA8" : TC.ink })}>{rbVariantNum(cat, o.v)}{cat === "garden" ? " ft" : ""}{variantCustomLabel(cat, o.v) ? " " + variantCustomLabel(cat, o.v) : ""}</td>
                <td style={td}>{o.x.made || ""}</td>
                <td style={td}>{o.x.sold || ""}</td>
                <td style={Object.assign({}, td, { color: o.x.wasted ? TC.stamp : TC.ink })}>{o.x.wasted || ""}</td>
                <td style={td}><span className="rb-mono" style={{ display: "inline-block", minWidth: 34, textAlign: "center", padding: "2px 8px", borderRadius: 20, fontWeight: 800, color: TC.cream, background: o.x.closing < 0 ? TC.stamp : (o.x.closing > 0 ? TC.success : "#A9A28F") }}>{o.x.closing}</span></td>
              </tr>
            );
          })}
          <tr style={{ background: "#EFE6CB" }}>
            <td style={Object.assign({}, td, { textAlign: "left", fontWeight: 800, borderBottom: "none" })}>Kul</td>
            <td style={Object.assign({}, td, { fontWeight: 800, borderBottom: "none" })}>{T.made}</td>
            <td style={Object.assign({}, td, { fontWeight: 800, borderBottom: "none" })}>{T.sold}</td>
            <td style={Object.assign({}, td, { fontWeight: 800, borderBottom: "none" })}>{T.wasted}</td>
            <td style={Object.assign({}, td, { fontWeight: 800, borderBottom: "none", color: TC.success, fontSize: 14 })}>{T.closing}</td>
          </tr>
        </tbody>
      </table>
      </div>
      <div style={{ fontSize: 10, color: TC.concrete, marginTop: 8 }}>Bika = gate pass se nikla maal (wapsi minus). Maujood = aakhri date par stock mein.</div>
    </RbStCard>
  );
}

/* ---------- Super Admin: opening stock (app shuru karte waqt pehle se para maal) ---------- */
function RbOpeningStockModal(p) {
  var t = p.t;
  var a = rbUseDraft("openingstock", "cat", p.startCat || "slab"), cat = a[0], setCat = a[1];
  var b = rbUseDraft("openingstock", "qtys", {}), qtys = b[0], setQtys = b[1];
  var d = React.useState(rbToday()), date = d[0], setDate = d[1];
  function key(c, v) { return c + "|" + v; }
  var rows = [];
  ["garden", "slab"].forEach(function (cc) { rbBachaLast(cc, p.variantsFor(cc)).forEach(function (v) { var q = Number(qtys[key(cc, v)]) || 0; if (q > 0) rows.push({ category: cc, variant: v, qty: q }); }); });
  var totalPcs = rows.reduce(function (n, r) { return n + r.qty; }, 0);
  function catCount(cc) { return rows.filter(function (r) { return r.category === cc; }).length; }
  var small = Object.assign({}, rbInput(), { fontSize: 15, marginBottom: 0, padding: "8px 8px", textAlign: "center", width: 90 });
  return (
    <ModalShell onClose={p.onClose} title="Purana stock (opening)">
      <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 10 }}>App shuru karte waqt jo maal pehle se ahate mein maujood hai wo yahan likhein. Is par labour ke paise aur cement nahi lagti, aur ye "bana" mein nahi gina jata - sirf stock mein judta hai.</div>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        {[["garden", TC.garden], ["slab", TC.slab]].map(function (o) { var on = cat === o[0], n = catCount(o[0]); return <button key={o[0]} onClick={function () { setCat(o[0]); }} style={{ flex: 1, padding: "9px 8px", borderRadius: 8, border: "2px solid " + (on ? o[1] : "#3A362C"), background: on ? o[1] : "transparent", color: on ? TC.cream : "#A39C8A", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>{t(o[0])}{n ? " (" + n + ")" : ""}</button>; })}
      </div>
      <div style={{ marginBottom: 12 }}>
        {rbBachaLast(cat, p.variantsFor(cat)).map(function (v) {
          var k = key(cat, v), bacha = rbIsBacha(cat, v), filled = (Number(qtys[k]) || 0) > 0;
          return (
            <div key={k} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 6px", borderBottom: "1px dashed #3A362C", background: bacha ? RB_BACHA_BG : "transparent", borderRadius: bacha ? 6 : 0 }}>
              <div className="rb-mono" style={{ flex: 1, fontSize: 14, fontWeight: 700, color: bacha ? RB_BACHA_COLOR : (filled ? "#E6C875" : TC.cream) }}>{variantLabel(t, cat, v)}</div>
              <input type="number" inputMode="numeric" value={qtys[k] || ""} onChange={function (ev) { var n = Object.assign({}, qtys); n[k] = ev.target.value; setQtys(n); }} placeholder="0" style={small} />
            </div>
          );
        })}
      </div>
      <Field label={t("date")}>
        <input type="date" value={date} onChange={function (ev) { setDate(ev.target.value); }} style={rbInput()} />
      </Field>
      {rows.length ? <div style={{ background: TC.appBg2, borderRadius: 8, padding: 10, marginBottom: 10, fontSize: 12, color: "#D8CDA9" }}>{rows.map(function (r) { return <div key={key(r.category, r.variant)}>{variantLabel(t, r.category, r.variant)} — {r.qty}</div>; })}<div style={{ marginTop: 6, fontWeight: 700, color: TC.cream }}>Kul: {totalPcs} {t("pieces")}</div></div> : null}
      <button disabled={!rows.length} onClick={function () { if (window.confirm("Purana stock darj karein? Kul " + totalPcs + " pieces")) p.onSave(rows, date); }} style={{ width: "100%", padding: "12px", borderRadius: 8, border: "none", background: rows.length ? TC.amber : "#4A4638", color: rows.length ? TC.ink : TC.cream, fontSize: 13.5, fontWeight: 800, cursor: rows.length ? "pointer" : "not-allowed" }}>{rows.length ? "Purana stock save karein (" + rows.length + " size)" : "Purana stock save karein"}</button>
    </ModalShell>
  );
}

/* ---------- Super Admin: maal (cement waghera) ka purana stock ---------- */
function RbMaterialOpeningModal(p) {
  var init = {}; Object.keys(p.value || {}).forEach(function (k) { init[k] = String((p.value[k] || {}).qty || ""); });
  var a = React.useState(init), vals = a[0], setVals = a[1];
  var firstDate = null; Object.keys(p.value || {}).forEach(function (k) { if (!firstDate && p.value[k].date) firstDate = p.value[k].date; });
  var b = React.useState(firstDate || rbToday()), date = b[0], setDate = b[1];
  var small = Object.assign({}, rbInput(), { fontSize: 15, marginBottom: 0, padding: "8px 8px", textAlign: "center", width: 100 });
  return (
    <ModalShell onClose={p.onClose} title="Maal ka purana stock">
      <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 10 }}>App shuru karte waqt jo maal (cement ki bori waghera) pehle se maujood hai wo likhein. Ye kisi supplier ke khate mein nahi jata, sirf stock mein judta hai. Dobara khol kar badal bhi sakte hain.</div>
      {(function () { var l = (p.materials || []).slice(); if (!l.some(function (m) { return m.id === "cement"; })) l.unshift({ id: "cement", name: "Cement", unit: "Bori" }); if (p.only) l = l.filter(function (m) { return m.id === p.only; }); return l; })().map(function (m) {
        return (
          <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 2px", borderBottom: "1px dashed #3A362C" }}>
            <div style={{ flex: 1 }}><div style={{ fontSize: 14, fontWeight: 700, color: TC.cream }}>{m.name}</div><div style={{ fontSize: 10.5, color: "#A39C8A" }}>{m.unit}</div></div>
            <input type="number" inputMode="decimal" value={vals[m.id] || ""} onChange={function (ev) { var n = Object.assign({}, vals); n[m.id] = ev.target.value; setVals(n); }} placeholder="0" style={small} />
          </div>
        );
      })}
      <div style={{ marginTop: 10 }}><Field label={p.t("date")}><input type="date" value={date} onChange={function (ev) { setDate(ev.target.value); }} style={rbInput()} /></Field></div>
      <button onClick={function () { if (window.confirm("Maal ka purana stock save karein?")) p.onSave(vals, date); }} style={{ width: "100%", padding: "12px", borderRadius: 8, border: "none", background: TC.amber, color: TC.ink, fontSize: 13.5, fontWeight: 800, cursor: "pointer" }}>Save karein</button>
    </ModalShell>
  );
}

/* ---------- Stock ka hisab: "Aaya / Gaya ka hisab" wali shakal - ek Garder ka, ek Slab ka ----------
   Aaya = bana, purana stock, khareeda, wapas aaya, dusri factory se, badal kar aaya
   Gaya = gate pass (bill no + naam), wastage, dusri factory ko, dusre size mein badla
   Pichla stock + Aaya - Gaya = Maujood (nagg) */
function RbStockLedger(p) {
  var t = p.t;
  rbUseBack(!p.inline, p.onClose);
  var idRef = React.useRef("rbsl" + rbUid());
  var a = React.useState({ preset: "month" }), range = a[0], setRange = a[1];
  /* Hafta: 7 din ka hisab (khulte hi yehi), ‹ › se pichla / agla hafta */
  var wm = React.useState("week"), mode = wm[0], setMode = wm[1];
  function dShift(d, n) { var x = new Date(d + "T00:00:00"); x.setDate(x.getDate() + n); return isoOf(x); }
  /* hafta = Hafta (Saturday) se Juma (Friday) */
  function satOf(d) { var x = new Date(d + "T00:00:00"); return dShift(d, -((x.getDay() + 1) % 7)); }
  var we = React.useState(function () { return satOf(rbToday()); }), weekStart = we[0], setWeekStart = we[1];
  var weekEnd = dShift(weekStart, 6);
  var r = mode === "week" ? { from: weekStart, to: weekEnd } : resolveRange(range);
  var all = p.rowsFor(p.cat, null) || [];
  var opening = 0, ins = [], outs = [], befores = [];
  all.forEach(function (x) {
    var d = String(x.date || ""), aa = Number(x.a) || 0, bb = Number(x.b) || 0;
    if (r.from && d < r.from) { opening += aa - bb; befores.push(x); return; }
    if (r.to && d > r.to) return;
    if (aa) ins.push(x);
    if (bb) outs.push(x);
  });
  var inRun = 0, inLines = ins.map(function (x) { inRun += Number(x.a) || 0; return { r: x, run: inRun }; });
  var outRun = 0, outLines = outs.map(function (x) { outRun += Number(x.b) || 0; return { r: x, run: outRun }; });
  var closing = opening + inRun - outRun;
  var catName = p.catName || t(p.cat), unit = p.unit || "nagg", noSize = !!p.noSize, noBill = !!p.noBill;
  var dated = mode === "week" ? rbDate(r.from) + " - " + rbDate(r.to) : !r.from && !r.to ? "Shuru se ab tak" : (r.from ? rbDate(r.from) : "Shuru") + " - " + rbDate(r.to && r.to < rbToday() ? r.to : rbToday());
  function printIt() {
    var el = document.getElementById(idRef.current); if (!el) return;
    var w = window.open("", "_blank"); if (!w) { window.print(); return; }
    var cl = el.cloneNode(true); Array.prototype.forEach.call(cl.querySelectorAll("[data-supfix]"), function (n) { n.parentNode.removeChild(n); });
    w.document.write("<html><head><title>Stock - " + catName + "</title><meta name='viewport' content='width=device-width,initial-scale=1'></head><body style='margin:12px;font-family:Arial,sans-serif;background:#fff'>" + cl.outerHTML + "</body></html>");
    w.document.close(); w.focus(); setTimeout(function () { w.print(); }, 400);
  }
  var cell = { border: "1px solid #bbb", padding: "1px 3px", fontSize: 10, lineHeight: 1.25, color: "#222", verticalAlign: "middle", whiteSpace: "nowrap" };
  var head = Object.assign({}, cell, { background: "#EFE9D6", fontWeight: 700, textAlign: "center", padding: "2px 3px" });
  var num = Object.assign({}, cell, { textAlign: "right" });
  var totC = Object.assign({}, num, { fontWeight: 700, background: "#F6F1E1" });
  var sumL = Object.assign({}, cell, { fontSize: 12, fontWeight: 700, padding: "4px 6px" });
  var sumR = Object.assign({}, num, { fontSize: 12, fontWeight: 700, padding: "4px 6px", width: "40%" });
  var wrap = Object.assign({}, cell, { whiteSpace: "normal", wordBreak: "break-word" });
  function txtOf(x) { return x.txt || x.detail || ""; }
  function szOf(x) { var z = String(x.sz || ""); return z.toLowerCase().indexOf(String(catName).toLowerCase() + " ") === 0 ? z.slice(String(catName).length + 1) : z; }
  /* din ki list: hafta / 31 din tak har din ka khana; is se lamba waqt ho to sirf woh din jin mein kuch hua */
  var dayCols = (function () {
    var last = mode === "week" ? r.to : (r.to && r.to < rbToday() ? r.to : rbToday());
    if (r.from && last >= r.from) {
      var n = Math.round((new Date(last + "T00:00:00") - new Date(r.from + "T00:00:00")) / 86400000) + 1;
      if (n <= 31) { var out = []; for (var i = 0; i < n; i++) out.push(dShift(r.from, i)); return out; }
    }
    var seen = {}; ins.concat(outs).forEach(function (x) { seen[String(x.date || "").slice(0, 10)] = 1; });
    return Object.keys(seen).filter(function (d) { return d; }).sort();
  })();
  function rowKey(x) { return noSize ? catName : (szOf(x) || "-"); }
  function sortKeys(keys) {
    return keys.sort(function (m, n) {
      var bm = /bacha/i.test(m) ? 1 : 0, bn = /bacha/i.test(n) ? 1 : 0;
      if (bm !== bn) return bm - bn;
      return (parseFloat(n) || 0) - (parseFloat(m) || 0) || String(m).localeCompare(String(n));
    });
  }
  /* poori size list tarteeb se (jo khali ho us par laal 0) */
  function labOf(v) { return szOf({ sz: variantLabel(t, p.cat, v) }); }
  function orderedKeys(dataKeys) {
    if (noSize || p.oneRowMaujood || !Array.isArray(p.variants) || !p.variants.length) return sortKeys(dataKeys);
    var list = [], seen = {};
    p.variants.forEach(function (v) { var k = labOf(v); if (!seen[k]) { seen[k] = 1; list.push(k); } });
    return list.concat(sortKeys(dataKeys.filter(function (k) { return !seen[k]; })));
  }
  var varOf = {}; (Array.isArray(p.variants) ? p.variants : []).forEach(function (v) { varOf[labOf(v)] = v; });
  /* Super Admin: har entry par Edit / Delete (baqi logon ko nazar nahi aata) */
  var sup = !!window.rbSuperApi;
  function fixFor(x) {
    if (!sup || !x || !x.src || !x.coll) return null;
    if (x.coll === "stockLog") {
      var e = x.src;
      return <RbSupFix item={{ id: e.id, date: e.date, qty: e.qty }} noAdvanced={true} label={"Stock - " + (x.sz || "") + " +" + e.qty + " (" + rbDate(e.date) + ")"} onSave={function (n) { window.rbSuperApi.editStock(e.id, n.qty, n.date || e.date); }} onDel={function () { window.rbSuperApi.delStock(e.id); }} />;
    }
    return <RbSupFix coll={x.coll} item={x.src} label={(x.sz ? x.sz + " - " : "") + txtOf(x) + " (" + rbDate(x.date) + ")"} />;
  }
  var RED0 = <span style={{ color: "#C0262D", fontWeight: 700 }}>0</span>;
  function z(v) { return v ? v : RED0; }
  /* aakhir mein Maujood: har size ka Pichla + Aaya - Gaya = Maujood */
  function maujoodList() {
    var m = {};
    function R(k) { return m[k] = m[k] || { op: 0, a: 0, b: 0 }; }
    function mk(x) { return p.oneRowMaujood ? catName : rowKey(x); }
    befores.forEach(function (x) { R(mk(x)).op += (Number(x.a) || 0) - (Number(x.b) || 0); });
    ins.forEach(function (x) { R(mk(x)).a += Number(x.a) || 0; });
    outs.forEach(function (x) { R(mk(x)).b += Number(x.b) || 0; });
    var keys = p.oneRowMaujood ? sortKeys(Object.keys(m)).filter(function (k) { var o = m[k]; return o.op || o.a || o.b; }) : orderedKeys(Object.keys(m));
    keys.forEach(function (k) { R(k); });
    var T = { op: 0, a: 0, b: 0 }; keys.forEach(function (k) { T.op += m[k].op; T.a += m[k].a; T.b += m[k].b; });
    var c = Object.assign({}, num, { textAlign: "center" });
    function mj(o) { return o.op + o.a - o.b; }
    return (
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr>
          <th style={Object.assign({}, head, { textAlign: "left" })}>{noSize || p.oneRowMaujood ? "" : "Size"}</th>
          <th style={head}>Pichla</th>
          <th style={Object.assign({}, head, { color: "#1E7A3C" })}>{p.labelA || "Aaya"}</th>
          <th style={Object.assign({}, head, { color: "#B0262B" })}>{p.labelB || "Gaya"}</th>
          <th style={Object.assign({}, head, { color: "#1F3F8A" })}>Maujood</th>
        </tr></thead>
        <tbody>
          {keys.length === 0 ? <tr><td colSpan={5} style={Object.assign({}, cell, { textAlign: "center", color: "#888" })}>Kuch maujood nahi</td></tr> : keys.map(function (k) {
            var o = m[k], v = mj(o);
            return (
              <tr key={k}>
                <td style={Object.assign({}, cell, { fontWeight: 700 })}>{k}</td>
                <td style={c}>{z(o.op)}</td>
                <td style={Object.assign({}, c, { color: "#1E7A3C", fontWeight: o.a ? 700 : 400 })}>{z(o.a)}</td>
                <td style={Object.assign({}, c, { color: "#B0262B", fontWeight: o.b ? 700 : 400 })}>{z(o.b)}</td>
                <td style={Object.assign({}, c, { fontWeight: 800, color: v <= 0 ? "#C0262D" : "#1F3F8A" })}>{v}</td>
              </tr>
            );
          })}
          <tr>
            <td style={Object.assign({}, totC, { textAlign: "left" })}>Kul</td>
            <td style={Object.assign({}, totC, { textAlign: "center" })}>{T.op}</td>
            <td style={Object.assign({}, totC, { textAlign: "center", color: "#1E7A3C" })}>{T.a}</td>
            <td style={Object.assign({}, totC, { textAlign: "center", color: "#B0262B" })}>{T.b}</td>
            <td style={Object.assign({}, totC, { textAlign: "center", color: mj(T) < 0 ? "#C0262D" : "#1F3F8A", fontSize: 11.5 })}>{mj(T)}</td>
          </tr>
        </tbody>
      </table>
    );
  }
  /* Size (baayen) x Date (upar) - har khane mein us din ka maal */
  function pivot(lines, field, color, sub) {
    var grid = {}, rowT = {}, colT = {}, all = 0;
    lines.forEach(function (x) {
      var k = rowKey(x), d = String(x.date || "").slice(0, 10), q = Number(x[field]) || 0;
      grid[k] = grid[k] || {}; grid[k][d] = (grid[k][d] || 0) + q;
      rowT[k] = (rowT[k] || 0) + q; colT[d] = (colT[d] || 0) + q; all += q;
    });
    var keys = orderedKeys(Object.keys(grid));
    var sizeHead = Object.assign({}, head, { textAlign: "left", position: "sticky", left: 0, zIndex: 1 });
    var sizeCell = Object.assign({}, cell, { fontWeight: 700, background: "#fff", position: "sticky", left: 0 });
    return (
      <table style={{ borderCollapse: "collapse", minWidth: "100%" }}>
        <thead>
          <tr>
            <th rowSpan={2} style={sizeHead}>{noSize ? "" : (p.sizeHead !== undefined ? p.sizeHead : "Size")}</th>
            {dayCols.map(function (d) { return (
              <th key={d} style={Object.assign({}, head, { padding: "2px 4px" })}>
                <div style={{ fontSize: 10.5, fontWeight: 800, whiteSpace: "nowrap" }}>{d.slice(8, 10) + "." + d.slice(5, 7) + "." + d.slice(2, 4)}</div>
                <div style={{ fontFamily: "'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', Arial, sans-serif", fontSize: 11, fontWeight: 700, color: "#1F3F8A", lineHeight: 1.9, direction: "rtl", whiteSpace: "nowrap" }}>{rbDinUr(d)}</div>
              </th>
            ); })}
            <th rowSpan={2} style={Object.assign({}, head, { color: color })}>Kul</th>
          </tr>
          <tr>{dayCols.map(function (d) { return <th key={d} style={Object.assign({}, head, { fontWeight: 600, color: color })}>{sub}</th>; })}</tr>
        </thead>
        <tbody>
          {keys.length === 0 ? <tr><td colSpan={dayCols.length + 2} style={Object.assign({}, cell, { textAlign: "center", color: "#888" })}>Is waqt mein kuch nahi</td></tr> : keys.map(function (k) {
            return (
              <tr key={k}>
                <td style={sizeCell}>{k}{field === "a" && p.onHistory && varOf[k] !== undefined ? <button data-supfix="1" title="History" onClick={function () { p.onHistory(varOf[k]); }} style={{ marginInlineStart: 4, padding: "0 4px", border: "1px solid #bbb", borderRadius: 4, background: "#EFE6CB", fontSize: 9, cursor: "pointer", lineHeight: 1.4 }}>History</button> : null}</td>
                {dayCols.map(function (d) { var v = (grid[k] || {})[d]; return <td key={d} style={Object.assign({}, num, { textAlign: "center", color: field === "b" ? (v ? "#1F3F8A" : "#9DB0D8") : (v ? color : "#C0262D"), fontWeight: field === "b" && !v ? 400 : 700 })}>{z(v)}</td>; })}
                <td style={Object.assign({}, totC, { textAlign: "center", color: color })}>{z(rowT[k])}</td>
              </tr>
            );
          })}
          <tr>
            <td style={Object.assign({}, totC, { textAlign: "left", position: "sticky", left: 0 })}>Kul</td>
            {dayCols.map(function (d) { return <td key={d} style={Object.assign({}, totC, { textAlign: "center" }, field === "b" ? { color: colT[d] ? "#1F3F8A" : "#9DB0D8" } : null)}>{z(colT[d])}</td>; })}
            <td style={Object.assign({}, totC, { textAlign: "center", color: color, fontSize: 11.5 })}>{all}</td>
          </tr>
        </tbody>
      </table>
    );
  }
  return (
    <div style={p.inline ? {} : { position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", zIndex: 9500, overflowY: "auto" }}>
      <div style={p.inline ? {} : { maxWidth: 560, margin: "0 auto", minHeight: "100vh", padding: "12px 6px", background: TC.appBg }}>
        <div style={{ display: "flex", justifyContent: p.inline ? "flex-end" : "space-between", alignItems: "center", marginBottom: 10 }}>
          {p.inline ? null : <button onClick={p.onClose} style={{ background: "none", border: "none", color: TC.cream, fontSize: 13, cursor: "pointer", padding: 0 }}>&#8592; Wapas</button>}
          <span style={{ display: "flex", gap: 6, alignItems: "flex-start" }}><RbShotBtn targetId={idRef.current} name={"stock-" + p.cat} /><button onClick={printIt} style={{ padding: "8px 14px", borderRadius: 7, border: "none", background: TC.amber, color: TC.ink, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>Print / PDF</button></span>
        </div>
        {(function () {
          var on = mode === "week", canNext = dShift(weekStart, 7) <= rbToday();
          var nb = { width: 38, padding: "7px 0", borderRadius: 8, border: "1.5px solid " + (on ? TC.amber : "#3A362C"), background: "transparent", color: on ? TC.amber : "#A39C8A", fontSize: 16, fontWeight: 800, cursor: "pointer" };
          return (
            <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 8 }}>
              <button onClick={function () { setMode("week"); setWeekStart(on ? dShift(weekStart, -7) : satOf(rbToday())); }} style={nb}>&#8249;</button>
              <button onClick={function () { setMode("week"); }} style={{ flex: 1, padding: "8px 6px", borderRadius: 8, border: "1.5px solid " + (on ? TC.amber : "#3A362C"), background: on ? TC.amber : "transparent", color: on ? TC.ink : "#A39C8A", fontSize: 12.5, fontWeight: 800, cursor: "pointer" }}>Hafta: {rbDate(weekStart)} ({rbDinUr(weekStart)}) - {rbDate(weekEnd)} ({rbDinUr(weekEnd)})</button>
              <button disabled={on && !canNext} onClick={function () { setMode("week"); if (on && canNext) setWeekStart(dShift(weekStart, 7)); }} style={Object.assign({}, nb, { opacity: on && !canNext ? 0.35 : 1, cursor: on && !canNext ? "default" : "pointer" })}>&#8250;</button>
            </div>
          );
        })()}
        <RangeFilter t={t} range={mode === "week" ? { preset: "-" } : range} onChange={function (x) { setMode("range"); setRange(x); }} />
        <div id={idRef.current} data-shot="1" style={{ background: "#fff", borderRadius: 6, padding: "10px 4px", overflowX: "auto", fontFamily: "Arial, Helvetica, sans-serif" }}>
          <div style={{ textAlign: "center", fontSize: 18, fontWeight: 700, color: "#B0262B" }}>{t("appName")} - {rbStoreName()}</div>
          <RbTagline color="#9A6A12" size={12} />
          <div style={{ textAlign: "center", fontSize: 15, fontWeight: 700, color: "#1F3F8A", margin: "4px 0" }}>{catName} Stock - Aaya / {p.labelB || "Gaya"} ka hisab</div>
          <div style={{ textAlign: "center", fontSize: 11.5, color: "#333", marginBottom: 8 }}>{dated}</div>

          <div style={{ fontSize: 14, fontWeight: 700, color: "#1E7A3C", margin: "6px 0 4px" }}>{p.headA || "Aaya (bana, purana stock, wapas aaya)"}</div>
          <div style={{ overflowX: "auto" }}>{pivot(ins, "a", "#1E7A3C", p.subA || (noSize ? "Aaya" : "Bana"))}</div>
          {(function () {
            var run = 0;
            return (
              <React.Fragment>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: "#1E7A3C", margin: "10px 0 4px" }}>{p.labelA || "Aaya"} ki tafseel</div>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead><tr>
                    <th style={head}>Date</th>
                    {noSize || p.oneRowMaujood ? null : <th style={head}>Size</th>}
                    <th style={head}>Tafseel</th>
                    <th style={Object.assign({}, head, { color: "#1E7A3C" })}>{p.labelA || "Aaya"}</th>
                    <th style={head}>Kul</th>
                    {sup ? <th data-supfix="1" style={head}></th> : null}
                  </tr></thead>
                  <tbody>
                    {ins.length === 0 ? <tr><td colSpan={6} style={Object.assign({}, cell, { textAlign: "center", color: "#888" })}>Kuch nahi aaya</td></tr> : ins.map(function (x, i) {
                      run += Number(x.a) || 0;
                      return (
                        <tr key={i}>
                          <td style={cell}>{rbDate(x.date)}</td>
                          {noSize || p.oneRowMaujood ? null : <td style={Object.assign({}, cell, { fontWeight: 700 })}>{szOf(x)}</td>}
                          <td style={wrap}>{txtOf(x)}</td>
                          <td style={Object.assign({}, num, { color: "#1E7A3C", fontWeight: 700 })}>{x.a}</td>
                          <td style={num}>{run}</td>
                          {sup ? <td data-supfix="1" style={Object.assign({}, cell, { textAlign: "center" })}>{fixFor(x)}</td> : null}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </React.Fragment>
            );
          })()}

          <div style={{ fontSize: 14, fontWeight: 700, color: "#B0262B", margin: "12px 0 4px" }}>{p.headB || "Gaya (gate pass, wastage)"}</div>
          <div style={{ overflowX: "auto" }}>{pivot(outs, "b", "#1F3F8A", p.subB || "Gaya")}</div>
          {p.noGayaDetail ? null : (function () {
            var run = 0;
            return (
              <React.Fragment>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: "#B0262B", margin: "10px 0 4px" }}>Gaya ki tafseel</div>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead><tr>
                    <th style={head}>Date</th>
                    {noBill ? null : <th style={head}>Bill No</th>}
                    {noSize ? null : <th style={head}>Size</th>}
                    <th style={head}>Naam / Tafseel</th>
                    <th style={Object.assign({}, head, { color: "#B0262B" })}>Gaya</th>
                    <th style={head}>Kul</th>
                    {sup ? <th data-supfix="1" style={head}></th> : null}
                  </tr></thead>
                  <tbody>
                    {outs.length === 0 ? <tr><td colSpan={6 - (noBill ? 1 : 0) - (noSize ? 1 : 0)} style={Object.assign({}, cell, { textAlign: "center", color: "#888" })}>Kuch nahi gaya</td></tr> : outs.map(function (x, i) {
                      run += Number(x.b) || 0;
                      var hasBill = x.serial !== undefined && x.serial !== "";
                      return (
                        <tr key={i}>
                          <td style={cell}>{rbDate(x.date)}</td>
                          {noBill ? null : <td style={Object.assign({}, cell, { textAlign: "center", fontWeight: 700 })}>{hasBill ? x.serial : "-"}</td>}
                          {noSize ? null : <td style={Object.assign({}, cell, { fontWeight: 700 })}>{szOf(x)}</td>}
                          <td style={wrap}>{hasBill ? (x.cust || "-") : txtOf(x)}</td>
                          <td style={Object.assign({}, num, { color: "#1F3F8A", fontWeight: 700 })}>{x.b}</td>
                          <td style={num}>{run}</td>
                          {sup ? <td data-supfix="1" style={Object.assign({}, cell, { textAlign: "center" })}>{fixFor(x)}</td> : null}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </React.Fragment>
            );
          })()}

          <div style={{ fontSize: 14, fontWeight: 700, color: "#1F3F8A", margin: "12px 0 4px" }}>Maujood ({rbDate(r.to && r.to < rbToday() ? r.to : rbToday())} tak)</div>
          {maujoodList()}

          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 12 }}>
            <tbody>
              <tr><td style={sumL}>Pichla stock (Opening)</td><td style={Object.assign({}, sumR, { color: rbSignClr(opening) })}>{opening} {unit}</td></tr>
              <tr><td style={sumL}>Aaya (kul)</td><td style={Object.assign({}, sumR, { color: "#1E7A3C" })}>{inRun} {unit}</td></tr>
              <tr><td style={sumL}>{p.labelB || "Gaya"} (kul)</td><td style={Object.assign({}, sumR, { color: "#1F3F8A" })}>{outRun} {unit}</td></tr>
              <tr><td style={Object.assign({}, sumL, { fontSize: 13, background: "#F6F1E1" })}>Maujood stock (Closing)</td><td style={Object.assign({}, sumR, { fontSize: 13, background: "#F6F1E1", color: rbSignClr(closing) })}>{closing} {unit}</td></tr>
            </tbody>
          </table>
          <div style={{ fontSize: 10, color: "#555", marginTop: 6 }}>Pichla stock + Aaya - {p.labelB || "Gaya"} = Maujood stock.</div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Admin: User ka roz ka kaam verify ---------- */
function RbUserDayVerify(p) {
  var a = React.useState(rbToday()), date = a[0], setDate = a[1];
  var b = React.useState(false), open = b[0], setOpen = b[1];
  var items = p.items(date);
  var v = (p.dayVerify || {})[date];
  var newer = v ? items.length > (v.count || 0) : false;
  function shift(n) { var d = new Date(date + "T00:00:00"); d.setDate(d.getDate() + n); setDate(isoOf(d)); }
  /* pichle 7 din: kis din kaam hua magar verify nahi hua */
  var days = []; for (var i = 6; i >= 0; i--) { var dd = new Date(); dd.setDate(dd.getDate() - i); var iso = isoOf(dd); var n = p.items(iso).length; var vv = (p.dayVerify || {})[iso]; days.push({ iso: iso, n: n, ok: !!vv && n <= (vv.count || 0) }); }
  var pending = days.filter(function (x) { return x.n > 0 && !x.ok; }).length;
  var groups = {}; items.forEach(function (x) { (groups[x.kind] = groups[x.kind] || []).push(x); });
  var nav = { padding: "6px 10px", borderRadius: 7, border: "1.5px solid " + TC.paperLine, background: "transparent", color: TC.ink, fontSize: 12, fontWeight: 700, cursor: "pointer" };
  return (
    <div style={{ background: TC.paper, borderRadius: 10, padding: 12, marginBottom: 12 }}>
      <div onClick={function () { setOpen(!open); }} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
        <div style={{ fontSize: 13.5, fontWeight: 800, color: TC.ink }}>{open ? "▾" : "▸"} User ka roz ka kaam - verify</div>
        {pending ? <span style={{ fontSize: 11, fontWeight: 800, background: TC.stamp, color: TC.cream, borderRadius: 10, padding: "2px 8px" }}>{pending} din baqi</span> : <span style={{ fontSize: 11, fontWeight: 800, color: TC.success }}>Sab verify</span>}
      </div>
      {open ? (
        <div style={{ marginTop: 10 }}>
          <div style={{ display: "flex", gap: 4, marginBottom: 10, flexWrap: "wrap" }}>
            {days.map(function (x) { var on = x.iso === date; return (
              <button key={x.iso} onClick={function () { setDate(x.iso); }} style={{ flex: 1, minWidth: 40, padding: "5px 2px", borderRadius: 6, border: "2px solid " + (on ? TC.ink : "transparent"), background: x.n === 0 ? "#E9E3D0" : (x.ok ? "#D6EAD0" : "#F4D2C8"), color: TC.ink, fontSize: 10.5, fontWeight: 700, cursor: "pointer" }}>{x.iso.slice(8, 10) + "/" + x.iso.slice(5, 7)}<div style={{ fontSize: 9.5 }}>{x.n === 0 ? "-" : (x.ok ? "✓" : x.n + " !")}</div></button>); })}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, marginBottom: 8 }}>
            <button onClick={function () { shift(-1); }} style={nav}>‹</button>
            <input type="date" value={date} onChange={function (ev) { if (ev.target.value) setDate(ev.target.value); }} style={Object.assign({}, rbInput(), { marginBottom: 0, flex: 1, fontSize: 14 })} />
            <button onClick={function () { shift(1); }} style={nav}>›</button>
          </div>
          {items.length === 0 ? <div style={{ fontSize: 12, color: TC.inkSoft, textAlign: "center", padding: "8px 0" }}>Is din User ne koi kaam nahi kiya</div> : Object.keys(groups).map(function (k) {
            var list = groups[k], tot = list.reduce(function (n, x) { return n + (Number(x.amt) || 0); }, 0);
            return (
              <div key={k} style={{ borderTop: "1px dashed " + TC.paperLine, padding: "6px 0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 800, color: TC.ink }}><span>{k} ({list.length})</span>{tot ? <span className="rb-mono">Rs {rbMoney(tot)}</span> : null}</div>
                {list.map(function (x, i) { return <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 11.5, color: TC.inkSoft, padding: "2px 0" }}><span>{x.text}</span>{x.amt != null ? <span className="rb-mono" style={{ whiteSpace: "nowrap" }}>{rbMoney(x.amt)}</span> : null}</div>; })}
              </div>
            );
          })}
          {v ? <div style={{ marginTop: 8, padding: "8px 10px", borderRadius: 7, background: "#D6EAD0", fontSize: 12, color: "#1E5A2A", fontWeight: 700 }}>✓ Verify ho chuka: {v.by} · {rbDate(String(v.at).slice(0, 10))} {String(new Date(v.at).toTimeString()).slice(0, 5)}{newer ? " - magar us ke baad naya kaam aaya hai" : ""}</div> : null}
          {items.length && (!v || newer) ? <button onClick={function () { if (window.confirm(rbDate(date) + " ka User ka sara kaam verify karein?")) p.onVerify(date); }} style={{ width: "100%", marginTop: 8, padding: "11px", borderRadius: 8, border: "none", background: TC.success, color: TC.cream, fontSize: 13, fontWeight: 800, cursor: "pointer" }}>{rbDate(date)} ka sara kaam verify karein</button> : null}
        </div>
      ) : null}
    </div>
  );
}

/* ---------- Ledger tab: har kisi ka ledger ek jagah ---------- */
/* ---------- Ledger: bill wise income, neeche total, phir kharcha tafseel wise ---------- */
var RB_INCOME_START = "2026-11-14"; /* Income / Kharcha ledger isi tareekh se shuru */
function RbIncomeExpense(p) {
  var all = p.all || {};
  var a = React.useState({ preset: "30d" }), range = a[0], setRange = a[1];
  var r0 = resolveRange(range);
  var r = { from: (!r0.from || r0.from < RB_INCOME_START) ? RB_INCOME_START : r0.from, to: r0.to };
  /* kis ka: sab ikatha ya ek banda (Admin apna + Users, Super Admin sab) */
  var meN = rbNm(rbSessionName());
  var who = rbMakeBooks().filter(function (b) { return b.name && rbNm(b.name) !== rbNm(RB_SUPER_NAME); });
  var wS = React.useState(""), wKey = wS[0], setWKey = wS[1];
  var wb = null; who.forEach(function (b) { if (b.key === wKey) wb = b; });
  function inR(d) { return inDateRange(d, r.from, r.to); }
  function mineW(nm, role) { return !wb || rbBookMine(wb, nm, role); }
  var num = function (v) { return Number(v) || 0; };
  var bills = (all.sales || []).filter(function (s) { return s && !s.isOpening && inR(s.date) && mineW(s.createdByName, s.createdBy); })
    .sort(function (m, n) { return (num(m.serial) - num(n.serial)) || String(m.date || "").localeCompare(String(n.date || "")); });
  var incT = bills.reduce(function (n, s) { return n + num(s.totalBill); }, 0);
  var supName = {}; (all.suppliers || []).forEach(function (x) { supName[x.id] = x.name; });
  var labName = {}; (all.labourers || []).forEach(function (x) { labName[x.id] = x.name; });
  var exp = [];
  (all.expenses || []).forEach(function (x) { if (!x.transfer && inR(x.date) && mineW(x.byName, x.by)) exp.push({ date: x.date, kind: "Kharcha", detail: x.detail || "-", by: x.byName, amt: num(x.amount) }); });
  (all.supplierPayments || []).forEach(function (x) { if (inR(x.date) && mineW(x.byName, x.by)) exp.push({ date: x.date, kind: "Supplier payment", detail: (supName[x.supplierId] || "-") + (x.note ? " (" + x.note + ")" : ""), by: x.byName, amt: num(x.amount) }); });
  (all.labourPayments || []).forEach(function (x) { if (x.type === "advCut" || x.noCash || !inR(x.date) || !mineW(x.byName, x.by)) return; exp.push({ date: x.date, kind: x.type === "advance" ? "Labour advance" : "Labour payment", detail: labName[x.labourerId] || "-", by: x.byName, amt: num(x.amount) }); });
  (all.returnLog || []).forEach(function (x) { if (num(x.refund) > 0 && inR(x.date) && mineW(x.byName, x.createdBy)) exp.push({ date: x.date, kind: "Maal wapsi", detail: (x.customerName || "-") + " (bill #" + (x.serial || "-") + ")", by: x.byName, amt: num(x.refund) }); });
  exp.sort(function (m, n) { return String(m.date || "").localeCompare(String(n.date || "")); });
  var expT = exp.reduce(function (n, x) { return n + x.amt; }, 0);
  var cell = { border: "1px solid #bbb", padding: "4px 5px", fontSize: 11.5, color: "#222", verticalAlign: "top" };
  var head = Object.assign({}, cell, { background: "#EFE9D6", fontWeight: 700 });
  var tot = Object.assign({}, cell, { fontWeight: 700, background: "#F7F2E2" });
  function printIt() {
    var el = document.getElementById("rb-incexp"); if (!el) return;
    var w = window.open("", "_blank"); if (!w) { window.print(); return; }
    w.document.write("<html><head><title>Income / Kharcha</title><meta name='viewport' content='width=device-width,initial-scale=1'></head><body style='margin:12px;font-family:Arial,sans-serif;background:#fff'>" + el.outerHTML + "</body></html>");
    w.document.close(); w.focus(); setTimeout(function () { w.print(); }, 400);
  }
  return (
    <div>
      <div style={{ background: TC.paper, borderRadius: 10, padding: 10, marginBottom: 10 }}><RangeFilter t={p.t} range={range} onChange={setRange} /></div>
      {who.length ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
          {[{ key: "", label: "Sab ikatha" }].concat(who.map(function (b) { return { key: b.key, label: rbPersonTag(b) }; })).map(function (o) {
            var on = wKey === o.key;
            return <button key={o.key || "all"} onClick={function () { setWKey(o.key); }} style={{ flex: "1 1 30%", padding: "8px 6px", borderRadius: 8, border: "2px solid " + (on ? TC.amber : "#3A362C"), background: on ? TC.amber : "transparent", color: on ? TC.ink : "#D8CDA9", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>{o.label}</button>;
          })}
        </div>
      ) : null}
      <button onClick={printIt} style={{ width: "100%", marginBottom: 8, padding: "9px", borderRadius: 7, border: "none", background: TC.amber, color: TC.ink, fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}>Print / PDF</button>
      <RbShotBtn targetId="rb-incexp" name="ledger" wrapStyle={{ display: "flex", width: "100%", marginBottom: 8 }} style={{ width: "100%" }} />
      <div id="rb-incexp" style={{ background: "#fff", borderRadius: 6, padding: "12px 6px", fontFamily: "Arial, Helvetica, sans-serif" }}>
        <div style={{ textAlign: "center", fontSize: 18, fontWeight: 700, color: "#B0262B" }}>{p.t("appName")} - {rbStoreName()}</div>
        <RbTagline color="#9A6A12" size={12} />
        <div style={{ textAlign: "center", fontSize: 13, fontWeight: 700, color: "#1F3F8A", marginTop: 4 }}>{wb ? rbPersonTag(wb) : "Sab ikatha (Admin + User)"}</div>
        <div style={{ textAlign: "center", fontSize: 12, color: "#333", margin: "4px 0 10px" }}>{!r.from && !r.to ? "Shuru se ab tak" : (r.from === r.to ? rbDate(r.from) : (r.from ? rbDate(r.from) : "") + " - " + rbDate(r.to || rbToday()))}</div>
        <div style={{ fontSize: 14, fontWeight: 700, color: "#1F3F8A", marginBottom: 4 }}>Income (bill wise)</div>
        <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 14 }}>
          <thead><tr><th style={Object.assign({}, head, { width: "16%" })}>Bill</th><th style={head}>Naam</th><th style={Object.assign({}, head, { width: "18%" })}>Date</th><th style={Object.assign({}, head, { width: "24%", textAlign: "right" })}>Income</th></tr></thead>
          <tbody>
            {bills.length === 0 ? <tr><td colSpan={4} style={Object.assign({}, cell, { textAlign: "center", color: "#888" })}>Koi bill nahi</td></tr> : bills.map(function (s) {
              return <tr key={s.id}><td style={cell}>Bill {s.serial}</td><td style={Object.assign({}, cell, { wordBreak: "break-word" })}>{s.customerName || "-"}</td><td style={cell}>{rbDateDin(s.date)}</td><td style={Object.assign({}, cell, { textAlign: "right" })}>{rbMoney(s.totalBill)}</td></tr>;
            })}
            <tr><td colSpan={3} style={Object.assign({}, tot, { textAlign: "right", color: "#1F3F8A" })}>Total Income ({bills.length} bill)</td><td style={Object.assign({}, tot, { textAlign: "right", color: "#1F3F8A" })}>{rbMoney(incT)}</td></tr>
          </tbody>
        </table>
        <div style={{ fontSize: 14, fontWeight: 700, color: "#B0262B", marginBottom: 4 }}>Expense (tafseel wise)</div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th style={Object.assign({}, head, { width: "18%" })}>Date</th><th style={Object.assign({}, head, { width: "24%" })}>Qism</th><th style={head}>Tafseel</th><th style={Object.assign({}, head, { width: "22%", textAlign: "right" })}>Raqam</th></tr></thead>
          <tbody>
            {exp.length === 0 ? <tr><td colSpan={4} style={Object.assign({}, cell, { textAlign: "center", color: "#888" })}>Koi kharcha nahi</td></tr> : exp.map(function (x, i) {
              return <tr key={i}><td style={cell}>{rbDateDin(x.date)}</td><td style={cell}>{x.kind}</td><td style={Object.assign({}, cell, { wordBreak: "break-word" })}>{x.detail}{x.by ? <span style={{ color: "#777" }}>{" - " + x.by}</span> : null}</td><td style={Object.assign({}, cell, { textAlign: "right" })}>{rbMoney(x.amt)}</td></tr>;
            })}
            <tr><td colSpan={3} style={Object.assign({}, tot, { textAlign: "right", color: "#B0262B" })}>Total Expense</td><td style={Object.assign({}, tot, { textAlign: "right", color: "#B0262B" })}>{rbMoney(expT)}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* Bill ledger: har bill kis ne banaya aur us ki wasooli kis ne ki */
/* bill mein laga advance: paise asal mein jis bande ne advance liya tha us ke paas aaye - usi ke naam */
function rbAdvTaker(py) {
  if (!py || !py.fromAdvance) return null;
  var raw = null; try { raw = localStorage.getItem(rbKey("advances")); } catch (e) {}
  if (raw !== rbAdvTaker.raw) { rbAdvTaker.raw = raw; rbAdvTaker.map = {}; try { (JSON.parse(raw || "[]") || []).forEach(function (x) { if (x && x.id != null) rbAdvTaker.map[x.id] = x; }); } catch (e) {} }
  var hit = rbAdvTaker.map ? rbAdvTaker.map[py.fromAdvance] : null;
  return hit ? { by: hit.by || "admin", byName: hit.byName || "", no: hit.no, date: hit.date } : null;
}
function rbWhoLabel(by, name) { var r = by === "admin" ? "Admin" : (by === "accountant" ? "User" : ""); return ((r ? r + " " : "") + (name || "")).trim() || "-"; }
function RbBillWhoLedger(p) {
  var a = React.useState("month"), rng = a[0], setRng = a[1];
  var b = React.useState(rbToday().slice(0, 8) + "01"), from = b[0], setFrom = b[1];
  var c = React.useState(rbToday()), to = c[0], setTo = c[1];
  var d = React.useState(""), q = d[0], setQ = d[1];
  function shift(days) { var x = new Date(); x.setDate(x.getDate() - days); return isoOf(x); }
  var f = rng === "today" ? rbToday() : rng === "7" ? shift(6) : rng === "month" ? rbToday().slice(0, 8) + "01" : rng === "all" ? "" : from;
  var tt = rng === "custom" ? to : "";
  var qk = q.trim().toLowerCase();
  var bills = (p.sales || []).filter(function (s) {
    if (!s || s.isOpening) return false;
    var dt = String(s.date || "");
    if (f && dt < f) return false; if (tt && dt > tt) return false;
    if (qk && String(s.serial).indexOf(qk) !== 0 && String(s.customerName || "").toLowerCase().indexOf(qk) < 0) return false;
    return true;
  }).sort(function (m, n) { return (Number(m.serial) || 0) - (Number(n.serial) || 0); });
  var tot = { bill: 0, got: 0, dues: 0 }, made = {}, coll = {};
  bills.forEach(function (s) {
    tot.bill += Number(s.totalBill) || 0; tot.dues += Math.max(0, Number(s.dues) || 0);
    var mk = rbWhoLabel(s.createdBy, s.createdByName); made[mk] = made[mk] || { n: 0, amt: 0 }; made[mk].n++; made[mk].amt += Number(s.totalBill) || 0;
    (s.payments || []).forEach(function (py) { var amt = Number(py.amount) || 0; tot.got += amt; var tk = rbAdvTaker(py); var ck = py.fromAdvance ? (tk ? rbWhoLabel(tk.by, tk.byName) : "Advance receipt se") : rbWhoLabel(py.by, py.byName); coll[ck] = (coll[ck] || 0) + amt; });
  });
  var pill = function (on) { return { padding: "7px 11px", borderRadius: 16, border: "1.5px solid " + (on ? TC.amber : "#3A362C"), background: on ? TC.amber : "transparent", color: on ? TC.ink : "#D8CDA9", fontSize: 12, fontWeight: 700, cursor: "pointer" }; };
  var dIn = { padding: "8px 9px", borderRadius: 8, border: "1.5px solid #3A362C", background: TC.appBg2, color: TC.cream, fontSize: 13 };
  return (
    <div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
        {[["today", "Aaj"], ["7", "7 din"], ["month", "Is mahine"], ["all", "Sab"], ["custom", "Custom"]].map(function (o) { return <button key={o[0]} onClick={function () { setRng(o[0]); }} style={pill(rng === o[0])}>{o[1]}</button>; })}
      </div>
      {rng === "custom" ? (
        <div style={{ display: "flex", gap: 6, marginBottom: 8, alignItems: "center", flexWrap: "wrap" }}>
          <input type="date" value={from} onChange={function (e) { setFrom(e.target.value); }} style={dIn} /><span style={{ color: "#A39C8A", fontSize: 12 }}>se</span>
          <input type="date" value={to} onChange={function (e) { setTo(e.target.value); }} style={dIn} />
        </div>
      ) : null}
      <input value={q} onChange={function (e) { setQ(e.target.value); }} placeholder="Bill number ya customer ka naam" style={Object.assign({}, rbInput(), { background: TC.appBg2, color: TC.cream, border: "1.5px solid #3A362C", marginBottom: 10 })} />

      <div style={{ background: TC.paper, borderRadius: 10, padding: 10, marginBottom: 10 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 4 }}>
          <StatBlock label="Bill" value={bills.length} bold />
          <StatBlock label="Kul bill" value={"Rs " + rbMoney(tot.bill)} bold />
          <StatBlock label="Wasooli" value={"Rs " + rbMoney(tot.got)} bold color={TC.success} />
          <StatBlock label="Baqaya" value={"Rs " + rbMoney(tot.dues)} bold color={tot.dues > 0 ? TC.stamp : TC.success} />
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8, borderTop: "1px dashed " + TC.paperLine, paddingTop: 6 }}>
          <div style={{ flex: 1, minWidth: 150 }}>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: TC.inkSoft, marginBottom: 3 }}>BILL KIS NE BANAYE</div>
            {Object.keys(made).map(function (k) { return <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: TC.ink }}><span>{k} ({made[k].n})</span><span className="rb-mono" style={{ fontWeight: 700 }}>Rs {rbMoney(made[k].amt)}</span></div>; })}
          </div>
          <div style={{ flex: 1, minWidth: 150 }}>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: TC.inkSoft, marginBottom: 3 }}>WASOOLI KIS NE KI</div>
            {Object.keys(coll).map(function (k) { return <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: TC.ink }}><span>{k}</span><span className="rb-mono" style={{ fontWeight: 700, color: TC.success }}>Rs {rbMoney(coll[k])}</span></div>; })}
          </div>
        </div>
      </div>

      {bills.length === 0 ? <div style={{ fontSize: 12, color: "#A39C8A", textAlign: "center", padding: "16px 0" }}>Is waqt mein koi bill nahi</div> : bills.map(function (s) {
        var pays = s.payments || [];
        return (
          <div key={s.id} style={{ background: TC.paper, borderRadius: 10, padding: "10px 12px", marginBottom: 8, borderLeft: "5px solid " + (Number(s.dues) > 0 ? TC.stamp : TC.success) }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 800, color: TC.ink }}>#{s.serial} <span style={{ fontWeight: 600, fontSize: 12.5 }}>{s.customerName || ""}</span></span>
              <span className="rb-mono" style={{ fontSize: 13.5, fontWeight: 800, color: TC.ink, whiteSpace: "nowrap" }}>Rs {rbMoney(s.totalBill)}</span>
            </div>
            <div style={{ fontSize: 10.5, color: TC.inkSoft, marginTop: 1 }}>{rbDate(s.date)} · {s.type === "cash" ? "Cash Sale" : "Pemaishe Sale"}</div>
            <div style={{ fontSize: 12, color: TC.ink, marginTop: 6 }}>Bill banaya: <b>{rbWhoLabel(s.createdBy, s.createdByName)}</b>{s.userEdited ? <span style={{ color: TC.stamp }}> · edit: User {s.userEditedBy}</span> : null}</div>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: TC.inkSoft, margin: "6px 0 2px" }}>WASOOLI</div>
            {pays.length === 0 ? <div style={{ fontSize: 11.5, color: TC.inkSoft }}>Abhi koi wasooli nahi</div> : pays.map(function (py) {
              return (
                <div key={py.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 11.5, color: TC.ink, padding: "2px 0" }}>
                  <span>{rbDate(py.date)} · {py.fromAdvance ? (rbAdvTaker(py) ? <span><b>{rbWhoLabel(rbAdvTaker(py).by, rbAdvTaker(py).byName)}</b>{" (advance #" + (rbAdvTaker(py).no || "-") + ")"}</span> : "Advance receipt se") : <b>{rbWhoLabel(py.by, py.byName)}</b>}{py.note && !py.fromAdvance ? " · " + py.note : ""}</span>
                  <span className="rb-mono" style={{ fontWeight: 700, color: TC.success, whiteSpace: "nowrap" }}>Rs {rbMoney(py.amount)}</span>
                </div>
              );
            })}
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 800, marginTop: 4, borderTop: "1px dashed " + TC.paperLine, paddingTop: 4, color: Number(s.dues) > 0 ? TC.stamp : TC.success }}><span>Baqaya</span><span className="rb-mono">Rs {rbMoney(Math.max(0, Number(s.dues) || 0))}</span></div>
          </div>
        );
      })}
    </div>
  );
}
/* Bill wasooli ledger: Tareekh, Bill No, Naam, Total Bill, har bande (Admin Rafiq, User Sajid...) ki wasooli, Baqi */
/* Baqaya: bill ki date se ab tak kitna waqt - "1 mahina 4 din" */
function rbSinceTxt(iso) {
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || "")); if (!m) return "";
  var a = new Date(+m[1], +m[2] - 1, +m[3]), n = new Date(); n = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  if (a > n) return "";
  var mon = (n.getFullYear() - a.getFullYear()) * 12 + (n.getMonth() - a.getMonth());
  if (n.getDate() < a.getDate()) mon--;
  var b = new Date(a.getFullYear(), a.getMonth() + mon, a.getDate());
  if (b.getDate() !== a.getDate()) b = new Date(a.getFullYear(), a.getMonth() + mon + 1, 0);
  var day = Math.round((n - b) / 86400000);
  var yr = Math.floor(mon / 12); mon = mon % 12;
  var out = [];
  if (yr) out.push(yr + " saal");
  if (mon) out.push(mon + (mon === 1 ? " mahina" : " mahine"));
  if (day) out.push(day + " din");
  return out.length ? out.join(" ") : "Aaj";
}
/* WhatsApp ke liye number: 03xx... -> 923xx... */
function rbWaNum(m) { var d = String(m || "").replace(/[^\d]/g, ""); if (d.indexOf("00") === 0) d = d.slice(2); if (d.charAt(0) === "0") d = "92" + d.slice(1); else if (d.length === 10 && d.charAt(0) === "3") d = "92" + d; return d; }
/* customer ko baqaya ki yaad-dahani ka paigham */
function rbReminderMsg(name, bills, baqi, since) {
  var bl = (bills || []).map(function (x) { return x.isOpening ? "Purana baqi" : "Bill #" + x.serial; }).join(", ");
  return "Assalam o Alaikum " + (name || "") + ",\n" +
    "Raees Builders (" + rbStoreName() + ") ki taraf se yaad-dahani:\n" +
    (bl ? bl + "\n" : "") +
    "Aap ka baqaya: Rs " + rbMoney(baqi) + (since && since !== "Aaj" ? " (" + since + " se)" : "") + "\n" +
    "Meharbani farma kar jald ada kar dein. Shukriya.\n" +
    "Raees Builders - 03416106462";
}
function rbSendReminder(how, mobile, msg) {
  var url = how === "sms" ? "sms:" + String(mobile || "").replace(/[^\d+]/g, "") + "?body=" + encodeURIComponent(msg) : "https://wa.me/" + rbWaNum(mobile) + "?text=" + encodeURIComponent(msg);
  if (how === "sms") window.location.href = url; else window.open(url, "_blank");
}
/* Baqaya yaad-dahani - Urdu mein bill jaisa ek safha (tasveer), WhatsApp par bhejne ke liye */
function rbSinceUr(txt) {
  if (!txt) return "";
  if (txt === "Aaj") return "آج";
  var parts = [], re = /(\d+)\s+(saal|mahina|mahine|din)/g, m;
  while ((m = re.exec(txt))) parts.push(m[1] + " " + (m[2] === "saal" ? "سال" : (m[2] === "din" ? "دن" : "ماہ")));
  if (parts.length <= 1) return parts.join("");
  return parts.slice(0, -1).join("، ") + " اور " + parts[parts.length - 1];
}
function rbDueFooterUr() {
  return rbStoreName() === "Rangpur"
    ? { branch: "برانچ نمبر 2: رنگپور فیکٹری", who: "محمد فیاض", mob: "0346-5106462" }
    : { branch: "برانچ نمبر 1: ہمت فیکٹری", who: "محمد رفیق", mob: "0341-6106462" };
}
function rbDueRowsUr(billsIn) {
  var bills = (billsIn || []).slice().sort(function (m, n) { return String(m.date || "").localeCompare(String(n.date || "")) || ((Number(m.serial) || 0) - (Number(n.serial) || 0)); });
  var rows = [];
  bills.forEach(function (s) {
    var tag = s.isOpening ? "پرانا بقایا" : "بل " + s.serial;
    var pays = s.payments || [];
    var disc = pays.reduce(function (n, py) { return n + (Number(py.discount) || 0); }, 0);
    var ret = Number(s.returnedTotal) || 0;
    var orig = (Number(s.totalBill) || 0) + ret + disc;
    var dues = Math.max(0, Number(s.dues) || 0);
    rows.push({ date: s.date, detail: s.isOpening ? "پرانا بقایا" : "بل نمبر " + s.serial + (s.type === "cash" ? " (نقد)" : ""), a: orig, bold: true });
    var paid = 0;
    pays.forEach(function (py) {
      var amt = Number(py.amount) || 0, d = Number(py.discount) || 0;
      if (amt > 0) { paid += amt; rows.push({ date: py.date || s.date, detail: (py.fromAdvance ? "ایڈوانس سے ادا" : "آپ نے ادا کیے") + " (" + tag + ")", b: amt }); }
      if (d > 0) rows.push({ date: py.date || s.date, detail: "رعایت (" + tag + ")", b: d });
    });
    if (ret > 0) rows.push({ date: s.date, detail: "مال واپسی (" + tag + ")", b: ret });
    var diff = (orig - paid - disc - ret) - dues;
    if (Math.abs(diff) >= 1) rows.push({ date: s.date, detail: (diff > 0 ? "پہلے کی ادائیگی" : "اضافہ") + " (" + tag + ")", a: diff < 0 ? -diff : 0, b: diff > 0 ? diff : 0 });
  });
  rows.sort(function (m, n) { return String(m.date || "").localeCompare(String(n.date || "")); });
  var bal = 0;
  return rows.map(function (x) { bal += (Number(x.a) || 0) - (Number(x.b) || 0); return Object.assign({ bal: bal }, x); });
}
/* Baqaya reminder ki tasveer seedha canvas par khenchi jati hai (html2canvas mote Urdu font ko neeche khiska deta tha) */
function rbDrawDueImage(p, cb) {
  var W = 360, S = 2, PAD = 16, IN = W - PAD * 2, R = W - PAD;
  var UF = "'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', 'Noto Naskh Arabic', serif", HF = "'Baloo Bhaijaan 2', 'Noto Naskh Arabic', sans-serif", AF = "Arial, Helvetica, sans-serif";
  var cv = document.createElement("canvas"); cv.width = W * S; cv.height = 2600 * S;
  var c = cv.getContext("2d"); c.scale(S, S); c.textBaseline = "middle";
  function font(sz, wt, fam) { c.font = (wt || 600) + " " + sz + "px " + (fam || UF); }
  function tw(t) { return c.measureText(t).width; }
  function txt(t, x, y, o) { o = o || {}; font(o.size || 13, o.weight, o.fam); c.fillStyle = o.color || "#222"; c.direction = o.ltr ? "ltr" : "rtl"; c.textAlign = o.align || "right"; c.fillText(t, x, y); return tw(t); }
  function rrect(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function wrap(t, maxW, sz, wt) { font(sz, wt); c.direction = "rtl"; var ws = String(t).split(" "), out = [], cur = ""; ws.forEach(function (w) { var n = cur ? cur + " " + w : w; if (tw(n) > maxW && cur) { out.push(cur); cur = w; } else cur = n; }); if (cur) out.push(cur); return out; }
  function fit(t, maxW, sz, wt, fam) { var z = sz; font(z, wt, fam); while (tw(t) > maxW && z > 7) { z -= 0.5; font(z, wt, fam); } return z; }
  var img = new Image();
  img.onload = img.onerror = function () { try { go(); } catch (e) { cb(null); } };
  img.src = "rb-title-card.png";
  function go() {
    c.fillStyle = "#FFFDF6"; c.fillRect(0, 0, W, 2600);
    /* neela patta - card jaisa */
    /* heading chhoti - patla patta (message halka lage) */
    /* upar sirf "رئیس بلڈرز" (saaf - seedha likha hua) aur us ke neeche "یاد دہانی" */
    var bandH = 92;
    var g = c.createLinearGradient(0, 0, 0, bandH); g.addColorStop(0, "#2BA9EC"); g.addColorStop(1, "#1384CF"); c.fillStyle = g; c.fillRect(0, 0, W, bandH);
    (function () {
      var ty = 34, t = "رئیس بلڈرز";
      font(30, 700); c.direction = "rtl"; c.textAlign = "center";
      c.lineJoin = "round"; c.miterLimit = 2;
      c.shadowColor = "rgba(0,0,0,0.35)"; c.shadowBlur = 3; c.shadowOffsetX = 1; c.shadowOffsetY = 2;
      c.strokeStyle = "#fff"; c.lineWidth = 6; c.strokeText(t, W / 2, ty);
      c.shadowColor = "transparent"; c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0;
      c.fillStyle = "#D7261C"; c.fillText(t, W / 2, ty);
    })();
    txt("یاد دہانی — بقایا رقم", W / 2, 72, { size: 13, weight: 700, color: "#FFE34D", align: "center" });
    var y = bandH + 26;
    txt("رئیس بلڈرز کی طرف سے السلام علیکم!", R, y, { size: 14, weight: 700 });
    y += 22;
    /* naam / bill / date ka dabba */
    var rows = [["نام:", p.name || "-", 15, "#1F3F8A"], ["بل نمبر:", p.billNos || "-", 14, "#222"], ["تاریخ:", rbDate(rbToday()), 13, "#222"]];
    var bh = rows.length * 33 + 10;
    c.fillStyle = "#FBF5E3"; rrect(PAD, y, IN, bh, 6); c.fill(); c.strokeStyle = "#D9CBA0"; c.lineWidth = 1; c.stroke();
    rows.forEach(function (r, i) {
      var yy = y + 21 + i * 33;
      var lw = txt(r[0], R - 10, yy, { size: 13.5, weight: 600 });
      var mx = IN - 30 - lw, z = fit(r[1], mx, r[2], 700, AF);
      txt(r[1], R - 16 - lw, yy, { size: z, weight: 700, fam: AF, color: r[3], ltr: true, align: "right" });
    });
    y += bh + 22;
    /* baqaya raqam */
    txt("آپ کا بقایا مبلغ", W / 2, y, { size: 14, weight: 700, align: "center" });
    y += 36;
    var num = rbMoney(p.baqi); font(26, 800, AF); var nw = tw(num); font(16, 700); var rw = tw("روپے");
    var boxW = nw + rw + 44, bx = (W - boxW) / 2;
    c.fillStyle = "#FDECEA"; rrect(bx, y - 20, boxW, 40, 8); c.fill(); c.strokeStyle = "#B0262B"; c.lineWidth = 2; c.stroke();
    txt(num, bx + boxW - 16, y + 1, { size: 26, weight: 800, fam: AF, color: "#B0262B", ltr: true, align: "right" });
    txt("روپے", bx + 16 + rw, y + 2, { size: 16, weight: 700, color: "#B0262B", align: "right" });
    y += 36;
    if (p.sinceUr && p.sinceUr !== "آج") {
      var segs = [["جو کہ ", "#222"], [p.sinceUr, "#B5530F"], [" سے بقایا ہے۔", "#222"]];
      font(13.5, 700); var tot = 0; segs.forEach(function (sg) { tot += tw(sg[0]); });
      var x = W / 2 + tot / 2; segs.forEach(function (sg) { x -= txt(sg[0], x, y, { size: 13.5, weight: 700, color: sg[1] }); });
      y += 34;
    }
    /* khate ki tafseel */
    var lines = p.lines || [];
    if (lines.length) {
      y += 4;
      txt("آپ کے کھاتے کی تفصیل", R, y, { size: 14, weight: 700, color: "#1F3F8A" });
      y += 22;
      var cw = [64, 0, 56, 50, 56]; cw[1] = IN - cw[0] - cw[2] - cw[3] - cw[4];
      var cx = [], xx = R; cw.forEach(function (w) { cx.push(xx); xx -= w; });
      function cellBox(i, yy, h, fill) { c.fillStyle = fill; c.fillRect(cx[i] - cw[i], yy, cw[i], h); c.strokeStyle = "#D9CBA0"; c.lineWidth = 1; c.strokeRect(cx[i] - cw[i], yy, cw[i], h); }
      var heads = ["تاریخ", "تفصیل", "کل بل", "وصول", "بقایا"];
      heads.forEach(function (h, i) { cellBox(i, y, 38, "#1384CF"); txt(h, cx[i] - cw[i] / 2, y + 18, { size: 11.5, weight: 700, color: "#fff", align: "center" }); });
      y += 38;
      lines.forEach(function (l) {
        var bg = l.bold ? "#FBF5E3" : "#fff";
        for (var i = 0; i < 5; i++) cellBox(i, y, 30, bg);
        var m = y + 15;
        txt(rbDate(l.date), cx[0] - cw[0] / 2, m, { size: fit(rbDate(l.date), cw[0] - 6, 10, 400, AF), weight: 400, fam: AF, ltr: true, align: "center" });
        txt(l.detail, cx[1] - 4, m - 1, { size: fit(l.detail, cw[1] - 8, 11, l.bold ? 700 : 600), weight: l.bold ? 700 : 600 });
        if (l.a) txt(rbMoney(l.a), cx[2] - cw[2] / 2, m, { size: 10.5, weight: 700, fam: AF, ltr: true, align: "center" });
        if (l.b) txt(rbMoney(l.b), cx[3] - cw[3] / 2, m, { size: 10.5, weight: 700, fam: AF, ltr: true, align: "center", color: "#1E7A3C" });
        txt(rbMoney(Math.abs(l.bal)), cx[4] - cw[4] / 2, m, { size: 10.5, weight: 700, fam: AF, ltr: true, align: "center", color: l.bal > 0 ? "#C0262D" : "#1E7A3C" });
        y += 30;
      });
      c.fillStyle = "#FDECEA"; c.fillRect(PAD, y, IN, 32); c.strokeStyle = "#D9CBA0"; c.strokeRect(PAD, y, IN, 32); c.strokeRect(cx[4] - cw[4], y, cw[4], 32);
      txt("کل بقایا", cx[0] - 6, y + 14, { size: 12.5, weight: 700 });
      txt(rbMoney(lines[lines.length - 1].bal), cx[4] - cw[4] / 2, y + 16, { size: 12, weight: 800, fam: AF, ltr: true, align: "center", color: "#C0262D" });
      y += 32 + 24;
    }
    /* guzarish */
    wrap("ہماری سیل نقد (کیش) پر ہوتی ہے، لیکن ہم نے آپ سے تعلق کی وجہ سے یہ رقم ادھار کی تھی، جس کی ادائیگی میں اب بہت زیادہ تاخیر ہو چکی ہے۔", IN, 13.5, 600).forEach(function (ln) { txt(ln, R, y, { size: 13.5, weight: 600 }); y += 33; });
    y += 4;
    wrap("لہٰذا گزارش ہے کہ ہماری پیمنٹ آج ہی کلیئر فرما دیں۔", IN, 14.5, 700).forEach(function (ln) { txt(ln, W / 2, y, { size: 14.5, weight: 700, color: "#1F3F8A", align: "center" }); y += 36; });
    y += 2;
    txt("شکریہ", W / 2, y, { size: 13.5, weight: 600, align: "center" });
    y += 24;
    c.fillStyle = "#D9CBA0"; c.fillRect(PAD, y, IN, 1);
    y += 24;
    var ft = rbDueFooterUr();
    txt(ft.branch, R, y, { size: 13.5, weight: 700 });
    y += 34;
    var ww = txt(ft.who, R, y, { size: 15.5, weight: 700, color: "#B0262B" });
    txt(ft.mob, R - ww - 10, y + 1, { size: 14, weight: 700, fam: AF, ltr: true, align: "right" });
    y += 30;
    /* kinara aur kaat */
    var H = Math.ceil(y);
    var out = document.createElement("canvas"); out.width = W * S; out.height = H * S;
    var o = out.getContext("2d"); o.drawImage(cv, 0, 0, W * S, H * S, 0, 0, W * S, H * S);
    o.lineWidth = 2 * S; o.strokeStyle = "#9A6A12"; o.strokeRect(S, S, W * S - 2 * S, H * S - 2 * S);
    cb(out);
  }
}
function RbDueNotice(p) {
  rbUseBack(true, p.onClose);
  var a = React.useState("Tasveer tayyar ho rahi hai..."), msg = a[0], setMsg = a[1];
  var f = React.useState(null), file = f[0], setFile = f[1];
  var idRef = React.useRef("rbdn" + rbUid());
  var fname = "baqaya-" + String(p.name || "customer").replace(/[^\w]+/g, "-") + ".png";
  /* safha khulte hi tasveer pehle se bana lein - taake Send dabate hi foran Share khule (der se phone Share rok deta hai) */
  var pv = React.useState(""), preview = pv[0], setPreview = pv[1];
  React.useEffect(function () {
    var dead = false;
    function make() {
      rbDrawDueImage({ name: p.name, billNos: billNos, baqi: p.baqi, sinceUr: sinceUr, lines: rbDueRowsUr(bills) }, function (canvas) {
        if (dead) return;
        if (!canvas) { setMsg(""); return; }
        try { setPreview(canvas.toDataURL("image/png")); } catch (e) {}
        canvas.toBlob(function (blob) {
          if (dead) return;
          if (blob) { try { setFile(new File([blob], fname, { type: "image/png" })); } catch (e) { setFile(blob); } }
          setMsg("");
        }, "image/png");
      });
    }
    var fl = document.fonts && document.fonts.load ? Promise.all(["600 16px 'Baloo Bhaijaan 2'", "700 16px 'Baloo Bhaijaan 2'", "800 16px 'Baloo Bhaijaan 2'", "600 16px 'Noto Naskh Arabic'", "500 16px 'Noto Nastaliq Urdu'", "700 16px 'Noto Nastaliq Urdu'"].map(function (f) { return document.fonts.load(f, "رئیس").catch(function () {}); })) : null;
    if (fl) fl.then(make, make); else make();
    return function () { dead = true; };
  }, []);
  var bills = p.bills || [];
  var billNos = bills.map(function (x) { return x.isOpening ? "پرانا بقایا" : String(x.serial); }).join("، ");
  var sinceUr = rbSinceUr(p.since);
  var ft = rbDueFooterUr();
  var ur = { fontFamily: "'Baloo Bhaijaan 2', 'Noto Naskh Arabic', serif", fontWeight: 600, direction: "rtl", letterSpacing: 0 }; /* card jaisa mota gol khat */
  var ltr = { direction: "ltr", unicodeBidi: "isolate", fontFamily: "Arial, Helvetica, sans-serif" };
  function textSend() { rbSendReminder("wa", p.mobile, rbDueTextUr(p.name, p.bills, p.baqi, p.since)); }
  var d = React.useState(false), sent = d[0], setSent = d[1];
  function saveFile() { try { var u = URL.createObjectURL(file), aa = document.createElement("a"); aa.href = u; aa.download = fname; document.body.appendChild(aa); aa.click(); document.body.removeChild(aa); setTimeout(function () { URL.revokeObjectURL(u); }, 5000); } catch (e) {} }
  function openChat() { window.open("https://wa.me/" + rbWaNum(p.mobile), "_blank"); }
  function direct() {
    if (!file) { textSend(); return; }
    setSent(true);
    saveFile();
    var done = false; function go() { if (done) return; done = true; openChat(); }
    try {
      if (navigator.clipboard && navigator.clipboard.write && window.ClipboardItem) {
        navigator.clipboard.write([new window.ClipboardItem({ "image/png": file })]).then(go, go);
        setTimeout(go, 1500);
        return;
      }
    } catch (e) {}
    go();
  }
  function send() {
    if (file && typeof File !== "undefined" && file instanceof File && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file] }).catch(function (e) { if (!e || e.name !== "AbortError") textSend(); });
      return;
    }
    if (file) { try { var u = URL.createObjectURL(file), aa = document.createElement("a"); aa.href = u; aa.download = fname; document.body.appendChild(aa); aa.click(); document.body.removeChild(aa); setTimeout(function () { URL.revokeObjectURL(u); }, 5000); } catch (e) {} }
    textSend();
  }
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 9800, overflowY: "auto", whiteSpace: "normal", textAlign: "left", fontFamily: "Arial, Helvetica, sans-serif" }}>
      <div style={{ maxWidth: 420, margin: "0 auto", minHeight: "100vh", padding: "12px 8px", background: TC.appBg }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <button onClick={p.onClose} style={{ background: "none", border: "none", color: TC.cream, fontSize: 13, cursor: "pointer", padding: 0 }}>&#8592; Wapas</button>
          <span style={{ display: "flex", gap: 6 }}>
            <button onClick={send} disabled={!!msg} style={{ padding: "9px 10px", borderRadius: 8, border: "1.5px solid #1FA855", background: "transparent", color: "#1FA855", fontSize: 12, fontWeight: 700, cursor: msg ? "default" : "pointer", opacity: msg ? 0.6 : 1 }}>Share se</button>
            <button onClick={direct} disabled={!!msg} style={{ padding: "9px 14px", borderRadius: 8, border: "none", background: "#1FA855", color: "#fff", fontSize: 13, fontWeight: 700, cursor: msg ? "default" : "pointer", opacity: msg ? 0.6 : 1 }}>Seedha bhejein</button>
          </span>
        </div>
        {msg ? <div style={{ textAlign: "center", color: TC.cream, fontSize: 12, marginBottom: 8 }}>{msg}</div> : null}
        <div style={{ background: sent ? "#1E3A26" : "transparent", border: "1px solid #3A362C", borderRadius: 8, padding: "7px 10px", color: TC.cream, fontSize: 12, lineHeight: 1.5, marginBottom: 10 }}>
          <b>Seedha bhejein</b> dabane se tasveer copy aur phone mein save ho jayegi, aur {p.name || "customer"} ka WhatsApp chat khul jayega.<br />
          Chat mein likhne wali jagah ko <b>daba kar rakhein → Paste</b>, tasveer aa jayegi, phir Send.<br />
          <span style={{ color: "#A39C8A" }}>Paste na aaye to 📎 → Gallery → sab se nayi tasveer.</span>
        </div>
        {preview ? <div style={{ display: "flex", justifyContent: "center" }}><img src={preview} alt="Baqaya reminder" style={{ width: 360, maxWidth: "100%", height: "auto", display: "block", borderRadius: 10 }} /></div> : null}
        <div style={{ display: preview ? "none" : "flex", justifyContent: "center" }}>
          <div id={idRef.current} dir="rtl" style={{ width: 360, background: "#FFFDF6", border: "2px solid #9A6A12", borderRadius: 10, padding: "14px 16px 16px", boxSizing: "border-box", color: "#222", whiteSpace: "normal", textAlign: "right", direction: "rtl" }}>
            <div style={{ margin: "-14px -16px 10px", padding: "6px 8px 8px", borderRadius: "8px 8px 0 0", background: "linear-gradient(180deg, #2BA9EC, #1384CF)", textAlign: "center" }}>
              <div style={Object.assign({}, ur, { fontSize: 12, fontWeight: 700, color: "#fff", lineHeight: 1.6 })}>ایمانداری بہترین حکمت عملی ہے</div>
              <div style={{ textAlign: "center", lineHeight: 0, padding: "2px 0" }}><img src="rb-title-card.png" alt="رئیس بلڈرز" style={{ width: 270, height: "auto", display: "inline-block" }} /></div>
              <div style={Object.assign({}, ur, { fontSize: 15, fontWeight: 700, color: "#FFE34D", lineHeight: 1.6, textShadow: "1px 1px 2px rgba(0,0,0,0.5)" })}>&#10022; جو نام ہے اعتماد کا &#10022;</div>
            </div>
            <div style={Object.assign({}, ur, { textAlign: "center", fontSize: 15, fontWeight: 700, color: "#fff", background: "#1F3F8A", borderRadius: 6, lineHeight: 2, padding: "0 8px" })}>یاد دہانی — بقایا رقم</div>
            <div style={Object.assign({}, ur, { fontSize: 14, lineHeight: 1.8, marginTop: 8 })}>رئیس بلڈرز کی طرف سے <b>السلام علیکم!</b></div>
            <div style={Object.assign({}, ur, { fontSize: 13.5, lineHeight: 1.9, border: "1px solid #D9CBA0", borderRadius: 6, padding: "2px 10px", background: "#FBF5E3" })}>
              <div>نام: <b style={Object.assign({}, ltr, { fontSize: 15, color: "#1F3F8A" })}>{p.name || "-"}</b></div>
              <div>بل نمبر: <b style={Object.assign({}, ltr, { fontSize: 14 })}>{billNos || "-"}</b></div>
              <div>تاریخ: <span style={Object.assign({}, ltr, { fontSize: 13 })}>{rbDate(rbToday())}</span></div>
            </div>
            <div style={{ textAlign: "center", margin: "10px 0 2px" }}>
              <div style={Object.assign({}, ur, { fontSize: 14, lineHeight: 2 })}>آپ کا بقایا مبلغ</div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 10, direction: "rtl", border: "2px solid #B0262B", borderRadius: 8, padding: "2px 16px", background: "#FDECEA" }}>
                <span style={Object.assign({}, ltr, { fontSize: 24, fontWeight: 800, color: "#B0262B" })}>{rbMoney(p.baqi)}</span>
                <span style={Object.assign({}, ur, { fontSize: 15, fontWeight: 700, color: "#B0262B", lineHeight: 2 })}>روپے</span>
              </div>
              {sinceUr && sinceUr !== "آج" ? <div style={Object.assign({}, ur, { fontSize: 13.5, lineHeight: 1.8, marginTop: 4 })}>جو کہ <b style={{ color: "#B5530F" }}>{sinceUr}</b> سے بقایا ہے۔</div> : null}
            </div>
            {(function () {
              var lines = rbDueRowsUr(bills);
              if (!lines.length) return null;
              var c = { border: "1px solid #D9CBA0", padding: "2px 3px", fontSize: 10.5, verticalAlign: "middle" };
              var h = Object.assign({}, c, ur, { background: "#1384CF", color: "#fff", fontSize: 11.5, textAlign: "center", lineHeight: 1.7 });
              var n = Object.assign({}, c, ltr, { textAlign: "center", whiteSpace: "nowrap", fontWeight: 700 });
              return (
                <div style={{ marginTop: 8 }}>
                  <div style={Object.assign({}, ur, { fontSize: 14, fontWeight: 700, color: "#1F3F8A", lineHeight: 1.8 })}>آپ کے کھاتے کی تفصیل</div>
                  <table style={{ width: "100%", borderCollapse: "collapse", direction: "rtl" }}>
                    <thead><tr><th style={h}>تاریخ</th><th style={h}>تفصیل</th><th style={h}>بل رقم</th><th style={h}>ادا کیے</th><th style={h}>بقایا</th></tr></thead>
                    <tbody>
                      {lines.map(function (l, i) { return (
                        <tr key={i} style={{ background: l.bold ? "#FBF5E3" : "#fff" }}>
                          <td style={Object.assign({}, n, { fontWeight: 400, fontSize: 10 })}>{rbDate(l.date)}</td>
                          <td style={Object.assign({}, c, ur, { fontSize: 11, lineHeight: 1.6, fontWeight: l.bold ? 700 : 500 })}>{l.detail}</td>
                          <td style={n}>{l.a ? rbMoney(l.a) : ""}</td>
                          <td style={Object.assign({}, n, { color: "#1E7A3C" })}>{l.b ? rbMoney(l.b) : ""}</td>
                          <td style={Object.assign({}, n, { color: l.bal > 0 ? "#C0262D" : "#1E7A3C" })}>{rbMoney(Math.abs(l.bal))}</td>
                        </tr>
                      ); })}
                      <tr style={{ background: "#FDECEA" }}>
                        <td colSpan={4} style={Object.assign({}, c, ur, { fontSize: 12, fontWeight: 700, lineHeight: 1.7 })}>کل بقایا</td>
                        <td style={Object.assign({}, n, { fontSize: 12, color: "#C0262D" })}>{rbMoney(lines[lines.length - 1].bal)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              );
            })()}
            <div style={Object.assign({}, ur, { fontSize: 13.5, lineHeight: 1.9, textAlign: "justify", marginTop: 8 })}>
              ہماری سیل نقد (کیش) پر ہوتی ہے، لیکن ہم نے آپ سے تعلق کی وجہ سے یہ رقم ادھار کی تھی، جس کی ادائیگی میں اب بہت زیادہ تاخیر ہو چکی ہے۔
            </div>
            <div style={Object.assign({}, ur, { fontSize: 14, fontWeight: 700, lineHeight: 1.9, color: "#1F3F8A", textAlign: "center", marginTop: 2 })}>
              لہٰذا گزارش ہے کہ ہماری پیمنٹ آج ہی کلیئر فرما دیں۔
            </div>
            <div style={Object.assign({}, ur, { fontSize: 13.5, lineHeight: 2, textAlign: "center" })}>شکریہ</div>
            <div style={{ height: 1, background: "#D9CBA0", margin: "8px 0 4px" }}></div>
            <div style={Object.assign({}, ur, { fontSize: 13.5, lineHeight: 1.8 })}>
              <div style={{ fontWeight: 700 }}>{ft.branch}</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#B0262B" }}>{ft.who} <span style={Object.assign({}, ltr, { fontSize: 14, fontWeight: 700, color: "#222", marginInlineStart: 8 })}>{ft.mob}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
function rbDueTextUr(name, bills, baqi, since) {
  var billNos = (bills || []).map(function (x) { return x.isOpening ? "پرانا بقایا" : String(x.serial); }).join("، ");
  var sinceUr = rbSinceUr(since);
  var ft = rbDueFooterUr();
  var L = [];
  L.push("*رئیس بلڈرز*");
  L.push("جو نام ہے اعتماد کا");
  L.push("");
  L.push("*یاد دہانی — بقایا رقم*");
  L.push("رئیس بلڈرز کی طرف سے السلام علیکم!");
  L.push("");
  L.push("نام: " + (name || "-"));
  if (billNos) L.push("بل نمبر: " + billNos);
  L.push("تاریخ: " + rbDate(rbToday()));
  L.push("");
  L.push("آپ کا بقایا مبلغ: *" + rbMoney(baqi) + " روپے*");
  if (sinceUr && sinceUr !== "آج") L.push("جو کہ " + sinceUr + " سے بقایا ہے۔");
  var lines = rbDueRowsUr(bills);
  if (lines.length) {
    L.push("");
    L.push("*آپ کے کھاتے کی تفصیل:*");
    lines.forEach(function (l) {
      L.push(rbDate(l.date) + " — " + l.detail + ": " + rbMoney(l.a || l.b || 0) + " — بقایا " + rbMoney(Math.abs(l.bal)));
    });
    L.push("*کل بقایا: " + rbMoney(lines[lines.length - 1].bal) + " روپے*");
  }
  L.push("");
  L.push("ہماری سیل نقد (کیش) پر ہوتی ہے، لیکن ہم نے آپ سے تعلق کی وجہ سے یہ رقم ادھار کی تھی، جس کی ادائیگی میں اب بہت زیادہ تاخیر ہو چکی ہے۔");
  L.push("*لہٰذا گزارش ہے کہ ہماری پیمنٹ آج ہی کلیئر فرما دیں۔*");
  L.push("شکریہ");
  L.push("");
  L.push(ft.branch);
  L.push(ft.who + "  " + ft.mob);
  return L.join("\n");
}
function RbDueNoticeBtn(p) {
  var a = React.useState(false), open = a[0], setOpen = a[1];
  return <React.Fragment>
    <button onClick={function () { setOpen(true); }} title="WhatsApp par reminder" style={p.style}>{p.children}</button>
    {open ? <RbDueNotice name={p.name} mobile={p.mobile} bills={p.bills} baqi={p.baqi} since={p.since} onClose={function () { setOpen(false); }} /> : null}
  </React.Fragment>;
}
function RbReminderBtns(p) {
  if (!p.mobile) return null;
  /* chhote khali (outline) icon - Call aur WhatsApp; SMS hata diya */
  var ib = { display: "inline-flex", alignItems: "center", justifyContent: "center", width: 18, height: 17, padding: 0, margin: 0, border: "none", background: "transparent", cursor: "pointer", verticalAlign: "middle" };
  return <span data-supfix="1" style={{ whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 2 }}>
    <a href={"tel:" + String(p.mobile).replace(/[^\d+]/g, "")} title="Call karein" style={ib}>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#1F3F8A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
    </a>
    <RbDueNoticeBtn name={p.name} mobile={p.mobile} bills={p.bills} baqi={p.baqi} since={p.since} style={ib}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1FA855" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 20.5l1.4-4.1A8.6 8.6 0 1 1 8.2 19.3z"/><path d="M9.2 8.3c-.4 2.9 3.4 6.8 6.5 6.5l.9-1.3-1.9-1.1-.9.8c-1.1-.5-2-1.4-2.5-2.5l.8-.9-1.1-1.9z"/></svg>
    </RbDueNoticeBtn>
  </span>;
}
/* Baqaya: ek customer ke sab baqaya bill ka tafseeli ledger - bill, wasooli, riayat, wapsi aur chalta baqi; aakhir mein kul baqaya */
function RbCustBaqayaLedger(p) {
  rbUseBack(true, p.onClose);
  var idRef = React.useRef("rbcb" + rbUid());
  var bills = (p.bills || []).slice().sort(function (m, n) { return String(m.date || "").localeCompare(String(n.date || "")) || ((Number(m.serial) || 0) - (Number(n.serial) || 0)); });
  var rows = [], kul = 0;
  bills.forEach(function (s) {
    var tag = s.isOpening ? "Purana baqi" : "Bill #" + s.serial;
    var pays = s.payments || [];
    var disc = pays.reduce(function (n, py) { return n + (Number(py.discount) || 0); }, 0);
    var ret = Number(s.returnedTotal) || 0;
    var orig = (Number(s.totalBill) || 0) + ret + disc;
    var dues = Math.max(0, Number(s.dues) || 0);
    kul += dues;
    rows.push({ date: s.date, detail: s.isOpening ? "Purana baqi" : tag + " (" + (s.type === "cash" ? "Cash" : "Pemaishe") + ")", a: orig, bold: true, delBill: s });
    var paid = 0;
    pays.forEach(function (py) {
      var amt = Number(py.amount) || 0, d = Number(py.discount) || 0;
      var who = String(py.byName || "").trim();
      var pref = py.id ? { sale: s, pay: py } : null;
      if (amt > 0) { paid += amt; rows.push({ date: py.date || s.date, detail: (py.fromAdvance ? "Advance se" : "Wasooli") + " - " + tag + (who ? " (" + who + ")" : "") + (py.note && !py.fromAdvance ? " - " + py.note : ""), b: amt, delPay: pref }); pref = null; }
      if (d > 0) rows.push({ date: py.date || s.date, detail: "Riayat (discount) - " + tag, b: d, delPay: pref });
    });
    if (ret > 0) rows.push({ date: s.date, detail: "Maal wapsi - " + tag, b: ret });
    /* purane data mein farq ho to bhi aakhir ka baqi bill ke baqi ke barabar rahe */
    var diff = (orig - paid - disc - ret) - dues;
    if (Math.abs(diff) >= 1) rows.push({ date: s.date, detail: (diff > 0 ? "Pehle ki wasooli - " : "Izafa - ") + tag, a: diff < 0 ? -diff : 0, b: diff > 0 ? diff : 0 });
  });
  rows.sort(function (m, n) { return String(m.date || "").localeCompare(String(n.date || "")); });
  /* ghalat / double entry delete - Recycle Bin mein jati hai, wahan se wapas la sakte hain */
  function delFn(x) {
    if (x.delBill) {
      var b = x.delBill;
      if (b.isOpening) return p.onDelOpening ? function () { if (window.confirm("Purana baqi Rs " + rbMoney(Math.abs(Number(b.dues) || 0)) + " (" + (b.customerName || "") + ") delete karna hai?\nRecycle Bin se wapas la sakte hain.")) p.onDelOpening(b.id); } : null;
      return p.onDelBill ? function () { p.onDelBill(b); } : null;
    }
    if (x.delPay && p.onDelPay) {
      var pr = x.delPay, am = Number(pr.pay.amount) || 0, ds = Number(pr.pay.discount) || 0;
      return function () { if (window.confirm((am ? "Wasooli Rs " + rbMoney(am) : "Riayat Rs " + rbMoney(ds)) + " (" + (pr.sale.isOpening ? "Purana baqi" : "Bill #" + pr.sale.serial) + ") delete karni hai?\nBill ka baqaya utna barh jaye ga. Recycle Bin se wapas la sakte hain.")) p.onDelPay(pr.sale.id, pr.pay.id, null); };
    }
    return null;
  }
  var canDel = !!(p.onDelOpening || p.onDelBill || p.onDelPay);
  var bal = 0, totA = 0, totB = 0;
  var lines = rows.map(function (x) { bal += (Number(x.a) || 0) - (Number(x.b) || 0); totA += Number(x.a) || 0; totB += Number(x.b) || 0; return { x: x, bal: bal }; });
  function printIt() {
    var el = document.getElementById(idRef.current); if (!el) return;
    var w = window.open("", "_blank"); if (!w) { window.print(); return; }
    var cl = el.cloneNode(true); Array.prototype.forEach.call(cl.querySelectorAll("[data-supfix]"), function (n) { n.parentNode.removeChild(n); });
    w.document.write("<html><head><title>Ledger</title><meta name='viewport' content='width=device-width,initial-scale=1'></head><body style='margin:12px;font-family:Arial,sans-serif;background:#fff'>" + cl.outerHTML + "</body></html>");
    w.document.close(); w.focus(); setTimeout(function () { w.print(); }, 400);
  }
  var cell = { border: "1px solid #bbb", padding: "3px 3px", fontSize: 10.5, color: "#222", verticalAlign: "top", whiteSpace: "nowrap" };
  var head = Object.assign({}, cell, { background: "#EFE9D6", fontWeight: 700, whiteSpace: "normal", textAlign: "center" });
  var num = Object.assign({}, cell, { textAlign: "right" });
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", zIndex: 9500, overflowY: "auto" }}>
      <div style={{ maxWidth: 560, margin: "0 auto", minHeight: "100vh", padding: "12px 6px", background: TC.appBg }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <button onClick={p.onClose} style={{ background: "none", border: "none", color: TC.cream, fontSize: 13, cursor: "pointer", padding: 0 }}>&#8592; Wapas</button>
          <span style={{ display: "flex", gap: 6, alignItems: "flex-start" }}><RbShotBtn targetId={idRef.current} name="baqaya-ledger" /><button onClick={printIt} style={{ padding: "8px 14px", borderRadius: 7, border: "none", background: TC.amber, color: TC.ink, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>Print / PDF</button></span>
        </div>
        {p.mobile ? (
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
            <RbDueNoticeBtn name={p.name} mobile={p.mobile} bills={bills} baqi={kul} since={bills.length ? rbSinceTxt(bills[0].date) : ""} style={{ flex: 1, padding: "9px 8px", borderRadius: 8, border: "none", background: "#1FA855", color: "#fff", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>WhatsApp reminder bhejein</RbDueNoticeBtn>
          </div>
        ) : null}
        {p.onBaqi ? (
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 6 }}>Wasooli payment - jis bill ki wasooli karni hai us par dabayein</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {bills.filter(function (s) { return (Number(s.dues) || 0) > 0; }).map(function (s) {
                return <button key={s.id} onClick={function () { p.onBaqi(s); }} style={{ flex: "1 1 45%", padding: "9px 8px", borderRadius: 8, border: "none", background: TC.stamp, color: TC.cream, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>{s.isOpening ? "Purana baqi" : "Bill #" + s.serial} · Rs {rbMoney(s.dues)}</button>;
              })}
            </div>
          </div>
        ) : null}
        <div id={idRef.current} data-shot="1" style={{ background: "#fff", borderRadius: 6, padding: "10px 4px", overflowX: "auto", fontFamily: "Arial, Helvetica, sans-serif" }}>
          <div style={{ textAlign: "center", fontSize: 18, fontWeight: 700, color: "#B0262B" }}>{p.t ? p.t("appName") : "Raees Builders"} - {rbStoreName()}</div>
          <RbTagline color="#9A6A12" size={12} />
          <div style={{ textAlign: "center", fontSize: 15, fontWeight: 700, color: "#1F3F8A", margin: "4px 0" }}>Baqaya Ledger - {p.name || "-"}</div>
          <div style={{ textAlign: "center", fontSize: 11.5, color: "#333", marginBottom: 8 }}>{bills.length} bill{p.mobile ? " · " + p.mobile : ""}{bills.length && rbSinceTxt(bills[0].date) ? " · " + rbSinceTxt(bills[0].date) + (rbSinceTxt(bills[0].date) !== "Aaj" ? " ho gaye" : "") : ""}</div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>
              <th style={Object.assign({}, head, { width: "17%" })}>Date</th>
              <th style={head}>Tafseel</th>
              <th style={Object.assign({}, head, { width: "16%" })}>Bill</th>
              <th style={Object.assign({}, head, { width: "16%", color: "#1E7A3C" })}>Wasooli</th>
              <th style={Object.assign({}, head, { width: "17%", color: "#B0262B" })}>Baqi</th>
              {canDel ? <th data-supfix="1" style={head}></th> : null}
            </tr></thead>
            <tbody>
              {lines.map(function (l, i) {
                return (
                  <tr key={i} style={l.x.bold ? { background: "#FBF7EA" } : null}>
                    <td style={cell}>{rbDateDin(l.x.date)}</td>
                    <td style={Object.assign({}, cell, { whiteSpace: "normal", fontWeight: l.x.bold ? 700 : 400 })}>{l.x.detail}</td>
                    <td style={Object.assign({}, num, { fontWeight: 700 })}>{l.x.a ? rbMoney(l.x.a) : ""}</td>
                    <td style={Object.assign({}, num, { color: "#1E7A3C" })}>{l.x.b ? rbMoney(l.x.b) : ""}</td>
                    <td style={Object.assign({}, num, { fontWeight: 700, color: l.bal > 0 ? "#C0262D" : "#1E7A3C" })}>{(l.bal < 0 ? "-" : "") + rbMoney(Math.abs(l.bal))}</td>
                    {canDel ? <td data-supfix="1" style={Object.assign({}, cell, { textAlign: "center" })}>{(function () { var fn = delFn(l.x); return fn ? <button onClick={fn} style={{ padding: "2px 6px", borderRadius: 4, border: "1px solid #C0262D", background: "#FDECEA", color: "#C0262D", fontSize: 9.5, fontWeight: 700, cursor: "pointer" }}>Delete</button> : null; })()}</td> : null}
                  </tr>
                );
              })}
              <tr>
                <td colSpan={2} style={Object.assign({}, num, { fontWeight: 700, background: "#F6F1E1" })}>Kul</td>
                <td style={Object.assign({}, num, { fontWeight: 700, background: "#F6F1E1" })}>{rbMoney(totA)}</td>
                <td style={Object.assign({}, num, { fontWeight: 700, background: "#F6F1E1", color: "#1E7A3C" })}>{rbMoney(totB)}</td>
                <td style={Object.assign({}, num, { fontWeight: 800, background: "#F6F1E1", color: "#C0262D" })}>{rbMoney(kul)}</td>
                {canDel ? <td data-supfix="1" style={Object.assign({}, cell, { background: "#F6F1E1" })}></td> : null}
              </tr>
            </tbody>
          </table>
          <div style={{ marginTop: 8, padding: "8px 10px", border: "2px solid #C0262D", borderRadius: 6, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#222" }}>Total Baqaya ({bills.length} bill)</span>
            <span style={{ fontSize: 17, fontWeight: 800, color: "#C0262D" }}>Rs {rbMoney(kul)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
function RbBillWasooliLedger(p) {
  var bq = !!p.baqayaOnly; /* Baqaya page: sirf baqi wale bill (purana baqaya bhi), shuru se */
  var BQ_FROM = "2026-12-12"; /* Baqaya page par sirf is date se aage ki wasooli ke khane - pehle ka sirf Baqi */
  var a = React.useState(bq ? "all" : "month"), rng = a[0], setRng = a[1];
  var b = React.useState(rbToday().slice(0, 8) + "01"), from = b[0], setFrom = b[1];
  var c = React.useState(rbToday()), to = c[0], setTo = c[1];
  var d = React.useState(""), q = d[0], setQ = d[1];
  var idRef = React.useRef("rbbw" + rbUid());
  function shift(days) { var x = new Date(); x.setDate(x.getDate() - days); return isoOf(x); }
  var f = rng === "today" ? rbToday() : rng === "7" ? shift(6) : rng === "month" ? rbToday().slice(0, 8) + "01" : rng === "all" ? "" : from;
  var tt = rng === "custom" ? to : "";
  var qk = q.trim().toLowerCase();
  var bills = (p.sales || []).filter(function (s) {
    if (!s || (s.isOpening && !bq)) return false;
    if (bq && !((Number(s.dues) || 0) > 0)) return false;
    var dt = String(s.date || "");
    if (f && dt < f) return false; if (tt && dt > tt) return false;
    if (qk && String(s.serial).indexOf(qk) !== 0 && String(s.customerName || "").toLowerCase().indexOf(qk) < 0) return false;
    return true;
  }).sort(function (m, n) { return ((m.isOpening ? 1 : 0) - (n.isOpening ? 1 : 0)) || ((Number(m.serial) || 0) - (Number(n.serial) || 0)); });
  /* har bill mein kis ne kitni wasooli ki */
  var people = {}, rows = [], tot = { bill: 0, baqi: 0, by: {} }, det = {};
  var wo = React.useState(null), openWho = wo[0], setOpenWho = wo[1];
  /* sirf wohi naam jin ki wasooli is ledger mein hai (naya naam aaye to us ka khana khud ban jaye) - sirf saada naam */
  var books = rbMakeBooks().filter(function (bk) { return bk.name; });
  function whoKey(py) {
    if (py.fromAdvance) { var tk = rbAdvTaker(py); if (!tk) return "Advance"; py = { by: tk.by, byName: tk.byName }; }
    var hit = null; books.forEach(function (bk) { if (!hit && rbBookMine(bk, py.byName, py.by)) hit = bk; });
    return hit ? hit.name : (String(py.byName || "").trim() || rbWhoLabel(py.by, ""));
  }
  bills.forEach(function (s) {
    var got = {}, gp = {};
    (s.payments || []).forEach(function (py) {
      var amt = Number(py.amount) || 0; if (!amt) return;
      if (bq && String(py.date || s.date || "") < BQ_FROM) return;
      var k = whoKey(py);
      var tk2 = rbAdvTaker(py), rl = tk2 ? tk2.by : py.by;
      if (!people[k]) people[k] = { k: k, ord: k === "Advance" ? 3 : (rl === "admin" ? 1 : 2) };
      got[k] = (got[k] || 0) + amt; tot.by[k] = (tot.by[k] || 0) + amt;
      /* Day Book mein kahan jama hua: advance se ho to advance wali date, warna wasooli ki date */
      (gp[k] = gp[k] || []).push({ date: String((tk2 && tk2.date) || py.date || s.date || "").slice(0, 10), serial: s.serial, advNo: tk2 ? tk2.no : null });
      (det[k] = det[k] || []).push({ date: py.date || s.date, serial: s.serial, name: s.customerName || "-", amt: amt, note: tk2 ? "Advance #" + (tk2.no || "-") + " se" : (py.note || "") });
    });
    var baqi = Math.max(0, Number(s.dues) || 0);
    tot.bill += Number(s.totalBill) || 0; tot.baqi += baqi;
    rows.push({ s: s, got: got, gp: gp, baqi: baqi });
  });
  var cols = Object.keys(people).map(function (k) { return people[k]; }).sort(function (m, n) { return (m.ord - n.ord) || m.k.localeCompare(n.k); }).map(function (x) { return x.k; });
  /* Baqaya: ek customer ke 2 ya zyada bill hon to ek hi line - kul baqaya ikatha (tafseel ledger mein) */
  var oc = React.useState(""), openCust = oc[0], setOpenCust = oc[1];
  if (bq) {
    var gIdx = {}, gRows = [];
    rows.forEach(function (r) {
      var ck = rbCustKey(r.s.customerName) || ("~" + r.s.id);
      var g = gIdx[ck];
      if (!g) { g = gIdx[ck] = { key: ck, s: r.s, first: r.s.date, list: [], got: {}, gp: {}, baqi: 0 }; gRows.push(g); }
      if (String(r.s.date || "") < String(g.first || "")) g.first = r.s.date;
      g.list.push(r.s); g.baqi += r.baqi;
      Object.keys(r.got).forEach(function (k) { g.got[k] = (g.got[k] || 0) + r.got[k]; });
      Object.keys(r.gp || {}).forEach(function (k) { g.gp[k] = (g.gp[k] || []).concat(r.gp[k]); });
      if (String(r.s.date || "") > String(g.s.date || "")) g.s = r.s;
    });
    rows = gRows;
  }
  /* wasooli raqam par dabane se: jis ne wasool kiya us ki Day Book, usi date par (wo line peeli) */
  function goBook(r, k) {
    var L = (r.gp && r.gp[k]) || []; if (!L.length || !p.onGoDayBook || k === "Advance") return;
    var ds = L.map(function (x) { return x.date; }).filter(Boolean).sort();
    p.onGoDayBook({ who: k, from: ds[0] || rbToday(), to: ds[ds.length - 1] || rbToday(),
      serials: L.filter(function (x) { return !x.advNo; }).map(function (x) { return String(x.serial); }),
      advNos: L.filter(function (x) { return x.advNo; }).map(function (x) { return String(x.advNo); }),
      name: r.s.customerName || "" });
  }
  function goStyle(r, k) { return p.onGoDayBook && r.got[k] && k !== "Advance" ? { cursor: "pointer", textDecoration: "underline", fontWeight: 700 } : null; }
  var billCount = bq ? rows.reduce(function (n, r) { return n + r.list.length; }, 0) : rows.length;
  /* Baqaya: naam ke aage Mobile ka khana (is bill mein na ho to usi customer ke kisi aur bill se) */
  var mobByName = {};
  (p.sales || []).forEach(function (s) { var m = String((s && s.mobile) || "").trim(); if (m) { var ck = rbCustKey(s.customerName); if (!mobByName[ck]) mobByName[ck] = m; } });
  function mobOf(s) { return String(s.mobile || "").trim() || mobByName[rbCustKey(s.customerName)] || ""; }
  /* naya number darj / badlein - sirf is bill ka mobile number badalta hai, raqam ya koi aur entry nahi */
  function askMobile(s) {
    var v = window.prompt((s.customerName || "Customer") + " ka mobile number likhein", mobOf(s));
    if (v === null) return;
    v = String(v).trim();
    if (v && v.replace(/[^\d]/g, "").length < 7) { window.alert("Number theek likhein (kam az kam 7 hindse)"); return; }
    p.onMobile(s.id, v);
  }
  function printIt() {
    var el = document.getElementById(idRef.current); if (!el) return;
    var w = window.open("", "_blank"); if (!w) { window.print(); return; }
    var cl = el.cloneNode(true); Array.prototype.forEach.call(cl.querySelectorAll("[data-supfix]"), function (n) { n.parentNode.removeChild(n); });
    w.document.write("<html><head><title>Bill Ledger</title><meta name='viewport' content='width=device-width,initial-scale=1'></head><body style='margin:12px;font-family:Arial,sans-serif;background:#fff'>" + cl.outerHTML + "</body></html>");
    w.document.close(); w.focus(); setTimeout(function () { w.print(); }, 400);
  }
  var pill = function (on) { return { padding: "7px 11px", borderRadius: 16, border: "1.5px solid " + (on ? TC.amber : "#3A362C"), background: on ? TC.amber : "transparent", color: on ? TC.ink : "#D8CDA9", fontSize: 12, fontWeight: 700, cursor: "pointer" }; };
  var dIn = { padding: "8px 9px", borderRadius: 8, border: "1.5px solid #3A362C", background: TC.appBg2, color: TC.cream, fontSize: 13 };
  var cell = { border: "1px solid #bbb", padding: bq ? "1px 3px" : "1px 3px", fontSize: bq ? 10.5 : 10, lineHeight: bq ? 1.15 : 1.25, color: "#222", verticalAlign: "middle", whiteSpace: "nowrap" };
  var head = Object.assign({}, cell, { background: "#EFE9D6", fontWeight: 700, whiteSpace: "normal", textAlign: "center", padding: "3px 3px", fontSize: bq ? 11 : 10 });
  var num = Object.assign({}, cell, { textAlign: "right" });
  var totC = Object.assign({}, num, { fontWeight: 700, background: "#F6F1E1" });
  var dated = rng === "all" ? "Shuru se ab tak" : (f === (tt || rbToday()) ? rbDate(f) : rbDate(f) + " - " + rbDate(tt || rbToday()));
  return (
    <div>
      <div style={{ position: "relative", marginBottom: 10 }}>
        <span style={{ position: "absolute", left: 12, top: 12, color: TC.amber }}><Ico name="search" size={17} /></span>
        <input value={q} onChange={function (e) { setQ(e.target.value); }} placeholder="Talash: bill number ya customer ka naam" style={Object.assign({}, rbInput(), { background: TC.paper, color: TC.ink, border: "2px solid " + TC.amber, paddingInlineStart: 38, fontSize: 14, fontWeight: 600 })} />
        {q ? <button onClick={function () { setQ(""); }} style={{ position: "absolute", right: 8, top: 7, padding: "4px 9px", borderRadius: 6, border: "none", background: "#D9CFB4", color: TC.ink, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>&#10005;</button> : null}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
        {[["today", "Aaj"], ["7", "7 din"], ["month", "Is mahine"], ["all", "Sab"], ["custom", "Custom"]].map(function (o) { return <button key={o[0]} onClick={function () { setRng(o[0]); }} style={pill(rng === o[0])}>{o[1]}</button>; })}
      </div>
      {rng === "custom" ? (
        <div style={{ display: "flex", gap: 6, marginBottom: 8, alignItems: "center", flexWrap: "wrap" }}>
          <input type="date" value={from} onChange={function (e) { setFrom(e.target.value); }} style={dIn} /><span style={{ color: "#A39C8A", fontSize: 12 }}>se</span>
          <input type="date" value={to} onChange={function (e) { setTo(e.target.value); }} style={dIn} />
        </div>
      ) : null}
      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
        <RbShotBtn targetId={idRef.current} name="bill-ledger" />
        <button onClick={printIt} style={{ flex: 1, padding: "8px 14px", borderRadius: 7, border: "none", background: TC.amber, color: TC.ink, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>Print / PDF</button>
      </div>
      {cols.length ? (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
          {cols.filter(function (k) { return k !== "Advance"; }).map(function (k) { return <button key={k} onClick={function () { setOpenWho(k); }} style={{ flex: "1 1 45%", padding: "9px 8px", borderRadius: 8, border: "none", background: TC.success, color: TC.cream, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>{k} ka hisab (aaya / gaya)</button>; })}
        </div>
      ) : null}
      {openCust ? (function () { var g = null; rows.forEach(function (r) { if (r.key === openCust) g = r; }); return g ? <RbCustBaqayaLedger t={p.t} name={g.s.customerName} mobile={mobOf(g.s)} bills={g.list} onDelOpening={p.onDelOpening} onDelBill={p.onDelBill} onDelPay={p.onDelPay} onBaqi={p.onBaqi ? function (s) { setOpenCust(""); p.onBaqi(s); } : null} onClose={function () { setOpenCust(""); }} /> : null; })() : null}
      {openWho ? <RbWasooliDetail t={p.t} who={openWho} list={det[openWho] || []} dated={dated} all={p.all} from={f} to={rng === "custom" ? to : (rng === "all" ? "" : rbToday())} onClose={function () { setOpenWho(null); }} /> : null}
      <div id={idRef.current} data-shot="1" style={{ background: "#fff", borderRadius: 6, padding: "10px 4px", overflowX: "auto", fontFamily: "Arial, Helvetica, sans-serif" }}>
        <div style={{ textAlign: "center", fontSize: 18, fontWeight: 700, color: "#B0262B" }}>{p.t ? p.t("appName") : "Raees Builders"} - {rbStoreName()}</div>
        <RbTagline color="#9A6A12" size={12} />
        <div style={{ textAlign: "center", fontSize: 15, fontWeight: 700, color: "#1F3F8A", margin: "4px 0" }}>{bq ? "Baqaya - Wasooli" : "Bill Ledger - Wasooli"}</div>
        <div style={{ textAlign: "center", fontSize: 11.5, color: "#333", marginBottom: 8 }}>{dated}</div>
        {bq ? (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>
            <th style={head}>Date</th>
            <th style={Object.assign({}, head, { fontSize: 8, padding: "2px 1px", width: 1 })}>Bill</th>
            <th style={head}>Naam</th>
            <th style={Object.assign({}, head, { color: "#B0262B" })}>Baqi</th>
            <th style={head}>Mobile</th>
            {cols.map(function (k) { return <th key={k} style={Object.assign({}, head, { color: "#1E7A3C" })}>{k}</th>; })}
          </tr></thead>
          <tbody>
            {rows.length === 0 ? <tr><td colSpan={5 + cols.length} style={Object.assign({}, cell, { textAlign: "center", color: "#888" })}>Koi baqaya nahi</td></tr> : rows.map(function (r) {
              var multi = r.list && r.list.length > 1;
              var since = rbSinceTxt(r.first);
              var mob = mobOf(r.s);
              /* ek hi line - patli row */
              var c1 = Object.assign({}, cell, { padding: "2px 2px", lineHeight: 1.1, whiteSpace: "nowrap" });
              return (
                <tr key={r.key || r.s.id}>
                  <td style={Object.assign({}, c1, { fontSize: 9.5, verticalAlign: "top" })}>
                    <div style={{ display: "inline-block", verticalAlign: "top" }}>
                      <div>{rbDate(r.first)}</div>
                      {since ? <svg viewBox="0 0 100 18" preserveAspectRatio="none" style={{ display: "block", width: 0, minWidth: "100%", height: 9 }}><text x="0" y="14" fontSize="16" fontWeight="700" fill="#B5530F" fontFamily="Arial, Helvetica, sans-serif" textLength={since.length >= 7 ? 100 : undefined} lengthAdjust="spacingAndGlyphs">{since}</text></svg> : null}
                    </div>
                  </td>
                  <td style={Object.assign({}, c1, { textAlign: "center", fontSize: 7.5, fontWeight: 700, color: "#666", padding: "1px 1px", width: 1, whiteSpace: "normal", lineHeight: 1.1 })}>{multi ? r.list.map(function (x, i) { return <div key={i}>{x.isOpening ? "P" : x.serial}</div>; }) : (r.s.isOpening ? "-" : r.s.serial)}</td>
                  <td onClick={function () { setOpenCust(r.key); }} title="Tafseel ledger" style={Object.assign({}, c1, { whiteSpace: "normal", minWidth: 118, fontSize: 11, fontWeight: 700, color: "#1F3F8A", cursor: "pointer" })}>{r.s.customerName || "-"}{r.s.isOpening && !multi ? " (purana)" : ""}</td>
                  <td onClick={multi ? function () { setOpenCust(r.key); } : (p.onBaqi && r.baqi > 0 ? function () { p.onBaqi(r.s); } : undefined)} title={multi ? "Tafseel ledger - yahan se har bill ki wasooli" : "Wasooli payment"} style={Object.assign({}, c1, { textAlign: "right", fontSize: 11, fontWeight: 800, color: r.baqi > 0 ? "#C0262D" : "#1E7A3C", cursor: "pointer", background: r.baqi > 0 ? "#FDECEA" : undefined })}>{rbMoney(r.baqi)}</td>
                  <td style={Object.assign({}, c1, { textAlign: "center", padding: "1px 2px", verticalAlign: "top" })}>
                    {mob ? <div style={{ fontSize: 9.5, fontWeight: 700, color: "#1F3F8A" }}>{mob}</div> : null}
                    <span data-supfix="1" style={{ display: "inline-flex", alignItems: "center", verticalAlign: "middle" }}>
                      <RbReminderBtns mobile={mob} name={r.s.customerName} bills={r.list} baqi={r.baqi} since={since} />
                      {p.onMobile ? (mob
                        ? <button onClick={function () { askMobile(r.s); }} title={"Number: " + mob + " - badlein"} style={{ width: 16, height: 16, padding: 0, border: "none", background: "transparent", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#6B6455" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>
                        : <button onClick={function () { askMobile(r.s); }} style={{ padding: "0 4px", borderRadius: 4, border: "1px solid #2A4FC9", background: "#E8EEFF", color: "#2A4FC9", fontSize: 8.5, fontWeight: 700, cursor: "pointer", lineHeight: 1.4 }}>+ No</button>) : null}
                    </span>
                  </td>
                  {cols.map(function (k) { return <td key={k} onClick={r.got[k] ? function () { goBook(r, k); } : undefined} title={r.got[k] && p.onGoDayBook ? k + " ki Day Book mein dekhein" : undefined} style={Object.assign({}, c1, { textAlign: "right", fontSize: 9.5, color: "#1E7A3C" }, goStyle(r, k))}>{r.got[k] ? rbMoney(r.got[k]) : ""}</td>; })}
                </tr>
              );
            })}
            <tr>
              <td colSpan={3} style={Object.assign({}, totC, { textAlign: "right", fontSize: 9.5 })}>Kul ({rows.length} customer · {billCount} bill)</td>
              <td style={Object.assign({}, totC, { fontSize: 11, color: tot.baqi > 0 ? "#C0262D" : "#1E7A3C" })}>{rbMoney(tot.baqi)}</td>
              <td style={totC}></td>
              {cols.map(function (k) { return <td key={k} style={Object.assign({}, totC, { fontSize: 9.5, color: "#1E7A3C" })}>{rbMoney(tot.by[k] || 0)}</td>; })}
            </tr>
          </tbody>
        </table>
        ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>
            <th style={head}>Date</th>
            <th style={head}>Bill No</th>
            <th style={head}>Naam</th>
            {bq ? <th style={head}>Mobile</th> : null}
            {bq ? null : <th style={head}>Total</th>}
            {cols.map(function (k) { return <th key={k} style={Object.assign({}, head, { color: "#1E7A3C" })}>{k}</th>; })}
            <th style={Object.assign({}, head, { color: "#B0262B" })}>Baqi</th>
          </tr></thead>
          <tbody>
            {rows.length === 0 ? <tr><td colSpan={5 + cols.length} style={Object.assign({}, cell, { textAlign: "center", color: "#888" })}>Is waqt mein koi bill nahi</td></tr> : rows.map(function (r) {
              var multi = bq && r.list && r.list.length > 1;
              return (
                <tr key={r.key || r.s.id}>
                  {bq ? <td style={Object.assign({}, cell, { fontSize: 9.5, verticalAlign: "top" })}>{rbDate(r.first)}{rbSinceTxt(r.first) ? <div style={{ fontSize: 8.5, fontWeight: 700, color: "#B5530F", whiteSpace: "nowrap", lineHeight: 1.1 }}>{rbSinceTxt(r.first)}</div> : null}</td>
                    : <td style={cell}>{rbDate(r.s.date)}</td>}
                  {multi ? <td style={Object.assign({}, cell, { textAlign: "center", fontWeight: 700, whiteSpace: "normal", maxWidth: 70 }, bq ? { fontSize: 8.5, color: "#555" } : null)}>{r.list.map(function (x) { return x.isOpening ? "Purana" : x.serial; }).join(", ")}</td>
                    : <td style={Object.assign({}, cell, { textAlign: "center", fontWeight: 700 }, bq ? { fontSize: 8.5, color: "#555" } : null)}>{r.s.isOpening ? "-" : r.s.serial}</td>}
                  {multi ? <td onClick={function () { setOpenCust(r.key); }} title="Tafseel ledger" style={Object.assign({}, cell, { whiteSpace: "nowrap", fontSize: 11, cursor: "pointer", color: "#1F3F8A", fontWeight: 700 })}>{r.s.customerName || "-"} <span style={{ fontSize: 9, color: "#555", fontWeight: 400 }}>({r.list.length} bill)</span> <span data-supfix="1" style={{ padding: "0 4px", borderRadius: 4, border: "1px solid #9A6A12", background: "#FFF6DD", color: "#9A6A12", fontSize: 9, fontWeight: 700 }}>Tafseel</span></td>
                    : <td onClick={bq ? function () { setOpenCust(r.key); } : undefined} title={bq ? "Tafseel ledger" : undefined} style={Object.assign({}, cell, bq ? { whiteSpace: "nowrap", fontSize: 11, fontWeight: 700, cursor: "pointer", color: "#1F3F8A", textDecoration: "underline" } : { maxWidth: 110, overflow: "hidden", textOverflow: "ellipsis" })}>{r.s.customerName || "-"}{r.s.isOpening ? " (purana baqi)" : ""}</td>}
                  {bq ? <td style={Object.assign({}, cell, { color: "#1F3F8A", fontWeight: 700, fontSize: 10, textAlign: "center" })}>
                    <div>{mobOf(r.s) || "-"}</div>
                    <div data-supfix="1" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1, height: 17 }}>
                      <RbReminderBtns mobile={mobOf(r.s)} name={r.s.customerName} bills={r.list} baqi={r.baqi} since={rbSinceTxt(r.first)} />
                      {p.onMobile ? (mobOf(r.s)
                        ? <button onClick={function () { askMobile(r.s); }} title="Number badlein" style={{ width: 18, height: 17, padding: 0, border: "none", background: "transparent", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6B6455" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>
                        : <button onClick={function () { askMobile(r.s); }} style={{ padding: "1px 5px", borderRadius: 4, border: "1px solid #2A4FC9", background: "#E8EEFF", color: "#2A4FC9", fontSize: 9, fontWeight: 700, cursor: "pointer" }}>+ Number</button>) : null}
                    </div>
                  </td> : null}
                  {bq ? null : <td style={Object.assign({}, num, { fontWeight: 700 })}>{rbMoney(r.s.totalBill)}</td>}
                  {cols.map(function (k) { return <td key={k} onClick={r.got[k] ? function () { goBook(r, k); } : undefined} style={Object.assign({}, num, { color: "#1E7A3C" }, goStyle(r, k))}>{r.got[k] ? rbMoney(r.got[k]) : ""}</td>; })}
                  {multi ? <td onClick={function () { setOpenCust(r.key); }} title="Tafseel ledger - yahan se har bill ki wasooli" style={Object.assign({}, num, { fontWeight: 800, fontSize: 11.5, color: "#C0262D", cursor: "pointer", background: "#FDECEA" })}>{rbMoney(r.baqi)}</td>
                  : <td onClick={p.onBaqi && r.baqi > 0 ? function () { p.onBaqi(r.s); } : undefined} title={p.onBaqi && r.baqi > 0 ? "Wasooli payment" : undefined} style={Object.assign({}, num, { fontWeight: 700, fontSize: bq ? 11.5 : 10, color: r.baqi > 0 ? "#C0262D" : "#1E7A3C", cursor: p.onBaqi && r.baqi > 0 ? "pointer" : "default", background: p.onBaqi && r.baqi > 0 ? "#FDECEA" : undefined })}>{rbMoney(r.baqi)}</td>}
                </tr>
              );
            })}
            <tr>
              <td colSpan={bq ? 4 : 3} style={Object.assign({}, totC, { textAlign: "right" })}>Kul ({bq ? rows.length + " customer · " + billCount + " bill" : rows.length + " bill"})</td>
              {bq ? null : <td style={totC}>{rbMoney(tot.bill)}</td>}
              {cols.map(function (k) { return <td key={k} style={Object.assign({}, totC, { color: "#1E7A3C" })}>{rbMoney(tot.by[k] || 0)}</td>; })}
              <td style={Object.assign({}, totC, { color: tot.baqi > 0 ? "#C0262D" : "#1E7A3C" })}>{rbMoney(tot.baqi)}</td>
            </tr>
          </tbody>
        </table>
        )}
      </div>
    </div>
  );
}
/* ek bande (jaise Sajid) ka poora hisab - Day Book wala hi hisab:
   pichla baqi + aaya (wasooli, advance, cash mila) - gaya (kharch, payment, cash diya) = baqi paas mein */
function RbWasooliDetail(p) {
  rbUseBack(true, p.onClose);
  var idRef = React.useRef("rbwd" + rbUid());
  var calc = React.useMemo(function () {
    var me = null; if (p.all) rbPeopleLedgers(p.all).forEach(function (x) { if (!me && rbNm(x.name) === rbNm(p.who)) me = x; });
    var opening = 0, ins = [], outs = [];
    (me ? me.rows : []).forEach(function (r) {
      var d = String(r.date || ""), a = Number(r.a) || 0, b = Number(r.b) || 0;
      if (p.from && d < p.from) { opening += a - b; return; }
      if (p.to && d && d > p.to) return;
      if (a > 0) ins.push(r);
      if (b > 0) outs.push(r);
    });
    return { opening: opening, ins: ins, outs: outs };
  }, [p.all, p.who, p.from, p.to]);
  var inRun = 0, inLines = calc.ins.map(function (r) { inRun += Number(r.a) || 0; return { r: r, run: inRun }; });
  var outRun = 0, outLines = calc.outs.map(function (r) { outRun += Number(r.b) || 0; return { r: r, run: outRun }; });
  var wasooli = calc.ins.reduce(function (n, r) { return n + (r.serial !== undefined ? (Number(r.a) || 0) : 0); }, 0);
  var closing = calc.opening + inRun - outRun;
  function sgn(v) { return (v < 0 ? "-" : "") + rbMoney(Math.abs(v)); }
  function printIt() {
    var el = document.getElementById(idRef.current); if (!el) return;
    var w = window.open("", "_blank"); if (!w) { window.print(); return; }
    var cl = el.cloneNode(true); Array.prototype.forEach.call(cl.querySelectorAll("[data-supfix]"), function (n) { n.parentNode.removeChild(n); });
    w.document.write("<html><head><title>Hisab - " + p.who + "</title><meta name='viewport' content='width=device-width,initial-scale=1'></head><body style='margin:12px;font-family:Arial,sans-serif;background:#fff'>" + cl.outerHTML + "</body></html>");
    w.document.close(); w.focus(); setTimeout(function () { w.print(); }, 400);
  }
  var cell = { border: "1px solid #bbb", padding: "1px 3px", fontSize: 10, lineHeight: 1.25, color: "#222", verticalAlign: "middle", whiteSpace: "nowrap" };
  var head = Object.assign({}, cell, { background: "#EFE9D6", fontWeight: 700, textAlign: "center", padding: "2px 3px" });
  var num = Object.assign({}, cell, { textAlign: "right" });
  var totC = Object.assign({}, num, { fontWeight: 700, background: "#F6F1E1" });
  var sumL = Object.assign({}, cell, { fontSize: 12, fontWeight: 700, padding: "4px 6px" });
  var sumR = Object.assign({}, num, { fontSize: 12, fontWeight: 700, padding: "4px 6px", width: "40%" });
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", zIndex: 9500, overflowY: "auto" }}>
      <div style={{ maxWidth: 560, margin: "0 auto", minHeight: "100vh", padding: "12px 6px", background: TC.appBg }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <button onClick={p.onClose} style={{ background: "none", border: "none", color: TC.cream, fontSize: 13, cursor: "pointer", padding: 0 }}>&#8592; Wapas</button>
          <span style={{ display: "flex", gap: 6, alignItems: "flex-start" }}><RbShotBtn targetId={idRef.current} name={"hisab-" + p.who} /><button onClick={printIt} style={{ padding: "8px 14px", borderRadius: 7, border: "none", background: TC.amber, color: TC.ink, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>Print / PDF</button></span>
        </div>
        <div id={idRef.current} data-shot="1" style={{ background: "#fff", borderRadius: 6, padding: "10px 4px", overflowX: "auto", fontFamily: "Arial, Helvetica, sans-serif" }}>
          <div style={{ textAlign: "center", fontSize: 18, fontWeight: 700, color: "#B0262B" }}>{p.t ? p.t("appName") : "Raees Builders"} - {rbStoreName()}</div>
          <RbTagline color="#9A6A12" size={12} />
          <div style={{ textAlign: "center", fontSize: 15, fontWeight: 700, color: "#1F3F8A", margin: "4px 0" }}>{p.who} - Aaya / Gaya ka hisab</div>
          <div style={{ textAlign: "center", fontSize: 11.5, color: "#333", marginBottom: 8 }}>{p.dated}</div>

          <div style={{ fontSize: 14, fontWeight: 700, color: "#1E7A3C", margin: "6px 0 4px" }}>Aaya (wasooli aur jo paise mile)</div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>
              <th style={head}>Date</th>
              <th style={head}>Bill No</th>
              <th style={head}>Naam / Tafseel</th>
              <th style={Object.assign({}, head, { color: "#1E7A3C" })}>Aaya</th>
              <th style={head}>Kul</th>
            </tr></thead>
            <tbody>
              {inLines.length === 0 ? <tr><td colSpan={5} style={Object.assign({}, cell, { textAlign: "center", color: "#888" })}>Kuch nahi aaya</td></tr> : inLines.map(function (l, i) {
                var isBill = l.r.serial !== undefined;
                return (
                  <tr key={i}>
                    <td style={cell}>{rbDate(l.r.date)}</td>
                    <td style={Object.assign({}, cell, { textAlign: "center", fontWeight: 700 })}>{isBill && l.r.serial ? l.r.serial : "-"}</td>
                    <td style={Object.assign({}, cell, { whiteSpace: "normal", wordBreak: "break-word" })}>{isBill ? (l.r.cust || "-") + (l.r.serial ? "" : " (purana baqi)") : l.r.detail}{l.r.fix || null}</td>
                    <td style={Object.assign({}, num, { color: "#1E7A3C", fontWeight: 700 })}>{rbMoney(l.r.a)}</td>
                    <td style={num}>{rbMoney(l.run)}</td>
                  </tr>
                );
              })}
              <tr>
                <td colSpan={3} style={Object.assign({}, totC, { textAlign: "right" })}>Kul aaya ({inLines.length})</td>
                <td style={Object.assign({}, totC, { color: "#1E7A3C" })}>{rbMoney(inRun)}</td>
                <td style={totC}></td>
              </tr>
            </tbody>
          </table>

          <div style={{ fontSize: 14, fontWeight: 700, color: "#B0262B", margin: "12px 0 4px" }}>Gaya (kharch)</div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>
              <th style={head}>Date</th>
              <th style={head}>Tafseel</th>
              <th style={Object.assign({}, head, { color: "#B0262B" })}>Gaya</th>
              <th style={head}>Kul</th>
            </tr></thead>
            <tbody>
              {outLines.length === 0 ? <tr><td colSpan={4} style={Object.assign({}, cell, { textAlign: "center", color: "#888" })}>Koi kharch nahi</td></tr> : outLines.map(function (l, i) {
                return (
                  <tr key={i}>
                    <td style={cell}>{rbDate(l.r.date)}</td>
                    <td style={Object.assign({}, cell, { whiteSpace: "normal", wordBreak: "break-word" })}>{l.r.detail}{l.r.fix || null}</td>
                    <td style={Object.assign({}, num, { color: "#B0262B", fontWeight: 700 })}>{rbMoney(l.r.b)}</td>
                    <td style={num}>{rbMoney(l.run)}</td>
                  </tr>
                );
              })}
              <tr>
                <td colSpan={2} style={Object.assign({}, totC, { textAlign: "right" })}>Kul gaya ({outLines.length})</td>
                <td style={Object.assign({}, totC, { color: "#B0262B" })}>{rbMoney(outRun)}</td>
                <td style={totC}></td>
              </tr>
            </tbody>
          </table>

          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 12 }}>
            <tbody>
              <tr><td style={sumL}>Pichla baqi (Opening)</td><td style={Object.assign({}, sumR, { color: rbSignClr(calc.opening) })}>{sgn(calc.opening)}</td></tr>
              <tr><td style={sumL}>Aaya (kul) <span style={{ fontWeight: 400, color: "#555" }}>- is mein wasooli {rbMoney(wasooli)}</span></td><td style={Object.assign({}, sumR, { color: "#1E7A3C" })}>{rbMoney(inRun)}</td></tr>
              <tr><td style={sumL}>Gaya (kharch)</td><td style={Object.assign({}, sumR, { color: "#B0262B" })}>{rbMoney(outRun)}</td></tr>
              <tr><td style={Object.assign({}, sumL, { fontSize: 13, background: "#F6F1E1" })}>Baqi paas mein (Closing)</td><td style={Object.assign({}, sumR, { fontSize: 13, background: "#F6F1E1", color: rbSignClr(closing) })}>{sgn(closing)}</td></tr>
            </tbody>
          </table>
          <div style={{ fontSize: 10, color: "#555", marginTop: 6 }}>Pichla baqi + Aaya - Gaya = Baqi paas mein. Ye Day Book ke Closing Balance jaisa hi hai.</div>
        </div>
      </div>
    </div>
  );
}
function RbLedgerTab(p) {
  var t = p.t;
  var a = React.useState(function () { return rbUiGet("ledgerSec", "customer") || "customer"; }), sec = a[0], setSec = a[1];
  var b = React.useState(""), q = b[0], setQ = b[1];
  var c = React.useState(null), openKey = c[0], setOpenKey = c[1];
  function pick(x) { setSec(x); setQ(""); setOpenKey(null); rbUiSet("ledgerSec", x); }
  var qk = q.trim().toLowerCase();
  var list = [];
  if (sec === "customer") list = rbAllCustomers(p.sales).map(function (c) { return { key: c.key, name: c.name, sub: (c.mobile ? c.mobile + " · " : "") + c.bills.length + " bill", bal: (c.dues || 0) - (c.advLeft || 0) }; });
  if (sec === "supplier") list = (p.suppliers || []).map(function (s) { var tt = p.supplierTotals(s.id); return { key: s.id, name: s.name, sub: s.mobile || "", bal: tt.dues }; });
  if (sec === "labour") list = (p.labourers || []).map(function (l) { var tt = p.labourTotals(l.id); return { key: l.id, name: l.name, sub: (tt.advBal ? "Advance baqi " + rbMoney(tt.advBal) : ""), bal: tt.dues }; });
  if (qk) list = list.filter(function (x) { return String(x.name).toLowerCase().indexOf(qk) >= 0 || String(x.sub).indexOf(q.trim()) >= 0; });
  list.sort(function (m, n) { return String(m.name).localeCompare(String(n.name)); });
  var cur = null; list.forEach(function (x) { if (x.key === openKey) cur = x; });
  var tabs = [["customer", "Customer"], ["supplier", "Supplier"], ["labour", "Labour"], ["people", "User/Admin"], ["bills", "Bill / Wasooli"], ["billwasooli", "Bill Ledger"], ["stock", "Stock"], ["income", "Income / Kharcha"], ["party", "Dusri factory"]];
  return (
    <div style={{ padding: "14px 14px 4px" }}>
      <div className="rb-display" style={{ fontSize: 22, fontWeight: 700, color: TC.amber, marginBottom: 10 }}>Ledger</div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
        {tabs.map(function (o) { var on = sec === o[0]; return <button key={o[0]} onClick={function () { pick(o[0]); }} style={{ flex: "1 1 30%", padding: "9px 6px", borderRadius: 8, border: "2px solid " + (on ? TC.amber : "#3A362C"), background: on ? TC.amber : "transparent", color: on ? TC.ink : "#A39C8A", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>{o[1]}</button>; })}
      </div>
      {sec === "income" ? <RbIncomeExpense t={t} all={p.personAll} /> : null}
      {sec === "bills" ? <RbBillWhoLedger sales={p.sales} /> : null}
      {sec === "billwasooli" ? <RbBillWasooliLedger t={t} sales={p.sales} all={p.personAll} /> : null}
      {sec === "party" ? <RbPartyModal t={t} parties={p.parties || []} partyLog={p.partyLog || []} variantsFor={p.variantsFor} remainingFor={p.remainingFor} onAddParty={p.onAddParty} onAddEntry={p.onAddPartyEntry} onClose={function () { pick("customer"); }} /> : null}
      {sec === "people" ? <RbPersonLedgerModal t={t} all={p.personAll} onClose={function () { pick("customer"); }} /> : null}
      {sec === "stock" ? (
        <div>
          {["garden", "slab"].map(function (cc) { return <RbLedgerButton key={cc} onClick={function () { setOpenKey("stock:" + cc); }} label={"Stock ka ledger - " + t(cc)} />; })}
          {openKey && openKey.indexOf("stock:") === 0 ? (function () { var cc = openKey.slice(6); return <RbStockLedger t={t} cat={cc} variants={rbBachaLast(cc, p.variantsFor(cc))} rowsFor={p.stockLedgerRows} onClose={function () { setOpenKey(null); }} />; })() : null}
        </div>
      ) : null}
      {(sec === "customer" || sec === "supplier" || sec === "labour") ? (
        <div>
          <input value={q} onChange={function (ev) { setQ(ev.target.value); }} placeholder="Naam / mobile se talash" style={Object.assign({}, rbInput(), { background: TC.appBg2, color: TC.cream, border: "1.5px solid #3A362C", marginBottom: 8 })} />
          <div style={{ fontSize: 11, color: "#A39C8A", marginBottom: 8 }}>Kul: {list.length} · naam par dabayein to poora ledger khulega</div>
          {list.length === 0 ? <div style={{ fontSize: 12, color: "#A39C8A", textAlign: "center", padding: "16px 0" }}>Koi nahi mila</div> : list.slice(0, 400).map(function (x) {
            return (
              <button key={x.key} onClick={function () { setOpenKey(x.key); }} style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "11px 12px", marginBottom: 7, borderRadius: 8, border: "none", background: TC.paper, cursor: "pointer", textAlign: "start" }}>
                <span style={{ minWidth: 0 }}><span style={{ display: "block", fontSize: 13.5, fontWeight: 700, color: TC.ink }}>{x.name}</span>{x.sub ? <span style={{ display: "block", fontSize: 10.5, color: TC.inkSoft }}>{x.sub}</span> : null}</span>
                <span className="rb-mono" style={{ fontSize: 12.5, fontWeight: 700, whiteSpace: "nowrap", color: x.bal > 0 ? TC.stamp : TC.success }}>Rs {(x.bal < 0 ? "-" : "") + rbMoney(Math.abs(x.bal || 0))}</span>
              </button>
            );
          })}
          {cur && sec === "customer" ? <RbCustomerLedger t={t} name={cur.name} onClose={function () { setOpenKey(null); }} /> : null}
          {cur && sec === "supplier" ? (function () { var sp = (p.suppliers || []).filter(function (s) { return s.id === cur.key; })[0]; return <RbLedgerModal t={t} title={sp.name} subtitle="Supplier" rows={rbSupplierLedgerRows(sp, p.supplierTotals(sp.id))} colA="Maal liya" colB="Payment di" balLabel="Baqi" onClose={function () { setOpenKey(null); }} note="Baqi = hum ne supplier ko dena hai. Minus (-) = hum ne zyada diya hua hai." />; })() : null}
          {cur && sec === "labour" ? (function () { var lb = (p.labourers || []).filter(function (l) { return l.id === cur.key; })[0]; return <RbLabourDayLedger t={t} lb={lb} tot={p.labourTotals(lb.id)} onClose={function () { setOpenKey(null); }} />; })() : null}
        </div>
      ) : null}
    </div>
  );
}
