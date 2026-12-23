/* iCOOL Academy — "solar" group: PV / hybrid-inverter / LiFePO4 widgets.
   Widgets: pvsys, pvstring, battery, invpanel, ivcurve.  Hand-built inline SVG, no deps, no brand trade dress. */
(function () {
  if (!window.ACV) return;
  const ACV = window.ACV;
  const SV = ACV.svgEl;
  // isolate Latin runs that contain digits ("IEC 61643-31", "Voc 49.5 V") so they stay in one LTR piece in Arabic text
  const LAT = /(?:[A-Za-z][A-Za-z0-9 .\-\/·×=≥≤<>+~%°²]*\d|\d[\d.]*[A-Za-z])[A-Za-z0-9.\-\/%°²]*/g;
  const UNP = /\d[\d.,]*\s?(?:kWh|kW|Wh|W|V|Ah|A|Hz|%|°C)(?=[\u060C\u061B])/g; // "1.8 kW،" — core skips units before Arabic commas
  const iso = (t) => (/[\u0600-\u06FF]/.test(t) ? String(t).replace(LAT, (m) => "\u2066" + m + "\u2069").replace(UNP, (m) => "\u2066" + m + "\u2069") : t);
  const esc = (t) => ACV.esc(iso(t == null ? "" : String(t)));
  const bidi = ACV.bidi || ((s) => s);
  const PX = "acv-solar-";
  const uid = () => Math.random().toString(36).slice(2, 8);
  const num = (v, d) => { const n = parseFloat(v); return isFinite(n) ? n : d; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1);
  const f0 = (v) => String(Math.round(v));
  const fmtW = (w) => { const a = Math.abs(w); return a >= 1000 ? (a / 1000).toFixed(a >= 10000 ? 0 : 1) + " kW" : Math.round(a) + " W"; };

  /* ---------- tiny SVG kit ---------- */
  const c = (s) => (s ? s.split(" ").filter(Boolean).map((k) => PX + k).join(" ") : "");
  const G = (p, cls, at) => SV("g", Object.assign(cls ? { class: c(cls) } : {}, at || {}), p);
  const P = (p, d, cls, at) => SV("path", Object.assign({ d, class: c(cls) }, at || {}), p);
  const R = (p, x, y, w, h, rx, cls, at) => SV("rect", Object.assign({ x, y, width: w, height: h, rx: rx || 0, class: c(cls) }, at || {}), p);
  const C = (p, cx, cy, r, cls, at) => SV("circle", Object.assign({ cx, cy, r, class: c(cls) }, at || {}), p);
  const L = (p, x1, y1, x2, y2, cls, at) => SV("line", Object.assign({ x1, y1, x2, y2, class: c(cls) }, at || {}), p);
  // anchor in VISUAL terms: "l" text starts at x going right, "r" text ends at x, "m" centred
  function T(p, x, y, s, cls, anchor) {
    s = String(s);
    const ar = /[\u0600-\u06FF]/.test(s);
    const a = anchor || "m";
    const ta = a === "m" ? "middle" : ar ? (a === "l" ? "end" : "start") : (a === "l" ? "start" : "end");
    const t = SV("text", { x, y, class: c("tx " + (cls || "")), "text-anchor": ta, direction: ar ? "rtl" : "ltr" }, p);
    t.textContent = ar ? bidi(iso(s)) : s;
    return t;
  }
  const arrowHead = (p, x, y, ang, cls) => P(p, "M-5,-4.5 L4,0 L-5,4.5 Z", "ah " + (cls || ""), { transform: `translate(${x},${y}) rotate(${ang})` });
  const textW = (s, fs) => { let w = 0; for (const ch of String(s)) w += /[\u0600-\u06FF]/.test(ch) ? fs * 0.52 : /[A-Z0-9]/.test(ch) ? fs * 0.64 : fs * 0.55; return w; };
  function pill(p, x, y, s, cls, vbW) {
    const w = textW(s, 13) + 16, h = 20;
    const x0 = clamp(x - w / 2, 2, (vbW || 400) - w - 2);
    const g = G(p, "pill " + (cls || ""));
    R(g, x0, y - h / 2, w, h, 9.5, "pillbg");
    T(g, x0 + w / 2, y + 4.4, s, "pilltx");
    return g;
  }
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = c(cls); if (html != null) e.innerHTML = html; return e; };
  function btn(label, cls, aria) { const b = mk("button", "btn " + (cls || ""), label); b.type = "button"; if (aria) b.setAttribute("aria-label", aria); return b; }
  // slider row: label + live value + range input
  function slider(parent, o) {
    const id = PX + "s" + uid();
    const w = mk("div", "sl");
    w.innerHTML = `<div class="${PX}slh"><label for="${id}">${esc(o.label)}</label><output class="${PX}slv" for="${id}" dir="ltr"></output></div>`;
    const inp = document.createElement("input");
    Object.assign(inp, { type: "range", id, min: o.min, max: o.max, step: o.step || 1, value: o.value });
    inp.dir = "ltr";
    w.appendChild(inp); parent.appendChild(w);
    const out = w.querySelector("output");
    const upd = () => { out.textContent = o.fmt ? o.fmt(+inp.value) : inp.value; };
    inp.addEventListener("input", () => { upd(); o.on && o.on(+inp.value); });
    upd();
    return { el: w, inp, get: () => +inp.value, set(v) { inp.value = v; upd(); } };
  }
  function svgRoot(parent, w, h, label, y0) {
    return SV("svg", { viewBox: `0 ${y0 || 0} ${w} ${h}`, class: c("svg"), role: "img", "aria-label": label }, parent);
  }
  const offWatch = (host) => { // pause CSS animation when the widget is off-screen
    if (typeof IntersectionObserver !== "function") return;
    const io = new IntersectionObserver((es) => {
      if (!host.isConnected) { io.disconnect(); return; }
      es.forEach((e) => host.classList.toggle(PX + "off", !e.isIntersecting));
    }, { rootMargin: "80px" });
    io.observe(host);
  };

  /* =====================================================================
     1) pvsys — hybrid PV system one-line scene with animated power flow
     ===================================================================== */
  const PARTS = {
    pv: { ar: "ألواح PV", en: "PV modules", box: [10, 28, 156, 62], lp: [88, 14],
      what: "تحوّل ضوء الشمس إلى تيار DC. إنتاج اللوح ينخفض مع الحرارة ويرتفع جهده في البرد.",
      tip: "ألواح بشهادة IEC 61215 / IEC 61730، وإطاراتها والهيكل المعدني موصولة بالتأريض (bonding)." },
    string: { ar: "String سلسلة", en: "PV string", box: [10, 30, 156, 30], lp: [206, 46],
      what: "ألواح موصولة على التوالي: الجهد يُجمع والتيار يبقى تيار لوح واحد.",
      tip: "حسب IEC 62548: Voc في أبرد يوم يجب أن يبقى تحت أقصى جهد DC للانفرتر، و Vmp في الحر داخل نافذة الـ MPPT." },
    combiner: { ar: "علبة التجميع Combiner", en: "PV combiner box", box: [20, 104, 142, 70], lp: [72, 188],
      what: "تجمع الـ strings وفيها الفيوزات والـ SPD ووسيلة الفصل.",
      tip: "مكوّنات مصنّفة DC وبجهد ≥ Voc البارد، علبة مناسبة للخارج، تجميع حسب IEC 61439." },
    dcspd: { ar: "SPD DC", en: "PV surge protective device", box: [94, 112, 46, 38], lp: [118, 98],
      what: "يحمي الانفرتر والألواح من الـ surges الناتجة عن الصواعق القريبة.",
      tip: "SPD مخصص لـ PV حسب IEC 61643-31 بجهد Ucpv ≥ Voc الأقصى للمصفوفة، وسلك تأريض قصير ومستقيم." },
    gpvfuse: { ar: "فيوز gPV", en: "gPV string fuse", box: [32, 114, 44, 34], lp: [52, 98],
      what: "يحمي كابلات الـ string من التيار العكسي إذا حصل شورت في string آخر موصول على التوازي.",
      tip: "فيوز gPV حسب IEC 60269-6؛ عادةً يلزم عند 3 strings أو أكثر على التوازي (IEC 62548)، وقيمته حسب الـ datasheet للوح." },
    dciso: { ar: "DC isolator", en: "DC isolator", box: [160, 138, 36, 36], lp: [172, 190],
      what: "يفصل المصفوفة عن الانفرتر للصيانة بأمان.",
      tip: "قاطع مصمم لـ DC، يقطع القطبين، بجهد ≥ Voc البارد وتيار مناسب (IEC 60364-7-712). لا تستعمل قاطع AC على الـ DC." },
    inverter: { ar: "انفرتر هايبرد", en: "Hybrid inverter", box: [198, 120, 84, 150], lp: [240, 110],
      what: "يحوّل DC إلى AC ويدير الـ PV والبطارية والشبكة والمولّد معاً.",
      tip: "سلامة الانفرتر حسب IEC 62109-1/-2. كل الإعدادات (نوع البطارية، تيارات الشحن، المولّد) حسب الـ manual." },
    mppt: { ar: "MPPT", en: "MPP tracker", box: [204, 138, 44, 34], lp: [226, 186],
      what: "يبحث دائماً عن نقطة القدرة القصوى (MPP) للـ string.",
      tip: "لكل MPPT نافذة جهد وأقصى تيار دخل في الـ datasheet؛ احسب الـ string عليها في الحر والبرد." },
    battery: { ar: "بطارية LiFePO4", en: "LiFePO4 battery", box: [20, 326, 110, 116], lp: [75, 456],
      what: "تخزّن الطاقة لساعات الليل وانقطاع الكهرباء.",
      tip: "سلامة البطاريات حسب IEC 62619؛ مكان جاف ومهوّى بعيداً عن الشمس، وقيم الشحن حسب الـ BMS والشركة المصنّعة." },
    bms: { ar: "BMS", en: "Battery management system", box: [22, 330, 106, 22], lp: [75, 318],
      what: "يحمي الخلايا من الجهد والتيار والحرارة الزائدة ويوازن بينها.",
      tip: "يتواصل مع الانفرتر بـ CAN أو RS485؛ اختر البروتوكول الصحيح في الإعدادات وتأكد من الكابل والـ pinout حسب الـ manual." },
    batbreaker: { ar: "قاطع البطارية", en: "Battery DC breaker / fuse", box: [136, 286, 34, 28], lp: [153, 276],
      what: "يحمي كابل البطارية ويقطع تيار الـ short circuit الكبير جداً.",
      tip: "قريب من البطارية، مصنّف DC وبسعة قطع كافية. تيار الـ LV كبير: 5 kW على 48 V ≈ 100 A." },
    grid: { ar: "شبكة EDL", en: "Utility grid", box: [348, 6, 48, 88], lp: [372, -3],
      what: "كهرباء الدولة 230/400 V و 50 Hz — تأتي ساعات قليلة في اليوم.",
      tip: "التصدير للشبكة فقط إذا سمحت الجهة المعنية والعداد؛ غير ذلك فعّل zero export مع الـ CT." },
    gen: { ar: "المولّد / الاشتراك", en: "Generator", box: [248, 32, 70, 54], lp: [283, 21],
      what: "مصدر AC احتياطي، جهده وتردده يتذبذبان أكثر من الشبكة.",
      tip: "حدّد في الانفرتر مدخل المولّد وأقصى تيار شحن منه حسب قدرة المولّد أو أمبيرات الاشتراك." },
    ats: { ar: "مبدّل ATS", en: "Changeover / ATS", box: [332, 110, 54, 42], lp: [359, 101],
      what: "يختار بين الشبكة والمولّد ويمنع وصلهما معاً.",
      tip: "مبدّل بقفل ميكانيكي/كهربائي (interlock)؛ ممنوع أبداً أن تلتقي الشبكة والمولّد على نفس الخط." },
    ct: { ar: "حسّاس CT", en: "Current transformer", box: [347, 162, 24, 22], lp: [314, 172],
      what: "يقيس تيار الشبكة ليعرف الانفرتر الاستهلاك ويمنع التصدير (zero export).",
      tip: "اتجاه السهم على الـ CT نحو الشبكة حسب الـ manual؛ الاتجاه الخطأ يعطي قراءات واستهلاكاً معكوساً." },
    acspd: { ar: "SPD AC", en: "AC surge protective device", box: [286, 294, 34, 36], lp: [303, 352],
      what: "يحمي جهة الـ AC من الـ surges القادمة من الشبكة أو الصواعق.",
      tip: "SPD من النوع 2 على لوحة الـ AC، موصول بالتأريض بسلك قصير." },
    rcd: { ar: "RCD", en: "Residual current device", box: [248, 290, 28, 40], lp: [228, 345],
      what: "يقطع عند تسرّب تيار إلى الأرض ويحمي الأشخاص.",
      tip: "30 mA للدوائر النهائية؛ نوع الـ RCD — Type A أو Type B — حسب ما يطلبه manual الانفرتر (IEC 60364-7-712)." },
    loads: { ar: "أحمال عامة", en: "Grid-side loads", box: [328, 378, 66, 62], lp: [361, 456],
      what: "أحمال على جهة الشبكة، تنطفئ عند انقطاع الشبكة والمولّد.",
      tip: "ضع هنا الأحمال الثقيلة غير الضرورية (سخان، أفران…) حتى لا تُحمّل الانفرتر." },
    backup: { ar: "أحمال الـ Backup", en: "Backup / EPS loads", box: [220, 378, 84, 62], lp: [262, 456],
      what: "الأحمال الضرورية على مخرج الـ Backup، تبقى شغّالة أثناء الانقطاع.",
      tip: "مجموع الأحمال وتيار الإقلاع (برّاد، مضخة، مكيّف) يجب أن يبقى ضمن قدرة الانفرتر." },
    earth: { ar: "التأريض", en: "Earthing", box: [152, 398, 36, 36], lp: [170, 442],
      what: "يربط الهياكل والإطارات والانفرتر والـ SPD بإلكترود أرضي.",
      tip: "bonding متساوي الجهد لكل الأجزاء المعدنية (IEC 60364-7-712)، وقِس مقاومة الأرض بعد التركيب." },
  };
  const PART_ORDER = ["pv", "string", "combiner", "gpvfuse", "dcspd", "dciso", "inverter", "mppt", "battery", "bms", "batbreaker", "grid", "gen", "ats", "ct", "acspd", "rcd", "loads", "backup", "earth"];
  const MODES = {
    day_charge: { ar: "نهار: شحن", d: "نهاراً: الـ PV يغذّي أحمال الـ Backup ويشحن البطارية بالفائض. الشبكة لا تُستعمل.", e: { pv: 1, bat: -1, backup: 1 }, ats: "grid", gridOff: false, genOff: true },
    day_export_load: { ar: "نهار: أحمال وتصدير", d: "نهاراً والبطارية ممتلئة: الـ PV يغذّي كل الأحمال والفائض يذهب للشبكة — أو يُحدّ بالـ CT إذا كان التصدير غير مسموح (zero export).", e: { pv: 1, backup: 1, jinv: -1, jload: 1, ats: -1, grid: -1 }, ats: "grid", gridOff: false, genOff: true },
    night_battery: { ar: "ليل: بطارية", d: "ليلاً والكهرباء مقطوعة: البطارية تغذّي أحمال الـ Backup عبر الانفرتر حتى حد التفريغ (DOD) المضبوط.", e: { bat: 1, backup: 1 }, ats: "grid", gridOff: true, genOff: true },
    grid_charge: { ar: "شحن من الشبكة", d: "كهرباء الدولة موجودة: الشبكة تغذّي الأحمال العامة، والانفرتر يأخذ منها ليغذّي الـ Backup ويشحن البطارية.", e: { grid: 1, ats: 1, jinv: 1, jload: 1, bat: -1, backup: 1 }, ats: "grid", gridOff: false, genOff: true },
    gen_charge: { ar: "شحن من المولّد", d: "على المولّد: الـ ATS على المولّد، والانفرتر يشحن البطارية بتيار محدود حسب قدرة المولّد أو الاشتراك.", e: { gen: 1, ats: 1, jinv: 1, jload: 1, bat: -1, backup: 1 }, ats: "gen", gridOff: true, genOff: false },
    offgrid: { ar: "Off-grid", d: "Off-grid: لا شبكة ولا مولّد. الـ PV والبطارية معاً يغذّيان أحمال الـ Backup فقط.", e: { pv: 1, bat: 1, backup: 1 }, ats: "open", gridOff: true, genOff: true },
  };
  // flow edges: path, style, arrow [x,y,angle] in forward direction
  const EDGES = {
    pv: { d: "M44,88 V118 M64,88 V118 M44,146 V156 M64,146 V156 H162 M194,156 H204", k: "pvf", a: [122, 156, 0] },
    bat: { d: "M75,328 V300 H220 V270", k: "batf", a: [108, 300, 0] },
    gen: { d: "M316,60 H344 V112", k: "genf", a: [330, 60, 0] },
    grid: { d: "M372,94 V112", k: "acf", a: [372, 104, 90] },
    ats: { d: "M359,152 V196", k: "acf", a: [359, 190, 90] },
    jinv: { d: "M359,196 H282", k: "acf", a: [318, 196, 180] },
    jload: { d: "M359,196 V378", k: "acf", a: [359, 300, 90] },
    backup: { d: "M262,270 V378", k: "acf", a: [262, 356, 90] },
  };

  function drawPV(g, x0, y0) {
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
      const x = x0 + i * 38, y = y0 + r * 28;
      R(g, x, y, 34, 24, 1.5, "mod");
      P(g, `M${x + 8.5},${y}V${y + 24}M${x + 17},${y}V${y + 24}M${x + 25.5},${y}V${y + 24}M${x},${y + 12}H${x + 34}`, "modgrid");
    }
  }
  function earthSym(g, x, y, w) { w = w || 14; P(g, `M${x - w / 2},${y}H${x + w / 2}M${x - w * 0.33},${y + 4}H${x + w * 0.33}M${x - w * 0.15},${y + 8}H${x + w * 0.15}`, "earth"); }
  function phaseTicks(g, x, y, vertical, n) {
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * 5;
      if (vertical) L(g, x - 5, y + o + 3, x + 5, y + o - 3, "tick"); else L(g, x + o - 3, y + 5, x + o + 3, y - 5, "tick");
    }
  }

  ACV.register("pvsys", {
    title: "نظام طاقة شمسية هايبرد — مخطط ومسار الطاقة",
    params: 'mode: "day_charge|day_export_load|night_battery|grid_charge|gen_charge|offgrid"; focus: [ids] من: pv,string,combiner,dcspd,gpvfuse,dciso,inverter,mppt,battery,bms,batbreaker,grid,gen,ats,ct,acspd,rcd,loads,backup,earth; phase: 1|3; battery: "lv"|"hv"',
    demo: [
      { mode: "day_charge", focus: ["dcspd", "gpvfuse", "dciso"], phase: 1, battery: "lv" },
      { mode: "night_battery", focus: ["battery", "bms", "batbreaker"], phase: 1, battery: "lv" },
      { mode: "gen_charge", focus: ["ats", "ct"], phase: 3, battery: "hv" },
    ],
    render(host, p) {
      const rm = ACV.reduce();
      let mode = MODES[p.mode] ? p.mode : "day_charge";
      const phase = String(p.phase) === "3" ? 3 : 1;
      const hv = String(p.battery).toLowerCase() === "hv";
      const focus = (Array.isArray(p.focus) ? p.focus : typeof p.focus === "string" ? p.focus.split(/[,\s]+/) : []).map(String).filter((f) => PARTS[f]);
      host.innerHTML = "";
      host.classList.add(PX + "root");
      host.classList.toggle(PX + "rm", rm);
      offWatch(host);

      const bar = mk("div", "modes"); bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "وضع التشغيل");
      const stage = mk("div", "stage");
      const stat = mk("div", "stat"); stat.setAttribute("aria-live", "polite");
      const legend = mk("div", "legend");
      const chips = mk("div", "chips");
      const info = mk("div", "info"); info.setAttribute("aria-live", "polite");
      host.append(bar, stage, stat, legend, chips, info);
      legend.innerHTML = [["pvf", "DC من الـ PV"], ["batf", "DC البطارية"], ["acf", "AC"], ["genf", "المولّد"], ["com", "اتصال BMS"]]
        .map(([k, t]) => `<span class="${PX}lg"><i class="${PX}sw ${PX}sw-${k}"></i>${esc(t)}</span>`).join("");

      const modeBtns = Object.keys(MODES).map((k) => {
        const b = btn(esc(MODES[k].ar)); b.addEventListener("click", () => { mode = k; draw(); }); bar.appendChild(b); return [k, b];
      });

      let sel = focus[0] || null, svg = null;
      const W = 400;
      function draw() {
        const M = MODES[mode];
        modeBtns.forEach(([k, b]) => b.setAttribute("aria-pressed", k === mode ? "true" : "false"));
        stat.innerHTML = `<b>${esc(M.ar)}:</b> ${esc(M.d)}`;
        stage.innerHTML = "";
        svg = svgRoot(stage, W, 484, "مخطط نظام طاقة شمسية هايبرد: " + M.ar, -14);
        const base = G(svg, "base");
        const wires = G(base, "wires"), parts = G(base, "parts");
        // --- wires (static) ---
        P(wires, "M44,86 V120 M64,86 V120 M44,144 V156 M64,144 V156 H164 M192,156 H204", "wire dc");
        P(wires, "M112,146 V156", "wire dc");
        P(wires, "M75,330 V300 H220 V270", "wire dc");
        P(wires, "M316,60 H344 V114 M372,92 V114 M359,150 V196 H282 M359,196 V378 M262,270 V378 M262,311 H290", "wire ac");
        P(wires, "M128,342 H240 V270", "wire com");
        P(wires, "M198,250 H170 V404", "wire pe");
        C(wires, 359, 196, 3.2, "jdot");
        // phase marks
        const nt = phase === 3 ? 3 : 1;
        phaseTicks(wires, 322, 196, false, nt); phaseTicks(wires, 262, 282, true, nt);
        T(wires, 322, 214, phase === 3 ? "3~ 400 V" : "1~ 230 V", "sm mut");
        // --- PV array ---
        const gpv = G(parts, "p", { "data-pid": "pv" });
        drawPV(gpv, 14, 34);
        // string outline (top row)
        R(G(parts, "p", { "data-pid": "string" }), 11, 31, 154, 30, 4, "strbox");
        // --- combiner ---
        const gcb = G(parts, "p", { "data-pid": "combiner" });
        R(gcb, 20, 106, 142, 66, 6, "box");
        const gf = G(parts, "p", { "data-pid": "gpvfuse" });
        [44, 64].forEach((x) => { R(gf, x - 6, 120, 12, 24, 2, "fuse"); L(gf, x, 122, x, 142, "fusel"); });
        T(gf, 54, 162, "gPV", "xs", "m");
        const gs = G(parts, "p", { "data-pid": "dcspd" });
        R(gs, 100, 116, 24, 30, 3, "spd"); P(gs, "M112,121 l-4,9 h7 l-4,9", "bolt");
        earthSym(gs, 136, 140, 10); L(gs, 124, 131, 136, 131, "wire pe"); L(gs, 136, 131, 136, 140, "wire pe");
        // --- DC isolator ---
        const gi = G(parts, "p", { "data-pid": "dciso" });
        R(gi, 164, 142, 28, 28, 5, "iso"); C(gi, 178, 156, 8, "isoknob"); L(gi, 172, 162, 184, 150, "isobar");
        // --- inverter ---
        const gv = G(parts, "p", { "data-pid": "inverter" });
        R(gv, 198, 120, 84, 150, 9, "inv");
        R(gv, 252, 142, 24, 28, 3, "invsym"); L(gv, 252, 170, 276, 142, "thin");
        T(gv, 258, 154, "=", "xs", "m"); T(gv, 270, 166, "~", "xs", "m");
        T(gv, 240, 206, "Hybrid", "md b"); T(gv, 240, 221, "Inverter", "sm mut");
        R(gv, 214, 232, 52, 22, 3, "lcd"); T(gv, 240, 247, "LCD", "xs lcdt");
        const gm = G(parts, "p", { "data-pid": "mppt" });
        R(gm, 204, 142, 44, 28, 4, "mppt"); T(gm, 226, 160, "MPPT", "xs b");
        // --- battery ---
        const gb = G(parts, "p", { "data-pid": "battery" });
        R(gb, 20, 328, 110, 112, 7, "batcase");
        if (hv) { for (let i = 0; i < 5; i++) { R(gb, 28, 356 + i * 13, 94, 10, 2, "batmod"); C(gb, 114, 361 + i * 13, 2, "batled"); } }
        else { for (let i = 0; i < 2; i++) { R(gb, 28, 356 + i * 31, 94, 26, 3, "batmod"); C(gb, 113, 364 + i * 31, 2.4, "batled"); P(gb, `M36,${365 + i * 31}h18M36,${373 + i * 31}h28`, "thin"); } }
        const gbm = G(parts, "p", { "data-pid": "bms" });
        R(gbm, 24, 332, 102, 20, 4, "bms"); T(gbm, 75, 346, hv ? "BMS · HV box" : "BMS", "xs b");
        T(parts, 75, 433, hv ? "HV stack" : "LV 51.2 V", "xs b");
        // battery breaker
        const gbb = G(parts, "p", { "data-pid": "batbreaker" });
        R(gbb, 140, 290, 26, 20, 3, "brk"); L(gbb, 146, 304, 160, 296, "brkbar");
        // --- grid pylon ---
        const gg = G(parts, "p", { "data-pid": "grid" });
        P(gg, "M372,12 L360,92 M372,12 L384,92 M356,28 H388 M360,44 H384 M366,28 L380,44 M378,28 L364,44 M363,62 L381,62 M364,62 L376,80 M380,62 L368,80", "pylon");
        // --- generator ---
        const gn = G(parts, "p", { "data-pid": "gen" });
        R(gn, 252, 40, 64, 40, 6, "genbox"); C(gn, 272, 60, 11, "gencir"); T(gn, 272, 65, "G", "md b");
        P(gn, "M292,48 h14 M292,56 h14 M292,64 h14 M292,72 h14", "thin"); R(gn, 258, 34, 8, 6, 1, "genbox");
        // --- ATS ---
        const ga = G(parts, "p", { "data-pid": "ats" });
        R(ga, 334, 112, 50, 38, 5, "box");
        C(ga, 344, 121, 2.6, "contact"); C(ga, 372, 121, 2.6, "contact"); C(ga, 359, 142, 2.6, "contact");
        const tip = M.ats === "gen" ? [345, 124] : M.ats === "open" ? [359, 122] : [371, 124];
        L(ga, 359, 142, tip[0], tip[1], "lever");
        // --- CT ---
        const gc = G(parts, "p", { "data-pid": "ct" });
        C(gc, 359, 173, 8, "ct"); T(gc, 375, 178, "CT", "xs b", "l");
        // --- backup protection ---
        const gr = G(parts, "p", { "data-pid": "rcd" });
        R(gr, 250, 292, 24, 36, 3, "brk"); T(gr, 262, 314, "RCD", "xxs b");
        const gas = G(parts, "p", { "data-pid": "acspd" });
        R(gas, 290, 298, 24, 28, 3, "spd"); P(gas, "M302,302 l-4,8 h7 l-4,8", "bolt"); L(gas, 302, 326, 302, 332, "wire pe"); earthSym(gas, 302, 333, 10);
        // --- loads ---
        const house = (g, x, y, w, h) => { P(g, `M${x},${y + h * 0.42} L${x + w / 2},${y} L${x + w},${y + h * 0.42} V${y + h} H${x} Z`, "house"); R(g, x + w * 0.4, y + h * 0.62, w * 0.2, h * 0.38, 1, "door"); };
        const gl = G(parts, "p", { "data-pid": "loads" });
        house(gl, 338, 382, 46, 44);
        const gk = G(parts, "p", { "data-pid": "backup" });
        R(gk, 222, 380, 80, 58, 6, "box");
        P(gk, "M236,394 h18 v28 h-18 z M240,402 h10", "thin"); // fridge
        C(gk, 274, 402, 7, "bulb"); P(gk, "M271,410 h6 M272,413 h4", "thin"); // lamp
        P(gk, "M262,426 h30", "thin");
        // --- earth ---
        const ge = G(parts, "p", { "data-pid": "earth" });
        earthSym(ge, 170, 406, 22); R(ge, 156, 400, 28, 30, 4, "hitbg");
        // block labels (muted) for main blocks not focused
        const blk = { pv: [88, 14, "ألواح PV"], combiner: [72, 188, "Combiner"], battery: [75, 456, "البطارية"], grid: [372, -3, "الشبكة"], gen: [283, 21, "المولّد"], loads: [361, 456, "أحمال عامة"], backup: [262, 456, "Backup"] };
        Object.keys(blk).forEach((k) => { if (!focus.includes(k)) T(parts, blk[k][0], blk[k][1] + 4.5, blk[k][2], "sm mut b"); });
        // off-state marks
        if (M.gridOff) { svg.classList.add(PX + "gridoff"); P(parts, "M362,70 l20,16 M382,70 l-20,16", "xmark"); }
        if (M.genOff) svg.classList.add(PX + "genoff");
        if (mode === "offgrid" || mode === "night_battery") svg.classList.add(PX + "loadsoff");
        // --- flows ---
        const flows = G(svg, "flows");
        Object.keys(EDGES).forEach((k) => {
          const dir = M.e[k] || 0; if (!dir) return;
          const E = EDGES[k];
          P(flows, E.d, "flow " + E.k + (dir < 0 ? " rev" : ""));
          arrowHead(flows, E.a[0], E.a[1], E.a[2] + (dir < 0 ? 180 : 0), E.k);
        });
        // --- focus highlight + labels ---
        const hi = G(svg, "hi");
        focus.forEach((id) => { const b = PARTS[id].box; R(hi, b[0] - 3, b[1] - 3, b[2] + 6, b[3] + 6, 7, "fring"); });
        const sl = G(svg, "sel");
        const labs = G(svg, "labs");
        focus.forEach((id) => { const q = PARTS[id]; pill(labs, q.lp[0], q.lp[1], q.ar, "", W); });
        // --- hotspots ---
        const hot = G(svg, "hots");
        PART_ORDER.forEach((id) => {
          const b = PARTS[id].box;
          const r = R(hot, b[0], b[1], b[2], b[3], 6, "hot", { "data-pid": id, role: "button", tabindex: "0", "aria-label": PARTS[id].ar + " — " + PARTS[id].en });
          r.addEventListener("click", () => select(id));
          r.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(id); } });
        });
        svg._sel = sl;
        select(sel, true);
      }
      // chips: focused parts first, then "all parts" disclosure
      function buildChips() {
        chips.innerHTML = "";
        const mkChip = (id) => { const b = btn(esc(PARTS[id].ar), "chip" + (focus.includes(id) ? " fc" : "")); b.dataset.pid = id; b.addEventListener("click", () => select(id)); return b; };
        focus.forEach((id) => chips.appendChild(mkChip(id)));
        const det = document.createElement("details"); det.className = c("all");
        det.innerHTML = `<summary class="${PX}sum">كل القطع (${PART_ORDER.length})</summary>`;
        const box = mk("div", "allchips"); PART_ORDER.forEach((id) => { if (!focus.includes(id)) box.appendChild(mkChip(id)); });
        det.appendChild(box); chips.appendChild(det);
      }
      function select(id, quiet) {
        sel = PARTS[id] ? id : null;
        if (svg && svg._sel) {
          svg._sel.innerHTML = "";
          if (sel) { const b = PARTS[sel].box; R(svg._sel, b[0] - 2, b[1] - 2, b[2] + 4, b[3] + 4, 7, "sring"); }
        }
        chips.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.pid === sel ? "true" : "false"));
        if (!sel) { info.innerHTML = `<p class="${PX}hint">اضغط على أي قطعة في المخطط أو على الأزرار لتعرف وظيفتها وما يقوله المعيار. غيّر الوضع من الأعلى لترى اتجاه الطاقة.</p>`; return; }
        const q = PARTS[sel];
        info.innerHTML = `<div class="${PX}ih"><strong>${esc(q.ar)}</strong><span class="${PX}en" dir="ltr">${esc(q.en)}</span></div>
          <div class="${PX}sec ${PX}s-what"><b>الوظيفة</b><p>${esc(q.what)}</p></div>
          <div class="${PX}sec ${PX}s-tip"><b>المعيار والتركيب</b><p>${esc(q.tip)}</p></div>`;
        if (!quiet) { /* keep focus where the user is */ }
      }
      buildChips();
      draw();
    },
  });

  /* =====================================================================
     2) pvstring — string sizing vs inverter limits
     ===================================================================== */
  ACV.register("pvstring", {
    title: "حساب الـ String: عدد الألواح على التوالي",
    params: "voc, vmp, isc, imp (V/A من datasheet اللوح); tc_voc, tc_vmp (%/°C سالبة); n: عدد الألواح; tmin: أدنى حرارة °C; tcell_max: أعلى حرارة خلية °C; mppt_min, mppt_max, vdc_max (V); imppt_max (A) من datasheet الانفرتر",
    demo: [
      { voc: 49.5, vmp: 41.6, isc: 13.9, imp: 13.2, tc_voc: -0.25, tc_vmp: -0.29, n: 10, tmin: -5, tcell_max: 70, mppt_min: 150, mppt_max: 425, vdc_max: 500, imppt_max: 26 },
      { voc: 49.5, vmp: 41.6, isc: 13.9, imp: 13.2, tc_voc: -0.25, tc_vmp: -0.29, n: 3, tmin: -5, tcell_max: 70, mppt_min: 150, mppt_max: 425, vdc_max: 500, imppt_max: 26 },
      { voc: 52.6, vmp: 44.2, isc: 14.6, imp: 13.9, tc_voc: -0.27, tc_vmp: -0.34, n: 16, tmin: -8, tcell_max: 70, mppt_min: 200, mppt_max: 650, vdc_max: 800, imppt_max: 13 },
    ],
    render(host, p) {
      const v = {
        voc: num(p.voc, 49.5), vmp: num(p.vmp, 41.6), isc: num(p.isc, 13.9), imp: num(p.imp, 13.2),
        tcv: num(p.tc_voc, -0.25), tcm: num(p.tc_vmp, -0.29), n: Math.round(num(p.n, 10)), tmin: num(p.tmin, -5), tmax: num(p.tcell_max, 70),
        mmin: num(p.mppt_min, 150), mmax: num(p.mppt_max, 425), vdc: num(p.vdc_max, 500), imax: num(p.imppt_max, 26),
      };
      const kVocCold = 1 + (v.tcv / 100) * (v.tmin - 25);
      const kVmpHot = 1 + (v.tcm / 100) * (v.tmax - 25);
      const kVmpCold = 1 + (v.tcm / 100) * (v.tmin - 25);
      const nMaxV = Math.floor(v.vdc / (v.voc * kVocCold));
      const nMin = Math.ceil(v.mmin / (v.vmp * kVmpHot));
      const nMaxM = Math.floor(v.mmax / (v.vmp * kVmpCold));
      const top = Math.max(4, Math.min(40, Math.max(nMaxV + 3, v.n + 2)));
      let n = clamp(v.n, 1, top);
      host.innerHTML = ""; host.classList.add(PX + "root");
      const stage = mk("div", "stage");
      const ctl = mk("div", "ctl");
      const res = mk("div", "res"); res.setAttribute("aria-live", "polite");
      const note = mk("div", "note");
      host.append(stage, ctl, res, note);
      const s = slider(ctl, { label: "عدد الألواح على التوالي n", min: 1, max: top, value: n, fmt: (x) => "n = " + x, on: (x) => { n = x; draw(); } });
      const nHi = Math.min(nMaxV, nMaxM);
      note.innerHTML = `<p>المدى المسموح لهذا الانفرتر: ${nHi >= nMin ? `<b>من ${nMin} إلى ${nHi}</b> ألواح على التوالي.` : "لا يوجد عدد مناسب — راجع اختيار اللوح أو الانفرتر."}</p>
        <p class="${PX}hint">المعادلات حسب IEC 62548 (تصحيح الجهد بالحرارة)، والقيم من الـ datasheet:</p>
        <div class="${PX}fx" dir="ltr">Voc_cold = n·Voc·(1 + tc_voc/100·(Tmin − 25))<br>Vmp_hot = n·Vmp·(1 + tc_vmp/100·(Tcell_max − 25))<br>Voc ${f1(v.voc)} V · Vmp ${f1(v.vmp)} V · Isc ${f1(v.isc)} A · tc ${v.tcv} / ${v.tcm} %/°C · Tmin ${v.tmin} °C · Tcell ${v.tmax} °C</div>`;

      function draw() {
        const vocC = n * v.voc * kVocCold, vmpH = n * v.vmp * kVmpHot, vmpC = n * v.vmp * kVmpCold, vocS = n * v.voc;
        const ck = [
          { ok: vocC <= v.vdc ? (vocC > 0.97 * v.vdc ? "warn" : "ok") : "bad", t: "Voc عند البرد ≤ أقصى جهد DC", val: `${f1(vocC)} V ${vocC <= v.vdc ? "≤" : ">"} ${f1(v.vdc)} V`,
            why: vocC <= v.vdc ? (vocC > 0.97 * v.vdc ? "قريب جداً من الحد — خفّف لوحاً للأمان." : "آمن في أبرد صباح.") : "خطر: جهد البرد يتجاوز حد الانفرتر وقد يتلفه. خفّف عدد الألواح." },
          { ok: vmpH >= v.mmin ? "ok" : "bad", t: "Vmp عند الحر ≥ بداية نافذة الـ MPPT", val: `${f1(vmpH)} V ${vmpH >= v.mmin ? "≥" : "<"} ${f1(v.mmin)} V`,
            why: vmpH >= v.mmin ? "الـ MPPT يبقى شغّالاً في حر الصيف." : "في الحر يهبط الجهد تحت نافذة الـ MPPT فيضعف الإنتاج أو يتوقف. زِد الألواح." },
          { ok: vmpC <= v.mmax ? "ok" : "warn", t: "Vmp عند البرد ≤ نهاية نافذة الـ MPPT", val: `${f1(vmpC)} V ${vmpC <= v.mmax ? "≤" : ">"} ${f1(v.mmax)} V`,
            why: vmpC <= v.mmax ? "ضمن النافذة في الشتاء." : "فوق نافذة الـ MPPT: الانفرتر يحدّ القدرة (ليس تلفاً إن بقي Voc تحت الحد)." },
          { ok: v.isc <= v.imax ? "ok" : "warn", t: "Isc ≤ أقصى تيار دخل للـ MPPT", val: `${f1(v.isc)} A ${v.isc <= v.imax ? "≤" : ">"} ${f1(v.imax)} A`,
            why: v.isc <= v.imax ? "التيار مناسب — string واحد على هذا الـ MPPT." : "التيار أعلى من حد الـ MPPT: الانفرتر يقصّ التيار؛ راجع Isc max في الـ datasheet." },
        ];
        const ICO = { ok: "✓", warn: "!", bad: "✕" };
        res.innerHTML = ck.map((k) => `<div class="${PX}row ${PX}r-${k.ok}"><span class="${PX}ri" aria-hidden="true">${ICO[k.ok]}</span><div><b>${esc(k.t)}</b><span class="${PX}rv" dir="ltr">${k.val}</span><small>${esc(k.why)}</small></div></div>`).join("");
        const allOk = ck.every((k) => k.ok === "ok");
        // ---- SVG ----
        stage.innerHTML = "";
        const svg = svgRoot(stage, 400, 262, "مقارنة جهود الـ String مع حدود الانفرتر");
        const mw = Math.min(26, (360 - (n - 1) * 3) / n), mh = Math.min(26, mw * 1.2), sx = 200 - (n * mw + (n - 1) * 3) / 2;
        for (let i = 0; i < n; i++) { const x = sx + i * (mw + 3); R(svg, x, 8, mw, mh, 1.5, "mod"); if (mw > 12) L(svg, x + mw / 2, 8, x + mw / 2, 8 + mh, "modgrid"); }
        T(svg, sx - 6, 13 + mh / 2, "+", "md b", "r"); T(svg, sx + n * (mw + 3) + 3, 13 + mh / 2, "−", "md b", "l");
        T(svg, 200, 8 + mh + 18, `${n} × ${f1(v.voc)} V = ${f1(vocS)} V  (Voc @ STC)`, "sm mut");
        const vMax = Math.max(v.vdc * 1.12, vocC * 1.06, v.mmax * 1.1);
        const X = (V) => 22 + (V / vMax) * 356;
        const ay = 160, top0 = 64;
        R(svg, 22, top0, 356, ay - top0, 4, "axbg");
        R(svg, X(v.mmin), top0, X(v.mmax) - X(v.mmin), ay - top0, 0, "band");
        R(svg, X(v.vdc), top0, X(vMax) - X(v.vdc), ay - top0, 0, "danger");
        L(svg, X(v.vdc), top0, X(v.vdc), ay + 4, "limit");
        L(svg, 22, ay, 378, ay, "axis");
        const step = vMax > 900 ? 200 : vMax > 400 ? 100 : 50;
        for (let t = 0; t <= vMax; t += step) { L(svg, X(t), ay, X(t), ay + 4, "axis"); T(svg, X(t), ay + 17, String(t), "xs mut"); }
        T(svg, 384, ay + 17, "V", "xs mut", "r");
        T(svg, (X(v.mmin) + X(v.mmax)) / 2, ay + 35, "MPPT window", "xs acc");
        T(svg, clamp(X(v.vdc), 60, 340), ay + 52, `Vdc max ${f0(v.vdc)} V`, "xs badt");
        const mark = (V, row, label, st) => {
          const x = clamp(X(V), 24, 376), y = top0 + 16 + row * 26;
          L(svg, x, y + 8, x, ay, "mk mk-" + st);
          C(svg, x, ay, 4.5, "mkd mk-" + st);
          const lab = `${label} ${f1(V)} V`;
          const w = textW(lab, 12.5) + 12, lx = clamp(x - w / 2, 2, 398 - w);
          R(svg, lx, y - 9, w, 18, 9, "mkbg mk-" + st);
          T(svg, lx + w / 2, y + 4.5, lab, "xs mkt");
        };
        mark(vocC, 0, "Voc cold", ck[0].ok);
        mark(vmpC, 1, "Vmp cold", ck[2].ok);
        mark(vmpH, 2, "Vmp hot", ck[1].ok);
        const cy = 236, cMax = Math.max(v.imax, v.isc) * 1.2, CX = (A) => 70 + (A / cMax) * 306;
        T(svg, 22, cy + 5, "Isc", "sm b", "l");
        R(svg, 70, cy - 8, 306, 16, 8, "axbg");
        R(svg, 70, cy - 8, CX(v.isc) - 70, 16, 8, "cur cur-" + ck[3].ok);
        L(svg, CX(v.imax), cy - 12, CX(v.imax), cy + 12, "limit");
        T(svg, clamp(CX(v.imax), 80, 340), cy + 25, `Imax ${f1(v.imax)} A`, "xs badt");
        T(svg, Math.max(CX(v.isc) - 6, 130), cy + 5, `${f1(v.isc)} A`, "xs mkt", "r");
        const vd = ck.some((k) => k.ok === "bad") ? ["bad", "غير صالح"] : allOk ? ["ok", "مناسب"] : ["warn", "مقبول مع ملاحظة"];
        res.insertAdjacentHTML("afterbegin", `<div class="${PX}verdict ${PX}r-${vd[0]}">${esc(vd[1])} — <bdi dir="ltr">n = ${n}</bdi></div>`);
      }
      draw();
    },
  });

  /* =====================================================================
     3) battery — LiFePO4 bank: SOC↔voltage, runtime, C-rate
     ===================================================================== */
  // approximate per-cell rest (OCV) curve of LiFePO4, SOC % → V. Typical only; values vary by cell/BMS.
  const LFP = [[0, 2.9], [3, 3.0], [6, 3.12], [10, 3.2], [15, 3.23], [20, 3.25], [30, 3.27], [40, 3.28], [50, 3.29], [60, 3.30], [70, 3.31], [80, 3.32], [90, 3.33], [95, 3.34], [98, 3.36], [100, 3.38]];
  const lfpV = (soc) => { soc = clamp(soc, 0, 100); for (let i = 0; i < LFP.length - 1; i++) { const [a, va] = LFP[i], [b, vb] = LFP[i + 1]; if (soc <= b) return va + ((soc - a) / (b - a)) * (vb - va); } return 3.38; };
  ACV.register("battery", {
    title: "بطارية LiFePO4: الجهد ونسبة الشحن ومدة التشغيل",
    params: "cells: عدد الخلايا على التوالي (16 = 51.2 V); ah: سعة الخلية/الوحدة Ah; parallel: عدد الوحدات على التوازي; soc: %; load_w: الحمل W; dod: عمق التفريغ المسموح %; eff: كفاءة الانفرتر (0.9)",
    demo: [
      { cells: 16, ah: 100, parallel: 1, soc: 60, load_w: 1500, dod: 90, eff: 0.9 },
      { cells: 16, ah: 280, parallel: 2, soc: 25, load_w: 3500, dod: 80, eff: 0.9 },
      { cells: 16, ah: 100, parallel: 1, soc: 95, load_w: 6000, dod: 90, eff: 0.9 },
    ],
    render(host, p) {
      const cells = Math.max(1, Math.round(num(p.cells, 16))), ah = Math.max(1, num(p.ah, 100)), par = Math.max(1, Math.round(num(p.parallel, 1)));
      const dod = clamp(num(p.dod, 90), 10, 100), eff = clamp(num(p.eff, 0.9), 0.5, 1);
      let soc = clamp(num(p.soc, 60), 0, 100), load = Math.max(50, num(p.load_w, 1500));
      const Vn = cells * 3.2, kWh = (Vn * ah * par) / 1000, usable = (kWh * dod) / 100;
      host.innerHTML = ""; host.classList.add(PX + "root");
      const stage = mk("div", "stage"), ctl = mk("div", "ctl"), grid = mk("div", "kpis"), note = mk("div", "note");
      grid.setAttribute("aria-live", "polite");
      host.append(stage, ctl, grid, note);
      const lmax = Math.max(8000, Math.ceil(load * 1.5 / 500) * 500);
      slider(ctl, { label: "نسبة الشحن SOC", min: 0, max: 100, value: Math.round(soc), fmt: (x) => x + " %", on: (x) => { soc = x; draw(); } });
      slider(ctl, { label: "الحمل", min: 100, max: lmax, step: 100, value: Math.round(load / 100) * 100, fmt: (x) => x + " W", on: (x) => { load = x; draw(); } });
      note.innerHTML = `<p class="${PX}hint">${esc("منحنى الجهد تقريبي لخلية LiFePO4 في حالة الراحة (بدون حمل أو شحن). المنطقة المسطّحة بين 20% و 90% تجعل الجهد مؤشراً ضعيفاً للـ SOC — اعتمد على قراءة الـ BMS. جهود الشحن والقطع حسب الـ BMS والشركة المصنّعة (IEC 62619 / 62620).")}</p>`;
      function draw() {
        const vCell = lfpV(soc), vPack = vCell * cells;
        const floorSoc = 100 - dod;
        const availNow = Math.max(0, (kWh * (soc - floorSoc)) / 100);
        const runFull = (usable * eff * 1000) / load, runNow = (availNow * eff * 1000) / load;
        const I = load / Vn, cr = load / (Vn * ah * par);
        const crS = cr <= 0.5 ? "ok" : cr <= 1 ? "warn" : "bad";
        const hm = (h) => { if (!isFinite(h)) return "—"; const m = Math.round(h * 60); return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0") + " h"; };
        const kp = [
          ["الجهد الاسمي", `${f1(Vn)} V`, `${cells} × 3.2 V`],
          ["السعة", `${f1(kWh)} kWh`, `${f1(Vn)} V × ${f0(ah)} Ah × ${par}`],
          [`القابل للاستعمال · DOD ${f0(dod)}%`, `${f1(usable)} kWh`, ""],
          ["مدة التشغيل من 100%", hm(runFull), `${f1(usable)} × ${eff} ÷ ${fmtW(load)}`],
          [`المتبقي من SOC ${f0(soc)}%`, hm(runNow), soc <= floorSoc ? "تحت حد التفريغ" : `${f1(availNow)} kWh`],
          ["C-rate", `${cr.toFixed(2)} C`, `I ≈ ${f0(I)} A`, crS],
        ];
        grid.innerHTML = kp.map(([t, val, sub, st]) => `<div class="${PX}kpi${st ? " " + PX + "r-" + st : ""}"><span>${esc(t)}</span><b dir="ltr">${val}</b>${sub ? `<small dir="ltr">${sub}</small>` : ""}</div>`).join("") +
          `<p class="${PX}crn ${PX}r-${crS}">${esc(crS === "ok" ? "مريح: الـ C-rate حتى 0.5C يعني عمراً أطول وحرارة أقل." : crS === "warn" ? "انتبه: الـ C-rate بين 0.5C و 1C — تأكد من التيار المستمر المسموح في الـ datasheet ومن قاطع وكابل البطارية." : "كبير: الـ C-rate فوق 1C — زِد البطاريات على التوازي أو خفّف الحمل.")}</p>`;
        // ---- SVG: battery icon + curve ----
        stage.innerHTML = "";
        const svg = svgRoot(stage, 400, 300, `بطارية ${f1(Vn)} V، الشحن ${f0(soc)}%، الجهد التقريبي ${f1(vPack)} V`);
        // battery icon
        const bx = 16, by = 30, bw = 70, bh = 150;
        R(svg, bx + 22, by - 8, 26, 10, 2, "batcap");
        R(svg, bx, by, bw, bh, 8, "batcase");
        const fh = (bh - 10) * soc / 100, st = soc <= floorSoc ? "bad" : soc < 30 ? "warn" : "ok";
        R(svg, bx + 5, by + bh - 5 - fh, bw - 10, fh, 4, "fill fill-" + st);
        const fy = by + 5 + (bh - 10) * (1 - floorSoc / 100);
        if (floorSoc > 0) { L(svg, bx - 4, fy, bx + bw + 4, fy, "floor"); }
        T(svg, bx + bw / 2, by + bh / 2 + 6, `${f0(soc)}%`, "xl b batt");
        T(svg, bx + bw / 2, by + bh + 20, `${f1(vPack)} V`, "md b");
        T(svg, bx + bw / 2, by + bh + 36, "تقريبي", "xs mut");
        T(svg, bx + bw / 2, 14, `${cells}S${par > 1 ? par + "P" : ""} · ${f0(ah)} Ah`, "sm mut");
        // curve
        const gx = 140, gy = 24, gw = 240, gh = 170;
        const vLo = 2.8 * cells, vHi = 3.45 * cells;
        const X = (s) => gx + (s / 100) * gw, Y = (V) => gy + gh - ((V - vLo) / (vHi - vLo)) * gh;
        R(svg, gx, gy, gw, gh, 4, "axbg");
        R(svg, X(20), gy, X(90) - X(20), gh, 0, "band");
        T(svg, X(55), gy + 14, "منطقة مسطّحة", "xs acc");
        if (floorSoc > 0) { R(svg, gx, gy, X(floorSoc) - gx, gh, 0, "danger"); }
        [0, 25, 50, 75, 100].forEach((s) => { L(svg, X(s), gy + gh, X(s), gy + gh + 4, "axis"); T(svg, X(s), gy + gh + 15, s + "%", "xs mut"); });
        const vt = [2.9, 3.1, 3.3].map((x) => x * cells);
        vt.forEach((V) => { L(svg, gx - 4, Y(V), gx, Y(V), "axis"); L(svg, gx, Y(V), gx + gw, Y(V), "grid"); T(svg, gx - 6, Y(V) + 4, f1(V), "xs mut", "r"); });
        T(svg, gx - 6, gy - 6, "V", "xs mut", "r");
        let d = ""; for (let s = 0; s <= 100; s += 1) d += (s ? "L" : "M") + X(s).toFixed(1) + "," + Y(lfpV(s) * cells).toFixed(1);
        P(svg, d, "curve");
        const cx = X(soc), cyy = Y(vPack);
        L(svg, cx, cyy, cx, gy + gh, "xh"); L(svg, gx, cyy, cx, cyy, "xh");
        C(svg, cx, cyy, 5, "dot");
        T(svg, gx + gw / 2, gy + gh + 32, "نسبة الشحن SOC — منحنى OCV تقريبي في الراحة", "xs mut");
        // runtime line
        [[333, "الحمل", fmtW(load)], [200, "المتبقي تقريباً", hm(runNow)], [67, "C-rate", cr.toFixed(2) + " C"]].forEach(([x, t, val], i) => {
          R(svg, x - 62, 248, 124, 46, 8, i === 2 ? "kbox kb-" + crS : "kbox");
          T(svg, x, 266, t, "xs mut"); T(svg, x, 286, val, "md b");
        });
      }
      draw();
    },
  });

  /* =====================================================================
     4) invpanel — generic hybrid inverter status panel
     ===================================================================== */
  const LEDS = [["normal", "AC/Normal", "ok"], ["charge", "Charge", "warn"], ["fault", "Fault", "bad"]];
  function wrap(s, max) { const out = []; let line = ""; String(s).split(/\s+/).forEach((w) => { if ((line + " " + w).trim().length > max && line) { out.push(line); line = w; } else line = (line + " " + w).trim(); }); if (line) out.push(line); return out; }
  ACV.register("invpanel", {
    title: "شاشة الانفرتر الهايبرد: الكود واللمبات ومسار الطاقة",
    params: 'code: "F13"; text: نص عربي قصير; led: {normal, charge, fault: "on|off|blink"}; flow: {pv: W, bat: W (+شحن / −تفريغ), grid: W (+سحب / −تصدير), load: W, gen: W}',
    demo: [
      { code: "", text: "تشغيل طبيعي — PV يشحن البطارية", led: { normal: "on", charge: "blink", fault: "off" }, flow: { pv: 3200, bat: 1800, grid: 0, load: 1250, gen: 0 } },
      { code: "F13", text: "عطل — راجع جدول الأكواد في الـ manual", led: { normal: "off", charge: "off", fault: "on" }, flow: { pv: 0, bat: 0, grid: 0, load: 0, gen: 0 } },
      { code: "W", text: "تحذير: بطارية منخفضة — شحن من المولّد", led: { normal: "on", charge: "on", fault: "blink" }, flow: { pv: 0, bat: 1500, grid: 0, load: 900, gen: 2500 } },
    ],
    render(host, p) {
      const rm = ACV.reduce();
      const fl = Object.assign({ pv: 0, bat: 0, grid: 0, load: 0, gen: 0 }, p.flow || {});
      Object.keys(fl).forEach((k) => (fl[k] = num(fl[k], 0)));
      const led = Object.assign({ normal: "on", charge: "off", fault: "off" }, p.led || {});
      const code = p.code == null ? "" : String(p.code);
      const text = p.text || (code ? "راجع معنى الكود في الـ manual" : "تشغيل طبيعي");
      host.innerHTML = ""; host.classList.add(PX + "root"); host.classList.toggle(PX + "rm", rm);
      offWatch(host);
      const stage = mk("div", "stage"), info = mk("div", "info");
      host.append(stage, info);
      const svg = svgRoot(stage, 400, 400, `شاشة انفرتر: ${code} ${text}`);
      // device body
      R(svg, 40, 8, 320, 384, 18, "dev");
      R(svg, 52, 20, 296, 360, 12, "devin");
      // LCD
      R(svg, 66, 34, 268, 236, 8, "lcdbg");
      const fault = led.fault === "on" || led.fault === "blink";
      // code strip
      R(svg, 76, 44, 248, 54, 6, "lcdstrip" + (fault ? " lcdbad" : ""));
      T(svg, 88, 80, code || "OK", "code" + (fault ? " codebad" : ""), "l");
      const lines = wrap(text, 22).slice(0, 2);
      lines.forEach((ln, i) => T(svg, 316, (lines.length === 1 ? 76 : 66) + i * 18, ln, "lcdtx", "r"));
      // flow diagram on LCD
      const hub = [200, 186];
      const nodes = { pv: [104, 128, "PV"], gen: [200, 128, "GEN"], grid: [296, 128, "GRID"], bat: [104, 244, "BAT"], load: [296, 244, "LOAD"] };
      R(svg, hub[0] - 20, hub[1] - 16, 40, 32, 6, "hub"); T(svg, hub[0], hub[1] + 5, "INV", "xs b lcdk");
      Object.keys(nodes).forEach((k) => {
        const [x, y, lab] = nodes[k], w = fl[k];
        // direction: +1 = toward inverter, −1 = away from it
        let dir = 0;
        if (k === "pv" || k === "gen") dir = w > 0 ? 1 : 0;
        else if (k === "grid") dir = w > 0 ? 1 : w < 0 ? -1 : 0;
        else if (k === "bat") dir = w > 0 ? -1 : w < 0 ? 1 : 0;
        else if (k === "load") dir = w > 0 ? -1 : 0;
        const ex = k === "gen" ? hub[0] : x < hub[0] ? hub[0] - 20 : hub[0] + 20;
        const ey = k === "gen" ? hub[1] - 16 : hub[1] + (y < hub[1] ? -8 : 8);
        const sx = x, sy = y + (y < hub[1] ? 16 : -16);
        const d = k === "gen" ? `M${sx},${sy} V${ey}` : `M${sx},${sy} V${ey} H${ex}`;
        P(svg, d, "lline" + (dir ? " lon" : ""));
        if (dir) {
          P(svg, d, "lflow" + (dir < 0 ? " rev" : ""));
          const mx = k === "gen" ? hub[0] : (sx + ex) / 2, my = k === "gen" ? (sy + ey) / 2 : ey;
          const ang = k === "gen" ? (dir > 0 ? 90 : -90) : (x < hub[0] ? (dir > 0 ? 0 : 180) : (dir > 0 ? 180 : 0));
          arrowHead(svg, mx, my, ang, "lah");
        }
        const g = G(svg, "lnode" + (w ? " lact" : ""));
        R(g, x - 26, y - 16, 52, 32, 6, "lnodebg");
        T(g, x, y - 1, lab, "xs b lcdk");
        T(g, x, y + 12, w ? fmtW(w) : "0 W", "xs lcdk");
      });
      // LEDs
      LEDS.forEach(([k, lab, col], i) => {
        const x = 110 + i * 90, y = 300, s = String(led[k] || "off");
        C(svg, x, y, 11, "ledring");
        C(svg, x, y, 7.5, "led led-" + col + (s === "on" ? " ledon" : s === "blink" ? " ledon ledblink" : ""));
        T(svg, x, y + 26, lab, "xs b");
        if (s === "blink") T(svg, x, y + 40, "وميض", "xs mut");
      });
      // buttons
      ["ESC", "▲", "▼", "ENT"].forEach((b, i) => { const x = 98 + i * 68; R(svg, x, 344, 52, 22, 11, "kbtn"); T(svg, x + 26, 359, b, "xs mut"); });
      // info
      const ledTxt = { on: "مضاءة", off: "مطفأة", blink: "تومض" };
      const flowTxt = [];
      if (fl.pv > 0) flowTxt.push(`الـ PV ينتج ${fmtW(fl.pv)}`);
      if (fl.gen > 0) flowTxt.push(`المولّد يعطي ${fmtW(fl.gen)}`);
      if (fl.grid > 0) flowTxt.push(`سحب من الشبكة ${fmtW(fl.grid)}`); else if (fl.grid < 0) flowTxt.push(`تصدير للشبكة ${fmtW(fl.grid)}`);
      if (fl.bat > 0) flowTxt.push(`البطارية تشحن ${fmtW(fl.bat)}`); else if (fl.bat < 0) flowTxt.push(`البطارية تفرّغ ${fmtW(fl.bat)}`);
      if (fl.load > 0) flowTxt.push(`الأحمال ${fmtW(fl.load)}`);
      info.innerHTML = `<div class="${PX}ih"><strong dir="ltr">${esc(code || "—")}</strong><span>${esc(text)}</span></div>
        <div class="${PX}sec ${PX}s-what"><b>اللمبات</b><p>${LEDS.map(([k, lab]) => `<bdi dir="ltr">${lab}</bdi> ${esc(ledTxt[led[k]] || "مطفأة")}`).join(" · ")}</p></div>
        <div class="${PX}sec ${PX}s-tip"><b>مسار الطاقة</b><p>${esc(flowTxt.length ? flowTxt.join("، ") + "." : "لا يوجد تدفق طاقة حالياً.")}</p></div>
        <p class="${PX}hint">${esc("لوحة عامة للتدريب. معنى كل كود ولمبة يختلف بين الموديلات — ارجع دائماً إلى الـ manual الخاص بالجهاز.")}</p>`;
    },
  });

  /* =====================================================================
     5) ivcurve — I-V / P-V curve with fault overlays
     ===================================================================== */
  const FAULTS = {
    none: { ar: "سليم", d: "منحنى سليم: ركبة (knee) حادة قرب Vmp، و FF عالٍ. هكذا يجب أن يبدو اللوح في فحص IV حسب IEC 62446-1." },
    shading: { ar: "ظل جزئي", d: "ظل على جزء من الخلايا: الـ bypass diodes تُخرج الأجزاء المظللة فيظهر المنحنى بدرجات (steps)، وقد يعلق الـ MPPT على قمة محلية. أزل سبب الظل أو أعد توزيع الألواح." },
    bypass_diode: { ar: "شورت في Bypass diode", d: "ديود bypass في شورت: ثلث اللوح خارج الخدمة دائماً، فينخفض Voc بمقدار ⅓ Voc لوح تقريباً والتيار طبيعي. افحص علبة الـ junction box بالكاميرا الحرارية." },
    soiling: { ar: "غبار واتساخ", d: "غبار منتظم: التيار (Isc) ينخفض بالنسبة نفسها تقريباً والجهد شبه ثابت. الحل: تنظيف دوري بالماء بدون مواد كاشطة." },
    series_resistance: { ar: "مقاومة توالي عالية", d: "مقاومة توالي زائدة — وصلة MC4 سيئة أو كابل رفيع أو وصلة محروقة: الركبة تصبح مائلة ومنبسطة و FF ينخفض، بينما Isc و Voc طبيعيان. افحص الوصلات والحرارة عندها." },
    pid: { ar: "PID", d: "Potential Induced Degradation: انخفاض في Voc و FF (منحنى مائل من البداية بسبب تسرّب). يظهر أكثر في الألواح القريبة من الطرف السالب في strings الجهد العالي. أكّده بفحص IV ومقارنة الألواح." },
  };
  function ivModel(o) {
    // explicit single-diode-like approximation through (0,Isc), (Vmp,Imp), (Voc,0)
    const r = Math.min(0.985, o.imp / o.isc), m = Math.min(0.98, o.vmp / o.voc);
    const C2 = (m - 1) / Math.log(1 - r), C1 = (1 - r) * Math.exp(-m / C2);
    const dT = o.tcell - 25, g = Math.max(0.02, o.irr / 1000);
    const isc = o.isc * g * (1 + 0.0005 * dT);
    const voc = o.voc * (1 - 0.0028 * dT) * Math.max(0.6, 1 + 0.045 * Math.log(g));
    const fault = o.fault, n = o.n;
    // sub-string list: each module = 3 sub-strings with bypass diodes
    const subs = [];
    for (let i = 0; i < n * 3; i++) subs.push({ k: 1, dead: false });
    if (fault === "shading") { subs[0].k = 0.3; if (subs.length > 1) subs[1].k = 0.6; }
    if (fault === "bypass_diode") subs[0].dead = true;
    const kSoil = fault === "soiling" ? 0.78 : 1;
    const Vsub = (I, Is, Vo) => (I >= Is ? -0.5 : C2 * Vo * Math.log(1 + (1 - I / Is) / C1));
    const pts = [];
    if (fault === "pid") {
      const VocP = voc * 0.9 * n, IscP = isc, Rsh = VocP / (IscP * 0.16);
      const C2p = C2 * 1.18; // softer knee
      const C1p = 1 / (Math.exp(1 / C2p) - 1);
      for (let i = 0; i <= 300; i++) {
        const V = (VocP * i) / 300;
        const I = IscP * (1 - C1p * (Math.exp(V / (C2p * VocP)) - 1)) - V / Rsh;
        if (I < 0) { pts.push([V, 0]); break; }
        pts.push([V, I]);
      }
    } else {
      const Imax = isc * kSoil, Rs = fault === "series_resistance" ? (0.17 * o.vmp * n) / o.imp : 0;
      for (let j = 0; j <= 600; j++) {
        const I = (Imax * j) / 600;
        let V = 0;
        subs.forEach((s) => { V += s.dead ? -0.02 : Vsub(I, Imax * s.k, voc / 3); });
        V -= I * Rs;
        pts.push([V, I]);
      }
      pts.reverse(); // ascending V roughly
    }
    // clean: keep V ≥ 0, sort by V, and add the V=0 point
    let q = pts.filter((a) => a[0] >= 0).sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    const neg = pts.filter((a) => a[0] < 0);
    const iAt0 = neg.length ? Math.max(...pts.filter((a) => a[0] < 0.5).map((a) => a[1])) : q[0][1];
    q.unshift([0, Math.max(iAt0, q[0] ? q[0][1] : 0)]);
    let best = [0, 0, 0]; q.forEach(([V, I]) => { if (V * I > best[2]) best = [V, I, V * I]; });
    const Voc = q[q.length - 1][0], Isc = q[0][1];
    return { pts: q, mpp: best, Voc, Isc, FF: Voc * Isc > 0 ? best[2] / (Voc * Isc) : 0 };
  }
  ACV.register("ivcurve", {
    title: "منحنى I-V و P-V للوح أو الـ String",
    params: 'isc, voc, imp, vmp (من datasheet اللوح, STC); n: عدد الألواح على التوالي; fault: "none|shading|bypass_diode|soiling|series_resistance|pid"; irr: W/m² (1000 = STC); tcell: °C',
    demo: [
      { isc: 13.9, voc: 49.5, imp: 13.2, vmp: 41.6, n: 1, fault: "none", irr: 1000, tcell: 25 },
      { isc: 13.9, voc: 49.5, imp: 13.2, vmp: 41.6, n: 1, fault: "shading", irr: 1000, tcell: 45 },
      { isc: 13.9, voc: 49.5, imp: 13.2, vmp: 41.6, n: 10, fault: "series_resistance", irr: 850, tcell: 55 },
    ],
    render(host, p) {
      const base = { isc: num(p.isc, 13.9), voc: num(p.voc, 49.5), imp: num(p.imp, 13.2), vmp: num(p.vmp, 41.6), n: clamp(Math.round(num(p.n, 1)), 1, 40) };
      if (!(base.imp < base.isc)) base.imp = base.isc * 0.94;
      if (!(base.vmp < base.voc)) base.vmp = base.voc * 0.82;
      let fault = FAULTS[p.fault] ? p.fault : "none", irr = clamp(num(p.irr, 1000), 100, 1200), tc = clamp(num(p.tcell, 25), -10, 85);
      host.innerHTML = ""; host.classList.add(PX + "root");
      const bar = mk("div", "modes"); bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "نوع العطل");
      const stage = mk("div", "stage"), kp = mk("div", "kpis kpis3"), ctl = mk("div", "ctl"), info = mk("div", "info");
      kp.setAttribute("aria-live", "polite"); info.setAttribute("aria-live", "polite");
      host.append(bar, stage, kp, ctl, info);
      const fBtns = Object.keys(FAULTS).map((k) => { const b = btn(esc(FAULTS[k].ar)); b.addEventListener("click", () => { fault = k; draw(); }); bar.appendChild(b); return [k, b]; });
      slider(ctl, { label: "الإشعاع الشمسي", min: 100, max: 1200, step: 50, value: irr, fmt: (x) => x + " W/m²", on: (x) => { irr = x; draw(); } });
      slider(ctl, { label: "حرارة الخلية", min: -10, max: 85, step: 1, value: tc, fmt: (x) => x + " °C", on: (x) => { tc = x; draw(); } });
      function draw() {
        fBtns.forEach(([k, b]) => b.setAttribute("aria-pressed", k === fault ? "true" : "false"));
        const o = Object.assign({}, base, { irr, tcell: tc });
        const cur = ivModel(Object.assign({ fault }, o));
        const ref = fault === "none" ? null : ivModel(Object.assign({}, o, { fault: "none" }));
        const VM = Math.max(cur.Voc, ref ? ref.Voc : 0, base.voc * base.n) * 1.06;
        const IM = Math.max(cur.Isc, ref ? ref.Isc : 0, base.isc) * 1.18;
        const PM = Math.max(cur.mpp[2], ref ? ref.mpp[2] : 0, base.vmp * base.imp * base.n) * 1.18;
        stage.innerHTML = "";
        const svg = svgRoot(stage, 400, 300, `منحنى I-V: ${FAULTS[fault].ar}`);
        const gx = 46, gy = 22, gw = 306, gh = 210;
        const X = (V) => gx + (V / VM) * gw, YI = (I) => gy + gh - (I / IM) * gh, YP = (Pw) => gy + gh - (Pw / PM) * gh;
        R(svg, gx, gy, gw, gh, 4, "axbg");
        // grid + ticks
        const vStep = niceStep(VM / 5), iStep = niceStep(IM / 5), pStep = niceStep(PM / 5);
        for (let v = 0; v <= VM; v += vStep) { L(svg, X(v), gy, X(v), gy + gh, "grid"); T(svg, X(v), gy + gh + 14, fmtN(v), "xs mut"); }
        for (let i = 0; i <= IM; i += iStep) { L(svg, gx, YI(i), gx + gw, YI(i), "grid"); T(svg, gx - 5, YI(i) + 4, fmtN(i), "xs it", "r"); }
        for (let w = 0; w <= PM; w += pStep) T(svg, gx + gw + 5, YP(w) + 4, fmtN(w), "xs pt", "l");
        T(svg, gx + gw / 2, gy + gh + 31, "الجهد V", "xs mut");
        T(svg, gx - 6, gy - 8, "I (A)", "xs it b", "m");
        T(svg, gx + gw + 4, gy - 8, "P (W)", "xs pt b", "m");
        const path = (pts, Y, k) => { let d = ""; pts.forEach(([V, I], i) => { d += (i ? "L" : "M") + X(V).toFixed(1) + "," + Y(k ? V * I : I).toFixed(1); }); return d; };
        if (ref) { P(svg, path(ref.pts, YI, false), "ivref"); P(svg, path(ref.pts, YP, true), "pvref"); }
        P(svg, path(cur.pts, YP, true), "pvc");
        P(svg, path(cur.pts, YI, false), "ivc");
        // MPP
        const [mv, mi, mp] = cur.mpp;
        L(svg, X(mv), YI(mi), X(mv), gy + gh, "xh"); L(svg, gx, YI(mi), X(mv), YI(mi), "xh");
        C(svg, X(mv), YP(mp), 4.5, "pdot");
        C(svg, X(mv), YI(mi), 5.5, "dot");
        const lab = `MPP ${fmtN(mp)} W`, lw = textW(lab, 11.5) + 10;
        const lx = clamp(X(mv) - lw / 2, gx + 2, gx + gw - lw - 2), ly = Math.max(gy + 4, Math.min(YI(mi), YP(mp)) - 22);
        R(svg, lx, ly, lw, 15, 7.5, "mkbg mk-ok"); T(svg, lx + lw / 2, ly + 11, lab, "xs mkt");
        // Voc / Isc marks
        C(svg, X(cur.Voc), gy + gh, 3.5, "dot"); T(svg, Math.min(X(cur.Voc) - 4, gx + gw - 4), gy + gh - 8, "Voc", "xs b", "r");
        C(svg, gx, YI(cur.Isc), 3.5, "dot"); T(svg, gx + 6, YI(cur.Isc) - 6, "Isc", "xs b", "l");
        // legend
        const lg = G(svg, "");
        L(lg, 60, 290, 80, 290, "ivc"); T(lg, 84, 294, "I-V", "xs", "l");
        L(lg, 116, 290, 136, 290, "pvc"); T(lg, 140, 294, "P-V", "xs", "l");
        if (ref) { L(lg, 176, 290, 196, 290, "ivref"); T(lg, 200, 294, "سليم (للمقارنة)", "xs mut", "l"); }
        const d = (a, b) => (b ? ` <em class="${PX}${a < b * 0.97 ? "dn" : "eq"}">${a < b * 0.97 ? "▼" : "="}</em>` : "");
        kp.innerHTML = [
          ["Voc", `${f1(cur.Voc)} V`, d(cur.Voc, ref && ref.Voc)], ["Isc", `${f1(cur.Isc)} A`, d(cur.Isc, ref && ref.Isc)],
          ["Pmax", `${fmtN(mp)} W`, d(mp, ref && ref.mpp[2])], ["Vmp", `${f1(mv)} V`, ""], ["Imp", `${f1(mi)} A`, ""], ["FF", `${Math.round(cur.FF * 100)}%`, d(cur.FF, ref && ref.FF)],
        ].map(([t, v, x]) => `<div class="${PX}kpi ${PX}kpi-s"><span dir="ltr">${t}</span><b dir="ltr">${v}</b>${x ? `<small>${x}</small>` : ""}</div>`).join("");
        info.innerHTML = `<div class="${PX}ih"><strong>${esc(FAULTS[fault].ar)}</strong><span class="${PX}en" dir="ltr">${base.n > 1 ? base.n + " modules in series · " : ""}${irr} W/m² · ${tc} °C</span></div>
          <div class="${PX}sec ${PX}s-what"><p>${esc(FAULTS[fault].d)}</p></div>
          <p class="${PX}hint">${esc("نموذج تقريبي للتعليم. قارن القياس الحقيقي مع القيم المصحّحة للإشعاع والحرارة.")}</p>`;
      }
      draw();
    },
  });
  function niceStep(x) { const e = Math.pow(10, Math.floor(Math.log10(x))), f = x / e; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * e; }
  function fmtN(v) { return v >= 100 ? String(Math.round(v)) : v >= 10 ? String(Math.round(v)) : String(Math.round(v * 10) / 10); }
})();
