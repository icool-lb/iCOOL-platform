/* iCOOL Service Pro — spare parts: part types per device, model lookup (exploded views / manuals), technician photos.
   Loaded after svc.js; uses window.SVC (KB + helpers) and window.ICOOL (rpc, admin). */
(function () {
"use strict";
const I = () => window.ICOOL, S = () => window.SVC;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const normA = (s) => String(s || "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[\s\-_./()·,،]/g, "");
const DEVS = { fridge: "برادات", washer: "غسالات", ac: "مكيفات" };
const GROUPS = {
  fridge: { cycle: "دارة التبريد", start: "الإقلاع والحماية", control: "التحكم والحساسات", defrost: "الديفروست", air: "الهواء والمراوح", cabinet: "الجسم والباب" },
  washer: { water: "الماء والتصريف", heat: "التسخين", drive: "الحركة والموتور", drum: "الطبلة والتعليق", safety: "الأمان", control: "التحكم" },
  ac: { outdoor: "الوحدة الخارجية", fan: "المراوح", control: "البوردات والحساسات", indoor: "الوحدة الداخلية" },
};

/* ---------------- line illustrations (original drawings, one per part type) ---------------- */
const W = (inner) => `<svg viewBox="0 0 120 80" class="pa" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
const BODY = 'fill="var(--sunk)"', HOT = 'fill="var(--orange-soft)" stroke="var(--orange)"', BLU = 'fill="var(--blue-soft)" stroke="var(--blue)"';
const ART = {
  compressor: W(`<path d="M34 22c0-8 52-8 52 0v36c0 8-52 8-52 0z" ${BODY}/><path d="M34 22c0 8 52 8 52 0"/><path d="M30 64h60M38 64l-4 8M82 64l4 8"/><path d="M52 14v-6h-8M68 14v-6h8" stroke="var(--blue)"/><rect x="50" y="36" width="20" height="12" rx="3" ${HOT}/><circle cx="55" cy="42" r="1.6" fill="currentColor"/><circle cx="60" cy="42" r="1.6" fill="currentColor"/><circle cx="65" cy="42" r="1.6" fill="currentColor"/>`),
  relay: W(`<rect x="36" y="18" width="48" height="44" rx="8" ${BODY}/><rect x="48" y="30" width="24" height="20" rx="3" ${HOT}/><path d="M44 62v8M60 62v8M76 62v8"/><path d="M44 24h6M70 24h6" stroke="var(--blue)"/>`),
  klixon: W(`<circle cx="60" cy="40" r="22" ${BODY}/><circle cx="60" cy="40" r="11" ${HOT}/><path d="M38 40H24M82 40h14"/><path d="M24 34v12M96 34v12" stroke="var(--blue)"/>`),
  pcb: W(`<rect x="16" y="14" width="88" height="52" rx="4" fill="var(--ok-soft)" stroke="var(--ok)"/><rect x="26" y="24" width="18" height="14" rx="2" ${BODY}/><rect x="52" y="24" width="10" height="10" ${BODY}/><circle cx="80" cy="30" r="6" ${BLU}/><circle cx="92" cy="30" r="4" ${BLU}/><rect x="26" y="46" width="30" height="10" rx="2" ${HOT}/><path d="M64 52h30M64 46h20M44 31h8"/>`),
  thermostat: W(`<rect x="28" y="20" width="36" height="34" rx="6" ${BODY}/><circle cx="46" cy="37" r="9" ${HOT}/><path d="M46 37l5-5"/><path d="M64 46c14 0 14 18 28 18 6 0 8-4 6-8" stroke="var(--blue)"/><path d="M34 54v10M44 54v10M54 54v10"/>`),
  heater: W(`<path d="M18 30h70c8 0 8 20 0 20H32c-8 0-8-20 0-20" ${HOT}/><path d="M18 26v8M18 46v8" /><path d="M14 30h4M14 50h4"/><path d="M40 40h40" stroke="var(--orange)" stroke-dasharray="4 4"/>`),
  ntc: W(`<path d="M14 40h50" stroke="var(--blue)"/><path d="M14 46h50" stroke="var(--blue)"/><rect x="64" y="32" width="30" height="22" rx="10" ${BODY}/><circle cx="82" cy="43" r="5" ${HOT}/><rect x="6" y="36" width="10" height="14" rx="2" ${BODY}/>`),
  timer: W(`<rect x="30" y="16" width="60" height="46" rx="6" ${BODY}/><circle cx="60" cy="39" r="14" ${BLU}/><path d="M60 39v-9M60 39l6 4"/><path d="M38 62v8M52 62v8M68 62v8M82 62v8"/>`),
  fan: W(`<circle cx="60" cy="40" r="28" ${BODY}/><circle cx="60" cy="40" r="5" fill="currentColor"/><path d="M60 35c-2-12 8-18 14-14-2 8-8 12-14 14zM64 43c12 2 14 13 8 17-6-4-8-11-8-17zM55 42c-10 6-20 0-18-6 8-2 14 1 18 6z" ${BLU}/>`),
  damper: W(`<rect x="22" y="18" width="76" height="44" rx="6" ${BODY}/><path d="M34 52l20-24M50 52l20-24M66 52l20-24" stroke="var(--blue)"/><rect x="86" y="10" width="16" height="16" rx="3" ${HOT}/>`),
  gasket: W(`<rect x="20" y="10" width="80" height="60" rx="10" fill="none"/><rect x="28" y="18" width="64" height="44" rx="6" ${BODY}/><rect x="20" y="10" width="80" height="60" rx="10" fill="none" stroke="var(--blue)" stroke-width="5" opacity=".55"/>`),
  drier: W(`<path d="M8 40h22"/><path d="M90 40h22"/><path d="M30 32h60v16H30z" ${BODY}/><path d="M30 32c-6 0-6 16 0 16M90 32c6 0 6 16 0 16"/><path d="M44 36v8M54 36v8M64 36v8M74 36v8" stroke="var(--orange)"/>`),
  capillary: W(`<path d="M14 64c20 0 20-48 40-48s20 48 40 48 10-40 14-40" stroke="var(--blue)"/><circle cx="14" cy="64" r="3" fill="currentColor"/>`),
  switch: W(`<rect x="38" y="20" width="44" height="34" rx="6" ${BODY}/><rect x="52" y="8" width="16" height="14" rx="3" ${HOT}/><path d="M46 54v14M60 54v14M74 54v14"/>`),
  pump: W(`<circle cx="50" cy="44" r="20" ${BODY}/><rect x="64" y="34" width="34" height="22" rx="5" ${BLU}/><path d="M50 24V10h10M30 44H14"/><circle cx="50" cy="44" r="7" ${HOT}/>`),
  valve: W(`<rect x="24" y="30" width="40" height="22" rx="4" ${BODY}/><rect x="30" y="12" width="28" height="18" rx="4" ${HOT}/><path d="M64 36h30M64 46h30M24 41H8"/><path d="M94 36l6-4M94 46l6 4" stroke="var(--blue)"/>`),
  lock: W(`<rect x="34" y="18" width="52" height="44" rx="6" ${BODY}/><rect x="48" y="6" width="16" height="18" rx="3" ${BLU}/><circle cx="70" cy="40" r="6" ${HOT}/><path d="M44 62v10M58 62v10M72 62v10"/>`),
  pressure: W(`<circle cx="56" cy="40" r="22" ${BODY}/><circle cx="56" cy="40" r="10" ${BLU}/><path d="M78 40h20v-20" stroke="var(--blue)"/><path d="M42 62v8M56 62v8M70 62v8"/>`),
  motor: W(`<rect x="24" y="20" width="58" height="40" rx="10" ${BODY}/><path d="M82 34h20v12H82"/><circle cx="102" cy="40" r="4" ${HOT}/><path d="M34 26v28M46 26v28M58 26v28M70 26v28" stroke="var(--blue)"/><rect x="14" y="30" width="10" height="20" rx="2" ${HOT}/>`),
  stator: W(`<circle cx="60" cy="40" r="30" ${BODY}/><circle cx="60" cy="40" r="12" fill="var(--surface)"/>${Array.from({ length: 12 }, (_, k) => { const a = k * Math.PI / 6, x = 60 + Math.cos(a) * 21, y = 40 + Math.sin(a) * 21; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="var(--orange-soft)" stroke="var(--orange)"/>`; }).join("")}`),
  belt: W(`<circle cx="30" cy="40" r="10" ${BODY}/><circle cx="86" cy="40" r="24" ${BODY}/><path d="M30 30L86 16M30 50l56 14" stroke="var(--orange)" stroke-width="4"/>`),
  bearing: W(`<circle cx="60" cy="40" r="28" ${BODY}/><circle cx="60" cy="40" r="12" fill="var(--surface)"/>${Array.from({ length: 10 }, (_, k) => { const a = k * Math.PI / 5, x = 60 + Math.cos(a) * 20, y = 40 + Math.sin(a) * 20; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" ${BLU}/>`; }).join("")}`),
  spider: W(`<circle cx="60" cy="40" r="9" ${HOT}/><path d="M60 31V8M68 44l20 14M52 44L32 58" stroke-width="7" stroke="var(--muted)"/><circle cx="60" cy="8" r="4" ${BODY}/><circle cx="88" cy="58" r="4" ${BODY}/><circle cx="32" cy="58" r="4" ${BODY}/>`),
  gearbox: W(`<rect x="28" y="24" width="64" height="40" rx="8" ${BODY}/><circle cx="48" cy="44" r="10" ${BLU}/><circle cx="72" cy="44" r="7" ${HOT}/><path d="M60 24V8"/>`),
  capacitor: W(`<rect x="38" y="14" width="44" height="54" rx="10" ${BLU}/><path d="M38 24h44"/><path d="M52 14V6M68 14V6"/><text x="60" y="50" text-anchor="middle" font-size="12" fill="currentColor" stroke="none" font-family="monospace">µF</text>`),
  ipm: W(`<rect x="16" y="20" width="88" height="40" rx="4" fill="var(--ok-soft)" stroke="var(--ok)"/><rect x="34" y="28" width="52" height="16" rx="2" ${BODY}/><path d="M38 44v10M46 44v10M54 44v10M62 44v10M70 44v10M78 44v10"/><path d="M24 26h4" stroke="var(--orange)"/>`),
  fourway: W(`<rect x="20" y="30" width="62" height="20" rx="10" ${BODY}/><path d="M51 30V12M36 50v18M51 50v18M66 50v18" stroke="var(--blue)"/><rect x="82" y="28" width="22" height="24" rx="4" ${HOT}/>`),
  eev: W(`<rect x="44" y="10" width="32" height="30" rx="6" ${HOT}/><rect x="50" y="40" width="20" height="16" ${BODY}/><path d="M60 56v16M70 50h30M50 50H20" stroke="var(--blue)"/>`),
  stepper: W(`<circle cx="56" cy="40" r="22" ${BODY}/><circle cx="56" cy="40" r="5" ${HOT}/><path d="M78 30h6v20h-6"/><path d="M84 36h14M84 44h14" stroke="var(--blue)"/>`),
  contactor: W(`<rect x="32" y="12" width="56" height="58" rx="6" ${BODY}/><rect x="44" y="30" width="32" height="20" rx="3" ${HOT}/><circle cx="44" cy="20" r="3" fill="currentColor"/><circle cx="76" cy="20" r="3" fill="currentColor"/><circle cx="44" cy="62" r="3" fill="currentColor"/><circle cx="76" cy="62" r="3" fill="currentColor"/>`),
  reactor: W(`<rect x="30" y="16" width="60" height="48" rx="4" ${BODY}/><path d="M40 28c6 0 6 8 0 8s-6 8 0 8 6 8 0 8M80 28c-6 0-6 8 0 8s6 8 0 8-6 8 0 8" stroke="var(--orange)"/><path d="M50 64v8M70 64v8"/>`),
  svalve: W(`<rect x="40" y="22" width="34" height="30" rx="4" ${BODY}/><path d="M74 37h34M6 37h34" stroke="var(--blue)"/><rect x="50" y="8" width="14" height="14" rx="2" ${HOT}/><path d="M57 52v18"/>`),
};
ART.shock = W(`<path d="M60 6v12"/><rect x="50" y="18" width="20" height="26" rx="4" ${BLU}/><rect x="54" y="44" width="12" height="22" rx="3" ${BODY}/><path d="M60 66v8"/><circle cx="60" cy="6" r="3" ${HOT}/><circle cx="60" cy="74" r="3" ${HOT}/><path d="M84 10c-8 4 8 8 0 12s8 8 0 12 8 8 0 12 8 8 0 12" stroke="var(--orange)"/>`);
const art = (k) => ART[k] || ART.pcb;
const nm = (p) => String(p.ar || "").replace(/\s*\([^)]*\)\s*/g, " ").trim();

/* ---------------- helpers over KB ---------------- */
const KB = () => (S() && S().KB) || {};
const parts = (d) => (KB().parts || []).filter((p) => !d || p.d === d);
const partById = (id) => (KB().parts || []).find((p) => p.id === id);
const lc = (s) => String(s || "").toLowerCase();
function partMatches(p, names) { // names: list of English/Arabic part names from codes/field cases
  const al = (p.aliases || []).map(lc);
  return (names || []).some((n) => { const t = lc(n); return al.some((a) => a.length >= 3 && (t === a || t.includes(a) || (a.includes(t) && t.length >= 4))); });
}
function partsForNames(d, names, n = 6) { return parts(d).filter((p) => partMatches(p, names)).slice(0, n); }
function famTags(f) {
  const t = new Set(["all"]); if (!f) return t;
  const ty = lc(f.type), mo = lc(f.motor), com = lc(f.compressor);
  if (f.inverter === true) t.add("inverter"); if (f.inverter === false) t.add("noninverter"); if (f.inverter == null) { t.add("inverter"); t.add("noninverter"); }
  if (f.d === "fridge") { if (/no frost|side by side|french/.test(ty)) { t.add("nofrost"); t.add("nofrost_old"); } else if (/static|direct|chest|mini/.test(ty)) t.add("static"); else { t.add("nofrost"); t.add("static"); } if (/inverter|linear|digital/.test(com)) t.add("inverter"); }
  if (f.d === "washer") { if (/top/.test(ty) || /twin/.test(ty)) t.add("topload"); else t.add("frontload"); if (/direct/.test(mo)) t.add("dd"); else if (/bldc|inverter/.test(mo)) t.add("belt_bldc"); else if (/universal|brush/.test(mo)) t.add("belt_brush"); else { t.add("dd"); t.add("belt_bldc"); t.add("belt_brush"); } }
  if (f.d === "ac") { t.add("heatpump"); if (/cassette|duct/.test(ty)) t.add("cassette"); }
  return t;
}
const fits = (p, tags) => (p.tags || ["all"]).some((x) => tags.has(x));
function brandGuide(b, d) {
  const B = lc(b); return (KB().pbrands || []).find((g) => (g.b || []).some((x) => lc(x) === B || B.includes(lc(x)) || lc(x).includes(B)) && (!g.devices || g.devices.includes(d)));
}
function codesForPart(p, brand) {
  return (KB().codes || []).filter((c) => c.d === p.d && (!brand || lc(c.b) === lc(brand)) && partMatches(p, c.parts || [])).slice(0, 6);
}
function fieldForPart(p, brand) {
  return (KB().field || []).filter((x) => x.d === p.d && (!brand || lc(x.b).includes(lc(brand))) && partMatches(p, x.parts || [])).slice(0, 4);
}

/* ---------------- state ---------------- */
const PF = { mode: "browse", dev: "fridge", q: "", brand: "", model: "", counts: null };
async function loadCounts() {
  if (PF.counts) return PF.counts;
  try { const j = await I().rpc("svc_part_photos", { p_code: I().CODE, p_device: I().DEV, p_dev: "", p_brand: "", p_part: "__none__" }); PF.counts = (j && j.ok && j.counts) || {}; PF.pending = j && j.mine_pending; } catch (e) { PF.counts = {}; }
  return PF.counts;
}

/* ---------------- library section ---------------- */
function lib(body) {
  if (!body) return;
  body.innerHTML = `<div class="seg" style="margin-bottom:10px"><button type="button" class="seg-b" data-pmode="model" aria-pressed="${PF.mode === "model"}">🔎 قطع موديل معيّن</button><button type="button" class="seg-b" data-pmode="browse" aria-pressed="${PF.mode === "browse"}">🔩 تصفّح القطع</button></div><div id="parts-body"></div>`;
  $$("[data-pmode]", body).forEach((b) => b.addEventListener("click", () => { PF.mode = b.dataset.pmode; lib(body); }));
  (PF.mode === "model" ? modelView : browse)($("#parts-body", body));
}
function devChips() { return `<div class="chips" style="margin-bottom:10px">${Object.entries(DEVS).map(([k, v]) => `<button type="button" class="chip" data-pdev="${k}" aria-pressed="${PF.dev === k}">${v}</button>`).join("")}</div>`; }
async function browse(el) {
  const q = normA(PF.q), d = PF.dev;
  const list = parts(d).filter((p) => !q || normA([p.ar, p.en, (p.aliases || []).join(" "), p.fn_ar].join(" ")).includes(q));
  const counts = PF.counts || {};
  const groups = GROUPS[d] || {};
  const card = (p) => `<button type="button" class="pcard" data-part="${esc(p.id)}"><span class="pc-art">${art(p.icon)}</span><b>${esc(nm(p))}</b><small dir="ltr">${esc(p.en)}</small>${counts[`${p.d}|${p.id}`] ? `<span class="pc-ph">📷 ${counts[`${p.d}|${p.id}`]}</span>` : ""}</button>`;
  el.innerHTML = `${devChips()}<div class="msg info" style="margin-bottom:10px">كل قطعة: شكلها، شو بتعمل، علامات خرابها، كيف تفحصها بالقيم، وصور حقيقية من المعلمين. لصور ومخطط قطع موديل محدد استعمل «قطع موديل معيّن».</div>
   <input id="parts-q" class="lib-q" type="search" placeholder="ابحث عن قطعة… مثال: مضخة، PTC، حساس، IPM" value="${esc(PF.q)}">
   ${Object.entries(groups).map(([g, t]) => { const xs = list.filter((p) => p.group === g); return xs.length ? `<h3 class="sec">${t}</h3><div class="pgrid">${xs.map(card).join("")}</div>` : ""; }).join("") || '<div class="stat">لا توجد نتائج.</div>'}`;
  bindCommon(el, () => browse(el));
  const qi = $("#parts-q", el); qi.addEventListener("input", () => { PF.q = qi.value; const pos = qi.selectionStart; browse(el); const n = $("#parts-q", el); n.focus(); n.setSelectionRange(pos, pos); });
  if (!PF.counts) loadCounts().then(() => { if (document.body.contains(el) && PF.mode === "browse") browse(el); });
}
function bindCommon(el, re) {
  $$("[data-pdev]", el).forEach((b) => b.addEventListener("click", () => { PF.dev = b.dataset.pdev; PF.brand = ""; re(); }));
  $$("[data-part]", el).forEach((b) => b.addEventListener("click", () => openPart(b.dataset.part, { brand: PF.brand, model: PF.model, family: PF.fam })));
}

/* model lookup: brand + model → family, parts list for that build, exploded-view & manual links, photos */
function modelView(el) {
  const d = PF.dev, K = KB();
  const brands = [...new Set((K.families || []).filter((f) => f.d === d).map((f) => f.b))].sort();
  const f = PF.model && window.SVC.famMatch ? window.SVC.famMatch(d, PF.brand, PF.model) : null;
  PF.fam = f ? `${f.b} · ${f.series}` : "";
  const tags = famTags(f || (PF.brand ? null : null));
  const g = PF.brand ? brandGuide(PF.brand, d) : null;
  const model = PF.model.trim();
  const qm = encodeURIComponent(`${PF.brand} ${model}`.trim());
  const links = [];
  if (g) (g.links || []).forEach((l) => links.push(l));
  if (f && f.manual_url) links.push({ t: `📘 ${f.manual_title || "Manual"} — ${f.series}`, u: f.manual_url, official: true });
  if (model) {
    links.push({ t: "مخطط القطع (Exploded view) بالبحث", u: `https://www.google.com/search?q=${qm}+exploded+view+parts+diagram`, official: false });
    links.push({ t: "Service manual للموديل بالبحث", u: `https://www.google.com/search?q=${qm}+service+manual+pdf`, official: false });
    if (d !== "ac") links.push({ t: "AppliancePartsPros: قطع الموديل", u: `https://www.appliancepartspros.com/search.aspx?q=${encodeURIComponent(model)}`, official: false });
  }
  const list = parts(d).filter((p) => fits(p, f ? tags : new Set(["all", "inverter", "noninverter", "nofrost", "nofrost_old", "static", "frontload", "topload", "dd", "belt_bldc", "belt_brush", "heatpump", "cassette"])));
  el.innerHTML = `${devChips()}
   <div class="mgrid"><div class="field"><label for="pm-b">الشركة</label><select id="pm-b"><option value="">— اختر —</option>${brands.map((b) => `<option ${b === PF.brand ? "selected" : ""}>${esc(b)}</option>`).join("")}</select></div>
   <div class="field"><label for="pm-m">رقم الموديل كاملاً (من اللوحة)</label><input id="pm-m" dir="ltr" autocapitalize="characters" placeholder="${d === "washer" ? "F4V5VYP0W" : d === "ac" ? "GWH12QC-K6DNA1F" : "GN-B422SQCL"}" value="${esc(PF.model)}"></div></div>
   ${f ? `<div style="margin-top:8px">${window.SVC.familyCard ? window.SVC.familyCard(f) : ""}</div>` : model.length >= 3 ? `<div class="stat" style="margin:6px 0">ما تعرّفنا على عائلة الموديل في الكتالوج؛ القطع أدناه عامة لهذا الجهاز.</div>` : ""}
   ${g ? `<div class="pguide"><b>🧾 كيف تطلب قطع ${esc(PF.brand)} الصحيحة</b><p>${esc(g.id_ar)}</p></div>` : ""}
   ${links.length ? `<h3 class="sec">مخطط القطع وصورها لهذا الموديل</h3><div class="plinks">${links.map((l) => `<a class="btn ${l.official ? "" : "ghost"} sm" href="${esc(l.u)}" target="_blank" rel="noopener noreferrer">${l.official ? "✓ " : ""}${esc(l.t)} ↗</a>`).join("")}</div><div class="stat">✓ = موقع الشركة أو الـ manual الرسمي. افتح المخطط، اختر القسم، وطابق رقم القطعة قبل الشراء.</div>` : `<div class="msg info">اختر الشركة واكتب رقم الموديل لتظهر روابط مخطط القطع والـ manual.</div>`}
   <h3 class="sec">القطع التي تخرب في هذا النوع${f ? ` (${esc(f.type || "")}${f.inverter ? " · Inverter" : ""})` : ""}</h3>
   <div class="pgrid">${list.map((p) => `<button type="button" class="pcard" data-part="${esc(p.id)}"><span class="pc-art">${art(p.icon)}</span><b>${esc(nm(p))}</b><small dir="ltr">${esc(p.en)}</small></button>`).join("")}</div>
   ${PF.brand ? `<h3 class="sec">📷 صور قطع ${esc(PF.brand)} من المعلمين</h3><div id="pm-photos" class="busy">جارِ التحميل…</div>` : ""}`;
  bindCommon(el, () => modelView(el));
  $("#pm-b", el).addEventListener("change", (e) => { PF.brand = e.target.value; modelView(el); });
  const mi = $("#pm-m", el); let t; mi.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { PF.model = mi.value.toUpperCase(); const pos = mi.selectionStart; modelView(el); const n = $("#pm-m", el); n.focus(); n.setSelectionRange(pos, pos); }, 450); });
  if (PF.brand) photosInto($("#pm-photos", el), { dev: d, brand: PF.brand, part: "" });
}

/* ---------------- part sheet ---------------- */
async function openPart(id, ctx = {}) {
  const p = partById(id); if (!p) return;
  const cds = codesForPart(p, ctx.brand), fcs = fieldForPart(p, ctx.brand);
  const guides = (p.guide_refs || []).map((g) => (KB().guides || []).find((x) => x.id === g)).filter(Boolean);
  I().setSheet(`<div class="sheet-head"><div><div class="stat">${esc(DEVS[p.d] || "")} · ${esc((GROUPS[p.d] || {})[p.group] || "")}${ctx.brand ? ` · ${esc(ctx.brand)} ${esc(ctx.model || "")}` : ""}</div><h2 class="t">${esc(nm(p))}</h2><div class="stat" dir="ltr" style="text-align:right">${esc(p.en)}</div></div><button class="x" type="button" data-close aria-label="إغلاق">×</button></div>
    <div class="part-hero">${art(p.icon)}</div>
    <p>${esc(p.fn_ar)}</p>
    ${p.safety_ar ? `<div class="safety"><b>⚠️ السلامة</b><p style="margin:4px 0 0">${esc(p.safety_ar)}</p></div>` : ""}
    <h3 class="sec">علامات الخراب</h3><ul class="ev">${(p.fail_ar || []).map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
    <h3 class="sec">كيف تفحصها</h3><ol class="ev">${(p.test_ar || []).map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
    ${(p.values || []).length ? `<h3 class="sec">قيم مرجعية</h3><div style="overflow-x:auto"><table class="caps-t"><tbody>${p.values.map((v) => `<tr><td>${esc(v.label_ar)}</td><td dir="ltr" style="text-align:left;font-weight:600">${esc(v.value)}</td><td class="stat">${esc(v.note_ar || "")}</td></tr>`).join("")}</tbody></table></div>` : ""}
    ${p.fit_ar ? `<h3 class="sec">التبديل والبديل</h3><p>${esc(p.fit_ar)}</p>` : ""}
    ${p.pn_ar ? `<div class="pguide"><b>🔢 رقم القطعة</b><p>${esc(p.pn_ar)}</p></div>` : ""}
    <h3 class="sec">📷 صور حقيقية من المعلمين</h3><div id="pp-photos" class="busy">جارِ التحميل…</div>
    <button class="btn sm" type="button" id="pp-add" style="margin-top:8px">📸 أضف صورة لهذه القطعة</button>
    ${cds.length ? `<h3 class="sec">أكواد أعطال مرتبطة</h3><div class="bar">${cds.map((c) => `<span class="pill"><b class="mono">${esc(c.c)}</b> ${esc(c.b)} — ${esc(String(c.t || "").slice(0, 40))}</span>`).join("")}</div>` : ""}
    ${fcs.length ? `<h3 class="sec">حالات ميدانية لهذه القطعة</h3><ul class="ev">${fcs.map((x) => `<li><b>${esc(x.b)}</b>${x.code ? ` <span class="mono">${esc(x.code)}</span>` : ""}: ${esc(String(x.root_cause_ar || "").slice(0, 140))}…</li>`).join("")}</ul>` : ""}
    ${guides.length ? `<h3 class="sec">الإجراءات</h3><div class="bar">${guides.map((g) => `<button class="btn ghost sm" type="button" data-pguide="${esc(g.id)}">${esc(g.title_ar)}</button>`).join("")}</div>` : ""}`);
  $$("[data-pguide]").forEach((b) => b.addEventListener("click", () => S().openGuide(b.dataset.pguide)));
  $("#pp-add").addEventListener("click", () => uploadSheet(p, ctx));
  photosInto($("#pp-photos"), { dev: p.d, brand: ctx.brand || "", part: p.id }, true);
}

async function photosInto(box, q, partSheet) {
  if (!box) return;
  let j; try { j = await I().rpc("svc_part_photos", { p_code: I().CODE, p_device: I().DEV, p_dev: q.dev, p_brand: q.brand || "", p_part: q.part || "" }); } catch (e) { j = null; }
  box.classList.remove("busy");
  if (!j || !j.ok) { box.innerHTML = '<div class="stat">تعذّر تحميل الصور.</div>'; return; }
  if (!j.photos.length) { box.innerHTML = `<div class="stat">${partSheet ? "لا توجد صور معتمدة بعد. صوّر القطعة الخربانة وقت التصليح وأضفها — الإدارة تراجعها ثم تظهر لكل المعلمين." : "لا توجد صور معتمدة بعد لهذه الشركة."}${j.mine_pending ? ` لديك ${j.mine_pending} صورة بانتظار المراجعة.` : ""}</div>`; return; }
  box.innerHTML = `<div class="pphotos">${j.photos.map((x, k) => `<figure class="pph" data-ph="${k}"><img src="${esc(x.img)}" alt="${esc(nm(partById(x.part) || { ar: x.part }))}" loading="lazy"><figcaption><b>${esc(nm(partById(x.part) || { ar: x.part }))}</b><span dir="ltr">${esc([x.brand, x.model].filter(Boolean).join(" "))}</span>${x.pn ? `<span class="mono" dir="ltr">P/N ${esc(x.pn)}</span>` : ""}</figcaption></figure>`).join("")}</div>`;
  $$("[data-ph]", box).forEach((f) => f.addEventListener("click", () => { const x = j.photos[+f.dataset.ph]; viewPhoto(x); }));
}
function viewPhoto(x) {
  const p = partById(x.part) || {};
  I().setSheet(`<div class="sheet-head"><div><div class="stat">${esc(x.brand)} ${esc(x.model)}${x.family ? ` · ${esc(x.family)}` : ""}</div><h2 class="t">${esc(nm(p) || x.part)}</h2></div><button class="x" type="button" data-close aria-label="إغلاق">×</button></div>
   <img src="${esc(x.img)}" alt="" style="width:100%;border-radius:12px">
   ${x.pn ? `<div class="pguide"><b>رقم القطعة</b> <span class="mono" dir="ltr">${esc(x.pn)}</span></div>` : ""}${x.note ? `<p>${esc(x.note)}</p>` : ""}
   <div class="stat">صورة من ${esc(x.tech || "معلم")} · ${new Date(x.at).toLocaleDateString("en-GB")}</div>
   ${p.id ? `<button class="btn ghost sm" type="button" id="vp-part">عن القطعة وطريقة فحصها</button>` : ""}`);
  const b = $("#vp-part"); if (b) b.addEventListener("click", () => openPart(p.id, { brand: x.brand, model: x.model }));
}

/* ---------------- technician upload ---------------- */
async function shrinkSmall(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const max = 1100, sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    let q = 0.82, out = c.toDataURL("image/jpeg", q);
    while (out.length > 450000 && q > 0.4) { q -= 0.12; out = c.toDataURL("image/jpeg", q); }
    return out;
  } finally { URL.revokeObjectURL(url); }
}
function uploadSheet(p, ctx) {
  const K = KB(); const brands = [...new Set((K.families || []).filter((f) => f.d === p.d).map((f) => f.b))].sort();
  let IMG = "";
  I().setSheet(`<div class="sheet-head"><div><div class="stat">إضافة صورة قطعة</div><h2 class="t">${esc(nm(p))}</h2></div><button class="x" type="button" data-close aria-label="إغلاق">×</button></div>
   <div class="msg info">صوّر القطعة الخربانة بوضوح (ومكان العطل فيها إن أمكن) وصوّر ملصق رقمها. تظهر الصورة لكل المعلمين بعد موافقة الإدارة. لا تصوّر وجوه الزبائن أو أغراضهم.</div>
   <div class="svc-sec" style="margin-top:10px">
    <label class="btn" style="justify-content:center">📷 التقط أو اختر صورة<input type="file" accept="image/*" capture="environment" id="up-file" hidden></label>
    <img id="up-prev" alt="" style="display:none;width:100%;border-radius:12px">
    <div class="mgrid"><div class="field"><label for="up-b">الشركة</label><select id="up-b"><option value="">—</option>${brands.map((b) => `<option ${b === ctx.brand ? "selected" : ""}>${esc(b)}</option>`).join("")}</select></div>
    <div class="field"><label for="up-m">الموديل (من اللوحة)</label><input id="up-m" dir="ltr" autocapitalize="characters" value="${esc(ctx.model || "")}"></div></div>
    <div class="field"><label for="up-pn">رقم القطعة المطبوع عليها (اختياري)</label><input id="up-pn" dir="ltr" autocapitalize="characters" placeholder="مثل 4681EA2001T"></div>
    <div class="field"><label for="up-n">ملاحظة: شو كان العطل؟ (اختياري)</label><textarea id="up-n" rows="2" placeholder="مثلاً: ملف المضخة مقطوع، المروحة الداخلية مكسورة"></textarea></div>
    <div id="up-msg"></div>
    <button class="btn" type="button" id="up-send" disabled>إرسال للمراجعة</button></div>`);
  $("#up-file").addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try { IMG = await shrinkSmall(f); const pv = $("#up-prev"); pv.src = IMG; pv.style.display = "block"; $("#up-send").disabled = false; } catch (err) { $("#up-msg").innerHTML = '<div class="msg bad">تعذّر فتح الصورة.</div>'; }
  });
  $("#up-send").addEventListener("click", async () => {
    const btn = $("#up-send"); btn.disabled = true; btn.textContent = "جارِ الإرسال…";
    const model = $("#up-m").value.trim().toUpperCase(), brand = $("#up-b").value;
    const f = model && window.SVC.famMatch ? window.SVC.famMatch(p.d, brand, model) : null;
    let j; try { j = await I().rpc("svc_part_photo_add", { p_code: I().CODE, p_device: I().DEV, p_row: { device: p.d, part: p.id, brand, model, family: f ? `${f.b} · ${f.series}` : "", pn: $("#up-pn").value.trim(), note: $("#up-n").value.trim(), img: IMG } }); } catch (e) { j = null; }
    const ERR = { limit: "وصلت لحد 30 صورة باليوم.", image: "الصورة كبيرة جداً، جرّب صورة أخرى.", denied: "انتهت الجلسة، ادخل من جديد.", input: "معلومات ناقصة." };
    if (j && j.ok) { $("#up-msg").innerHTML = '<div class="msg ok">✓ وصلت الصورة. ستظهر لكل المعلمين بعد موافقة الإدارة. شكراً!</div>'; btn.textContent = "تم"; PF.counts = null; }
    else { $("#up-msg").innerHTML = `<div class="msg bad">${ERR[j && j.err] || "تعذّر الإرسال. تأكد من الإنترنت."}</div>`; btn.disabled = false; btn.textContent = "إرسال للمراجعة"; }
  });
}

/* ---------------- admin review ---------------- */
async function adminPhotos(note) {
  const AP = I().AP;
  let j; try { j = await I().rpc("svc_admin_photos", { p_pass: AP, p_action: "list", p_args: {} }); } catch (e) { j = null; }
  const head = `<div class="sheet-head"><h2 class="t">صور القطع من المعلمين</h2><button class="x" type="button" data-back-adm aria-label="رجوع">→</button></div>`;
  if (!j || !j.ok) { I().setSheet(`${head}<div class="msg bad">تعذّر التحميل.</div>`); bindBack(); return; }
  const opts = (d, sel) => parts(d).map((p) => `<option value="${esc(p.id)}" ${p.id === sel ? "selected" : ""}>${esc(nm(p))}</option>`).join("");
  const ST = { pending: ["بانتظار المراجعة", "warn"], approved: ["معتمدة", "ok"], rejected: ["مرفوضة", "bad"] };
  I().setSheet(`<div class="adm">${head}${note ? `<div class="msg ${note.c}">${esc(note.t)}</div>` : ""}
   <div class="kpis"><div><b>${j.stats.pending}</b><span>بانتظار المراجعة</span></div><div><b>${j.stats.approved}</b><span>معتمدة</span></div></div>
   <div class="stat">صحّح نوع القطعة ورقمها إن لزم قبل الاعتماد. ارفض الصور غير الواضحة أو التي فيها أشخاص أو معلومات زبائن.</div>
   <div class="codes">${j.photos.map((x) => `<div class="xrow ph-row" data-pid="${x.id}"><img src="${esc(x.img)}" alt="" class="ph-thumb">
     <div style="flex:1;min-width:0;display:grid;gap:4px"><div><span class="spill ${(ST[x.status] || ST.pending)[1]}">${(ST[x.status] || ST.pending)[0]}</span> <span class="stat">${esc(DEVS[x.device] || x.device)} · ${esc(x.brand)} ${esc(x.model)} · ${esc(x.tech)} · ${new Date(x.at).toLocaleDateString("en-GB")}</span></div>
     <select data-f="part">${opts(x.device, x.part)}</select><input data-f="pn" dir="ltr" value="${esc(x.pn)}" placeholder="رقم القطعة"><input data-f="note" value="${esc(x.note)}" placeholder="ملاحظة">
     <div class="bar">${x.status !== "approved" ? `<button class="btn sm" type="button" data-pa="approve">اعتماد</button>` : `<button class="btn ghost sm" type="button" data-pa="approve">حفظ التعديل</button>`}${x.status !== "rejected" ? `<button class="btn ghost sm" type="button" data-pa="reject">رفض</button>` : ""}<button class="btn ghost sm" type="button" data-pa="delete">حذف</button></div></div></div>`).join("") || '<div class="stat">لا توجد صور بعد.</div>'}</div></div>`);
  bindBack();
  $$("[data-pa]").forEach((b) => b.addEventListener("click", async () => {
    const row = b.closest("[data-pid]"), id = +row.dataset.pid, a = b.dataset.pa;
    if (a === "delete" && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = "تأكيد الحذف"; return; }
    const args = { id }; if (a === "approve") { args.part = $("[data-f=part]", row).value; args.pn = $("[data-f=pn]", row).value.trim().toUpperCase(); args.note = $("[data-f=note]", row).value.trim(); }
    let r; try { r = await I().rpc("svc_admin_photos", { p_pass: AP, p_action: a, p_args: args }); } catch (e) { r = null; }
    PF.counts = null; adminPhotos(r && r.ok ? { t: "تم.", c: "ok" } : { t: "تعذّر التنفيذ.", c: "bad" });
  }));
}
function bindBack() { $$("[data-back-adm]").forEach((b) => b.addEventListener("click", () => I().adminPanel())); }

window.PARTS = { nm, lib, openPart, partsForNames, adminPhotos, art, open(dev, brand, model) { PF.mode = "model"; PF.dev = dev || PF.dev; PF.brand = brand || ""; PF.model = model || ""; } };
})();
