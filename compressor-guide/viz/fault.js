/* iCOOL Academy — widget "fault": interactive fault-finding simulator (workshop game). */
(function () {
  const A = window.ACV; if (!A) return;
  const esc = A.esc;
  const DEV = { fridge: "براد", ac: "مكيّف", coldroom: "غرفة تبريد", washer: "غسالة", general: "عام" };
  const N = (v) => `<span class="acv-fault-num">${esc(v)}</span>`;
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const STAR = '<path d="M12 2.6l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3.1 1.2-6.4L2.8 9.3l6.4-.8z"/>';
  const GAUGE = '<svg viewBox="0 0 40 26" class="acv-fault-gauge" aria-hidden="true"><path d="M5 22 A15 15 0 0 1 35 22" class="acv-fault-garc"/><line x1="20" y1="22" x2="20" y2="9" class="acv-fault-gneedle"/><circle cx="20" cy="22" r="2.4" class="acv-fault-ghub"/></svg>';
  const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true" class="acv-fault-clk"><circle cx="12" cy="13" r="8"/><path d="M12 9v4.4l2.8 1.8M9.5 2.8h5M12 2.8V5"/></svg>';
  const STARS_TXT = ["السبب غير صحيح — راجع المسار المثالي", "صحيح، لكن بعد تبديل قطع بلا داعٍ", "صحيح، لكن مع فحوصات زائدة", "ممتاز — تشخيص مباشر بلا هدر"];

  const DEMO = [
    {
      title: "براد لا يبرّد — الكباس يعمل والفريزر دافئ", device: "fridge",
      complaint: "البراد صرلو يومين ما عم يبرّد، بس الموتور شغّال ما بيوقف.",
      scene: { w: "fridge", p: { type: "static", focus: ["drier", "comp"] } },
      facts: ["براد Static بغاز R134a، عمره 9 سنين", "الكباس يعمل باستمرار ولا يفصل", "لا صقيع على الـ Evaporator", "الزبون نظّف البراد ونقله من مكانه الأسبوع الماضي"],
      tests: [
        { id: "cond", label: "المس الـ Condenser من أوله لآخره", min: 2, result: "أول أنبوب بعد الكباس دافئ قليلاً وباقي المكثف بحرارة الغرفة — الغاز لا يدور كما يجب.", useful: true },
        { id: "drier", label: "المس الـ Filter drier ومدخل الـ Capillary", min: 2, result: "الـ drier أبرد من الغرفة وعليه تعرّق خفيف عند وصلة الـ Capillary — هبوط ضغط في هذه النقطة.", useful: true },
        { id: "suc", label: "ركّب Piercing valve وقِس ضغط السحب", min: 10, result: "السحب ≈ −0.6 bar(g) (Vacuum) والكباس شغّال؛ الطبيعي لهذا البراد حوالي 0 bar(g) (بين −0.1 و +0.3 تقريباً).", useful: true },
        { id: "amp", label: "قِس تيار الكباس بالـ Clamp meter", min: 3, result: "≈ 0.6 A بدل حوالي 1.0 A على اللوحة — الكباس شبه بلا حمل.", useful: true },
        { id: "eq", label: "أطفئ البراد وراقب تعادل الضغط", min: 15, result: "بعد 15 دقيقة ما زال السحب تحت الصفر ولم يتعادل مع الضغط العالي — الطريق مسدود.", useful: true },
        { id: "relay", label: "افحص الـ Start relay والـ Overload", min: 5, result: "الكباس يقلع فوراً ويعمل بلا فصل — دارة التشغيل سليمة.", useful: false },
        { id: "bubble", label: "فحص تسريب بالرغوة على الوصلات الظاهرة", min: 10, result: "لا فقاعات على وصلات اللحام الظاهرة.", useful: false },
        { id: "thermo", label: "بدّل الـ Thermostat", min: 20, result: "لا تغيير — الكباس كان يعمل أصلاً، المشكلة ليست في الأمر.", useful: false, wrong: true },
        { id: "gas", label: "زِد غاز على السحب", min: 15, result: "الضغط العالي ارتفع قليلاً والفريزر بقي دافئاً، والسحب ما زال في الـ Vacuum. أضفت غازاً على دورة مسدودة.", useful: false, wrong: true, extra: 15 },
      ],
      causes: [
        { t: "انسداد في الـ Capillary / الـ Filter drier (Restriction)", ok: true, why: "سحب في الـ Vacuum + مكثف بارد + تيار منخفض + برودة عند الـ drier + ضغط لا يتعادل بعد الإطفاء." },
        { t: "تسريب ونقص غاز", ok: false, why: "نقص الغاز يعطي سحباً منخفضاً أيضاً، لكن الضغط يتعادل بسرعة بعد الإطفاء ولا تظهر نقطة باردة عند الـ drier." },
        { t: "تلف الـ Thermostat", ok: false, why: "الـ Thermostat المعطّل يوقف الكباس أو يتركه يعمل، لكنه لا يجعل السحب Vacuum والمكثف بارداً." },
        { t: "كباس ضعيف (Valves تالفة)", ok: false, why: "الكباس الضعيف يعطي سحباً أعلى من الطبيعي وطرداً منخفضاً، وليس Vacuum عميقاً." },
      ],
      fix: "استرجع الغاز (Recovery)، اقطع الـ drier واختبر الـ Capillary بالنيتروجين؛ نظّفه أو بدّله بنفس الطول والقطر، ركّب Filter drier جديد، Pressure test بالنيتروجين، Vacuum حتى ≤ 500 micron، ثم شحن بالوزن حسب لوحة البراد.",
      lesson: "Vacuum على السحب مع مكثف بارد = انسداد؛ لا تزد غازاً ولا تبدّل قطعاً قبل أن تقيس.",
    },
    {
      title: "مكيّف Inverter: كود P0 بعد المولّد", device: "ac",
      complaint: "رجعت كهربا الموتور وصار المكيّف يعطي P0 وما عاد يبرّد.",
      scene: { w: "split", p: { inverter: true, focus: ["opcb", "comp"] } },
      facts: ["Split Inverter 18000 BTU بغاز R32", "بدأ العطل بعد التحويل من كهرباء الدولة إلى المولّد", "مروحة الوحدة الخارجية تدور ثوانٍ ثم يتوقف كل شيء ويظهر P0", "P0 عند بعض الماركات (مثل Midea) = حماية الـ IPM — راجع الـ manual"],
      tests: [
        { id: "v", label: "قِس الجهد عند ترمينال الوحدة الخارجية", min: 3, result: "≈ 225 V AC ثابت وقت الفحص — التغذية الآن مقبولة.", useful: true },
        { id: "wind", label: "قِس ملفات الكباس U-V و V-W و U-W", min: 5, result: "1.3 Ω / 1.3 Ω / 1.3 Ω — متساوية، لا قطع ولا شورت بين الملفات.", useful: true },
        { id: "ins", label: "Megger 500V من الملفات إلى جسم الكباس", min: 5, result: "> 200 MΩ — العزل ممتاز.", useful: true },
        { id: "ipm", label: "فحص الـ IPM بوضع الديود (بعد الفصل وتفريغ المكثفات)", min: 15, result: "بين P و W: 0.00 V في الاتجاهين — شورت في ترانزستور داخل الـ IPM.", useful: true },
        { id: "fuse", label: "افحص فيوز البورد الخارجي", min: 3, result: "الفيوز سليم.", useful: false },
        { id: "press", label: "قِس الضغط الساكن في الوحدة الخارجية", min: 5, result: "≈ 18 bar(g) والوحدة متوقفة عند 30°C — هذا ضغط تشبّع R32 الطبيعي، الغاز موجود.", useful: false },
        { id: "comm", label: "بدّل كابل الاتصال بين الوحدتين", min: 30, result: "لا تغيير — الكود P0 يعود بعد دقيقة.", useful: false, wrong: true },
        { id: "comp", label: "بدّل الكباس", min: 180, result: "الكباس الجديد لم يدُر وعاد الكود P0 — المشكلة لم تكن فيه.", useful: false, wrong: true, extra: 60 },
      ],
      causes: [
        { t: "تلف الـ IPM (Inverter module) على البورد الخارجي", ok: true, why: "الملفات متساوية والعزل ممتاز، والـ IPM يقرأ صفراً بين P و W: شورت في وحدة القدرة — وغالباً سببه تذبذب جهد المولّد." },
        { t: "كباس معطّل (ملفات أو عزل)", ok: false, why: "القراءات U-V-W متساوية والعزل > 200 MΩ، فالكباس سليم كهربائياً." },
        { t: "نقص غاز", ok: false, why: "الضغط الساكن يساوي ضغط تشبّع R32 عند حرارة الجو، والكود P0 حماية كهربائية لا كود غاز." },
        { t: "عطل اتصال بين الوحدتين", ok: false, why: "عطل الاتصال يعطي كود Communication مختلفاً، والوحدة الخارجية هنا تتلقى الأمر وتبدأ بالعمل." },
      ],
      fix: "افصل الكهرباء وانتظر تفريغ مكثفات الـ DC bus (قِس أقل من 36 V DC)، بدّل الـ IPM أو البورد الخارجي كاملاً حسب الموديل، جدّد معجون الحرارة على الـ heatsink، وركّب Voltage protector مناسب لخط المولّد.",
      lesson: "قبل تبديل كباس Inverter: ملفات متساوية + عزل جيد ⇐ افحص الـ IPM بالديود أولاً.",
    },
    {
      title: "غسالة لا تصرّف الماء", device: "washer",
      complaint: "الغسالة وقفت والمي بعدها جوّا، وعم تطلع صوت زنّة.",
      scene: { w: "washer", p: { motor: "dd", focus: ["pump"] } },
      facts: ["غسالة تحميل أمامي Direct drive", "توقفت في منتصف البرنامج وظهر كود عدم التصريف (يختلف حسب الماركة)", "الماء ما زال داخل الحوض", "الزبون غسل ملابس أولاد قبل العطل"],
      tests: [
        { id: "listen", label: "شغّل Drain واستمع للمضخة", min: 2, result: "المضخة تطنّ (hum) ولا يُسمع دوران الماء — الـ impeller لا يدور بحرية.", useful: true },
        { id: "filter", label: "فرّغ الماء بالخرطوم الصغير وافتح فلتر المضخة", min: 10, result: "داخل الفلتر عملة معدنية وشعر وخيوط تلتف حول الـ impeller.", useful: true },
        { id: "coil", label: "قِس مقاومة ملف المضخة", min: 5, result: "≈ 170 Ω — ضمن المجال الطبيعي لمضخة التصريف، الملف سليم.", useful: true },
        { id: "hose", label: "افحص خرطوم التصريف والسيفون", min: 5, result: "الخرطوم غير مطوي والسيفون مفتوح.", useful: false },
        { id: "psw", label: "افحص الـ Pressure switch وخرطومه", min: 10, result: "يقرأ مستوى الماء صحيحاً — ليس له علاقة بعدم التصريف.", useful: false },
        { id: "pump", label: "بدّل مضخة التصريف", min: 30, result: "ركّبت مضخة جديدة وما زالت تطنّ — العملة ما زالت عالقة في بيت الفلتر.", useful: false, wrong: true },
        { id: "pcb", label: "بدّل البورد (PCB)", min: 45, result: "لا تغيير — البورد كان يرسل 220 V للمضخة أصلاً.", useful: false, wrong: true, extra: 30 },
      ],
      causes: [
        { t: "انسداد فلتر المضخة بجسم غريب", ok: true, why: "المضخة تطنّ وملفها سليم، والفلتر فيه عملة وشعر يمنعان دوران الـ impeller." },
        { t: "احتراق ملف المضخة", ok: false, why: "الملف المحروق يقرأ مفتوحاً (OL) ولا يطنّ؛ هنا 170 Ω والمضخة تطنّ." },
        { t: "عطل في البورد (PCB)", ok: false, why: "البورد يغذي المضخة — الطنين دليل أن الجهد يصلها." },
        { t: "خرطوم التصريف مطوي أو مسدود", ok: false, why: "فُحص الخرطوم والسيفون وكانا سليمين، والانسداد قبل المضخة." },
      ],
      fix: "ضع وعاءً وفرّغ الماء من خرطوم الطوارئ، افتح الفلتر وأخرج الجسم الغريب، تأكد أن الـ impeller يدور بحرية باليد، أعد الفلتر بإحكام وجرّب برنامج Drain/Spin وراقب أي تسريب.",
      lesson: "مضخة تطنّ ولا تصرّف = شيء يمنع الـ impeller؛ نظّف الفلتر قبل أن تبدّل أي قطعة.",
    },
  ];

  A.register("fault", {
    title: "محاكي التشخيص في الورشة",
    params: 'title; device: "fridge"|"ac"|"coldroom"|"washer"|"general"; complaint: كلام الزبون; scene?: {w, p, full?} رسم موجود (يُعرض الرسم الرئيسي فقط إلا إذا full:true); facts: [معطيات]; tests: [{id, label, min: دقائق, result: النتيجة, useful: bool, wrong?: bool (تبديل قطعة = فخ), extra?: دقائق إضافية للفخ (افتراضي 15)}] 5–9; causes: [{t, ok: bool (واحد فقط true), why}] 3–5; fix; lesson; src?. النجوم: 3 = صحيح بفحوصات مفيدة فقط، 2 = صحيح مع هدر، 1 = صحيح بعد فخ، 0 = خطأ.',
    demo: DEMO,
    render(host, p, ctx) {
      const R = A.reduce();
      const P = Array.isArray(p.tests) && p.tests.length ? p : DEMO[0];
      const tests = P.tests.map((t, i) => ({ id: t.id || "t" + i, label: t.label || "", min: Math.max(0, +t.min || 0), result: t.result || "", useful: !!t.useful, wrong: !!t.wrong, extra: t.wrong ? (t.extra != null ? +t.extra : 15) : 0 }));
      const causes = shuffle((P.causes || []).map((c) => ({ t: c.t || "", ok: !!c.ok, why: c.why || "" })));
      const uid = Math.random().toString(36).slice(2, 8);
      let mins = 0, shownMins = 0, phase = "test", tw = 0;
      const done = [];

      host.innerHTML = `<div class="acv-fault-root">
        <div class="acv-fault-head">
          <div class="acv-fault-hmain">
            <div class="acv-fault-kick">محاكي تشخيص · ${esc(DEV[P.device] || DEV.general)}</div>
            <div class="acv-fault-title" id="acvf-t-${uid}">${esc(P.title || "حالة في الورشة")}</div>
          </div>
          <div class="acv-fault-clock" role="status" aria-label="الوقت المصروف">${CLOCK}<b class="acv-fault-num acv-fault-mins">0</b><span>د</span></div>
        </div>
        <div class="acv-fault-complaint"><span class="acv-fault-lbl">الزبون يقول</span><p>«${esc(P.complaint || "")}»</p></div>
        ${P.scene && P.scene.w ? '<div class="acv-fault-scene"></div>' : ""}
        ${(P.facts || []).length ? `<div class="acv-fault-facts"><span class="acv-fault-lbl">ما تراه عند الوصول</span><ul>${P.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></div>` : ""}
        <section class="acv-fault-sec acv-fault-tsec" aria-labelledby="acvf-s1-${uid}">
          <div class="acv-fault-sh" id="acvf-s1-${uid}"><span class="acv-fault-sn">1</span>اختر فحصاً — كل فحص له وقت</div>
          <div class="acv-fault-tests">${tests.map((t, i) => `<button type="button" class="acv-fault-tb${t.wrong ? " acv-fault-trap" : ""}" data-i="${i}"><span class="acv-fault-tl">${esc(t.label)}</span><span class="acv-fault-tm">${N(t.min)} د</span></button>`).join("")}</div>
        </section>
        <div class="acv-fault-nb">
          <div class="acv-fault-nbh">دفتر الورشة</div>
          <p class="acv-fault-empty">لم تُجرِ أي فحص بعد. ابدأ بالأسرع والأرخص.</p>
          <ol class="acv-fault-log" aria-live="polite"></ol>
        </div>
        <div class="acv-fault-gobar"><button type="button" class="acv-fault-btn acv-fault-pri acv-fault-go">حدّد السبب ←</button></div>
        <section class="acv-fault-sec acv-fault-csec" hidden aria-labelledby="acvf-s2-${uid}">
          <div class="acv-fault-sh" id="acvf-s2-${uid}"><span class="acv-fault-sn">2</span>ما هو السبب؟</div>
          <div class="acv-fault-causes">${causes.map((c, i) => `<button type="button" class="acv-fault-cb" data-i="${i}"><span class="acv-fault-cr" aria-hidden="true"></span><span>${esc(c.t)}</span></button>`).join("")}</div>
          <button type="button" class="acv-fault-btn acv-fault-back">↩ أحتاج فحوصات أخرى</button>
        </section>
        <div class="acv-fault-result" hidden aria-live="polite"></div>
      </div>`;

      const $ = (s) => host.querySelector(s);
      const minsEl = $(".acv-fault-mins"), clock = $(".acv-fault-clock"), log = $(".acv-fault-log"), empty = $(".acv-fault-empty");
      const tsec = $(".acv-fault-tsec"), csec = $(".acv-fault-csec"), gobar = $(".acv-fault-gobar"), res = $(".acv-fault-result"), nb = $(".acv-fault-nb");
      if (P.scene && P.scene.w) {
        const sh = document.createElement("div"); $(".acv-fault-scene").appendChild(sh);
        if (!A.render(sh, P.scene, ctx)) $(".acv-fault-scene").remove();
        else if (!P.scene.full) { // keep only the main illustration (largest SVG); widget toolbars/lists hidden
          let best = null, ba = 0;
          sh.querySelectorAll("svg").forEach((g) => { if (g.closest("button")) return; const r = g.getBoundingClientRect(); let a = r.width * r.height;
            if (!a) { const vb = (g.getAttribute("viewBox") || "").split(/[ ,]+/).map(Number); a = (vb[2] || 0) * (vb[3] || 0); } if (a > ba) { ba = a; best = g; } });
          if (best && ba > 2000) for (let n = best; n && n !== sh; n = n.parentElement) [...n.parentElement.children].forEach((c) => { if (c !== n && !(c instanceof SVGElement)) c.style.display = "none"; });
        }
      }

      const alive = () => host.isConnected;
      const later = (fn, ms) => setTimeout(() => { if (alive()) fn(); }, ms);
      function addMins(n, bad) {
        mins += n;
        clock.setAttribute("aria-label", `الوقت المصروف ${mins} دقيقة`);
        clock.classList.remove("acv-fault-tick", "acv-fault-hurt"); void clock.offsetWidth; clock.classList.add(bad ? "acv-fault-hurt" : "acv-fault-tick");
        if (R) { shownMins = mins; minsEl.textContent = mins; return; }
        const from = shownMins, to = mins, t0 = performance.now(), D = 600;
        const st = ++tw;
        const fr = (now) => { if (!alive() || st !== tw) return; const k = Math.min(1, (now - t0) / D); shownMins = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); minsEl.textContent = shownMins; if (k < 1) requestAnimationFrame(fr); };
        requestAnimationFrame(fr);
      }
      function typeInto(el, text, cb) {
        if (R) { el.textContent = text; cb && cb(); return; }
        const chars = [...text], step = Math.max(1, Math.ceil(chars.length / 55)); let i = 0;
        el.classList.add("acv-fault-typing");
        const go = () => { if (!alive()) return; i = Math.min(chars.length, i + step); el.textContent = chars.slice(0, i).join(""); if (i < chars.length) setTimeout(go, 22); else { el.classList.remove("acv-fault-typing"); cb && cb(); } };
        go();
      }
      function runTest(i, btn) {
        const t = tests[i]; if (done.includes(i) || phase === "result") return;
        done.push(i); btn.disabled = true; btn.classList.add("acv-fault-used"); btn.setAttribute("aria-label", t.label + " — تم");
        empty.hidden = true;
        addMins(t.min + t.extra, t.wrong);
        const li = document.createElement("li"); li.className = "acv-fault-entry" + (t.wrong ? " acv-fault-ewrong" : "");
        li.innerHTML = `<div class="acv-fault-eh"><span class="acv-fault-en">${N(done.length)}</span><b>${esc(t.label)}</b><span class="acv-fault-ec">+${N(t.min)} د</span></div>
          <div class="acv-fault-er">${R ? "" : `<span class="acv-fault-meas">${GAUGE}<span>جارٍ الفحص…</span></span>`}<span class="acv-fault-et"></span></div>`;
        log.appendChild(li);
        const et = li.querySelector(".acv-fault-et");
        const reveal = () => {
          const m = li.querySelector(".acv-fault-meas"); if (m) m.remove();
          typeInto(et, t.result, () => {
            if (t.wrong) {
              const w = document.createElement("div"); w.className = "acv-fault-wnote";
              w.innerHTML = `تبديل قطعة قبل التشخيص: ${t.extra ? `+${N(t.extra)} د إضافية و` : ""}قطعة مدفوعة بلا داعٍ.`;
              li.appendChild(w);
            }
          });
        };
        if (R) reveal(); else later(reveal, 650);
        if (li.scrollIntoView) li.scrollIntoView({ block: "nearest", behavior: R ? "auto" : "smooth" });
      }
      host.querySelectorAll(".acv-fault-tb").forEach((b) => b.addEventListener("click", () => runTest(+b.dataset.i, b)));

      function toCauses() {
        phase = "cause"; tsec.hidden = true; gobar.hidden = true; csec.hidden = false;
        if (!done.length) {
          if (!csec.querySelector(".acv-fault-guess")) { const g = document.createElement("p"); g.className = "acv-fault-guess"; g.textContent = "لم تُجرِ أي فحص — ستختار السبب تخميناً."; csec.insertBefore(g, csec.querySelector(".acv-fault-causes")); }
        } else { const g = csec.querySelector(".acv-fault-guess"); if (g) g.remove(); }
        const f = csec.querySelector(".acv-fault-cb"); if (f) f.focus({ preventScroll: true });
        csec.scrollIntoView && csec.scrollIntoView({ block: "nearest", behavior: R ? "auto" : "smooth" });
      }
      $(".acv-fault-go").addEventListener("click", toCauses);
      $(".acv-fault-back").addEventListener("click", () => { phase = "test"; csec.hidden = true; tsec.hidden = false; gobar.hidden = false; const b = tsec.querySelector(".acv-fault-tb:not(:disabled)"); if (b) b.focus(); });
      host.querySelectorAll(".acv-fault-cb").forEach((b) => b.addEventListener("click", () => finish(+b.dataset.i)));

      function finish(ci) {
        phase = "result";
        const c = causes[ci], okC = causes.find((x) => x.ok) || causes[0];
        const used = done.map((i) => tests[i]);
        const traps = used.filter((t) => t.wrong).length, waste = used.filter((t) => !t.useful && !t.wrong).length, usefulUsed = used.filter((t) => t.useful).length;
        let stars = !c.ok ? 0 : traps ? 1 : (waste || !usefulUsed) ? 2 : 3;
        const ideal = tests.filter((t) => t.useful), idealMin = ideal.reduce((a, t) => a + t.min, 0);
        host.querySelectorAll(".acv-fault-cb").forEach((b, i) => { b.disabled = true; if (causes[i].ok) b.classList.add("acv-fault-cok"); else if (i === ci) b.classList.add("acv-fault-cbad"); });
        csec.querySelector(".acv-fault-back").hidden = true;
        const notes = [];
        if (traps) notes.push(`قطع بُدّلت بلا داعٍ: ${N(traps)}`);
        if (waste) notes.push(`فحوصات لم تُفِد: ${N(waste)}`);
        if (c.ok && !usefulUsed) notes.push("وصلت للسبب تخميناً دون قياس");
        res.innerHTML = `
          <div class="acv-fault-ban ${c.ok ? "acv-fault-bok" : "acv-fault-bbad"}">
            <svg viewBox="0 0 48 48" class="acv-fault-bico" aria-hidden="true"><circle cx="24" cy="24" r="20"/>${c.ok ? '<path d="M14 24.5l7 7 13-14" class="acv-fault-draw"/>' : '<path d="M16 16L32 32M32 16L16 32" class="acv-fault-draw"/>'}</svg>
            <div><div class="acv-fault-bt">${c.ok ? "تشخيص صحيح!" : "تشخيص غير صحيح"}</div><div class="acv-fault-bs">${esc(STARS_TXT[stars])}</div></div>
          </div>
          <div class="acv-fault-stars" role="img" aria-label="التقييم ${stars} من 3 نجوم">${[0, 1, 2].map((i) => `<svg viewBox="0 0 24 24" class="acv-fault-star${i < stars ? " acv-fault-son" : ""}" style="animation-delay:${0.25 + i * 0.22}s" aria-hidden="true">${STAR}</svg>`).join("")}</div>
          <div class="acv-fault-stats"><div><span>وقتك</span><b>${N(mins)} د</b></div><div><span>المسار المثالي</span><b>${N(idealMin)} د</b></div><div><span>فحوصات</span><b>${N(used.length)}</b></div></div>
          ${notes.length ? `<p class="acv-fault-notes">${notes.join(" · ")}</p>` : ""}
          ${!c.ok ? `<div class="acv-fault-box acv-fault-xbad"><b>اخترت:</b> ${esc(c.t)}<br><span>${esc(c.why)}</span></div>` : ""}
          <div class="acv-fault-box acv-fault-xok"><b>السبب:</b> ${esc(okC.t)}<br><span>${esc(okC.why)}</span></div>
          <div class="acv-fault-sh2">المسار المثالي</div>
          <ol class="acv-fault-path">${ideal.map((t) => `<li><div class="acv-fault-ph"><b>${esc(t.label)}</b><span class="acv-fault-tm">${N(t.min)} د</span></div><div class="acv-fault-pr">${esc(t.result)}</div></li>`).join("")}</ol>
          ${P.fix ? `<div class="acv-fault-box acv-fault-xfix"><b>الإصلاح:</b> ${esc(P.fix)}</div>` : ""}
          ${P.lesson ? `<div class="acv-fault-box acv-fault-xles"><b>الدرس:</b> ${esc(P.lesson)}</div>` : ""}
          ${P.src ? `<div class="acv-fault-src">المصدر: <span class="acv-fault-num">${esc(P.src)}</span></div>` : ""}
          <div class="acv-fault-gobar"><button type="button" class="acv-fault-btn acv-fault-pri acv-fault-retry">↻ أعد المحاولة</button></div>`;
        res.hidden = false;
        res.querySelector(".acv-fault-retry").addEventListener("click", () => {
          const top = host.getBoundingClientRect().top;
          A.render(host, { w: "fault", p }, ctx);
          if (top < 0 && host.scrollIntoView) host.scrollIntoView({ block: "start", behavior: R ? "auto" : "smooth" });
          const b = host.querySelector(".acv-fault-tb"); if (b) b.focus({ preventScroll: true });
        });
        later(() => res.scrollIntoView && res.scrollIntoView({ block: "nearest", behavior: R ? "auto" : "smooth" }), 50);
      }
    },
  });
})();
