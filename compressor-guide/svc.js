/* iCOOL Service Pro — diagnosis, library, cases (loaded after the main page script; uses window.ICOOL) */
(function () {
"use strict";
const I = () => window.ICOOL;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/* ---------- vocabulary ---------- */
const DEVICES = {
  fridge: { ar: "براد / فريزر", sub: "منزلي وتجاري صغير", tone: "cold" },
  coldroom: { ar: "غرفة تبريد", sub: "تبريد وتجميد", tone: "cold" },
  ac: { ar: "مكيف", sub: "سبليت وإنفرتر", tone: "mid" },
  washer: { ar: "غسالة", sub: "أمامية وعلوية", tone: "heat" },
  solar: { ar: "طاقة شمسية", sub: "إنفرتر، بطاريات، ألواح", tone: "sun" },
};
const SYM = {
  fridge: { not_cooling: "لا يبرد", weak_cooling: "تبريد ضعيف", freezer_ok_fridge_warm: "الفريزر يبرد والبراد لا", compressor_not_starting: "الكمبروسير لا يشتغل", compressor_clicks: "يطقطق ويفصل", runs_nonstop: "يشتغل بلا توقف", short_cycling: "يشتغل ويفصل بسرعة", ice_buildup: "تراكم جليد", water_leak: "تسريب ماء", noise: "صوت غير طبيعي", high_amps: "أمبير عالي", trips_breaker: "يفصّل القاطع", frost_on_suction: "ثلج على خط السحب", light_or_fan_issue: "الضو / المروحة" },
  coldroom: { high_temp: "الحرارة مرتفعة", ice_evaporator: "جليد على المبخر", short_cycling: "يشتغل ويفصل بسرعة", high_head_pressure: "ضغط طرد عالي", low_suction: "ضغط سحب منخفض", not_defrosting: "لا يعمل ديفروست", controller_alarm: "إنذار على الكنترولر", compressor_not_starting: "الكمبروسير لا يشتغل", water_leak: "تسريب ماء", door_issue: "باب / عازل", runs_nonstop: "يشتغل بلا توقف" },
  ac: { not_cooling: "لا يبرد", weak_cooling: "تبريد ضعيف", not_heating: "لا يدفّي", ice_on_coil: "ثلج على الوحدة", water_leak_indoor: "تنقيط من الداخلي", outdoor_not_running: "الخارجي لا يشتغل", error_code: "كود على الشاشة", noise: "صوت غير طبيعي", trips_breaker: "يفصّل القاطع", bad_smell: "رائحة", compressor_not_starting: "الكمبروسير لا يشتغل", remote_not_working: "الريموت لا يستجيب" },
  washer: { not_draining: "لا تصرّف", not_spinning: "لا تعصر", not_filling: "لا تسحب ماء", door_locked: "الباب مقفول", leaking: "تسرّب ماء", noisy_spin: "صوت عالي بالعصر", not_heating: "لا تسخّن", not_starting: "لا تشتغل", error_code: "كود على الشاشة", vibration: "اهتزاز", stops_midcycle: "تتوقف بنص البرنامج", smell: "رائحة" },
};
const OBS = {
  fridge: [["refrigerant", "الفريون", "R600a"], ["voltage", "الجهد V", "220"], ["amps", "الأمبير A", "0.8"], ["suction_bar", "ضغط السحب bar", ""], ["cabinet_c", "حرارة البراد °C", ""], ["ambient_c", "حرارة الغرفة °C", ""]],
  coldroom: [["refrigerant", "الفريون", "R404A"], ["voltage", "الجهد V", ""], ["amps", "الأمبير A", ""], ["suction_bar", "ضغط السحب bar", ""], ["discharge_bar", "ضغط الطرد bar", ""], ["room_c", "حرارة الغرفة °C", ""], ["ambient_c", "الحرارة الخارجية °C", ""]],
  ac: [["refrigerant", "الفريون", "R410A"], ["voltage", "الجهد V", ""], ["amps", "الأمبير A", ""], ["suction_bar", "ضغط السحب bar", ""], ["return_air_c", "هواء راجع °C", ""], ["supply_air_c", "هواء خارج °C", ""], ["ambient_c", "الحرارة الخارجية °C", ""]],
  washer: [["voltage", "الجهد V", ""], ["water_pressure", "ضغط الماء", "ضعيف/جيد"], ["program", "البرنامج / المرحلة", ""], ["age_years", "عمر الجهاز (سنة)", ""]],
};
SYM.solar = { no_pv_input: "لا إنتاج من الألواح (PV 0 W)", low_yield: "إنتاج ضعيف", battery_not_charging: "البطارية لا تشحن", battery_drains_fast: "البطارية تفرغ بسرعة", bms_comm_error: "خطأ اتصال BMS", soc_inaccurate: "نسبة الشحن SOC غير دقيقة", inverter_overload_trip: "يفصل على حمل زائد", generator_disconnects: "يفصل / لا يقبل المولد", grid_disconnects: "يفصل عن الشبكة (الدولة)", iso_fault: "خطأ عزل ISO / تسريب أرضي", overheating: "حرارة عالية / المروحة", no_output: "لا يوجد خرج AC", trips_breaker: "يفصّل القاطع / RCD", ct_export: "يصدّر للشبكة رغم Zero export", noise: "صوت / طنين", error_code: "كود / إنذار على الشاشة" };
OBS.solar = [["pv_voc", "Voc الـ string V", ""], ["pv_w", "إنتاج PV W", ""], ["bat_v", "جهد البطارية V", "51.2"], ["soc", "SOC %", ""], ["ac_in_v", "جهد الدولة/المولد V", "230"], ["ac_in_hz", "تردد المولد Hz", "50"], ["load_w", "الحمل W", ""], ["inv_temp", "حرارة الإنفرتر/البطارية °C", ""]];
/* extra symptoms (merged into SYM) */
Object.assign(SYM.fridge, { door_seal: "عازل الباب لا يسكّر", bad_smell: "رائحة", display_error: "كود / إنذار على الشاشة", ice_maker: "صانع الثلج / الماء", hot_sides: "جوانب البراد حامية جداً", freezer_warm: "الفريزر لا يجمّد", overcooling: "يجمّد في قسم البراد", oil_stain: "بقعة زيت على الأنابيب", after_power_cut: "توقف بعد انقطاع كهرباء" });
Object.assign(SYM.coldroom, { oil_leak: "تسريب زيت", noise: "صوت غير طبيعي", trips_breaker: "يفصّل القاطع", fan_not_running: "مروحة المبخر لا تدور", condenser_fan: "مروحة المكثف لا تدور", hp_trip: "يفصل على HP", lp_trip: "يفصل على LP", frost_on_suction: "ثلج على خط السحب" });
Object.assign(SYM.ac, { indoor_fan_not_running: "مروحة الداخلي لا تدور", outdoor_fan_not_running: "مروحة الخارجي لا تدور", stops_after_minutes: "يشتغل دقائق ويفصل", louver: "الريشة لا تتحرك", ice_on_pipes: "ثلج على الأنابيب", high_amps: "أمبير عالي", inverter_low_freq: "إنفرتر لا يرفع", oil_on_flare: "زيت على الفلير", after_install: "بعد تركيب جديد" });
Object.assign(SYM.washer, { door_wont_lock: "الباب لا يقفل", detergent_left: "يبقى مسحوق بالدرج", clothes_wet: "الثياب تبقى مبلولة", drum_not_turning: "الحلة لا تدور", burning_smell: "رائحة حريق", trips_breaker: "تفصّل القاطع", display_dead: "الشاشة مطفية", foam: "رغوة زائدة" });
const CAUSES = {
  fridge: ["ريليه / PTC تالف", "أوفرلود تالف", "مكثف بدء / تشغيل", "ملفات الكمبروسير (قصر / فتح / أرضي)", "كمبروسير ضعيف (صمامات)", "نقص فريون / تسريب", "انسداد كابيليري", "رطوبة بالدارة / فلتر مسدود", "ترموستات تالف", "سخان الديفروست", "حساس ديفروست / بايمتال", "تايمر أو بورد الديفروست", "مروحة المبخر", "مروحة المكثف", "مكثف (condenser) متسخ", "عازل الباب", "بورد الإنفرتر", "جهد منخفض / مشكلة كهرباء", "حساس حرارة NTC", "Damper تالف"],
  coldroom: ["نقص فريون / تسريب", "TXV / صمام التمدد", "فلتر مسدود", "مكثف متسخ / مروحة المكثف", "مروحة المبخر", "سخانات الديفروست", "كنترولر / حساس", "كونتاكتور", "حماية HP / LP", "كمبروسير ضعيف", "عزل / باب الغرفة", "حمل زائد / بضاعة ساخنة", "صولونويد", "زيت محبوس / عودة الزيت", "شحنة زائدة"],
  ac: ["نقص فريون / تسريب", "مكثف الكمبروسير", "مكثف مروحة الخارجي", "فلتر / مبخر متسخ", "كونتاكتور", "بورد الداخلي", "بورد الخارجي / IPM", "حساس حرارة NTC", "كمبروسير", "صمام 4 اتجاه", "EEV / صمام إلكتروني", "تصريف مسدود", "كابل الاتصال", "جهد منخفض / كهرباء", "مكثف خارجي متسخ", "شحنة زائدة", "موتور المروحة"],
  washer: ["مضخة التصريف", "فلتر المضخة مسدود", "صمام المياه", "حساس المستوى / بريسوستات", "قفل الباب", "فحمات الموتور", "الموتور / التاكو", "السير", "البيليات (رولمان) / الجوان", "السخان", "حساس NTC", "البورد", "خرطوم / جوان الباب", "اختلال توازن الحمولة", "الماصّات / السوست", "Hall sensor (Direct Drive)"],
};
CAUSES.solar = ["إعدادات الإنفرتر (نوع البطارية / وضع العمل)", "اتصال BMS (كابل / بروتوكول / DIP)", "بطارية / خلايا غير متوازنة", "String مفتوح / MC4 محروق", "قطبية معكوسة", "Voc أعلى من حد الإنفرتر (برد)", "خطأ عزل ISO (ماء / كابل مقشور)", "تظليل / أوساخ / توجيه خاطئ", "تردد أو جهد المولد خارج الحدود", "مولد / اشتراك صغير على الشحن + الحمل", "CT معكوس أو بمكان خاطئ", "حمل زائد / تيار إقلاع (مكيف، مضخة)", "حرارة عالية / مروحة الإنفرتر", "Neutral-Earth / RCD", "برّاغي / وصلات بطارية سائبة", "عطل داخلي (بورد / IGBT)", "Firmware"];
const ONSET = ["فجأة", "تدريجياً خلال أيام", "بعد انقطاع / رجوع الكهرباء", "بعد تبديل اشتراك / مولد", "بعد تصليح سابق", "بعد نقل الجهاز", "بعد تركيب جديد", "بعد عاصفة / صاعقة", "متقطع (يجي ويروح)"];
const CHECKS = {
  fridge: ["قياس الجهد", "قياس الأمبير", "فحص ملفات الكمبروسير C-S-R", "فحص العزل (Megger)", "فحص الريليه / PTC", "فحص الأوفرلود", "فحص المكثف µF", "تركيب ساعة ضغط", "فحص التسريب", "فحص الترموستات", "فحص سخان الديفروست", "فحص حساس الديفروست", "فحص المراوح", "تنظيف المكثف"],
  coldroom: ["قياس الجهد", "قياس الأمبير", "ساعات الضغط (سحب وطرد)", "Superheat", "Subcooling", "فحص الكنترولر وإعداداته", "فحص سخانات الديفروست", "فحص المراوح", "فحص الكونتاكتور", "فحص التسريب", "تنظيف المكثف", "فحص الصولونويد"],
  ac: ["قياس الجهد", "قياس الأمبير", "ساعة الضغط", "فحص المكثفات µF", "فحص حساسات NTC", "تنظيف الفلاتر", "فحص التصريف", "فحص كابل الاتصال", "فحص التسريب", "قراءة كود العطل", "فحص مروحة الخارجي", "فحص الكونتاكتور"],
  washer: ["قياس الجهد", "فحص فلتر المضخة", "فحص المضخة", "فحص صمام المياه", "فحص حساس المستوى", "فحص قفل الباب", "فحص الموتور / الفحمات", "فحص السخان", "فحص NTC", "وضع الاختبار (Test mode)", "فحص السير", "فحص البيليات"],
};
CHECKS.solar = ["قراءة الكود وسجل الأعطال", "قياس Voc لكل string", "قياس Isc / تيار الـ string (clamp DC)", "فحص العزل (Insulation test)", "قياس جهد البطارية عند الإنفرتر والبطارية", "فحص اتصال BMS (CAN/RS485)", "مراجعة إعدادات البطارية ووضع العمل", "قياس جهد وتردد المولد", "فحص اتجاه CT", "فحص MC4 والكابلات (حرارة / حروق)", "شد براغي البطارية والـ busbar", "فحص الـ SPD والفيوزات gPV", "قياس الحمل الفعلي", "فحص التأريض و N-PE", "تحديث Firmware"];
const REFS = ["R600a", "R134a", "R290", "R22", "R404A", "R410A", "R32", "R407C", "R448A", "R449A", "R507A", "R12 (قديم)"];
const COLD_BRANDS = ["Copeland (Emerson)", "Danfoss / Maneurop", "Bitzer", "Tecumseh", "Embraco", "Secop", "Frascold", "Dorin", "L'Unite Hermetique", "Highly", "Kulthorn", "Refcomp", "Zanotti", "Daikin", "Mitsubishi", "Carrier"];
const COLD_UNITS = ["Condensing unit — hermetic reciprocating", "Condensing unit — scroll", "Condensing unit — semi-hermetic", "Monoblock (Plug-in)", "Split system", "Rack / multi-compressor", "Inverter condensing unit"];
const COLD_CTRL = ["Dixell XR (XR06/XR20/XR60…)", "Eliwell IC/ID (ID974, IC912…)", "Carel ir33 / easy", "Danfoss ERC / AK-CC", "Evco", "Pego", "Coolmate / TEC", "ميكانيكي (ترموستات + تايمر)"];

/* ---------- searchable dropdown (combobox) ---------- */
const CB = {};
const normA = (s) => String(s || "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[\s\-_./()·,،]/g, "");
// cfg: {id, label, items:[{v,l,s,g}], value (string|array), multi, free, ph, dir, onChange}
function cbHTML(cfg) {
  CB[cfg.id] = cfg;
  if (cfg.multi && !Array.isArray(cfg.value)) cfg.value = cfg.value ? [cfg.value] : [];
  const lab = (v) => { const it = cfg.items.find((x) => x.v === v); return it ? it.l : v; };
  return `<div class="field cb${cfg.multi ? " multi" : ""}" data-cb="${cfg.id}">
    ${cfg.label ? `<label for="cb-${cfg.id}">${cfg.label}</label>` : ""}
    ${cfg.multi ? `<div class="cb-sel">${cfg.value.map((v) => `<span class="cb-tag">${esc(lab(v))}<button type="button" data-cb-rm="${esc(v)}" aria-label="إزالة">×</button></span>`).join("")}</div>` : ""}
    <div class="cb-box"><input id="cb-${cfg.id}" class="cb-in" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="cbl-${cfg.id}" autocomplete="off"
      ${cfg.dir ? `dir="${cfg.dir}"` : ""} value="${cfg.multi ? "" : esc(cfg.value ? lab(cfg.value) : "")}" placeholder="${esc(cfg.ph || "اكتب للبحث أو اختر…")}">
      ${!cfg.multi && cfg.value ? `<button type="button" class="cb-x" aria-label="مسح">×</button>` : ""}<button type="button" class="cb-tg" tabindex="-1" aria-label="فتح القائمة">▾</button></div>
    <ul class="cb-list" id="cbl-${cfg.id}" role="listbox" hidden></ul></div>`;
}
function cbBind(root) {
  $$("[data-cb]", root).forEach((wrap) => {
    const cfg = CB[wrap.dataset.cb]; if (!cfg) return;
    const inp = $(".cb-in", wrap), list = $(".cb-list", wrap); let act = -1, shown = [];
    const set = (v) => {
      if (cfg.multi) { if (!cfg.value.includes(v)) cfg.value.push(v); inp.value = ""; drawSel(); }
      else { cfg.value = v; const it = cfg.items.find((x) => x.v === v); inp.value = it ? it.l : v; close(); }
      cfg.onChange && cfg.onChange(cfg.value, cfg);
    };
    const drawSel = () => { const s = $(".cb-sel", wrap); if (!s) return; const lab = (v) => (cfg.items.find((x) => x.v === v) || { l: v }).l;
      s.innerHTML = cfg.value.map((v) => `<span class="cb-tag">${esc(lab(v))}<button type="button" data-cb-rm="${esc(v)}" aria-label="إزالة">×</button></span>`).join("");
      $$("[data-cb-rm]", s).forEach((b) => b.addEventListener("click", () => { cfg.value = cfg.value.filter((x) => x !== b.dataset.cbRm); drawSel(); cfg.onChange && cfg.onChange(cfg.value, cfg); })); };
    const close = () => { list.hidden = true; inp.setAttribute("aria-expanded", "false"); act = -1; };
    const open = (all) => {
      const q = all ? "" : normA(inp.value);
      const toks = q ? [q] : [];
      const sel = cfg.multi ? cfg.value : [];
      shown = cfg.items.filter((x) => !sel.includes(x.v) && (!toks.length || toks.every((t) => normA(x.l + " " + (x.s || "") + " " + x.v + " " + (x.k || "")).includes(t)))).slice(0, 80);
      const raw = inp.value.trim();
      const exact = raw && cfg.items.some((x) => normA(x.l) === normA(raw) || normA(x.v) === normA(raw));
      let html = "", g = null;
      if (cfg.free && raw && !exact) html += `<li role="option" class="cb-opt free" data-i="-2"><b>استخدم: «${esc(raw)}»</b></li>`;
      shown.forEach((x, i) => { if (x.g && x.g !== g) { g = x.g; html += `<li class="cb-g" role="presentation">${esc(g)}</li>`; }
        html += `<li role="option" class="cb-opt" data-i="${i}" id="cbo-${cfg.id}-${i}"><span>${esc(x.l)}</span>${x.s ? `<small>${esc(x.s)}</small>` : ""}</li>`; });
      if (!html) html = `<li class="cb-empty">${cfg.free ? "اكتب القيمة كما هي" : "لا نتائج"}</li>`;
      list.innerHTML = html; list.hidden = false; inp.setAttribute("aria-expanded", "true"); act = -1;
      $$(".cb-opt", list).forEach((li) => li.addEventListener("mousedown", (e) => { e.preventDefault(); pick(+li.dataset.i); }));
    };
    const pick = (i) => { if (i === -2) set(inp.value.trim()); else if (shown[i]) set(shown[i].v); if (cfg.multi) open(true); };
    const mv = (d) => { const opts = $$(".cb-opt", list); if (!opts.length) return; act = (act + d + opts.length) % opts.length; opts.forEach((o, k) => o.classList.toggle("act", k === act)); opts[act].scrollIntoView({ block: "nearest" }); };
    inp.addEventListener("focus", () => open(!cfg.multi && !!cfg.value));
    inp.addEventListener("input", () => { if (!cfg.multi && cfg.free) { cfg.value = inp.value.trim(); cfg.onInput && cfg.onInput(cfg.value, cfg); } open(false); });
    inp.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); list.hidden ? open(true) : mv(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); mv(-1); }
      else if (e.key === "Enter") { e.preventDefault(); const o = $$(".cb-opt", list)[act] || $$(".cb-opt:not(.free)", list)[0] || $$(".cb-opt", list)[0]; if (o) pick(+o.dataset.i); else if (cfg.free && inp.value.trim()) set(inp.value.trim()); }
      else if (e.key === "Escape") close();
      else if (e.key === "Backspace" && cfg.multi && !inp.value && cfg.value.length) { cfg.value.pop(); drawSel(); cfg.onChange && cfg.onChange(cfg.value, cfg); }
    });
    inp.addEventListener("blur", () => setTimeout(() => { close(); if (!cfg.multi && !cfg.free) { const it = cfg.items.find((x) => x.v === cfg.value); inp.value = it ? it.l : ""; } }, 120));
    $(".cb-tg", wrap).addEventListener("click", () => { if (list.hidden) { inp.focus(); open(true); } else close(); });
    const x = $(".cb-x", wrap); if (x) x.addEventListener("click", () => { cfg.value = ""; inp.value = ""; x.remove(); cfg.onChange && cfg.onChange("", cfg); inp.focus(); });
    drawSel();
  });
}
const cbVal = (id) => (CB[id] ? CB[id].value : "");

const KIND = { procedure: "إجراء", troubleshooting: "تشخيص أعطال", installation: "تركيب", checklist: "قائمة فحص", reference: "مرجع" };
const icon = (d) => ({
  fridge: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="12" y="4" width="24" height="40" rx="4" fill="none" stroke="currentColor" stroke-width="3"/><path d="M12 18h24M17 10v4M17 24v8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  coldroom: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 42V16l18-10 18 10v26z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><rect x="17" y="24" width="14" height="18" fill="none" stroke="currentColor" stroke-width="3"/><path d="M24 11v8M20.5 13l7 4M27.5 13l-7 4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  ac: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="4" y="10" width="40" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="3"/><path d="M10 21h28M14 32c0 4-3 4-3 8M24 32c0 4-3 4-3 8M34 32c0 4-3 4-3 8" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"/></svg>',
  washer: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="4" width="32" height="40" rx="4" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="27" r="10" fill="none" stroke="currentColor" stroke-width="3"/><path d="M14 11h6M32 11h2" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M18 28c3 2 9 2 12-2" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>',
  solar: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="13" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M13 2v2M13 20v2M3 12h2M21 12h2M6 5l1.4 1.4M18.6 17.6 20 19M6 19l1.4-1.4M18.6 6.4 20 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M20 26h24l-4 14H16z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M32 26l-2 14M19 33h23" stroke="currentColor" stroke-width="2.2"/><path d="M29 40v5M24 45h10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  general: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M30 6a10 10 0 0 0-9 14L7 34a4 4 0 0 0 6 6l14-14a10 10 0 0 0 14-9l-6 6-6-2-2-6z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>',
}[d] || "");

/* ---------- state ---------- */
let KB = null, ready = false, TAB = "diag";
const F = { device: "", brand: "", series: "", checks: [], hyps: [], model: "", error_code: "", symptoms: new Set(), obs: {}, description: "", hypotheses: "", photo: null };
let CUR = null; // current case {id, result, research, archive, library, log, status}

async function loadKB() {
  if (KB) return KB;
  try {
    const r = await fetch("kb.enc", { cache: "no-cache" }); if (!r.ok) throw 0;
    const enc = await r.json();
    const k = await crypto.subtle.importKey("raw", b64d(I().DK), "AES-GCM", false, ["decrypt"]);
    const gz = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64d(enc.iv) }, k, b64d(enc.ct));
    const st = new Blob([gz]).stream().pipeThrough(new DecompressionStream("gzip"));
    KB = JSON.parse(await new Response(st).text());
  } catch (e) { KB = { guides: [], codes: [], models: [], ptables: null }; }
  return KB;
}
const guide = (id) => (KB && KB.guides || []).find((g) => g.id === id);
/* ---------- cross-links between sections (guides ↔ field cases ↔ codes ↔ lessons ↔ models) ---------- */
let XL = null;
const XL_STOP = new Set(["العطل", "عطل", "الجهاز", "جهاز", "الفني", "المعلم", "بعد", "قبل", "عند", "على", "الى", "إلى", "التي", "الذي", "هذا", "هذه", "ذلك", "كان", "يكون", "تكون", "عندما", "حتى", "بين", "فقط", "ثم", "مثل", "او", "أو", "غير", "كل", "عدم", "حالة", "الحالة", "السبب", "سبب", "يتم", "دون", "لان", "لأن", "اذا", "إذا", "with", "from", "that", "this", "unit", "the", "and"]);
const xlWords = (s) => String(s || "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3 && !XL_STOP.has(w)).map((w) => w.length > 5 && w.startsWith("ال") ? w.slice(2) : w);
const XL_BSTOP = new Set(["generic", "others", "and", "general", "electric", "per", "model"]);
const xlBrand = (b) => new Set(String(b || "").toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 1 && !XL_BSTOP.has(t)));
const xlBrandHit = (a, b) => { const A = xlBrand(a), B = xlBrand(b); for (const t of A) if (B.has(t)) return true; return false; };
// error-code tokens from free text: "P4 / PC 04", "EC 52 (قديماً F2 / F1)", "E17/F17 في Bosch" → P4, PC04, EC52, F2, F1, E17, F17
function xlCodes(s) {
  const out = new Set();
  String(s || "").split(/[\/,;()|،]|\s(?=[^\x00-\x7F])|(?<=[^\x00-\x7F])\s/).forEach((p) => {
    const k = p.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (k && k.length <= 5 && /\d/.test(k)) out.add(k);
  });
  return out;
}
function xlIndex() {
  if (XL && XL.kb === KB) return XL;
  const guides = KB.guides || [], df = new Map();
  // weighted bag of words: title ×3, tags ×2, summary/mistakes ×1
  const gw = guides.map((g) => { const w = new Map(); const add = (s, k) => xlWords(s).forEach((t) => w.set(t, Math.max(w.get(t) || 0, k)));
    add(`${g.summary_ar} ${(g.common_mistakes_ar || []).join(" ")}`, 1); add((g.tags_ar || []).join(" "), 2); add(g.title_ar, 3);
    w.forEach((_, t) => df.set(t, (df.get(t) || 0) + 1)); return w; });
  const idf = (t) => Math.log(1 + guides.length / (df.get(t) || guides.length));
  const lessonsByGuide = new Map();
  (KB.courses || []).forEach((c) => (c.lessons || []).forEach((l) => (l.guide_refs || []).forEach((gid) => { if (!lessonsByGuide.has(gid)) lessonsByGuide.set(gid, []); lessonsByGuide.get(gid).push({ c: c.id, l: l.id, t: l.title_ar, ct: c.title_ar }); })));
  const field = (KB.field || []).map((x) => { const w = new Map(); xlWords(`${x.symptom_ar} ${x.misleading_ar} ${(x.parts || []).join(" ")}`).forEach((t) => w.set(t, 1)); xlWords(x.root_cause_ar).forEach((t) => w.set(t, 2)); return { x, w, k: xlCodes(x.code) }; });
  const codes = (KB.codes || []).map((x, i) => ({ x, i, k: xlCodes(x.c) }));
  XL = { kb: KB, guides, gw, idf, lessonsByGuide, field, codes };
  return XL;
}
const xlScore = (A, B, idf) => { let s = 0; for (const [t, a] of A) { const b = B.get(t); if (b) s += idf(t) * a * b; } return s; };
// guides most related to a piece of text on the same device (general guides allowed)
function relGuides(dev, text, n = 2, min = 12) {
  const X = xlIndex(), W = text instanceof Map ? text : new Map(xlWords(text).map((t) => [t, 1]));
  return X.guides.map((g, i) => ({ g, s: (g.domain === dev ? 1 : g.domain === "general" && dev !== "solar" ? 0.7 : 0) * xlScore(W, X.gw[i], X.idf) }))
    .filter((o) => o.s >= min).sort((a, b) => b.s - a.s).slice(0, n).map((o) => o.g);
}
function relLessons(guideIds, n = 3) {
  const X = xlIndex(), seen = new Set(), out = [];
  (guideIds || []).forEach((id) => (X.lessonsByGuide.get(id) || []).forEach((l) => { if (!seen.has(l.l)) { seen.add(l.l); out.push(l); } }));
  return out.slice(0, n);
}
function relFieldForGuide(g, n = 3, min = 20) {
  const X = xlIndex(), i = X.guides.indexOf(g); if (i < 0) return [];
  return X.field.filter((f) => f.x.d === g.domain).map((f) => ({ x: f.x, s: xlScore(f.w, X.gw[i], X.idf) }))
    .filter((o) => o.s >= min).sort((a, b) => b.s - a.s).slice(0, n).map((o) => o.x);
}
// a code and a field case match when they share a code token on the same device, and the brand matches
// (or the field case is brand-less and the code token is specific, 3+ chars)
const xlCodeMatch = (fx, fk, cx, ck) => {
  if (fx.d !== cx.d) return false;
  let hit = ""; for (const t of fk) if (ck.has(t)) { hit = t; break; }
  if (!hit) return false;
  return xlBrandHit(fx.b, cx.b) || (!xlBrand(fx.b).size && hit.length >= 3);
};
function relFieldForCode(cx, n = 3) { const X = xlIndex(), ck = xlCodes(cx.c); return X.field.filter((f) => xlCodeMatch(f.x, f.k, cx, ck)).slice(0, n).map((f) => f.x); }
function relCodesForField(fx, n = 4) { const X = xlIndex(), fk = xlCodes(fx.code); if (!fk.size) return []; return X.codes.filter((c) => xlCodeMatch(fx, fk, c.x, c.k)).slice(0, n).map((c) => c.x); }
function xlForField(x) {
  const X = xlIndex(), f = X.field.find((o) => o.x === x); const gs = relGuides(x.d, f ? f.w : `${x.symptom_ar} ${x.root_cause_ar}`);
  return xlBlock({ guides: gs, lessons: relLessons(gs.map((g) => g.id), 2), codes: relCodesForField(x, 3) });
}
function famCodeCount(f) { return (KB.codes || []).filter((c) => c.d === f.d && xlBrandHit(f.b, c.b)).length; }
function famFieldCount(f) { return (KB.field || []).filter((x) => x.d === f.d && xlBrandHit(f.b, x.b)).length; }
// one compact "related" block; buttons are handled by bindXL()
function xlBlock(o) {
  const g = (o.guides || []).filter(Boolean), l = o.lessons || [], fc = o.field || [], cd = o.codes || [];
  if (!g.length && !l.length && !fc.length && !cd.length) return "";
  const row = (t, items) => items.length ? `<div class="xl-row"><span class="stat">${t}</span><div class="bar">${items.join("")}</div></div>` : "";
  return `<div class="xl"><b>🔗 مرتبط بهذا</b>
    ${row("📘 أدلة:", g.map((x) => `<button class="btn ghost sm" type="button" data-xguide="${esc(x.id)}">${esc(x.title_ar)}</button>`))}
    ${row("🎓 دروس:", l.map((x) => `<button class="btn ghost sm" type="button" data-xlesson="${esc(x.c)}|${esc(x.l)}">${esc(x.t)}</button>`))}
    ${row("🧩 حالات ميدانية:", fc.map((x) => `<button class="btn ghost sm" type="button" data-xfield="${esc(x.id)}">${esc(x.b)}${x.code ? " · " + esc(String(x.code).slice(0, 18)) : ""} — ${esc(String(x.root_cause_ar || "").slice(0, 48))}…</button>`))}
    ${row("⚠️ أكواد:", cd.map((x) => `<button class="btn ghost sm" type="button" data-xcode="${esc(x.d)}|${esc(x.c)}|${esc(x.b)}"><span class="mono" dir="ltr">${esc(x.c)}</span> ${esc(x.b)} — ${esc(String(x.t || "").slice(0, 40))}</button>`))}
  </div>`;
}
function bindXL(root) {
  if (!root || root.dataset.xlb) return; root.dataset.xlb = "1";
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-xguide],[data-xlesson],[data-xfield],[data-xcode],[data-xfam],[data-xparts],[data-xpart]"); if (!b || !root.contains(b)) return;
    if (b.dataset.xpart) { if (window.PARTS) window.PARTS.openPart(b.dataset.xpart, { brand: F.brand || "", model: F.model || "" }); return; }
    if (b.dataset.xparts) { const [d, br] = b.dataset.xparts.split("|"); const mi = document.getElementById("wz-model"); I().closeSheet(); if (window.PARTS) window.PARTS.open(d, br, (mi && mi.value) || ""); LIBF = { ...LIBF, sec: "parts" }; setTab("lib"); return; }
    if (b.dataset.xguide) { openGuide(b.dataset.xguide); return; }
    if (b.dataset.xlesson) { const [c, l] = b.dataset.xlesson.split("|"); I().closeSheet(); if (window.ACAD && window.ACAD.open) window.ACAD.open(c, l); return; }
    if (b.dataset.xfield) { I().closeSheet(); LIBF = { ...LIBF, sec: "field", dev: "", q: "", fid: b.dataset.xfield }; setTab("lib"); return; }
    if (b.dataset.xcode) { const [d, c, br] = b.dataset.xcode.split("|"); I().closeSheet(); LIBF = { ...LIBF, sec: "codes", dev: d, q: c, cb: br, fid: "" }; setTab("lib"); return; }
    if (b.dataset.xfam) { const [d, br, k] = b.dataset.xfam.split("|"); I().closeSheet(); LIBF = { ...LIBF, sec: k, dev: d, q: "", cb: br, fid: "" }; setTab("lib"); }
  });
}
const sub = () => ({ code: I().CODE, device: I().DEV });
const ERR = { quota: "وصلت للحد اليومي لعمليات الذكاء الاصطناعي. حاول غداً.", denied: "انتهى اشتراكك أو تغيّر الكود. أعد الدخول.", ai_setup: "محرك التشخيص غير مفعّل بعد (مفتاح OpenAI). تواصل مع iCOOL.", ai_busy: "خدمة الذكاء الاصطناعي مشغولة الآن. أعد المحاولة بعد دقيقة.", parse: "لم نتمكن من قراءة رد المهندس. أعد المحاولة.", device: "اختر نوع الجهاز.", server: "خطأ في الخادم. أعد المحاولة." };
const errTxt = (j) => ERR[j && j.err] || "تعذّر الاتصال. تحقّق من الإنترنت.";

/* ---------- tabs ---------- */
function setTab(t) {
  TAB = t;
  $$(".svc-tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === t)));
  $("#cmp-ctrl").hidden = t !== "cmp"; $("#tab-cmp").hidden = t !== "cmp";
  ["diag", "lib", "cases", "acad"].forEach((x) => { const n = $("#tab-" + x); if (n) n.hidden = x !== t; });
  if (t === "acad" && window.ACAD) window.ACAD.render();
  if (t === "lib") renderLib(); if (t === "cases") renderCases(); if (t === "diag" && !CUR) { if (DMODE === "wizard") renderWizard(); else renderFind(); }
  try { localStorage.setItem("icool_tab", t); } catch (e) {}
  window.scrollTo({ top: 0 });
}

/* ================= «شخّص»: one search over codes, field cases, platform cases, guides and models ================= */
let DMODE = "find"; // "find" (search page) | "wizard" (AI engineer form)
const FQ = { q: "", dev: "", P: null, plat: null, platKey: "" };
const nrm = (s) => normA(String(s || "").replace(/[\u064B-\u0652\u0640]/g, ""));
const DEV_W = { solar: ["طاقهشمسيه", "الطاقهالشمسيه", "سولار", "انفرترشمسي", "الواحشمسيه", "بطاريهليثيوم", "solar", "deye", "felicity", "growatt", "pylontech"], fridge: ["براد", "فريزر", "ثلاجه", "تلاجه", "fridge", "freezer", "refrigerator"], coldroom: ["غرفهتبريد", "غرفهتجميد", "برادغرفه", "كولدروم", "coldroom", "walkin"], ac: ["مكيف", "سبليت", "تكييف", "كونديشن", "split", "ac", "aircon"], washer: ["غساله", "washer", "washing"] };
const BR_AR = { "الجي": "LG", "سامسونج": "Samsung", "سامسونغ": "Samsung", "بيكو": "Beko", "ميديا": "Midea", "ميدي": "Midea", "جري": "Gree", "غري": "Gree", "قري": "Gree", "بوش": "Bosch", "سيمنز": "Siemens", "ويرلبول": "Whirlpool", "اريستون": "Ariston", "اندسيت": "Indesit", "هايير": "Haier", "دايكن": "Daikin", "ميتسوبيشي": "Mitsubishi", "توشيبا": "Toshiba", "هيتاشي": "Hitachi", "شارب": "Sharp", "باناسونيك": "Panasonic", "فستل": "Vestel", "كاندي": "Candy", "هوفر": "Hoover", "الكترولوكس": "Electrolux", "تيسيال": "TCL", "كارير": "Carrier", "يورك": "York", "دانفوس": "Danfoss", "ديكسل": "Dixell", "اليويل": "Eliwell", "كوبلاند": "Copeland", "امبراكو": "Embraco", "تيكومسيه": "Tecumseh", "سيكوب": "Secop", "هايسنس": "Hisense", "جنرال": "General", "كارل": "Carel", "زانوسي": "Zanussi", "دايو": "Daewoo", "كونكورد": "Concord", "اوكس": "AUX", "تكنو": "Tekno" };
// colloquial Lebanese/Arabic → symptom keys per device (matched on normalised text without spaces)
const SYM_W = [
  [{ solar: "battery_not_charging" }, ["مابيشحن", "مايشحن", "ماعميشحن", "البطاريهمابتشحن", "البطاريهماعمتشحن", "لايشحن"]],
  [{ solar: "no_pv_input" }, ["الالواحمابتعطي", "الالواحماعمتعطي", "مافيطاقه", "مافيانتاج", "الطاقهصفر", "pv0"]],
  [{ solar: "low_yield" }, ["انتاجضعيف", "الانتاجقليل", "عمتعطيشوي", "الطاقهضعيفه"]],
  [{ solar: "generator_disconnects" }, ["مابيقبلالمولد", "مابيسحبعالمولد", "بيفصلعالمولد", "المولدبيفصل", "مابيشتغلعالاشتراك", "بيفصلعالاشتراك"]],
  [{ solar: "inverter_overload_trip" }, ["حملزائد", "اوفرلود", "overload", "بيفصلعالحمل"]],
  [{ solar: "battery_drains_fast" }, ["البطاريهبتخلصبسرعه", "البطاريهبتفضى", "مابتطولالبطاريه", "بتخلصبسرعه"]],
  [{ solar: "bms_comm_error" }, ["bms", "اتصالالبطاريه", "مابيقرالبطاريه", "مابيقرأالبطاريه"]],
  [{ fridge: "not_cooling", ac: "not_cooling", coldroom: "high_temp" }, ["مايبرد", "لايبرد", "ماعميبرد", "مشعميبرد", "مابيبرد", "مابرد", "مشمبرد", "ماعمبيبرد", "مابيبرّد", "سخن", "دافي", "حرارهمرتفعه"]],
  [{ fridge: "weak_cooling", ac: "weak_cooling", coldroom: "high_temp" }, ["تبريدضعيف", "تبريدخفيف", "بيبردشوي", "ضعيفبالتبريد", "مابيبردمنيح", "مشعميبردمنيح"]],
  [{ washer: "not_filling" }, ["ماعمتعبي", "ماتعبي", "لاتعبي", "لاتعبئ", "لاتسحبماء", "ماعمتسحبمي", "ماتسحبمي", "ماعمتفوتمي", "مابتعبي", "ماعمتاخدمي", "تعبيءبطيء", "بتعبيبطيء"]],
  [{ washer: "not_draining" }, ["ماعمتصرف", "لاتصرف", "ماتصرف", "مابتصرف", "ماعمتفضي", "المييبقى", "الميبتبقى", "ماعمتطلعالمي", "تصريف"]],
  [{ washer: "not_spinning" }, ["ماعمتعصر", "لاتعصر", "ماتعصر", "مابتعصر", "ماعمتنشف", "عصر"]],
  [{ washer: "door_locked" }, ["البابمسكر", "البابمقفول", "البابماعميفتح", "البابلايفتح", "البابمابيفتح", "قفلالباب"]],
  [{ washer: "leaking", fridge: "water_leak", coldroom: "water_leak", ac: "water_leak_indoor" }, ["تسريب", "عمتنقط", "بتنقط", "تنقيط", "عميسرب", "بيسرب", "ميعالارض", "نقطمي", "عمينقط", "بينقط", "تسرب"]],
  [{ washer: "noisy_spin", fridge: "noise", ac: "noise", coldroom: "noise" }, ["صوت", "طقطقه", "ضجه", "عميزعق", "عميطقطق", "ضجيج"]],
  [{ fridge: "ice_buildup", ac: "ice_on_coil", coldroom: "ice_evaporator" }, ["ثلج", "جليد", "تلج", "صقيع", "متلج", "مثلج"]],
  [{ fridge: "compressor_not_starting", ac: "compressor_not_starting", coldroom: "compressor_not_starting" }, ["الكباسمايشتغل", "الكباسمابيشتغل", "الكمبروسيرمابيشتغل", "الكمبروسيرلايشتغل", "ماعميقلع", "مابيقلع", "الكباسمابيدور", "الموتورمابيشتغل", "الكباسلايعمل"]],
  [{ fridge: "trips_breaker", ac: "trips_breaker", coldroom: "trips_breaker", washer: "trips_breaker" }, ["يفصلالقاطع", "بيفصلالقاطع", "عميقطعالديجنتير", "ديجنتير", "يفصلالفيوز", "يضربالقاطع", "عميوقعالقاطع", "بيوقعالقاطع", "بيقطعالكهربا", "بيقطعالاشتراك"]],
  [{ fridge: "short_cycling", coldroom: "short_cycling" }, ["يشتغلويفصل", "بيشتغلوبيطفي", "يقطعويرجع", "بيشتغلوبيفصل", "بيقلعوبيفصل"]],
  [{ fridge: "runs_nonstop", coldroom: "runs_nonstop" }, ["مابيفصل", "مايفصل", "ماعميفصل", "شغالعلطول", "لايتوقف", "مابيطفي"]],
  [{ washer: "not_heating", ac: "not_heating" }, ["ماعمتسخن", "لاتسخن", "ماتسخن", "مابتسخن", "مابيدفي", "لايدفي", "ماعميدفي", "مابيشوب"]],
  [{ washer: "not_starting" }, ["ماعمتشتغل", "لاتشتغل", "ماتشتغل", "مابتشتغل", "مطفيه", "ماعمتضوي", "ميته"]],
  [{ ac: "outdoor_not_running" }, ["الخارجيمايشتغل", "البرانيمابيشتغل", "الخارجيمابيشتغل", "البرانيمايشتغل", "الوحدهالخارجيهلا"]],
  [{ fridge: "after_power_cut" }, ["بعدانقطاع", "بعدماقطعت", "مولد", "اشتراك", "رجعتالكهربا", "بعدالكهربا"]],
  [{ fridge: "freezer_ok_fridge_warm" }, ["الفريزربيبردوالبرادلا", "الفريزرمنيحوالبراد", "الفريزرعميبردوالبراد"]],
  [{ fridge: "freezer_warm" }, ["الفريزرمابيجمد", "الفريزرمايجمد", "الفريزرلايجمد", "الفريزرماعميجمد"]],
];
let FBR = null;
function brandList() {
  if (FBR && FBR.kb === KB) return FBR.list;
  const s = new Map(); const add = (b) => String(b || "").split(/\s*[\/,(]\s*/).forEach((p) => { p = p.trim(); if (p.length >= 2 && !/generic|others|^per$/i.test(p)) s.set(p.toLowerCase(), s.get(p.toLowerCase()) || p); });
  (KB.brands || []).forEach((x) => add(x.b)); (KB.families || []).forEach((x) => add(x.b)); (KB.codes || []).forEach((x) => add(x.b)); (KB.field || []).forEach((x) => add(x.b));
  FBR = { kb: KB, list: s }; return s;
}
const codeToks = (s) => new Set(String(s || "").toUpperCase().split(/[\/,;()|،\s]+/).map((p) => p.replace(/[^A-Z0-9]/g, "")).filter((p) => p && p.length <= 6));
function parseQ(q, devHint) {
  const P = { q: q.trim(), device: devHint || "", brand: "", model: "", fam: null, code: "", symptoms: [], codeHits: [] };
  const n = nrm(q), lat = q.split(/[\s,،;:]+/).map((t) => t.trim()).filter(Boolean);
  if (!P.device) for (const [d, ws] of Object.entries(DEV_W)) if (ws.some((w) => /^[a-z]+$/.test(w) ? lat.some((t) => t.toLowerCase() === w) : n.includes(w))) { P.device = d; break; }
  const BL = brandList(), used = new Set();
  for (const t of lat) { const b = BL.get(t.toLowerCase()); if (b) { P.brand = b; used.add(t); break; } }
  if (!P.brand) { const two = lat.map((t, i) => (t + " " + (lat[i + 1] || "")).toLowerCase()); const h = two.findIndex((t) => BL.has(t)); if (h >= 0) { P.brand = BL.get(two[h]); used.add(lat[h]); used.add(lat[h + 1]); } }
  if (!P.brand) for (const [a, b] of Object.entries(BR_AR)) if (n.includes(a)) { P.brand = BL.get(b.toLowerCase()) || b; break; }
  const devs = P.device ? [P.device] : ["fridge", "ac", "washer", "coldroom", "solar"];
  for (const t of lat) { if (used.has(t) || !/[a-z]/i.test(t) || !/\d/.test(t) || t.replace(/[^a-z0-9]/gi, "").length < 5) continue;
    for (const d of devs) { const f = famMatch(d, P.brand, t); if (f) { P.fam = f; P.model = t.toUpperCase(); P.device = P.device || d; P.brand = P.brand || f.b; break; } }
    if (P.model) { used.add(t); break; }
    if (t.replace(/[^a-z0-9]/gi, "").length >= 7) { P.model = t.toUpperCase(); used.add(t); break; } }
  const devW = new Set(Object.values(DEV_W).flat());
  for (const t of lat) { const k = t.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (!k || k.length > 6 || used.has(t) || devW.has(t.toLowerCase()) || !/^[A-Z0-9]+$/.test(t.toUpperCase().replace(/[\s\-./]/g, ""))) continue;
    const hits = (KB.codes || []).filter((x) => (!P.device || x.d === P.device) && codeToks(x.c).has(k));
    if (hits.length) { P.code = k; const bl = (P.brand || "").toLowerCase();
      P.codeHits = hits.map((x) => ({ x, s: (bl && xlBrandHit(P.brand, x.b) ? 2 : 0) + (x.conf === "official-manual" ? 0.5 : 0) })).sort((a, b) => b.s - a.s).map((o) => o.x);
      if (P.brand) { const bh = P.codeHits.filter((x) => xlBrandHit(P.brand, x.b)); if (bh.length) P.codeHits = bh; }
      if (!P.device) { const ds = new Set(P.codeHits.map((x) => x.d)); if (ds.size === 1) P.device = P.codeHits[0].d; else { const seen = new Set(); P.codeHits = P.codeHits.filter((x) => !seen.has(x.d) && seen.add(x.d)); P.multiDev = [...ds]; } }
      P.codeHits = P.codeHits.slice(0, 4); break; }
    if (/\d/.test(k) && k.length <= 5 && !P.code) P.code = k; }
  if (P.device) { const ks = new Set(); SYM_W.forEach(([m, ws]) => { const k = m[P.device]; if (k && SYM[P.device][k] && ws.some((w) => n.includes(nrm(w)))) ks.add(k); }); if (P.code && SYM[P.device].error_code) ks.add("error_code"); P.symptoms = [...ks]; }
  return P;
}
function findField(P) {
  const W = new Map(xlWords(`${P.q} ${P.symptoms.map((k) => SYM[P.device] ? SYM[P.device][k] : "").join(" ")} ${P.codeHits.map((x) => x.t).join(" ")}`).map((t) => [t, 1]));
  return (KB.field || []).filter((x) => !P.device || x.d === P.device).map((x) => {
    let s = 0;
    if (P.code && codeToks(x.code).has(P.code)) s += 6;
    if (P.brand) { if (xlBrandHit(P.brand, x.b)) s += 3; else if (/generic/i.test(x.b)) s += 0.5; else s -= 1; }
    const fw = new Set(xlWords(`${x.symptom_ar} ${x.misleading_ar} ${(x.parts || []).join(" ")}`)); let w = 0; for (const t of W.keys()) if (fw.has(t)) w++;
    s += Math.min(w, 6) * 0.8;
    return { x, s };
  }).filter((o) => o.s >= 3).sort((a, b) => b.s - a.s).slice(0, 5);
}
const clip = (s, n) => { s = String(s || ""); return s.length > n ? s.slice(0, n).replace(/\s\S*$/, "") + "…" : s; };
function recent(add) {
  let r = []; try { r = JSON.parse(localStorage.getItem("icool_recent") || "[]"); } catch (e) {}
  if (add) { r = [add, ...r.filter((x) => x.q !== add.q)].slice(0, 5); try { localStorage.setItem("icool_recent", JSON.stringify(r)); } catch (e) {} }
  return r;
}
function renderFind() {
  const el = $("#tab-diag"); if (!KB) { el.innerHTML = '<div class="busy">جارِ التحميل…</div>'; loadKB().then(renderFind); return; }
  const P = FQ.P;
  el.innerHTML = `<section class="fd-hero"><h2>شو العطل؟</h2>
    <form id="fd-form" class="fd-form" role="search" autocomplete="off"><label for="fd-q" class="fd-lbl">اكتب أي شيء تعرفه: كود، موديل، أو العَرَض بكلامك</label>
      <div class="fd-row"><input id="fd-q" type="search" enterkeyhint="search" value="${esc(FQ.q)}" placeholder="مثال: LG غسالة IE ما عم تعبّي"><button type="button" class="fd-cam" id="fd-plate" aria-label="صوّر البلاكة"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></button></div>
      <button class="fd-go" type="submit">ابحث</button></form>
    <div class="chips fd-devs" role="group" aria-label="الجهاز">${[...Object.entries(DEVICES).map(([k, v]) => [k, v.ar]), ["", "لا أعرف"]].map(([k, t]) => `<button type="button" class="chip" data-fdev2="${k}" aria-pressed="${FQ.dev === k}">${esc(t)}</button>`).join("")}</div>
    <input type="file" id="fd-file" accept="image/*" hidden></section>
  <div id="fd-out">${P ? findHTML(P) : findIdle()}</div>`;
  const qi = $("#fd-q");
  $("#fd-form").addEventListener("submit", (e) => { e.preventDefault(); runFind(qi.value); qi.blur(); });
  $$("[data-fdev2]", el).forEach((b) => b.addEventListener("click", () => { FQ.dev = b.dataset.fdev2; $$("[data-fdev2]", el).forEach((x) => x.setAttribute("aria-pressed", String(x === b))); if (qi.value.trim()) runFind(qi.value); }));
  $("#fd-plate").addEventListener("click", () => $("#fd-file").click());
  $("#fd-file").addEventListener("change", (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) findPlate(f); });
  bindFind();
}
function findIdle() {
  const r = recent();
  return `<div class="fd-sec"><div class="fd-h">أمثلة لما يمكن كتابته</div><div class="fd-ex">${[["E1", "كود فقط"], ["F4V5VYP0W", "موديل من البلاكة"], ["البراد ما عم يبرّد", "العَرَض بكلامك"], ["Gree H6 بعد المولد", "كود + ظرف العطل"]].map(([q, s]) => `<button type="button" class="fd-exb" data-fq="${esc(q)}"><b dir="auto">${esc(q)}</b><small>${esc(s)}</small></button>`).join("")}</div></div>
    ${r.length ? `<div class="fd-sec"><div class="fd-h">آخر ما بحثت عنه</div><div class="fd-recent">${r.map((x) => `<button type="button" data-fq="${esc(x.q)}" data-fqd="${esc(x.dev || "")}"><span dir="auto">${esc(x.q)}</span><span class="stat">${esc(x.dev && DEVICES[x.dev] ? DEVICES[x.dev].ar : "")}</span></button>`).join("")}</div></div>` : ""}
    <div class="fd-sec"><button class="btn ghost sm" type="button" data-fwiz>أو افتح نموذج التشخيص الكامل مع المهندس</button></div>`;
}
function runFind(q) {
  q = String(q || "").trim(); FQ.q = q;
  if (!q) { FQ.P = null; $("#fd-out").innerHTML = findIdle(); bindFind(); return; }
  const P = parseQ(q, FQ.dev); FQ.P = P; recent({ q, dev: FQ.dev });
  $("#fd-out").innerHTML = findHTML(P); bindFind(); findPlatform(P);
  const o = $("#fd-out"); o && o.scrollIntoView({ behavior: "smooth", block: "start" });
}
function findHTML(P) {
  const devAr = P.device && DEVICES[P.device] ? DEVICES[P.device].ar : "";
  const chips = [devAr, P.brand, P.model, P.code, ...P.symptoms.filter((k) => k !== "error_code").map((k) => SYM[P.device][k])].filter(Boolean);
  const FF = findField(P), top = FF[0];
  const strong = P.device && top && top.s >= 5 ? top.x : null;
  const text = `${P.q} ${P.symptoms.map((k) => SYM[P.device][k]).join(" ")} ${P.codeHits.map((x) => `${x.t} ${x.m || ""}`).join(" ")} ${strong ? strong.symptom_ar : ""}`;
  const g = P.device ? relGuides(P.device, text, 1, 6)[0] : null;
  const steps = g ? (g.steps || []).slice(0, 3).map(stepView) : [];
  const ls = g ? relLessons([g.id], 2) : [];
  const nothing = !P.codeHits.length && !FF.length && !g && !P.fam;
  return `<div class="fd-understood"><span class="stat">فهمت:</span>${chips.length ? chips.map((c) => `<span class="pill" dir="auto">${esc(c)}</span>`).join("") : '<span class="stat">لا شيء محدد بعد</span>'}</div>
  ${!P.device ? `<div class="msg info">${P.multiDev ? `الكود <b class="mono" dir="ltr">${esc(P.code)}</b> موجود في أكثر من نوع جهاز. ` : ""}اختر نوع الجهاز من الأعلى لنتائج أدق.</div>` : ""}
  ${P.codeHits.length ? `<section class="fd-card fd-code" aria-label="معنى الكود">${P.codeHits.map((x, i) => `<div class="fd-code1${i ? " more" : ""}"><span class="fd-ck mono" dir="ltr">${esc(x.c)}</span><div><b>${esc(x.t)}</b><div class="stat">${!P.device && DEVICES[x.d] ? esc(DEVICES[x.d].ar) + " · " : ""}${esc(x.b)}${x.f ? " · " + esc(clip(x.f, 60)) : ""}</div>${x.m ? `<p>${esc(x.m)}</p>` : ""}${(x.causes || []).length ? `<div class="stat">أسباب شائعة: ${esc(x.causes.slice(0, 4).join(" · "))}</div>` : ""}</div></div>`).join("")}<div class="stat">الكود يصف ما رآه الجهاز، ولا يحدد وحده أن القطعة تالفة.</div></section>`
    : P.code ? `<div class="msg info">الكود <b class="mono" dir="ltr">${esc(P.code)}</b> غير موجود في أرشيف الأكواد${P.brand ? ` لـ ${esc(P.brand)}` : ""}. المهندس يبحث عنه في الـ manual إن تابعت خطوة بخطوة.</div>` : ""}
  ${strong ? `<section class="fd-card fd-warn" aria-label="انتبه قبل تبديل أي قطعة"><div class="fd-wh"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.5"/></svg>انتبه قبل تبديل أي قطعة</div>
    <div><b class="bad">يُبدَّل خطأً:</b> ${esc(clip(strong.misleading_ar, 220))}</div><div><b class="ok">السبب الفعلي غالباً:</b> ${esc(clip(strong.root_cause_ar, 260))}</div><div class="stat">من الحالات الميدانية${FF.length > 1 ? ` · ${FF.length} حالات مشابهة تحت` : ""}</div></section>` : ""}
  ${FF.length ? `<h3 class="sec">حالات ميدانية مشابهة</h3><div class="list">${FF.map((o) => fieldCard(o.x)).join("")}</div>` : ""}
  <div id="fd-plat"></div>
  ${g ? `<section class="fd-card" aria-label="ابدأ بهذه الفحوصات"><h3 class="sec" style="margin-top:0">ابدأ بهذه الفحوصات</h3><ol class="fd-steps">${steps.map((s) => `<li><b>${esc(s.title)}</b><span>${esc(clip(s.action, 160))}</span>${s.expected ? `<small class="stat">السليم: ${esc(clip(s.expected, 120))}</small>` : ""}</li>`).join("")}</ol>
    <div class="stat">من دليل «${esc(g.title_ar)}» · ${(g.steps || []).length} خطوات</div>
    <div class="bar" style="margin-top:8px"><button class="btn ghost sm" type="button" data-guide="${esc(g.id)}">افتح الدليل كاملاً</button>${ls.map((l) => `<button class="btn ghost sm" type="button" data-xlesson="${esc(l.c)}|${esc(l.l)}">🎓 ${esc(l.t)}</button>`).join("")}</div></section>` : ""}
  ${P.fam ? `<h3 class="sec">الموديل</h3>${familyCard(P.fam)}` : P.model ? `<div class="msg info">الموديل <b class="mono" dir="ltr">${esc(P.model)}</b> غير موجود في الكتالوج بعد.</div>` : `<button type="button" class="fd-addm" data-fplate><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span><b>أضف الموديل لنتائج أدق</b><br>صوّر البلاكة أو اكتب الموديل لترى المواصفات والقطع والكتيّب.</span></button>`}
  ${nothing ? `<div class="msg info">لم أجد شيئاً مطابقاً في المكتبة. جرّب كتابة الكود أو العَرَض بطريقة أخرى، أو تابع مع المهندس خطوة بخطوة.</div>` : ""}
  <div class="fd-cta"><button class="btn warn" type="button" data-fwiz>ما انحلّت؟ شخّص معي خطوة بخطوة</button><div class="stat">المهندس يبدأ بكل ما كتبته هنا، فلا تعيد إدخال شيء</div></div>`;
}
async function findPlatform(P) {
  const box = $("#fd-plat"); if (!box || !P.device) return;
  const key = JSON.stringify([P.device, P.brand, P.model, P.code, P.symptoms]);
  if (FQ.platKey !== key) { FQ.platKey = key; FQ.plat = null;
    try { const j = await I().rpc("svc_find", { p_code: I().CODE, p_device: I().DEV, p_q: { device: P.device, brand: P.brand, model: P.model, error_code: P.code, symptoms: P.symptoms } }); FQ.plat = j && j.ok ? j.cases || [] : []; } catch (e) { FQ.plat = []; } }
  const b2 = $("#fd-plat"); if (!b2 || FQ.P !== P) return;
  const cs = FQ.plat || [];
  b2.innerHTML = cs.length ? `<h3 class="sec">حالات محلولة في المنصة</h3><div class="list">${cs.slice(0, 4).map((c) => `<div class="fd-card fd-plat1"><div class="bar"><span class="spill ok">موثّقة من الإدارة</span><span class="stat" dir="auto">${esc([c.brand, c.model, c.error_code].filter(Boolean).join(" · "))}</span></div><div><b>السبب الفعلي:</b> ${esc(c.actual_cause)}</div>${c.fix ? `<div><b>الحل:</b> ${esc(c.fix)}</div>` : ""}${(c.parts || []).length ? `<div class="stat">القطع: ${esc(c.parts.join("، "))}</div>` : ""}</div>`).join("")}</div>` : "";
}
function toWizard() {
  const P = FQ.P; CUR = null;
  if (P) { F.device = P.device || ""; F.brand = P.brand || ""; F.model = P.model || ""; F.series = P.fam ? famKey(P.fam) : ""; F.error_code = P.code || ""; F.symptoms = new Set(P.symptoms); F.description = P.q; F.obs = {}; F.checks = []; F.hyps = []; F.hypotheses = ""; }
  DMODE = "wizard"; renderWizard(); window.scrollTo({ top: 0 });
  if (P) flash("أخذنا ما كتبته في البحث. أكمل ما تعرفه من قياسات ثم اضغط «ابدأ التشخيص».", "ok");
}
function bindFind() {
  const el = $("#tab-diag");
  $$("[data-fq]", el).forEach((b) => b.addEventListener("click", () => { const qi = $("#fd-q"); qi.value = b.dataset.fq; if (b.dataset.fqd != null) { FQ.dev = b.dataset.fqd; $$("[data-fdev2]", el).forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.fdev2 === FQ.dev))); } runFind(b.dataset.fq); }));
  $$("[data-fwiz]", el).forEach((b) => b.addEventListener("click", toWizard));
  $$("[data-fplate]", el).forEach((b) => b.addEventListener("click", () => $("#fd-file").click()));
  $$("#fd-out [data-guide]", el).forEach((b) => b.addEventListener("click", () => openGuide(b.dataset.guide)));
}
async function findPlate(file) {
  const b = $("#fd-plate"); b.disabled = true; b.classList.add("busy");
  try {
    const img = await I().shrink(file);
    const j = await I().api("api/plate", { code: I().CODE, device: I().DEV, image: img, kind: "appliance" });
    if (!j.ok) { $("#fd-out").insertAdjacentHTML("afterbegin", `<div class="msg bad">${esc(errTxt(j))}</div>`); return; }
    const p = j.plate || {};
    if (p.device && DEVICES[p.device]) FQ.dev = p.device;
    const q = [p.brand, p.model, FQ.q.replace(/\b[A-Z0-9][A-Z0-9\-./]{4,}\b/gi, "").trim()].filter(Boolean).join(" ");
    renderFind(); $("#fd-q").value = q; runFind(q);
  } catch (e) { $("#fd-out").insertAdjacentHTML("afterbegin", '<div class="msg bad">تعذّر قراءة الصورة.</div>'); }
  finally { const b2 = $("#fd-plate"); if (b2) { b2.disabled = false; b2.classList.remove("busy"); } }
}

/* ================= DIAGNOSIS WIZARD ================= */
function pipelineHTML(state = {}) {
  const st = (k) => state[k] || "idle";
  const node = (k, t, s, ic) => `<div class="pl-node ${st(k)}"><span class="pl-ic">${ic}</span><b>${t}</b><small>${s}</small></div>`;
  return `<div class="pipeline" aria-label="مسار التشخيص">
    ${node("tech", "المعلم", "يفحص ويطرح الاحتمالات", "🧰")}<i class="pl-arrow"></i>
    ${node("eng", "مهندس الصيانة", "يراجع الحالة", "👷")}<i class="pl-arrow"></i>
    ${node("res", "البحث", "Manual · أرشيف · ويب", "🔎")}<i class="pl-arrow"></i>
    ${node("rev", "المراجعة", "رد بثقة + خطوات", "✅")}<i class="pl-arrow"></i>
    ${node("fb", "Feedback", "المنصة تتعلّم", "🧠")}
  </div>`;
}
function brandItems(d) {
  if (d === "coldroom") return COLD_BRANDS.map((b) => ({ v: b, l: b, g: "كمبروسيرات / وحدات" }));
  const cat = (KB && KB.brands || []).filter((x) => x.d === d);
  const nf = (b) => (KB.families || []).filter((f) => f.d === d && f.b === b).length;
  const seen = new Set(cat.map((x) => x.b));
  const extra = [...new Set([...(KB.codes || []).filter((x) => x.d === d).map((x) => x.b), ...(KB.models || []).filter((x) => x.d === d).map((x) => x.b)])].filter((b) => !seen.has(b));
  return [...cat.sort((x, z) => nf(z.b) - nf(x.b)).map((x) => ({ v: x.b, l: x.b, s: [x.country, nf(x.b) ? `${nf(x.b)} سلسلة` : ""].filter(Boolean).join(" · "), g: "الماركات في الكتالوج" })),
    ...extra.sort().map((b) => ({ v: b, l: b, g: "ماركات أخرى" }))];
}
const famKey = (f) => `${f.b}|${f.series}`;
function famOf(d, b, series) { return (KB && KB.families || []).find((f) => f.d === d && f.b === b && f.series === series); }
function famMatch(d, b, model) {
  const m = normA(model).toUpperCase(); if (m.length < 2) return null;
  let best = null, bl = 0;
  (KB.families || []).forEach((f) => { if (f.d !== d || (b && f.b.toLowerCase() !== b.toLowerCase())) return;
    (f.prefixes || []).forEach((p) => { const q = normA(p).toUpperCase().replace(/\*/g, ""); if (q.length >= 2 && m.startsWith(q) && q.length > bl) { best = f; bl = q.length; } }); });
  return best;
}
function familyCard(f) {
  if (!f) return "";
  const pill = (t) => t ? `<span class="pill">${esc(t)}</span>` : "";
  return `<div class="fam-card"><div class="fam-h"><b>${esc(f.b)} · ${esc(f.series)}</b>${f.years ? `<span class="stat">${esc(f.years)}</span>` : ""}</div>
    <div class="pills">${pill(f.type)}${pill(f.cap)}${f.inverter === true ? pill("Inverter") : f.inverter === false ? pill("On/Off") : ""}${pill(f.refrigerant)}${pill(f.compressor)}${pill(f.motor)}${(f.features || []).slice(0, 4).map(pill).join("")}</div>
    ${(f.prefixes || []).length ? `<div class="stat">أرقام الموديل تبدأ بـ: <span dir="ltr" class="mono">${esc(f.prefixes.join(" · "))}</span></div>` : ""}
    ${f.notes_ar ? `<p class="fam-note">🛠 ${esc(f.notes_ar)}</p>` : ""}
    ${(() => { const nc = famCodeCount(f), nf = famFieldCount(f); return nc || nf ? `<div class="bar">${nc ? `<button class="btn ghost sm" type="button" data-xfam="${esc(f.d)}|${esc(f.b)}|codes">⚠️ أكواد أعطال ${esc(f.b)} (${nc})</button>` : ""}${nf ? `<button class="btn ghost sm" type="button" data-xfam="${esc(f.d)}|${esc(f.b)}|field">🧩 حالات ميدانية ${esc(f.b)} (${nf})</button>` : ""}</div>` : ""; })()}
    <div class="bar"><button class="btn ghost sm" type="button" data-xparts="${esc(f.d)}|${esc(f.b)}">🔩 قطع غيار ${esc(f.b)}</button>${f.manual_url ? `<a class="btn ghost sm" href="${esc(f.manual_url)}" target="_blank" rel="noopener noreferrer">📘 ${esc(f.manual_title || "Manual")}</a>` : ""}${f.src ? `<a class="stat" href="${esc(f.src)}" target="_blank" rel="noopener noreferrer">المصدر ↗</a>` : ""}</div></div>`;
}
function renderWizard() {
  const el = $("#tab-diag"); const d = F.device;
  let sec2 = "";
  if (d) {
    const fams = (KB.families || []).filter((f) => f.d === d && (!F.brand || f.b.toLowerCase() === F.brand.toLowerCase()));
    const famItems = fams.map((f) => ({ v: famKey(f), l: F.brand ? f.series : `${f.b} · ${f.series}`, s: [f.type, f.cap, f.refrigerant].filter(Boolean).join(" · "), k: (f.prefixes || []).join(" "), g: F.brand ? f.type : f.b }));
    const codeItems = (KB.codes || []).filter((x) => x.d === d && (!F.brand || x.b.toLowerCase() === F.brand.toLowerCase())).map((x) => ({ v: String(x.c).split(/[\/,]/)[0].trim(), l: `${x.c}`, s: `${F.brand ? "" : x.b + " · "}${x.t}`, k: x.m || "", g: F.brand ? (x.f || "").slice(0, 40) : x.b }));
    const bi = brandInfo(d, F.brand);
    sec2 = `<fieldset class="wz-sec"><legend><span class="n">2</span>بيانات الجهاز</legend>
      <div class="bar"><button class="btn sm" type="button" id="wz-plate">📷 صورة لوحة البيانات</button><span class="stat">تقرأ الشركة والموديل والفريون تلقائياً</span></div>
      <div class="mgrid" style="margin-top:10px">
        ${cbHTML({ id: "brand", label: d === "coldroom" ? "ماركة الكمبروسير / الوحدة" : "الشركة", items: brandItems(d), value: F.brand, free: true, dir: "ltr", ph: "LG, Samsung, Gree…", onChange: (v) => { readWizard(); F.brand = v; if (F.series && !famOf(d, v, F.series.split("|")[1])) F.series = ""; renderWizard(); setTimeout(() => { const n = $("#cb-series") || $("#wz-model"); n && n.focus(); }, 30); } })}
        ${d === "coldroom" ? cbHTML({ id: "unit", label: "نوع الوحدة", items: COLD_UNITS.map((x) => ({ v: x, l: x })), value: F.obs.unit_type || "", free: true, dir: "ltr" }) + cbHTML({ id: "ctrl", label: "الكنترولر", items: COLD_CTRL.map((x) => ({ v: x, l: x })), value: F.obs.controller || "", free: true, dir: "ltr" })
          : cbHTML({ id: "series", label: "السلسلة / عائلة الموديل", items: famItems, value: F.series, free: false, dir: "ltr", ph: fams.length ? `${fams.length} سلسلة — ابحث بالاسم أو بأول الموديل` : "اختر الشركة أولاً", onChange: (v) => { readWizard(); F.series = v; renderWizard(); } })}
        <div class="field"><label for="wz-model">رقم الموديل (من اللوحة)</label><input id="wz-model" value="${esc(F.model)}" dir="ltr" placeholder="${d === "solar" ? "مثل SUN-8K-SG01LP1-EU, IVEM6048" : d === "coldroom" ? "مثل ZB38KQE, FH4524Z" : "مثل F4V5RYP0W, AR12TXHQ"}" autocapitalize="characters"><div class="stat" id="wz-model-hit"></div></div>
        ${cbHTML({ id: "err", label: "كود العطل على الشاشة (إن وُجد)", items: codeItems, value: F.error_code, free: true, dir: "ltr", ph: codeItems.length ? `${codeItems.length} كود — ابحث` : "E1, H6, 4E…", onChange: (v) => { F.error_code = v; codeHint(); }, onInput: () => codeHint() })}
      </div><div id="wz-code-hit"></div>
      <div id="wz-fam">${d !== "coldroom" && F.series ? familyCard(famOf(d, ...F.series.split("|"))) : ""}</div>
      ${bi && !F.series ? `<div class="fam-card soft">${bi.decode_ar ? `<div class="stat">🔢 ${esc(bi.decode_ar)}</div>` : ""}${(bi.common_faults_ar || []).length ? `<div class="stat">أعطال شائعة لـ ${esc(bi.b)}: ${esc(bi.common_faults_ar.slice(0, 4).join(" · "))}</div>` : ""}${bi.support_url ? `<a class="stat" href="${esc(bi.support_url)}" target="_blank" rel="noopener noreferrer">دعم ${esc(bi.b)} الرسمي ↗</a>` : ""}</div>` : ""}
    </fieldset>`;
  }
  const symItems = d ? Object.entries(SYM[d]).map(([k, v]) => ({ v: k, l: v })) : [];
  const obsFields = d ? OBS[d].filter(([k]) => !["refrigerant", "water_pressure", "program", "age_years"].includes(k)) : [];
  el.innerHTML = `<button class="btn ghost sm" type="button" id="wz-back-find">→ رجوع إلى البحث</button>
  <section class="svc-hero"><div><h2>تشخيص عطل بخبرة مهندس</h2><p>اختر من القوائم أو ابحث فيها. مهندس الصيانة يطابق حالتك مع الـ manual ومواصفات الموديل وإجراءات iCOOL وأرشيف الحالات المحلولة والإنترنت، ثم يعطيك خطوات تفاعلية بدرجة ثقة.</p></div>${pipelineHTML({ tech: "on" })}</section>
  <form id="wz" class="wz" autocomplete="off">
    <fieldset class="wz-sec"><legend><span class="n">1</span>نوع الجهاز</legend>
      <div class="dev-grid">${Object.entries(DEVICES).map(([k, v]) => `<button type="button" class="dev ${v.tone}" data-dev="${k}" aria-pressed="${d === k}">${icon(k)}<b>${v.ar}</b><small>${v.sub}</small></button>`).join("")}</div>
    </fieldset>
    ${d ? `${sec2}
    <fieldset class="wz-sec"><legend><span class="n">3</span>الأعراض</legend>
      ${cbHTML({ id: "sym", items: symItems, value: [...F.symptoms], multi: true, ph: "ابحث عن عرض… (مثلاً: لا يبرد، كود، تسريب)", onChange: (v) => { F.symptoms = new Set(v); } })}
      <div class="chips quick">${symItems.slice(0, 6).map((x) => `<button type="button" class="chip" data-qsym="${x.v}">${esc(x.l)}</button>`).join("")}</div>
      <div class="mgrid" style="margin-top:6px">
        ${cbHTML({ id: "onset", label: "متى بدأ العطل؟", items: ONSET.map((x) => ({ v: x, l: x })), value: F.obs.onset || "", free: true })}
        ${d === "washer" ? cbHTML({ id: "program", label: "المرحلة التي يتوقف فيها", items: ["التعبئة", "الغسيل", "التسخين", "الشطف", "التصريف", "العصر", "بداية البرنامج", "نهاية البرنامج", "كل البرامج"].map((x) => ({ v: x, l: x })), value: F.obs.program || "", free: true }) : ""}
        ${cbHTML({ id: "age", label: "عمر الجهاز", items: ["أقل من سنة (كفالة)", "1–3 سنوات", "3–7 سنوات", "7–12 سنة", "أكثر من 12 سنة"].map((x) => ({ v: x, l: x })), value: F.obs.age || "", free: true })}
      </div>
    </fieldset>
    <fieldset class="wz-sec"><legend><span class="n">4</span>ما فحصته وقِسته <small class="stat">(كلما زادت القياسات ارتفعت الثقة)</small></legend>
      ${cbHTML({ id: "checks", label: "الفحوصات التي قمت بها", items: CHECKS[d].map((x) => ({ v: x, l: x })), value: F.checks || [], multi: true, ph: "اختر ما فحصته…", onChange: (v) => { F.checks = v; } })}
      <div class="mgrid">
        ${d === "solar" ? cbHTML({ id: "bat", label: "نوع البطارية", items: ["LiFePO4 48 V (LV)", "LiFePO4 HV stack", "Lead-acid / Gel / AGM", "بدون بطارية (On-grid)"].map((x) => ({ v: x, l: x })), value: F.obs.battery_type || "", free: true, dir: "ltr" }) : d !== "washer" ? cbHTML({ id: "ref", label: "الفريون", items: REFS.map((x) => ({ v: x, l: x })), value: F.obs.refrigerant || "", free: true, dir: "ltr" }) : cbHTML({ id: "wp", label: "ضغط الماء", items: ["جيد", "ضعيف", "مقطوع", "خزان على السطح", "مضخة / ضغط عالي"].map((x) => ({ v: x, l: x })), value: F.obs.water_pressure || "", free: true })}
        ${obsFields.map(([k, l, ph]) => `<div class="field"><label for="ob-${k}">${l}</label><input id="ob-${k}" data-ob="${k}" value="${esc(F.obs[k] || "")}" dir="ltr" placeholder="${esc(ph)}" inputmode="decimal"></div>`).join("")}
      </div>
      <div class="field" style="margin-top:10px"><label for="wz-desc">وصف إضافي (اختياري)</label><textarea id="wz-desc" rows="2" placeholder="أي تفصيل لم تجده في القوائم">${esc(F.description)}</textarea></div>
    </fieldset>
    <fieldset class="wz-sec hyp"><legend><span class="n">5</span>احتمالاتك كمعلّم</legend>
      ${cbHTML({ id: "hyps", items: CAUSES[d].map((x) => ({ v: x, l: x })), value: F.hyps || [], multi: true, free: true, ph: "اختر احتمالاتك بالترتيب أو اكتب احتمالاً آخر…", onChange: (v) => { F.hyps = v; } })}
      <textarea id="wz-hyp" rows="2" placeholder="لماذا تعتقد ذلك؟ (اختياري)">${esc(F.hypotheses)}</textarea>
      <div class="stat">المهندس يراجع كل احتمال ويقول لك إذا كان صحيحاً ولماذا.</div>
      <div class="bar" style="margin-top:10px"><button class="btn ghost sm" type="button" id="wz-fault-photo">📎 صورة للعطل (اختياري)</button><span class="stat" id="wz-photo-st">${F.photo ? "✓ صورة مرفقة" : "مثل بورد محروق أو جليد على المبخر"}</span></div>
    </fieldset>
    <div class="wz-go"><button class="btn warn" type="submit" id="wz-submit">ابدأ التشخيص</button><span class="stat">يستغرق عادة 1–2 دقيقة</span></div>
    <div class="msg bad" id="wz-msg" hidden></div>` : `<p class="stat" style="text-align:center">اختر نوع الجهاز للمتابعة.</p>`}
  </form>
  <input type="file" id="wz-file-plate" accept="image/*" hidden><input type="file" id="wz-file-fault" accept="image/*" hidden>`;
  bindWizard();
}
function brandInfo(d, b) { return b ? (KB.brands || []).find((x) => x.d === d && x.b.toLowerCase() === b.toLowerCase()) : null; }
function readWizard() {
  const v = (id) => ($("#" + id) ? $("#" + id).value.trim() : "");
  if (!$("#wz-model")) return;
  F.brand = cbVal("brand") || ""; F.model = v("wz-model"); F.error_code = cbVal("err") || ""; F.description = v("wz-desc"); F.hypotheses = v("wz-hyp");
  F.series = F.device === "coldroom" ? "" : (cbVal("series") || "");
  F.symptoms = new Set(cbVal("sym") || []); F.checks = cbVal("checks") || []; F.hyps = cbVal("hyps") || [];
  const o = F.obs; o.onset = cbVal("onset") || ""; o.age = cbVal("age") || "";
  if (F.device === "washer") { o.water_pressure = cbVal("wp") || ""; o.program = cbVal("program") || ""; } else if (F.device === "solar") o.battery_type = cbVal("bat") || ""; else o.refrigerant = cbVal("ref") || "";
  if (F.device === "coldroom") { o.unit_type = cbVal("unit") || ""; o.controller = cbVal("ctrl") || ""; }
  $$("[data-ob]").forEach((i) => { o[i.dataset.ob] = i.value.trim(); });
}
function codeHint() {
  const box = $("#wz-code-hit"); if (!box || !KB) return;
  const n = (s) => String(s || "").toUpperCase().replace(/[\s\-./_]/g, "");
  const e = n(cbVal("err")); const b = (cbVal("brand") || "").toLowerCase();
  if (e.length < 1) { box.innerHTML = ""; return; }
  const hits = (KB.codes || []).filter((x) => x.d === F.device && String(x.c).toUpperCase().split(/[\/,]/).some((p) => n(p) === e)).sort((a, z) => (z.b.toLowerCase() === b) - (a.b.toLowerCase() === b)).slice(0, 3);
  box.innerHTML = hits.length ? `<div class="code-hit">${hits.map((x) => `<div><b class="mono">${esc(x.b)} ${esc(x.c)}</b> — ${esc(x.t)}${x.m ? `<div class="stat">${esc(x.m)}</div>` : ""}</div>`).join("")}<div class="stat">من أرشيف أكواد iCOOL. المهندس يتحقق منها حسب موديلك.</div></div>` : "";
}
function modelHint() {
  const inp = $("#wz-model"), out = $("#wz-model-hit"); if (!inp || !out || F.device === "coldroom") return;
  const f = famMatch(F.device, cbVal("brand"), inp.value);
  if (!f) { out.textContent = ""; return; }
  if (famKey(f) === cbVal("series")) { out.textContent = "✓ مطابق للسلسلة المختارة"; return; }
  out.innerHTML = `<button type="button" class="linkbtn" id="wz-use-fam">يطابق ${esc(f.b)} · ${esc(f.series)} — اعتمد</button>`;
  $("#wz-use-fam").addEventListener("click", () => { readWizard(); F.brand = f.b; F.series = famKey(f); renderWizard(); });
}
function bindWizard() {
  cbBind($("#tab-diag"));
  const bf = $("#wz-back-find"); if (bf) bf.addEventListener("click", () => { readWizard(); DMODE = "find"; renderFind(); window.scrollTo({ top: 0 }); });
  $$("[data-dev]").forEach((b) => b.addEventListener("click", () => { readWizard(); if (F.device !== b.dataset.dev) { F.symptoms.clear(); F.obs = {}; F.checks = []; F.hyps = []; F.series = ""; F.brand = ""; F.error_code = ""; } F.device = b.dataset.dev; renderWizard(); $("#wz .wz-sec:nth-of-type(2)") && $("#wz .wz-sec:nth-of-type(2)").scrollIntoView({ behavior: "smooth", block: "start" }); }));
  $$("[data-qsym]").forEach((b) => b.addEventListener("click", () => { readWizard(); F.symptoms.add(b.dataset.qsym); renderWizard(); }));
  codeHint();
  const mi = $("#wz-model"); if (mi) { mi.addEventListener("input", modelHint); modelHint(); }
  const pp = $("#wz-plate"); if (pp) pp.addEventListener("click", () => $("#wz-file-plate").click());
  const fp = $("#wz-fault-photo"); if (fp) fp.addEventListener("click", () => $("#wz-file-fault").click());
  $("#wz-file-plate").addEventListener("change", async (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) readPlate(f); });
  $("#wz-file-fault").addEventListener("change", async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { F.photo = await I().shrink(f); $("#wz-photo-st").textContent = "✓ صورة مرفقة"; } catch (er) {} });
  const form = $("#wz"); form.addEventListener("submit", (e) => { e.preventDefault(); readWizard(); startCase(); });
  form.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.classList.contains("cb-in")) e.preventDefault(); });
}
async function readPlate(file) {
  readWizard();
  const st = $("#wz-plate"); st.disabled = true; st.textContent = "جارِ القراءة…";
  try {
    const img = await I().shrink(file);
    const j = await I().api("api/plate", { code: I().CODE, device: I().DEV, image: img, kind: "appliance" });
    if (!j.ok) { flash(errTxt(j), "bad"); return; }
    const p = j.plate || {};
    if (p.device && DEVICES[p.device] && !F.device) F.device = p.device;
    if (p.brand) F.brand = p.brand; if (p.model) F.model = p.model;
    if (p.refrigerant) F.obs.refrigerant = p.refrigerant;
    if (F.device && F.model) { const fm = famMatch(F.device, F.brand, F.model); if (fm) { F.brand = fm.b; F.series = famKey(fm); } }
    if (p.voltage && !F.obs.voltage) F.obs.voltage = String(p.voltage).replace(/[^\d.]/g, "").slice(0, 5);
    const extra = [p.charge && `شحنة الفريون حسب اللوحة: ${p.charge}`, p.rla && `RLA: ${p.rla}`, p.lra && `LRA: ${p.lra}`, p.power && `القدرة: ${p.power}`, p.capacity && `السعة: ${p.capacity}`].filter(Boolean).join(" · ");
    if (extra && !F.description.includes(extra)) F.description = (F.description ? F.description + "\n" : "") + extra;
    renderWizard(); flash("تمت قراءة لوحة البيانات ✓ راجع القيم.", "ok");
  } catch (e) { flash("تعذّر قراءة الصورة.", "bad"); }
  finally { const b = $("#wz-plate"); if (b) { b.disabled = false; b.textContent = "📷 صورة لوحة البيانات"; } }
}
function flash(t, c) { const m = $("#wz-msg"); if (!m) return; m.textContent = t; m.className = "msg " + c; m.hidden = false; }

/* ---------- running a case ---------- */
async function startCase() {
  if (!F.device) return flash(ERR.device, "bad");
  if (!F.symptoms.size && !F.error_code && F.description.length < 8) return flash("اختر عرضاً واحداً على الأقل من قائمة الأعراض أو كود العطل.", "bad");
  const fam = F.series ? famOf(F.device, ...F.series.split("|")) : null;
  const obs = Object.fromEntries(Object.entries(F.obs).filter(([, v]) => v));
  if (fam) { obs.series = `${fam.b} ${fam.series}`; obs.family_specs = [fam.type, fam.cap, fam.inverter === true ? "inverter" : fam.inverter === false ? "on/off" : "", fam.refrigerant, fam.compressor, fam.motor].filter(Boolean).join(" | "); if (fam.manual_url) obs.family_manual = fam.manual_url; if (fam.notes_ar) obs.family_note = fam.notes_ar; }
  if ((F.checks || []).length) obs.checks_done = F.checks.join("، ");
  const hyp = [(F.hyps || []).map((h, i) => `${i + 1}) ${h}`).join(" "), F.hypotheses].filter(Boolean).join(" — ");
  const c = { device: F.device, brand: F.brand, model: F.model || (fam ? fam.series : ""), error_code: F.error_code, symptoms: [...F.symptoms], observations: obs, description: F.description, hypotheses: hyp };
  const el = $("#tab-diag");
  el.innerHTML = `<section class="run"><h2>جارِ تشخيص الحالة</h2>${pipelineHTML({ tech: "done", eng: "on" })}
    <div class="run-log" id="run-log"><div class="rl on" id="rl-open"><span class="dot"></span><div><b>المهندس يستلم الحالة ويبحث في أرشيف المنصة والمكتبة…</b></div></div></div></section>`;
  const log = (id, cls, html) => { let n = $("#" + id); if (!n) { n = document.createElement("div"); n.id = id; $("#run-log").appendChild(n); } n.className = "rl " + cls; n.innerHTML = `<span class="dot"></span><div>${html}</div>`; };
  const pl = (s) => { const p = $(".run .pipeline"); if (p) p.outerHTML = pipelineHTML(s); };
  // 1) open
  let o = await I().api("api/diagnose", { stage: "open", ...sub(), case: c });
  if (!o.ok) return runFail(o);
  CUR = { id: o.id, archive: o.archive, manuals: o.manuals, library: o.library, log: [], status: "open", input: c };
  const ac = (o.archive && o.archive.cases) || [];
  log("rl-open", "done", `<b>أرشيف المنصة:</b> ${ac.length ? `${ac.length} حالة مشابهة محلولة سابقاً${o.archive.stats && o.archive.stats.length ? ` — الأكثر تكراراً: «${esc(o.archive.stats[0].cause)}» (${o.archive.stats[0].n})` : ""}` : "لا حالات مشابهة بعد — هذه الحالة ستُعلّم المنصة"}<br><b>مكتبة iCOOL:</b> ${(o.library.guides || []).map((g) => esc(g.title)).join(" · ") || "—"}${(o.library.codes || []).length ? `<br><b>أكواد مطابقة:</b> ${o.library.codes.map((x) => esc(x.b + " " + x.c)).join("، ")}` : ""}${(o.manuals || []).length ? `<br><b>كتيبات محفوظة:</b> ${o.manuals.length}` : ""}`);
  pl({ tech: "done", eng: "done", res: "on" });
  log("rl-res", "on", "<b>البحث في الـ manuals ومواقع الشركات والحالات المتكررة على الإنترنت…</b>");
  // 2) research
  let r = await I().api("api/diagnose", { stage: "research", ...sub(), id: CUR.id, photo: F.photo });
  if (!r.ok) return runFail(r);
  const R = r.research || {}; CUR.research = R;
  log("rl-res", "done", `<b>البحث:</b> ${(R.findings || []).length} دليل${R.code_meaning && R.code_meaning.text ? ` — معنى الكود: ${esc(R.code_meaning.text)}` : ""}${(R.manual_links || []).length ? `<br><b>كتيبات وُجدت:</b> ${R.manual_links.slice(0, 3).map((m) => `<a href="${esc(m.url)}" target="_blank" rel="noopener">${esc((m.title || m.url).slice(0, 50))}</a>`).join(" · ")}` : ""}`);
  pl({ tech: "done", eng: "done", res: "done", rev: "on" });
  log("rl-rev", "on", "<b>مهندس الصيانة يراجع احتمالاتك مع الأدلة والأرشيف ويبني الخطة…</b>");
  // 3) review
  let v = await I().api("api/diagnose", { stage: "review", ...sub(), id: CUR.id });
  if (!v.ok) return runFail(v);
  CUR.result = v.result;
  F.photo = null;
  renderResult();
}
function runFail(j) {
  if (j.err === "denied") { location.reload(); return; }
  const el = $("#tab-diag");
  const m = document.createElement("div"); m.className = "msg bad"; m.style.marginTop = "12px";
  m.innerHTML = `${esc(errTxt(j))}${CUR && CUR.id ? ` <button class="btn sm" type="button" id="run-retry">إعادة المحاولة</button>` : ""} <button class="btn ghost sm" type="button" id="run-back">رجوع للنموذج</button>`;
  el.appendChild(m);
  const rb = $("#run-retry"); if (rb) rb.addEventListener("click", () => resumeCase(CUR.id));
  $("#run-back").addEventListener("click", () => { CUR = null; renderWizard(); });
}
async function resumeCase(id) {
  const el = $("#tab-diag");
  el.innerHTML = `<section class="run"><h2>متابعة الحالة #${id}</h2>${pipelineHTML({ tech: "done", eng: "done", res: "on" })}<div class="run-log" id="run-log"><div class="rl on"><span class="dot"></span><div><b>استكمال البحث والمراجعة…</b></div></div></div></section>`;
  CUR = CUR && CUR.id === id ? CUR : { id, log: [], status: "open" };
  const r = await I().api("api/diagnose", { stage: "research", ...sub(), id }); if (!r.ok) return runFail(r);
  CUR.research = r.research;
  const v = await I().api("api/diagnose", { stage: "review", ...sub(), id }); if (!v.ok) return runFail(v);
  CUR.result = v.result; renderResult();
}

/* ---------- result + interactive steps ---------- */
function ring(p) {
  const c = p >= 75 ? "var(--ok)" : p >= 50 ? "var(--orange)" : "var(--bad)";
  return `<div class="ring" style="--p:${p};--c:${c}" role="img" aria-label="الثقة ${p}%"><span>${p}<small>%</small></span></div>`;
}
const VERD = { agree: ["موافق", "ok"], partial: ["جزئياً", "warn"], disagree: ["غير موافق", "bad"] };
function renderResult() {
  const R = CUR.result || {}, el = $("#tab-diag");
  const done = CUR.status !== "open";
  const causes = R.causes || [];
  const srcs = R.sources || [];
  el.innerHTML = `
  <section class="res">
    <div class="res-head">${ring(R.confidence || 0)}<div><div class="stat">الحالة #${CUR.id}${CUR.input ? ` · ${esc(DEVICES[CUR.input.device]?.ar || "")} ${esc(CUR.input.brand || "")} ${esc(CUR.input.model || "")}` : ""}</div><h2>${esc(R.headline || "نتيجة التشخيص")}</h2><p>${esc(R.summary || "")}</p><div class="stat">سبب درجة الثقة: ${esc(R.confidence_reason || "")}</div></div></div>
    ${pipelineHTML({ tech: "done", eng: "done", res: "done", rev: "done", fb: done ? "done" : "on" })}
    <div class="bar"><button class="btn ghost sm" type="button" data-rp>📄 PDF على واتساب</button></div>
    ${(R.missing_info || []).length ? `<div class="msg info"><b>لرفع الثقة قِس أيضاً:</b> ${R.missing_info.map(esc).join(" · ")}</div>` : ""}
    ${(R.technician_review || []).length ? `<h3 class="sec">مراجعة احتمالاتك</h3><div class="tr-list">${R.technician_review.map((t) => { const v = VERD[t.verdict] || ["—", "mute"]; return `<div class="tr"><span class="spill ${v[1]}">${v[0]}</span><div><b>${esc(t.hypothesis)}</b><div class="stat">${esc(t.reason)}</div></div></div>`; }).join("")}</div>` : ""}
    <h3 class="sec">الأسباب المرجّحة</h3>
    <div class="causes">${causes.map((c, i) => `<div class="cause"><div class="cause-top"><b>${esc(c.cause)}</b><span class="num">${Math.round(c.probability || 0)}%</span></div><div class="cbar"><i style="width:${Math.max(3, Math.min(100, c.probability || 0))}%"></i></div><div class="stat">${esc(c.why || "")}</div>${(c.evidence || []).length ? `<ul class="ev">${c.evidence.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>` : ""}</div>`).join("")}</div>
    ${(R.safety || []).length ? `<div class="safety"><b>⚠️ السلامة</b><ul>${R.safety.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>` : ""}
    ${(R.pre_checks || []).length ? `<h3 class="sec">قبل البدء</h3>${checklist("pre", R.pre_checks)}` : ""}
    <h3 class="sec">خطوات الفحص التفاعلية</h3>
    <div id="stepper"></div>
    ${(R.parts || []).length ? `<h3 class="sec">القطع المحتملة</h3><div class="parts">${R.parts.map((p) => `<div class="part"><b>${esc(p.name)}</b><span class="stat">${esc(p.note || "")}</span></div>`).join("")}</div>${(() => { const ps = window.PARTS ? window.PARTS.partsForNames(F.device, R.parts.map((p) => p.name), 6) : []; return ps.length ? `<div class="bar" style="margin-top:6px">${ps.map((p) => `<button class="btn ghost sm" type="button" data-xpart="${esc(p.id)}">🔩 ${esc(window.PARTS.nm(p))}: الشكل والفحص</button>`).join("")}</div>` : ""; })()}` : ""}
    ${R.refrigerant_targets && (R.refrigerant_targets.values || []).length ? `<h3 class="sec">الفريون والضغوط المناسبة ${R.refrigerant_targets.refrigerant ? `<span class="pill ref">${esc(R.refrigerant_targets.refrigerant)}</span>` : ""}</h3><div class="specs" style="margin:0">${R.refrigerant_targets.values.map((v) => `<div class="spec"><span>${esc(v.label)}</span><b>${esc(v.value)}</b></div>`).join("")}</div>${R.refrigerant_targets.notes ? `<div class="stat" style="margin-top:6px">${esc(R.refrigerant_targets.notes)}</div>` : ""}` : ""}
    ${(R.post_checks || []).length ? `<h3 class="sec">بعد التصليح</h3>${checklist("post", R.post_checks)}` : ""}
    ${(R.related_guides || []).filter(guide).length ? `<h3 class="sec">من مكتبة iCOOL</h3><div class="glinks">${R.related_guides.filter(guide).map((id) => `<button class="btn ghost sm" type="button" data-guide="${esc(id)}">${esc(guide(id).title_ar)}</button>`).join("")}</div>` : ""}
    ${(() => { const ls = relLessons((R.related_guides || []).filter(guide), 3); return ls.length ? `<h3 class="sec">تعلّم أكثر في الأكاديمية</h3>${xlBlock({ lessons: ls })}` : ""; })()}
    ${(() => { const fc = similarField(CUR.input, R); return fc.length ? `<h3 class="sec">حالات ميدانية مشابهة</h3><div class="stat" style="margin-bottom:6px">أعطال متكررة من خبرة المعلمين: افحصها قبل تبديل القطعة.</div><div class="list">${fc.map((x) => fieldCard(x)).join("")}</div>` : ""; })()}
    ${R.archive_note ? `<div class="note"><b>أرشيف المنصة:</b> ${esc(R.archive_note)}</div>` : ""}
    ${srcs.length ? `<h3 class="sec">المصادر</h3><ol class="src">${srcs.map((s) => `<li>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title || s.url)}</a>` : esc(s.title)} <span class="stat">${esc(s.type || "")}</span></li>`).join("")}</ol>` : ""}
    <div id="fb-box"></div>
    <div class="bar" style="margin-top:16px"><button class="btn wa" type="button" id="rp-open">📄 إرسال التقرير PDF على واتساب</button><button class="btn ghost" type="button" id="new-case">+ حالة جديدة</button></div>
  </section>`;
  renderStepper(); renderFeedback();
  $("#rp-open").addEventListener("click", openReportSheet);
  $$("[data-rp]", el).forEach((b) => b.addEventListener("click", openReportSheet));
  $("#new-case").addEventListener("click", () => { CUR = null; F.device = ""; F.brand = F.series = F.model = F.error_code = F.description = F.hypotheses = ""; F.symptoms.clear(); F.obs = {}; F.checks = []; F.hyps = []; DMODE = "find"; FQ.q = ""; FQ.P = null; renderFind(); window.scrollTo({ top: 0 }); });
  $$("[data-guide]", el).forEach((b) => b.addEventListener("click", () => openGuide(b.dataset.guide)));
}
/* ---------- technical PDF report + send to a WhatsApp number ---------- */
const loadScript = (src) => new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
const waNum = (p) => { let d = String(p || "").replace(/\D/g, ""); if (d.startsWith("00")) d = d.slice(2); if (d.startsWith("961")) return d; if (d.startsWith("0")) d = d.slice(1); return d.length <= 8 ? "961" + d : d; };
const OBS_AR = { refrigerant: "الفريون", voltage: "الجهد V", amps: "الأمبير A", suction_bar: "ضغط السحب bar", discharge_bar: "ضغط الطرد bar", cabinet_c: "حرارة البراد °C", room_c: "حرارة الغرفة °C", ambient_c: "الحرارة الخارجية °C", return_air_c: "هواء راجع °C", supply_air_c: "هواء خارج °C", water_pressure: "ضغط الماء", program: "المرحلة", age: "عمر الجهاز", onset: "بداية العطل", unit_type: "نوع الوحدة", controller: "الكنترولر", series: "السلسلة", family_specs: "مواصفات السلسلة", checks_done: "فحوصات المعلم" };
const RP_NUM = /(?<![\w.\-−+])(?:[+\-−±≈≤≥<>~]\s?)?\d[\d.,:/]*(?:\s?(?:[–\-…~]|to)\s?[+\-−]?\d[\d.,]*)*(?:\s?(?:°C|°F|bar\s?\(g\)|bar|psi|MΩ|kΩ|Ω|µF|μF|kW|W|mA|A|V|Hz|N·m|mm|cm|m|kg|g|K|%|L\/min|microns?|min|s|BTU))?(?![\w\u0600-\u06FF])/g;
const escN = (s) => esc(s).replace(RP_NUM, (m) => `<span class="rp-ltr" dir="ltr">${m}</span>`);
function reportBlocks() {
  const R = CUR.result || {}, inp = CUR.input || {}, B = [];
  const row = (k, v) => v ? `<tr><th>${escN(k)}</th><td>${escN(v)}</td></tr>` : "";
  const devAr = DEVICES[inp.device] ? DEVICES[inp.device].ar : inp.device || "";
  const syms = (inp.symptoms || []).map((k) => (SYM[inp.device] || {})[k] || k).join("، ");
  B.push(`<div class="rp-title"><div><div class="rp-k">تقرير تشخيص فني</div><h1>${escN(R.headline || "نتيجة التشخيص")}</h1></div><div class="rp-conf"><b>${Math.round(R.confidence || 0)}%</b><span>درجة الثقة</span></div></div>`);
  B.push(`<table class="rp-t">${row("رقم الحالة", "#" + CUR.id)}${row("التاريخ", new Date().toLocaleDateString("en-GB"))}${row("الجهاز", devAr)}${row("الشركة / الموديل", [inp.brand, inp.model].filter(Boolean).join(" · "))}${row("كود العطل", inp.error_code)}${row("الأعراض", syms)}${row("وصف المعلم", inp.description)}${row("احتمالات المعلم", inp.hypotheses)}</table>`);
  const obs = Object.entries(inp.observations || {}).filter(([k, v]) => v && OBS_AR[k]);
  if (obs.length) B.push(`<h2>القياسات والملاحظات</h2><table class="rp-t">${obs.map(([k, v]) => row(OBS_AR[k], v)).join("")}</table>`);
  if (R.summary) B.push(`<h2>الخلاصة</h2><p>${escN(R.summary)}</p>${R.confidence_reason ? `<p class="rp-m">سبب درجة الثقة: ${escN(R.confidence_reason)}</p>` : ""}`);
  if ((R.causes || []).length) { B.push(`<h2>الأسباب المرجّحة</h2>`); R.causes.forEach((c) => B.push(`<div class="rp-cause"><div class="rp-ch"><b>${escN(c.cause)}</b><span>${Math.round(c.probability || 0)}%</span></div><div class="rp-bar"><i style="width:${Math.max(3, Math.min(100, c.probability || 0))}%"></i></div>${c.why ? `<p class="rp-m">${escN(c.why)}</p>` : ""}${(c.evidence || []).length ? c.evidence.map((e) => `<div class="rp-li">${escN(e)}</div>`).join("") : ""}</div>`)); }
  if ((R.technician_review || []).length) B.push(`<h2>مراجعة احتمالات المعلم</h2><table class="rp-t">${R.technician_review.map((t) => `<tr><th>${escN((VERD[t.verdict] || ["—"])[0])}</th><td><b>${escN(t.hypothesis)}</b><br><span class="rp-m">${escN(t.reason || "")}</span></td></tr>`).join("")}</table>`);
  if ((R.safety || []).length) B.push(`<div class="rp-safe"><b>السلامة</b>${R.safety.map((s) => `<div class="rp-li">${escN(s)}</div>`).join("")}</div>`);
  const steps = R.steps || [];
  if (steps.length) { B.push(`<h2>خطوات الفحص ونتائجها</h2>`); steps.forEach((s0, i) => { const s = stepView(s0), lg = (CUR.log || [])[i] || null; const st = !lg ? ["لم تُنفّذ", "na"] : lg.r === "ok" ? ["سليم", "ok"] : lg.r === "fail" ? ["غير سليم", "bad"] : ["تخطّي", "na"];
    B.push(`<div class="rp-step"><div class="rp-sh"><span class="rp-n">${i + 1}</span><b>${escN(s.title)}</b><span class="rp-st ${st[1]}">${st[0]}</span></div>${s.action ? `<p>${escN(s.action)}</p>` : ""}${lg && lg.v ? `<p><b>القراءة:</b> <span dir="ltr">${escN(lg.v)} ${escN(s.m ? s.m.unit : "")}</span></p>` : ""}${s.expected ? `<p class="rp-m">السليم: ${escN(s.expected)}</p>` : ""}${lg && lg.r === "fail" && s.fail ? `<p class="rp-m">عند عدم السلامة: ${escN(s.fail)}</p>` : ""}</div>`); }); }
  if ((R.parts || []).length) B.push(`<h2>القطع المحتملة</h2><table class="rp-t">${R.parts.map((p) => row(p.name, p.note || "—")).join("")}</table>`);
  const rt = R.refrigerant_targets; if (rt && (rt.values || []).length) B.push(`<h2>الفريون والضغوط المناسبة ${rt.refrigerant ? `(${escN(rt.refrigerant)})` : ""}</h2><table class="rp-t">${rt.values.map((v) => row(v.label, v.value)).join("")}</table>${rt.notes ? `<p class="rp-m">${escN(rt.notes)}</p>` : ""}`);
  if (CUR.status && CUR.status !== "open") B.push(`<h2>نتيجة التصليح</h2><table class="rp-t">${row("الحالة", CUR.status === "resolved" ? "تم الإصلاح" : "لم يُحل")}${row("السبب الفعلي", CUR.actual_cause)}</table>`);
  if ((R.sources || []).length) B.push(`<h2>المصادر</h2><div class="rp-src">${R.sources.slice(0, 10).map((s, k) => `<div class="rp-li n" data-n="${k + 1}.">${escN(s.title || s.url)}${s.url ? `<br><span dir="ltr">${esc(s.url)}</span>` : ""}</div>`).join("")}</div>`);
  B.push(`<p class="rp-m rp-note">هذا التقرير صادر عن منصة iCOOL Service Pro كمساعدة فنية للمعلم، والقرار النهائي للفني بعد القياس على الجهاز.</p>`);
  return B;
}
const RP_CSS = `.rp-page{width:794px;height:1123px;box-sizing:border-box;padding:36px 44px 56px;background:#fff;color:#14222f;font-family:"IBM Plex Sans Arabic","Cairo",Tahoma,sans-serif;font-size:13px;line-height:1.65;direction:rtl;position:relative;overflow:hidden}
.rp-head{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0066A7;padding-bottom:10px;margin-bottom:14px}.rp-head img{height:52px}
.rp-co{text-align:left;direction:ltr;font-size:11px;color:#5b6977;line-height:1.5}.rp-co b{color:#14222f;font-size:13px}.rp-co i{display:block;color:#F1471E;font-style:normal;font-weight:700;letter-spacing:2px}
.rp-wm{position:absolute;top:36%;left:22%;width:55%;opacity:.07;transform:rotate(22deg);pointer-events:none}
.rp-foot{position:absolute;bottom:20px;left:44px;right:44px;border-top:1px solid #d6dee7;padding-top:6px;display:flex;justify-content:space-between;font-size:10px;color:#5b6977;direction:ltr}
.rp-body h1{margin:4px 0 0;font-size:20px;color:#0066A7;line-height:1.4}.rp-body h2{font-size:15px;color:#0066A7;margin:14px 0 6px;border-bottom:1px solid #d6dee7;padding-bottom:3px}
.rp-title{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}.rp-k{color:#F1471E;font-weight:700;font-size:12px}
.rp-conf{flex:none;text-align:center;border:2px solid #0066A7;border-radius:12px;padding:6px 12px}.rp-conf b{display:block;font-size:22px;color:#0066A7}.rp-conf span{font-size:10px;color:#5b6977}
.rp-t{width:100%;border-collapse:collapse;margin:8px 0}.rp-t th,.rp-t td{border:1px solid #d6dee7;padding:5px 8px;vertical-align:top;text-align:right}.rp-t th{background:#f6f9fc;width:28%;font-weight:700}
.rp-m{color:#5b6977;font-size:12px;margin:2px 0}.rp-body p{margin:4px 0}.rp-body ul,.rp-body ol{margin:4px 0;padding-right:20px}
.rp-cause{border:1px solid #d6dee7;border-radius:8px;padding:8px 10px;margin:6px 0}.rp-ch{display:flex;justify-content:space-between}.rp-ch span{color:#F1471E;font-weight:700}
.rp-bar{height:6px;background:#eef3f8;border-radius:6px;margin:4px 0}.rp-bar i{display:block;height:100%;background:#0066A7;border-radius:6px}
.rp-safe{background:#fdf1ee;border:1px solid #F1471E;border-radius:8px;padding:8px 10px;margin:10px 0}.rp-safe b{color:#c2321b}
.rp-step{border-bottom:1px dashed #d6dee7;padding:6px 0}.rp-sh{display:flex;gap:8px;align-items:center}.rp-n{flex:none;width:22px;height:22px;border-radius:50%;background:#e1eef8;color:#0066A7;font-weight:700;display:flex;align-items:center;justify-content:center;font-size:11px}
.rp-st{margin-right:auto;font-size:11px;border-radius:99px;padding:1px 8px;font-weight:700}.rp-st.ok{background:#e1f3e8;color:#17804a}.rp-st.bad{background:#fbe7e3;color:#c2321b}.rp-st.na{background:#eef3f8;color:#5b6977}
.rp-src{font-size:11px}.rp-src span[dir=ltr]{color:#5b6977;word-break:break-all}.rp-li{position:relative;padding-right:16px;margin:2px 0}.rp-li::before{content:"•";position:absolute;right:2px;top:0;color:#0066A7;font-weight:700}.rp-li.n{padding-right:22px}.rp-li.n::before{content:attr(data-n);font-size:11px}.rp-ltr{unicode-bidi:isolate;display:inline-block}.rp-note{margin-top:14px}`;
async function makeReportPDF(onStep) {
  onStep && onStep("تحميل أدوات الـ PDF…");
  await Promise.all([loadScript("vendor/html2canvas.min.js"), loadScript("vendor/jspdf.umd.min.js")]);
  const logo = (document.querySelector('img[src^="data:image/png"]') || {}).src || "";
  const host = document.createElement("div"); host.setAttribute("aria-hidden", "true");
  host.style.cssText = "position:fixed;left:-10000px;top:0;z-index:-1";
  host.innerHTML = `<style>${RP_CSS}</style>`; document.body.appendChild(host);
  const newPage = () => { const p = document.createElement("div"); p.className = "rp-page";
    p.innerHTML = `${logo ? `<img class="rp-wm" src="${logo}" alt="">` : ""}<div class="rp-head">${logo ? `<img src="${logo}" alt="iCOOL">` : "<b>iCOOL</b>"}<div class="rp-co"><b>iCOOL Trading &amp; Contracting</b><i>HVAC • SOLAR • MEP</i>ELECTROMECHANICAL SERVICES<br>Tel/WhatsApp: +961 3 715 512 · info.icool.lb@gmail.com</div></div><div class="rp-body"></div><div class="rp-foot"><span>iCOOL Trading &amp; Contracting — COOL YOUR LIFE</span><span class="rp-pn"></span></div>`;
    host.appendChild(p); return p; };
  try {
    await (document.fonts ? document.fonts.ready : Promise.resolve());
    const pages = [newPage()]; const limit = () => 1123 - 56 - 8;
    for (const html of reportBlocks()) {
      let p = pages[pages.length - 1], body = p.querySelector(".rp-body");
      const t = document.createElement("div"); t.innerHTML = html;
      const nodes = [...t.childNodes]; nodes.forEach((n) => body.appendChild(n));
      if (body.offsetTop + body.scrollHeight > limit() && body.childNodes.length > nodes.length) { nodes.forEach((n) => n.remove()); p = newPage(); pages.push(p); body = p.querySelector(".rp-body"); nodes.forEach((n) => body.appendChild(n)); }
    }
    pages.forEach((p, i) => { p.querySelector(".rp-pn").textContent = `Case #${CUR.id} · ${i + 1}/${pages.length}`; });
    const { jsPDF } = window.jspdf; const pdf = new jsPDF({ unit: "pt", format: "a4", compress: true });
    for (let i = 0; i < pages.length; i++) {
      onStep && onStep(`تجهيز الصفحة ${i + 1} من ${pages.length}…`);
      const c = await window.html2canvas(pages[i], { scale: 2, backgroundColor: "#ffffff", logging: false, useCORS: true });
      if (i) pdf.addPage();
      pdf.addImage(c.toDataURL("image/jpeg", 0.86), "JPEG", 0, 0, 595.28, 841.89);
    }
    return pdf.output("blob");
  } finally { host.remove(); }
}
function openReportSheet() {
  if (!CUR || !CUR.result) return;
  let nums = []; try { nums = JSON.parse(localStorage.getItem("icool_wa") || "[]"); } catch (e) {}
  const inp = CUR.input || {}, R = CUR.result || {};
  const intro = `مرحباً، هذا تقرير تشخيص iCOOL للحالة #${CUR.id}${inp.brand || inp.device ? ` (${[DEVICES[inp.device] ? DEVICES[inp.device].ar : "", inp.brand, inp.model].filter(Boolean).join(" ")})` : ""}: ${R.headline || ""}. أرسل لك ملف الـ PDF الآن.`;
  I().setSheet(`<div class="sheet-head"><h2 class="t">إرسال التقرير PDF على واتساب</h2><button class="x" type="button" data-close aria-label="إغلاق">×</button></div>
    <div class="rp-sheet">
      <div class="field"><label for="rp-num">رقم الواتساب</label><input id="rp-num" type="tel" dir="ltr" inputmode="tel" autocomplete="tel" placeholder="03 123 456" value="${esc(nums[0] || "")}"></div>
      ${nums.length ? `<div class="chips">${nums.map((n) => `<button type="button" class="chip" data-rpn="${esc(n)}" dir="ltr">${esc(n)}</button>`).join("")}</div>` : ""}
      <div class="msg bad" id="rp-err" hidden></div>
      <ol class="rp-how">
        <li><b>افتح المحادثة مع الرقم</b><span class="stat">يفتح واتساب على الرقم برسالة قصيرة جاهزة. اضغط إرسال ثم ارجع إلى هنا.</span><a class="btn sm" id="rp-chat" href="#" target="_blank" rel="noopener">١. افتح محادثة الرقم</a></li>
        <li><b>أرسل ملف الـ PDF</b><span class="stat">اختر واتساب من قائمة المشاركة، وستجد المحادثة نفسها في أعلى القائمة.</span><button class="btn warn sm" type="button" id="rp-share" disabled>جارِ تجهيز الـ PDF…</button></li>
      </ol>
      <div class="bar"><button class="btn ghost sm" type="button" id="rp-dl" disabled>حفظ الـ PDF فقط</button><span class="stat" id="rp-st"></span></div>
    </div>`);
  const ni = $("#rp-num"), err = $("#rp-err"), chat = $("#rp-chat");
  const valid = () => { const d = waNum(ni.value); return d.length >= 10 && d.length <= 15 ? d : ""; };
  const remember = () => { const v = ni.value.trim(); if (!v) return; nums = [v, ...nums.filter((x) => x !== v)].slice(0, 5); try { localStorage.setItem("icool_wa", JSON.stringify(nums)); } catch (e) {} };
  const upd = () => { const d = valid(); chat.href = d ? `https://wa.me/${d}?text=${encodeURIComponent(intro)}` : "#"; chat.classList.toggle("dis", !d); };
  ni.addEventListener("input", upd); upd();
  $$("[data-rpn]").forEach((b) => b.addEventListener("click", () => { ni.value = b.dataset.rpn; upd(); }));
  chat.addEventListener("click", (e) => { if (!valid()) { e.preventDefault(); err.textContent = "اكتب رقم واتساب صحيحاً، مثل 03 123 456 أو ‎+961 3 123 456."; err.hidden = false; ni.focus(); return; } err.hidden = true; remember(); });
  let file = null; const name = `iCOOL-diagnosis-${CUR.id}.pdf`;
  makeReportPDF((t) => { const s = $("#rp-st"); if (s) s.textContent = t; }).then((blob) => {
    file = new File([blob], name, { type: "application/pdf" });
    const sh = $("#rp-share"), dl = $("#rp-dl"), st = $("#rp-st"); if (!sh) return;
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    sh.disabled = false; sh.textContent = canShare ? "٢. شارك ملف الـ PDF" : "٢. نزّل الـ PDF ثم أرسله"; dl.disabled = false; st.textContent = `جاهز · ${Math.max(1, Math.round(blob.size / 1024))} KB`;
    const download = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); };
    sh.addEventListener("click", async () => { remember();
      if (canShare) { try { await navigator.share({ files: [file], title: name, text: intro.replace("أرسل لك ملف الـ PDF الآن.", "") }); } catch (e) { if (e && e.name !== "AbortError") download(); } }
      else { download(); st.textContent = "تم تنزيل الملف. أرفقه في محادثة واتساب التي فتحتها."; } });
    dl.addEventListener("click", download);
  }).catch(() => { const s = $("#rp-st"); if (s) s.textContent = "تعذّر تجهيز الـ PDF. تحقّق من الإنترنت وحاول مجدداً."; const sh = $("#rp-share"); if (sh) sh.textContent = "تعذّر التجهيز"; });
}
function checklist(k, items) {
  return `<div class="checks">${items.map((t, i) => `<label class="chk"><input type="checkbox" id="ck-${k}-${i}"><span>${esc(typeof t === "string" ? t : t.text_ar || "")}${t && t.expected_ar ? `<small class="stat"> — ${esc(t.expected_ar)}</small>` : ""}</span></label>`).join("")}</div>`;
}
/* stepper shared by cases and library guides: steps use either {title,action,measure{label,unit,min,max},expected,if_fail} or *_ar fields */
function stepView(s) {
  return { title: s.title || s.title_ar || "", action: s.action || s.action_ar || "", expected: s.expected || s.expected_ar || "", fail: s.if_fail || s.if_fail_ar || "",
    warn: s.warning_ar || s.warning || "", tip: s.tip_ar || s.tip || "", m: s.measure ? { label: s.measure.label || s.measure.label_ar || "", unit: s.measure.unit || "", min: s.measure.min, max: s.measure.max } : null };
}
function makeStepper(host, steps, logArr, onLog, opts = {}) {
  let i = Math.min(logArr.length, steps.length - 1); if (i < 0) i = 0;
  const draw = () => {
    const s = stepView(steps[i]), lg = logArr[i] || {};
    const range = s.m && (s.m.min != null || s.m.max != null) ? `${s.m.min != null ? s.m.min : "…"} – ${s.m.max != null ? s.m.max : "…"} ${esc(s.m.unit)}` : "";
    host.innerHTML = `<div class="stepper">
      <div class="st-dots">${steps.map((_, k) => `<button type="button" class="st-dot ${logArr[k] ? logArr[k].r : ""} ${k === i ? "cur" : ""}" data-go="${k}" aria-label="خطوة ${k + 1}">${k + 1}</button>`).join("")}</div>
      <div class="st-card"><div class="stat">خطوة ${i + 1} من ${steps.length}</div><h4>${esc(s.title)}</h4><p>${esc(s.action)}</p>
        ${s.warn ? `<div class="msg bad">⚠️ ${esc(s.warn)}</div>` : ""}
        ${s.m ? `<div class="st-measure"><label for="st-val">${esc(s.m.label)} ${range ? `<span class="stat">(السليم: <span dir="ltr">${range}</span>)</span>` : ""}</label><div class="bar"><input id="st-val" inputmode="decimal" dir="ltr" value="${esc(lg.v || "")}" placeholder="القيمة المقاسة"><span class="stat">${esc(s.m.unit)}</span><span id="st-eval"></span></div></div>` : ""}
        ${s.expected ? `<div class="st-exp"><b>النتيجة السليمة:</b> ${esc(s.expected)}</div>` : ""}
        <div class="st-fail" ${lg.r === "fail" ? "" : "hidden"}><b>إذا لم تكن سليمة:</b> ${esc(s.fail)}</div>
        ${s.tip ? `<div class="stat">💡 ${esc(s.tip)}</div>` : ""}
        <div class="bar st-act"><button class="btn sm st-ok" type="button" data-r="ok">${opts.learn ? "✓ فهمت / نفّذت" : "✓ سليمة"}</button>${opts.learn ? "" : `<button class="btn sm st-bad" type="button" data-r="fail">✗ غير سليمة</button>`}<button class="btn ghost sm" type="button" data-r="skip">تخطي</button>
          <span class="sp"></span>${i > 0 ? `<button class="btn ghost sm" type="button" data-nav="-1">السابق</button>` : ""}${i < steps.length - 1 ? `<button class="btn ghost sm" type="button" data-nav="1">التالي</button>` : ""}</div>
      </div></div>`;
    const inp = $("#st-val", host);
    const evalV = () => { if (!inp || !s.m) return null; const v = parseFloat(inp.value.replace(",", ".")); const out = $("#st-eval", host); if (!isFinite(v)) { out.textContent = ""; return null; }
      const ok = (s.m.min == null || v >= s.m.min) && (s.m.max == null || v <= s.m.max); out.className = "spill " + (ok ? "ok" : "bad"); out.textContent = ok ? "ضمن المدى" : "خارج المدى"; return ok; };
    if (inp) { inp.addEventListener("input", evalV); evalV(); }
    $$("[data-go]", host).forEach((b) => b.addEventListener("click", () => { i = +b.dataset.go; draw(); }));
    $$("[data-nav]", host).forEach((b) => b.addEventListener("click", () => { i = Math.max(0, Math.min(steps.length - 1, i + +b.dataset.nav)); draw(); }));
    $$("[data-r]", host).forEach((b) => b.addEventListener("click", () => {
      const r = b.dataset.r; logArr[i] = { id: steps[i].id || "s" + (i + 1), r, v: inp ? inp.value : "", t: new Date().toISOString() };
      onLog && onLog(logArr);
      if (r === "fail") { draw(); $(".st-fail", host).hidden = false; const box = document.createElement("div"); box.className = "bar"; box.style.marginTop = "8px";
        box.innerHTML = `<button class="btn sm warn" type="button" id="st-found">وجدت العطل ← سجّل النتيجة</button>${i < steps.length - 1 ? `<button class="btn ghost sm" type="button" id="st-cont">تابع الفحص</button>` : ""}`;
        $(".st-card", host).appendChild(box);
        $("#st-found", host).addEventListener("click", () => { const fb = $("#fb-box"); if (fb) { fb.scrollIntoView({ behavior: "smooth" }); const sel = $("#fb-cause"); if (sel && stepView(steps[i]).fail) { const o = [...sel.options].find((x) => x.value === "__other"); $("#fb-other").value = stepView(steps[i]).fail.slice(0, 200); sel.value = "__other"; $("#fb-other").hidden = false; } } });
        const ct = $("#st-cont", host); if (ct) ct.addEventListener("click", () => { i++; draw(); });
        return; }
      if (i < steps.length - 1) { i++; draw(); } else { draw(); const d = document.createElement("div"); d.className = "msg ok"; d.style.marginTop = "8px"; d.textContent = opts.learn ? "أنهيت خطوات الدرس ✓ انتقل إلى الاختبار بالأسفل." : "انتهت الخطوات. سجّل نتيجة التصليح بالأسفل لتتعلّم المنصة."; $(".st-card", host).appendChild(d); }
    }));
  };
  draw();
}
function renderStepper() {
  const steps = (CUR.result && CUR.result.steps) || [];
  const host = $("#stepper"); if (!steps.length) { host.innerHTML = '<div class="stat">لا توجد خطوات.</div>'; return; }
  let t = null;
  makeStepper(host, steps, CUR.log, (lg) => { clearTimeout(t); t = setTimeout(() => I().rpc("svc_case_step", { p_code: I().CODE, p_device: I().DEV, p_id: CUR.id, p_log: lg }).catch(() => {}), 600); });
}
function renderFeedback() {
  const box = $("#fb-box"), R = CUR.result || {};
  if (CUR.status !== "open") { box.innerHTML = `<div class="msg ok" style="margin-top:16px">${CUR.status === "resolved" ? "✓ تم الإصلاح" : "لم يُحل"}${CUR.actual_cause ? ` — السبب الفعلي: <b>${esc(CUR.actual_cause)}</b>` : ""}. شكراً، المنصة تعلّمت من هذه الحالة.</div>`; return; }
  box.innerHTML = `<form class="fb" id="fb-form" autocomplete="off"><h3 class="sec" style="margin-top:0">🧠 نتيجة التصليح (Feedback)</h3>
    <div class="stat">ملاحظتك تجعل المنصة أذكى: الحالات المشابهة القادمة ستستفيد من السبب الفعلي الذي وجدته.</div>
    <div class="bar fb-yn"><button type="button" class="chip" data-fixed="1" aria-pressed="false">✓ تم الإصلاح</button><button type="button" class="chip" data-fixed="0" aria-pressed="false">✗ لم يُحل</button></div>
    <div class="field"><label for="fb-cause">السبب الفعلي</label><select id="fb-cause"><option value="">— اختر —</option>${(R.causes || []).map((c) => `<option>${esc(c.cause)}</option>`).join("")}<option value="__other">سبب آخر…</option></select><input id="fb-other" placeholder="اكتب السبب الفعلي" hidden></div>
    <div class="field"><label for="fb-parts">القطع التي استُبدلت (افصل بفاصلة)</label><input id="fb-parts" placeholder="${esc((R.parts || []).map((p) => p.name).slice(0, 3).join("، "))}"></div>
    <div class="field"><label for="fb-fix">شو اللي حلّ المشكلة؟</label><textarea id="fb-fix" rows="2"></textarea></div>
    <div class="field"><label>تقييم مساعدة المنصة</label><div class="stars">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star" data-star="${n}" aria-label="${n}">★</button>`).join("")}</div></div>
    <div class="field"><label for="fb-notes">ملاحظات للمهندس</label><textarea id="fb-notes" rows="2"></textarea></div>
    <button class="btn" type="submit" id="fb-send">إرسال النتيجة</button><div class="msg bad" id="fb-msg" hidden></div></form>`;
  let fixed = null, rating = 0;
  $$("[data-fixed]", box).forEach((b) => b.addEventListener("click", () => { fixed = b.dataset.fixed === "1"; $$("[data-fixed]", box).forEach((x) => x.setAttribute("aria-pressed", String(x === b))); }));
  $$("[data-star]", box).forEach((b) => b.addEventListener("click", () => { rating = +b.dataset.star; $$("[data-star]", box).forEach((x) => x.classList.toggle("on", +x.dataset.star <= rating)); }));
  $("#fb-cause").addEventListener("change", (e) => { $("#fb-other").hidden = e.target.value !== "__other"; });
  $("#fb-form").addEventListener("submit", async (e) => {
    e.preventDefault(); const m = $("#fb-msg");
    if (fixed === null) { m.textContent = "اختر: تم الإصلاح أو لم يُحل."; m.hidden = false; return; }
    const sel = $("#fb-cause").value, cause = sel === "__other" ? $("#fb-other").value.trim() : sel;
    if (fixed && !cause) { m.textContent = "اكتب السبب الفعلي ليتعلّم منه النظام."; m.hidden = false; return; }
    const fb = { fixed, actual_cause: cause, parts: $("#fb-parts").value.split(/[,،]/).map((x) => x.trim()).filter(Boolean), fix: $("#fb-fix").value.trim(), notes: $("#fb-notes").value.trim(), rating: rating || null, steps_done: CUR.log.filter(Boolean).length };
    $("#fb-send").disabled = true;
    try { const j = await I().rpc("svc_case_feedback", { p_code: I().CODE, p_device: I().DEV, p_id: CUR.id, p_fb: fb });
      if (!j.ok) throw 0; CUR.status = fixed ? "resolved" : "unresolved"; CUR.actual_cause = cause; renderFeedback(); const p = $(".res .pipeline"); if (p) p.outerHTML = pipelineHTML({ tech: "done", eng: "done", res: "done", rev: "done", fb: "done" });
    } catch (er) { m.textContent = "تعذّر الإرسال. أعد المحاولة."; m.hidden = false; $("#fb-send").disabled = false; }
  });
}

/* ================= MY CASES ================= */
async function renderCases() {
  const el = $("#tab-cases");
  el.innerHTML = `<h2 class="tab-h">حالاتي</h2><div class="busy"><svg class="loader" aria-hidden="true"><use href="#g-split"/></svg>جارِ التحميل…</div>`;
  let j; try { j = await I().rpc("svc_my_cases", { p_code: I().CODE, p_device: I().DEV, p_id: null }); } catch (e) { j = null; }
  if (!j || !j.ok) { el.innerHTML = `<h2 class="tab-h">حالاتي</h2><div class="msg bad">تعذّر التحميل.</div>`; return; }
  const ST = { open: ["مفتوحة", "warn"], resolved: ["تم الإصلاح", "ok"], unresolved: ["لم تُحل", "bad"] };
  el.innerHTML = `<h2 class="tab-h">حالاتي</h2>${j.cases.length ? `<div class="list">${j.cases.map((c) => `<button class="row case-row ${DEVICES[c.device]?.tone || ""}" type="button" data-case="${c.id}"><span><span class="m"><span class="dev-mini">${icon(c.device)}</span><span>${esc(c.brand || DEVICES[c.device]?.ar || "")} ${esc(c.model || "")}</span></span><br><span class="b">${esc(c.title || (c.symptoms || []).map((s) => SYM[c.device]?.[s] || s).join("، "))}</span></span><span class="stat">#${c.id} · ${new Date(c.created_at).toLocaleDateString("en-GB")}${c.confidence != null ? ` · ثقة ${c.confidence}%` : ""}</span><span class="pills"><span class="spill ${(ST[c.status] || ST.open)[1]}">${(ST[c.status] || ST.open)[0]}</span>${c.error_code ? `<span class="pill">${esc(c.error_code)}</span>` : ""}</span></button>`).join("")}</div>` : `<div class="empty"><span>لا توجد حالات بعد.</span><button class="btn" type="button" data-tabgo="diag">ابدأ أول تشخيص</button></div>`}`;
  $$("[data-case]", el).forEach((b) => b.addEventListener("click", () => openCase(+b.dataset.case)));
  $$("[data-tabgo]", el).forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tabgo)));
}
async function openCase(id) {
  const j = await I().rpc("svc_my_cases", { p_code: I().CODE, p_device: I().DEV, p_id: id }).catch(() => null);
  if (!j || !j.ok || !j.case) return;
  const c = j.case;
  CUR = { id: c.id, result: c.result, research: c.result && c.result.research, log: Array.isArray(c.steps_log) ? c.steps_log : [], status: c.status, actual_cause: c.actual_cause,
    input: { device: c.device, brand: c.brand, model: c.model, error_code: c.error_code, description: c.description } };
  setTab("diag");
  if (!c.result || !c.result.steps) { resumeCase(c.id); return; }
  renderResult();
}

/* ================= LIBRARY ================= */
let LIBF = { dev: "", q: "", sec: "guides" };
function renderLib() {
  const el = $("#tab-lib"); if (!KB) { el.innerHTML = '<div class="busy">جارِ التحميل…</div>'; loadKB().then(renderLib); return; }
  const secs = [["guides", "الإجراءات والأدلة"], ["models", "الموديلات والمواصفات"], ["pt", "الفريون والضغوط"], ["codes", "أكواد الأعطال"], ["field", "حالات ميدانية"], ["parts", "قطع الغيار"], ["manuals", "الكتيبات Manuals"]];
  el.innerHTML = `<h2 class="tab-h">مكتبة iCOOL الفنية</h2>
   <div class="seg">${secs.map(([k, t]) => `<button type="button" class="seg-b" data-sec="${k}" aria-pressed="${LIBF.sec === k}">${t}</button>`).join("")}</div>
   <div id="lib-body"></div>`;
  $$("[data-sec]", el).forEach((b) => b.addEventListener("click", () => { LIBF.sec = b.dataset.sec; LIBF.fid = ""; LIBF.cb = ""; renderLib(); }));
  ({ guides: libGuides, models: libModels, pt: libPT, codes: libCodes, field: libField, parts: () => window.PARTS && window.PARTS.lib($("#lib-body")), manuals: libManuals })[LIBF.sec || "guides"]();
}
function devChips() {
  return `<div class="chips" style="margin-bottom:10px"><button type="button" class="chip" data-ldev="" aria-pressed="${!LIBF.dev}">الكل</button>${Object.entries(DEVICES).map(([k, v]) => `<button type="button" class="chip" data-ldev="${k}" aria-pressed="${LIBF.dev === k}">${v.ar}</button>`).join("")}<button type="button" class="chip" data-ldev="general" aria-pressed="${LIBF.dev === "general"}">عام</button></div>`;
}
function bindDevChips(fn) { $$("[data-ldev]").forEach((b) => b.addEventListener("click", () => { LIBF.dev = b.dataset.ldev; fn(); })); }
function libGuides() {
  const body = $("#lib-body"); const q = LIBF.q.toLowerCase();
  const gs = (KB.guides || []).filter((g) => (!LIBF.dev || g.domain === LIBF.dev) && (!q || `${g.title_ar} ${g.title_en} ${(g.tags_ar || []).join(" ")} ${g.summary_ar}`.toLowerCase().includes(q)));
  body.innerHTML = `${devChips()}<input id="lib-q" class="lib-q" type="search" placeholder="ابحث في الأدلة… مثال: كابيليري، فاكيوم، ديفروست" value="${esc(LIBF.q)}">
   <div class="gcards">${gs.map((g) => `<button type="button" class="gcard ${DEVICES[g.domain]?.tone || "gen"}" data-guide="${esc(g.id)}"><span class="gc-ic">${icon(g.domain)}</span><span class="gc-k">${KIND[g.kind] || g.kind}</span><b>${esc(g.title_ar)}</b><small>${esc((g.summary_ar || "").slice(0, 110))}</small><span class="gc-meta">${"●".repeat(g.difficulty || 1)}<span class="dim">${"●".repeat(5 - (g.difficulty || 1))}</span> · ${g.time_min ? `${g.time_min} د` : ""} · ${(g.steps || []).length} خطوة</span></button>`).join("") || '<div class="stat">لا توجد نتائج.</div>'}</div>`;
  bindDevChips(libGuides);
  const qi = $("#lib-q"); qi.addEventListener("input", () => { LIBF.q = qi.value; const pos = qi.selectionStart; libGuides(); const n = $("#lib-q"); n.focus(); n.setSelectionRange(pos, pos); });
  $$("[data-guide]", body).forEach((b) => b.addEventListener("click", () => openGuide(b.dataset.guide)));
}
function openGuide(id) {
  const g = guide(id); if (!g) return;
  const log = [];
  I().setSheet(`<div class="sheet-head"><div><div class="stat">${KIND[g.kind] || ""} · ${DEVICES[g.domain]?.ar || "عام"}${g.confidence === "medium" ? " · قيم تقريبية" : ""}</div><h2 class="t">${esc(g.title_ar)}</h2></div><button class="x" type="button" data-close aria-label="إغلاق">×</button></div>
    <p>${esc(g.summary_ar || "")}</p>
    <div class="bar">${(g.refrigerants || []).map((r) => `<span class="pill ref">${esc(r)}</span>`).join("")}${g.time_min ? `<span class="pill">${g.time_min} دقيقة</span>` : ""}<span class="pill">صعوبة ${g.difficulty || 1}/5</span></div>
    ${(g.safety_ar || []).length ? `<div class="safety"><b>⚠️ السلامة</b><ul>${g.safety_ar.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>` : ""}
    ${(g.tools || []).length ? `<h3 class="sec">العدّة</h3><div class="bar">${g.tools.map((t) => `<span class="pill">${esc(t)}</span>`).join("")}</div>` : ""}
    ${(g.pre_checks || []).length ? `<h3 class="sec">قبل البدء</h3>${checklist("gpre", g.pre_checks)}` : ""}
    <h3 class="sec">الخطوات</h3><div id="g-stepper"></div>
    ${(g.post_checks || []).length ? `<h3 class="sec">بعد الانتهاء</h3>${checklist("gpost", g.post_checks)}` : ""}
    ${(g.values || []).length ? `<h3 class="sec">قيم مرجعية</h3><div style="overflow-x:auto"><table class="caps-t"><tbody>${g.values.map((v) => `<tr><td>${esc(v.label_ar)}</td><td dir="ltr" style="text-align:left;font-weight:600">${esc(v.value)}</td><td class="stat">${esc(v.note_ar || "")}</td></tr>`).join("")}</tbody></table></div>` : ""}
    ${(g.common_mistakes_ar || []).length ? `<h3 class="sec">أخطاء شائعة</h3><ul class="ev">${g.common_mistakes_ar.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
    ${xlBlock({ lessons: relLessons([g.id], 4), field: relFieldForGuide(g) })}
    ${(g.sources || []).length ? `<h3 class="sec">المصادر</h3><ol class="src">${g.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title || s.url)}</a></li>`).join("")}</ol>` : ""}`);
  if ((g.steps || []).length) makeStepper($("#g-stepper"), g.steps, log, null);
}
/* refrigerant P/T tools */
function satP(rows, t, dew) { // linear interpolation bar(g)
  for (let k = 0; k < rows.length - 1; k++) { const a = rows[k], b = rows[k + 1]; if (t >= a[0] && t <= b[0] && a[1] != null && b[1] != null) { const ia = dew ? 2 : 1; return a[ia] + (b[ia] - a[ia]) * (t - a[0]) / (b[0] - a[0]); } } return null;
}
function satT(rows, p, dew) {
  const ia = dew ? 2 : 1;
  for (let k = 0; k < rows.length - 1; k++) { const a = rows[k], b = rows[k + 1]; if (a[ia] == null || b[ia] == null) continue; if (p >= a[ia] && p <= b[ia]) return a[0] + (b[0] - a[0]) * (p - a[ia]) / (b[ia] - a[ia]); } return null;
}
let PTR = "R134a";
function libPT() {
  const body = $("#lib-body"), P = KB.ptables; if (!P) { body.innerHTML = '<div class="stat">غير متوفر.</div>'; return; }
  const R = P.refrigerants[PTR] || Object.values(P.refrigerants)[0]; const blend = R.blend && R.glide_k_at_0c > 1;
  body.innerHTML = `<div class="chips" style="margin-bottom:10px">${Object.keys(P.refrigerants).map((k) => `<button type="button" class="chip" data-ref="${k}" aria-pressed="${k === PTR}">${k}</button>`).join("")}</div>
   <div class="refcard"><div class="bar"><b class="mono" style="font-size:1.3rem">${PTR}</b><span class="spill ${/A3|A2L/.test(R.class) ? "bad" : "free"}">${esc(R.class)}</span><span class="pill">زيت ${esc(R.oil)}</span><span class="pill">GWP ${R.gwp}</span>${blend ? `<span class="pill">Glide ${R.glide_k_at_0c} K</span>` : ""}</div><div class="stat">${esc(R.use_ar)}</div></div>
   <div class="calc-grid">
    <div class="calc"><h4>من الحرارة إلى الضغط</h4><label for="pt-t">حرارة التشبع <b id="pt-tv">−10</b> °C</label><input type="range" id="pt-t" min="-40" max="60" step="1" value="-10"><div class="big" id="pt-p">—</div><div class="stat" id="pt-p2"></div></div>
    <div class="calc"><h4>حاسبة Superheat</h4><div class="mgrid"><div class="field"><label for="sh-p">ضغط السحب bar(g)</label><input id="sh-p" inputmode="decimal" dir="ltr"></div><div class="field"><label for="sh-t">حرارة خط السحب °C</label><input id="sh-t" inputmode="decimal" dir="ltr"></div></div><div class="big" id="sh-out">—</div><div class="stat" id="sh-note">${blend ? "للخلطات: Superheat يُحسب من حرارة الـ Dew." : ""}</div></div>
    <div class="calc"><h4>حاسبة Subcooling</h4><div class="mgrid"><div class="field"><label for="sc-p">ضغط الطرد/السائل bar(g)</label><input id="sc-p" inputmode="decimal" dir="ltr"></div><div class="field"><label for="sc-t">حرارة خط السائل °C</label><input id="sc-t" inputmode="decimal" dir="ltr"></div></div><div class="big" id="sc-out">—</div><div class="stat">${blend ? "للخلطات: Subcooling يُحسب من حرارة الـ Bubble." : ""}</div></div>
   </div>
   <h3 class="sec">جدول الضغط والحرارة — ${PTR} <span class="stat">bar(g)</span></h3>
   <div class="pt-wrap"><table class="caps-t pt"><thead><tr><th>°C</th><th>${blend ? "Bubble" : "الضغط"}</th>${blend ? "<th>Dew</th>" : ""}<th>psig</th></tr></thead><tbody>${R.rows.filter((r) => r[1] != null && r[0] % 4 === 0).map((r) => `<tr data-t="${r[0]}"><td dir="ltr">${r[0]}</td><td dir="ltr">${r[1].toFixed(2)}</td>${blend ? `<td dir="ltr">${r[2].toFixed(2)}</td>` : ""}<td dir="ltr">${((blend ? r[2] : r[1]) * 14.5038).toFixed(1)}</td></tr>`).join("")}</tbody></table></div>
   <div class="stat" style="margin-top:6px">محسوبة بمكتبة CoolProp (معادلات حالة مكافئة لـ NIST REFPROP). الضغط النسبي = المطلق − 1.013 bar.</div>`;
  $$("[data-ref]", body).forEach((b) => b.addEventListener("click", () => { PTR = b.dataset.ref; libPT(); }));
  const rows = R.rows, tI = $("#pt-t");
  const upd = () => { const t = +tI.value; $("#pt-tv").textContent = (t > 0 ? "+" : "") + t; const pb = satP(rows, t, false), pd = satP(rows, t, true);
    $("#pt-p").innerHTML = pb == null ? "—" : `<span dir="ltr">${(blend ? pd : pb).toFixed(2)} bar(g)</span>`; $("#pt-p2").innerHTML = pb == null ? "" : blend ? `<span dir="ltr">Bubble ${pb.toFixed(2)} · Dew ${pd.toFixed(2)} bar(g) · ${(pd * 14.5038).toFixed(1)} psig</span>` : `<span dir="ltr">${(pb * 14.5038).toFixed(1)} psig</span>`;
    $$(".pt tr[data-t]", body).forEach((tr) => tr.classList.toggle("on", Math.abs(+tr.dataset.t - t) < 2)); };
  tI.addEventListener("input", upd); upd();
  const num = (id) => parseFloat(($("#" + id).value || "").replace(",", "."));
  const sh = () => { const p = num("sh-p"), t = num("sh-t"); const ts = satT(rows, p, true); $("#sh-out").innerHTML = isFinite(p) && isFinite(t) && ts != null ? `<span dir="ltr">${(t - ts).toFixed(1)} K</span> <small class="stat">(التشبع <span dir="ltr">${ts.toFixed(1)} °C</span>)</small>` : "—"; };
  const sc = () => { const p = num("sc-p"), t = num("sc-t"); const ts = satT(rows, p, false); $("#sc-out").innerHTML = isFinite(p) && isFinite(t) && ts != null ? `<span dir="ltr">${(ts - t).toFixed(1)} K</span> <small class="stat">(التكثيف <span dir="ltr">${ts.toFixed(1)} °C</span>)</small>` : "—"; };
  ["sh-p", "sh-t"].forEach((id) => $("#" + id).addEventListener("input", sh)); ["sc-p", "sc-t"].forEach((id) => $("#" + id).addEventListener("input", sc));
}
/* field cases (hard recurring faults from technician forums) */
function fieldCard(x, k) {
  return `<details class="fcase"><summary><span class="fc-top"><b>${esc(x.b)}</b>${x.code ? `<span class="pill mono" dir="ltr">${esc(x.code)}</span>` : ""}<span class="spill ${x.single_source ? "mute" : "ok"}">${x.single_source ? "مصدر واحد" : esc(x.reports) + " مصادر"}</span></span><span class="fc-sym">${esc(x.symptom_ar)}</span></summary>
    ${x.models ? `<div class="stat" dir="ltr" style="text-align:right">${esc(x.models)}</div>` : ""}
    <div class="fc-mis"><b>ما يُبدَّل خطأً:</b> ${esc(x.misleading_ar)}</div>
    <div class="fc-root"><b>السبب الفعلي:</b> ${esc(x.root_cause_ar)}</div>
    ${(x.how_to_confirm_ar || []).length ? `<b>كيف تتأكد قبل التبديل</b><ol class="ev">${x.how_to_confirm_ar.map((c) => `<li>${esc(c)}</li>`).join("")}</ol>` : ""}
    ${x.fix_ar ? `<b>الحل</b><p style="margin:4px 0">${esc(x.fix_ar)}</p>` : ""}
    ${(x.parts || []).length ? `<div class="bar">${x.parts.map((p) => `<span class="pill">${esc(p)}</span>`).join("")}</div>` : ""}
    ${xlForField(x)}
    ${(x.sources || []).length ? `<ol class="src">${x.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title || s.url)}</a></li>`).join("")}</ol>` : ""}
    ${k != null ? `<button class="btn sm" type="button" data-diag-field="${k}" style="margin-top:8px">شخّص حالة مشابهة</button>` : ""}</details>`;
}
function libField() {
  const body = $("#lib-body"); const q = normA(LIBF.q);
  const dev = ["ac", "washer", "fridge", "coldroom", "solar"].includes(LIBF.dev) ? LIBF.dev : "";
  const one = LIBF.fid ? (KB.field || []).filter((x) => x.id === LIBF.fid) : [];
  const cb = one.length ? "" : LIBF.cb || "";
  const list = one.length ? one : (KB.field || []).filter((x) => (!dev || x.d === dev) && (!cb || xlBrandHit(cb, x.b)) && (!q || normA([x.b, x.code, x.models, x.symptom_ar, x.root_cause_ar, x.misleading_ar, (x.parts || []).join(" ")].join(" ")).includes(q)));
  body.innerHTML = `<div class="chips" style="margin-bottom:10px"><button type="button" class="chip" data-fdev="" aria-pressed="${!dev}">الكل</button>${["fridge", "coldroom", "washer", "ac", "solar"].map((k) => `<button type="button" class="chip" data-fdev="${k}" aria-pressed="${dev === k}">${DEVICES[k].ar}</button>`).join("")}</div>
   <div class="msg info" style="margin-bottom:10px">أعطال صعبة ومتكررة جمعناها من منتديات الصيانة: ما يبدّله المعلمون خطأً عادة، والسبب الفعلي، وكيف تتأكد قبل التبديل. هي خبرة ميدانية وليست بيانات المصنّع.</div>
   <input id="lib-q" class="lib-q" type="search" placeholder="ابحث: الشركة، الكود، العَرَض… مثال: Samsung، OE، جليد" value="${esc(LIBF.q)}">
   ${one.length ? `<div class="bar" style="margin:6px 0"><span class="pill">حالة محددة</span><button class="btn ghost sm" type="button" data-fall>عرض كل الحالات</button></div>` : `${cb ? `<div class="bar" style="margin:6px 0"><span class="pill">الشركة: ${esc(cb)}</span><button class="btn ghost sm" type="button" data-fcbclr>× كل الشركات</button></div>` : ""}<div class="stat" style="margin:6px 0">${list.length} حالة</div>`}
   <div class="list">${list.map((x, k) => fieldCard(x, k)).join("") || '<div class="stat">لا توجد نتائج.</div>'}</div>`;
  $$("[data-fdev]", body).forEach((b) => b.addEventListener("click", () => { LIBF.dev = b.dataset.fdev; LIBF.fid = ""; libField(); }));
  const fa = $("[data-fall]", body); if (fa) fa.addEventListener("click", () => { LIBF.fid = ""; libField(); });
  const fcb = $("[data-fcbclr]", body); if (fcb) fcb.addEventListener("click", () => { LIBF.cb = ""; libField(); });
  if (one.length) { const d0 = $("details.fcase", body); if (d0) d0.open = true; }
  const qi = $("#lib-q"); qi.addEventListener("input", () => { LIBF.q = qi.value; LIBF.fid = ""; const pos = qi.selectionStart; libField(); const nn = $("#lib-q"); nn.focus(); nn.setSelectionRange(pos, pos); });
  $$("[data-diag-field]", body).forEach((b) => b.addEventListener("click", () => { const x = list[+b.dataset.diagField]; CUR = null; F.device = x.d; F.brand = x.b === "Generic" ? "" : x.b; F.series = ""; F.error_code = String(x.code || "").split(/[\/,(]/)[0].trim(); F.symptoms = new Set(); F.description = x.symptom_ar; DMODE = "wizard"; setTab("diag"); }));
}
// field cases similar to the current case (device + code / brand / words)
function similarField(inp, R) {
  if (!KB || !inp) return [];
  const n = (s) => String(s || "").toUpperCase().replace(/[\s\-./_]/g, "");
  const err = n(inp.error_code), br = String(inp.brand || "").toLowerCase();
  const W = new Set(String(`${R.headline || ""} ${(R.causes || []).map((c) => c.cause).join(" ")} ${inp.description || ""}`).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3));
  return (KB.field || []).filter((x) => x.d === inp.device).map((x) => {
    let s = 0;
    if (err && String(x.code || "").toUpperCase().split(/[\/,()\s]+/).some((p) => p && n(p) === err)) s += 5;
    if (br && x.b.toLowerCase() === br) s += 2; else if (x.b === "Generic") s += 0.5;
    for (const w of String(`${x.symptom_ar} ${x.root_cause_ar} ${(x.parts || []).join(" ")}`).toLowerCase().split(/[^\p{L}\p{N}]+/u)) if (w.length > 3 && W.has(w)) s += 0.5;
    return { x, s };
  }).filter((o) => o.s >= 2.5).sort((a, b) => b.s - a.s).slice(0, 3).map((o) => o.x);
}
function libCodes() {
  const body = $("#lib-body"); const n = (s) => String(s || "").toUpperCase().replace(/[\s\-./_]/g, ""); const q = n(LIBF.q);
  const dev = ["ac", "washer", "fridge", "coldroom", "solar"].includes(LIBF.dev) ? LIBF.dev : "";
  const cb = LIBF.cb || "";
  const list = (KB.codes || []).filter((x) => (!dev || x.d === dev) && (!cb || xlBrandHit(cb, x.b)) && (!q || n(x.c).includes(q) || n(x.b).includes(q) || n(x.t).includes(q))).slice(0, 80);
  body.innerHTML = `<div class="chips" style="margin-bottom:10px"><button type="button" class="chip" data-cdev="" aria-pressed="${!dev}">الكل</button><button type="button" class="chip" data-cdev="fridge" aria-pressed="${dev === "fridge"}">برادات</button><button type="button" class="chip" data-cdev="ac" aria-pressed="${dev === "ac"}">مكيفات</button><button type="button" class="chip" data-cdev="washer" aria-pressed="${dev === "washer"}">غسالات</button><button type="button" class="chip" data-cdev="coldroom" aria-pressed="${dev === "coldroom"}">غرف تبريد</button><button type="button" class="chip" data-cdev="solar" aria-pressed="${dev === "solar"}">طاقة شمسية</button></div>
   ${cb ? `<div class="bar" style="margin-bottom:8px"><span class="pill">الشركة: ${esc(cb)}</span><button class="btn ghost sm" type="button" data-cbclr>× كل الشركات</button></div>` : ""}
   <input id="lib-q" class="lib-q" type="search" placeholder="الكود أو الشركة… مثال: E1، H6، Gree" value="${esc(LIBF.q)}" dir="ltr">
   <div class="list">${list.map((x, k) => `<details class="codebox"><summary><b class="mono">${esc(x.c)}</b> <span class="stat">${esc(x.b)}${x.f ? " · " + esc(String(x.f).slice(0, 60)) : ""}</span><br>${esc(x.t)}</summary>
     ${x.m ? `<p class="stat">${esc(x.m)}</p>` : ""}${(x.causes || []).length ? `<b>الأسباب المحتملة</b><ul class="ev">${x.causes.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>` : ""}${(x.checks || []).length ? `<b>الفحوصات</b><ol class="ev">${x.checks.map((c) => `<li>${esc(c)}</li>`).join("")}</ol>` : ""}${(x.parts || []).length ? `<div class="bar">${x.parts.map((p) => `<span class="pill">${esc(p)}</span>`).join("")}</div>` : ""}${x.src ? `<div><a href="${esc(x.src)}" target="_blank" rel="noopener noreferrer">المصدر</a></div>` : ""}
     ${xlBlock({ field: relFieldForCode(x) })}
     <button class="btn sm" type="button" data-diag-code="${k}" style="margin-top:8px">شخّص هذا العطل</button></details>`).join("") || '<div class="stat">لا توجد نتائج.</div>'}</div>`;
  $$("[data-cdev]", body).forEach((b) => b.addEventListener("click", () => { LIBF.dev = b.dataset.cdev; libCodes(); }));
  const cbc = $("[data-cbclr]", body); if (cbc) cbc.addEventListener("click", () => { LIBF.cb = ""; libCodes(); });
  if (q && list.length === 1) { const d0 = $("details.codebox", body); if (d0) d0.open = true; }
  const qi = $("#lib-q"); qi.addEventListener("input", () => { LIBF.q = qi.value; const pos = qi.selectionStart; libCodes(); const nn = $("#lib-q"); nn.focus(); nn.setSelectionRange(pos, pos); });
  $$("[data-diag-code]", body).forEach((b) => b.addEventListener("click", () => { const x = list[+b.dataset.diagCode]; CUR = null; F.device = x.d; F.brand = x.b; F.series = ""; F.error_code = String(x.c).split(/[\/,]/)[0].trim(); F.symptoms = new Set(["error_code"].filter((k) => SYM[x.d][k])); DMODE = "wizard"; setTab("diag"); }));
}
function libModels() {
  const body = $("#lib-body"); const dev = ["fridge", "ac", "washer", "solar"].includes(LIBF.dev) ? LIBF.dev : "fridge"; LIBF.dev = dev;
  const q = normA(LIBF.mq || ""), b = LIBF.mb || "";
  const all = (KB.families || []).filter((f) => f.d === dev);
  const list = all.filter((f) => (!b || f.b === b) && (!q || normA([f.b, f.series, (f.prefixes || []).join(" "), f.type, f.refrigerant, f.compressor, f.motor].join(" ")).includes(q)));
  const brands = [...new Set(all.map((f) => f.b))].sort();
  body.innerHTML = `<div class="chips" style="margin-bottom:10px">${["fridge", "ac", "washer", "solar"].map((k) => `<button type="button" class="chip" data-mdev="${k}" aria-pressed="${dev === k}">${DEVICES[k].ar}</button>`).join("")}</div>
   <div class="mgrid">${cbHTML({ id: "lmb", label: "الشركة", items: [{ v: "", l: "كل الشركات" }, ...brands.map((x) => ({ v: x, l: x, s: `${all.filter((f) => f.b === x).length} سلسلة` }))], value: b, dir: "ltr", onChange: (v) => { LIBF.mb = v; libModels(); } })}
   <div class="field"><label for="lib-mq">بحث</label><input id="lib-mq" class="lib-q" type="search" placeholder="السلسلة أو أول رقم الموديل أو الفريون…" value="${esc(LIBF.mq || "")}" dir="ltr"></div></div>
   <div class="stat" style="margin:6px 0">${list.length} سلسلة · مصدر كل سلسلة ورابط الـ manual داخل البطاقة</div>
   <div class="list">${list.slice(0, 60).map((f, k) => `<div>${familyCard(f)}<button class="btn sm" type="button" data-diag-fam="${k}" style="margin:-4px 0 10px">شخّص عطل لهذا الموديل</button></div>`).join("") || '<div class="stat">لا توجد نتائج.</div>'}</div>`;
  cbBind(body);
  $$("[data-mdev]", body).forEach((x) => x.addEventListener("click", () => { LIBF.dev = x.dataset.mdev; LIBF.mb = ""; libModels(); }));
  const qi = $("#lib-mq"); qi.addEventListener("input", () => { LIBF.mq = qi.value; const pos = qi.selectionStart; libModels(); const nn = $("#lib-mq"); nn.focus(); nn.setSelectionRange(pos, pos); });
  $$("[data-diag-fam]", body).forEach((x) => x.addEventListener("click", () => { const f = list[+x.dataset.diagFam]; CUR = null; F.device = f.d; F.brand = f.b; F.series = famKey(f); F.error_code = ""; F.symptoms = new Set(); F.obs = f.refrigerant ? { refrigerant: f.refrigerant } : {}; DMODE = "wizard"; setTab("diag"); }));
}
async function libManuals() {
  const body = $("#lib-body");
  body.innerHTML = `${devChips()}<div class="busy"><svg class="loader" aria-hidden="true"><use href="#g-split"/></svg>جارِ التحميل…</div>`;
  bindDevChips(libManuals);
  const j = await I().rpc("svc_manuals", { p_code: I().CODE, p_device: I().DEV, p_dev: LIBF.dev === "general" ? "" : LIBF.dev, p_brand: "" }).catch(() => null);
  if (!j || !j.ok) { body.insertAdjacentHTML("beforeend", '<div class="msg bad">تعذّر التحميل.</div>'); return; }
  const by = {}; j.manuals.forEach((m) => { (by[m.brand || "—"] = by[m.brand || "—"] || []).push(m); });
  $(".busy", body).outerHTML = `<div class="stat" style="margin-bottom:8px">تُجمع الكتيبات تلقائياً من كل تشخيص، وتراجعها الإدارة. الحالات المحلولة التي تعلّمت منها المنصة: <b>${j.learned}</b></div>
    ${Object.keys(by).sort().map((b) => `<details class="codebox" open><summary><b>${esc(b)}</b> <span class="stat">(${by[b].length})</span></summary><ul class="src">${by[b].map((m) => `<li><a href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${esc(m.title)}</a> <span class="stat">${esc(m.model || "")} · ${esc(m.kind)}${m.verified ? " · ✓" : ""}</span></li>`).join("")}</ul></details>`).join("") || '<div class="stat">لا توجد كتيبات بعد. ستظهر هنا مع أول تشخيصات.</div>'}`;
}

/* ================= ADMIN: cases & manuals ================= */
async function adminCases(note) {
  const AP = I().AP;
  let j; try { j = await I().rpc("svc_admin", { p_pass: AP, p_action: "list", p_args: {} }); } catch (e) { j = null; }
  if (!j || !j.ok) { I().setSheet(`<div class="sheet-head"><h2 class="t">الحالات والتعلّم</h2><button class="x" type="button" data-back-adm>→</button></div><div class="msg bad">تعذّر التحميل.</div>`); bindAdm(); return; }
  const S = j.stats, ST = { open: ["مفتوحة", "warn"], resolved: ["تم الإصلاح", "ok"], unresolved: ["لم تُحل", "bad"] };
  I().setSheet(`<div class="adm"><div class="sheet-head"><h2 class="t">الحالات والتعلّم الذاتي</h2><button class="x" type="button" data-back-adm aria-label="رجوع">→</button></div>
   ${note ? `<div class="msg ${note.c}">${esc(note.t)}</div>` : ""}
   <div class="kpis"><div><b>${S.total}</b><span>حالة</span></div><div><b>${S.resolved}</b><span>تم إصلاحها</span></div><div><b>${S.unresolved}</b><span>لم تُحل</span></div><div><b>${S.open}</b><span>مفتوحة</span></div><div><b>${S.avg_rating ?? "—"}</b><span>تقييم</span></div><div><b>${S.verified}</b><span>مرجعية</span></div></div>
   <div class="stat">«حالة مرجعية» تعطي الحالة وزناً أكبر عند تشخيص الحالات المشابهة.</div>
   <div class="codes">${j.cases.map((c) => `<div class="xrow" data-cid="${c.id}"><div><b>#${c.id}</b> ${esc(DEVICES[c.device]?.ar || c.device)} · ${esc(c.brand)} ${esc(c.model)} ${c.error_code ? `<span class="pill">${esc(c.error_code)}</span>` : ""} <span class="spill ${(ST[c.status] || ST.open)[1]}">${(ST[c.status] || ST.open)[0]}</span>
     <div class="stat">${esc(c.tech || "")} · ${new Date(c.created_at).toLocaleDateString("en-GB")}${c.confidence != null ? ` · ثقة ${c.confidence}%` : ""}${c.rating ? ` · ★${c.rating}` : ""}</div>
     <div class="stat">توقّع المهندس: ${esc(c.top_cause || c.headline || "—")}</div>${c.actual_cause ? `<div class="stat">السبب الفعلي: <b>${esc(c.actual_cause)}</b>${(c.parts || []).length ? ` · قطع: ${esc(c.parts.join("، "))}` : ""}</div>` : ""}</div>
     <div class="bar"><button class="tog ${c.verified ? "on" : "off"}" type="button" data-ca="case_verify">${c.verified ? "مرجعية ✓" : "اجعلها مرجعية"}</button><button class="btn ghost sm" type="button" data-ca="case_delete">حذف</button></div></div>`).join("") || '<div class="stat">لا توجد حالات بعد.</div>'}</div>
   <h3 class="sec">الكتيبات (${j.manuals.length})</h3>
   <form class="bar" id="mn-add" autocomplete="off"><select id="mn-dev" style="width:auto"><option value="fridge">براد</option><option value="coldroom">غرفة تبريد</option><option value="ac">مكيف</option><option value="washer">غسالة</option><option value="solar">طاقة شمسية</option></select><input id="mn-brand" placeholder="الشركة" style="flex:1 1 90px"><input id="mn-model" placeholder="الموديل" dir="ltr" style="flex:1 1 90px"><input id="mn-url" placeholder="https://…" dir="ltr" style="flex:2 1 160px"><input id="mn-title" placeholder="العنوان" style="flex:2 1 120px"><button class="btn sm" type="submit">+ إضافة</button></form>
   <div class="codes">${j.manuals.map((m) => `<div class="xrow" data-mid="${m.id}"><div><a href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${esc(m.title)}</a><div class="stat">${esc(DEVICES[m.device]?.ar || m.device)} · ${esc(m.brand)} ${esc(m.model)} · ${esc(m.kind)} · ${esc(m.added_by || "")}</div></div><div class="bar"><button class="tog ${m.verified ? "on" : "off"}" type="button" data-ma="manual_verify">${m.verified ? "موثّق" : "غير موثّق"}</button><button class="btn ghost sm" type="button" data-ma="manual_delete">حذف</button></div></div>`).join("")}</div></div>`);
  bindAdm();
  const act = async (a, args, t) => { try { const r = await I().rpc("svc_admin", { p_pass: AP, p_action: a, p_args: args }); adminCases(r.ok ? { t, c: "ok" } : { t: "تعذّر التنفيذ.", c: "bad" }); } catch (e) { adminCases({ t: "تعذّر الاتصال.", c: "bad" }); } };
  $$("[data-ca]").forEach((b) => b.addEventListener("click", () => { const id = +b.closest("[data-cid]").dataset.cid; if (b.dataset.ca === "case_delete" && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = "تأكيد الحذف"; return; } act(b.dataset.ca, { id }, "تم."); }));
  $$("[data-ma]").forEach((b) => b.addEventListener("click", () => { const id = +b.closest("[data-mid]").dataset.mid; if (b.dataset.ma === "manual_delete" && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = "تأكيد الحذف"; return; } act(b.dataset.ma, { id }, "تم."); }));
  $("#mn-add").addEventListener("submit", (e) => { e.preventDefault(); const url = $("#mn-url").value.trim(); if (!/^https?:\/\//.test(url)) return; act("manual_add", { device: $("#mn-dev").value, brand: $("#mn-brand").value.trim(), model: $("#mn-model").value.trim(), url, title: $("#mn-title").value.trim(), kind: "service" }, "تمت إضافة الكتيب."); });
}
function bindAdm() { $$("[data-back-adm]").forEach((b) => b.addEventListener("click", () => I().adminPanel())); }

/* ================= init ================= */
async function init() {
  if (ready) return; ready = true;
  $$(".svc-tab").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));
  await loadKB();
  ["#tab-lib", "#tab-diag", "#sheet"].forEach((s) => bindXL($(s)));
  let t = "diag"; try { t = localStorage.getItem("icool_tab") || "diag"; } catch (e) {}
  setTab(["diag", "lib", "cmp", "cases", "acad"].includes(t) ? t : "diag");
}
window.SVC = { init, adminCases, openGuide, famMatch, familyCard, setTab, makeStepper, loadKB, cbHTML, cbBind, esc, icon, DEVICES, get KB() { return KB; } };
if (window.ICOOL && window.ICOOL.loggedIn) init(); else document.addEventListener("icool:login", init);
})();
