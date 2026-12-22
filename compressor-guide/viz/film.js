/* iCOOL Academy — widget "film": a short animated lesson "video" built from existing widgets + built-in card/steps shots. */
(function () {
  const A = window.ACV; if (!A) return;
  const esc = A.esc;
  let active = null; // the film currently playing on the page (only one at a time)

  const ICON = {
    info: '<circle cx="24" cy="24" r="19"/><line x1="24" y1="21" x2="24" y2="33"/><circle cx="24" cy="15" r="1.6" class="acv-film-dot"/>',
    warn: '<path d="M24 6 L43 39 H5 Z"/><line x1="24" y1="18" x2="24" y2="28"/><circle cx="24" cy="33.5" r="1.6" class="acv-film-dot"/>',
    ok: '<circle cx="24" cy="24" r="19"/><path d="M15 24.5 l6 6 l12-13" class="acv-film-draw"/>',
    bad: '<circle cx="24" cy="24" r="19"/><path d="M17 17 L31 31 M31 17 L17 31" class="acv-film-draw"/>',
    tip: '<path d="M24 6 a12 12 0 0 1 7 21.8 V32 H17 v-4.2 A12 12 0 0 1 24 6 Z"/><line x1="18" y1="37" x2="30" y2="37"/><line x1="20" y1="41.5" x2="28" y2="41.5"/>',
    q: '<circle cx="24" cy="24" r="19"/><path d="M18.5 19 a5.6 5.6 0 1 1 8.2 5 c-2 1.1-2.7 2.3-2.7 4.4"/><circle cx="24" cy="33.5" r="1.6" class="acv-film-dot"/>',
  };
  const SVG = (inner, cls) => `<svg viewBox="0 0 24 24" class="${cls || ""}" aria-hidden="true" focusable="false">${inner}</svg>`;
  const I_PLAY = SVG('<path d="M8 5.5 L19 12 L8 18.5 Z" fill="currentColor"/>');
  const I_PAUSE = SVG('<rect x="6.5" y="5.5" width="4" height="13" rx="1" fill="currentColor"/><rect x="13.5" y="5.5" width="4" height="13" rx="1" fill="currentColor"/>');
  // RTL: "next" points left, "previous" points right
  const I_NEXT = SVG('<path d="M17 6 L8.5 12 L17 18 Z" fill="currentColor"/><rect x="5" y="6" width="2.4" height="12" rx="1" fill="currentColor"/>');
  const I_PREV = SVG('<path d="M7 6 L15.5 12 L7 18 Z" fill="currentColor"/><rect x="16.6" y="6" width="2.4" height="12" rx="1" fill="currentColor"/>');
  const I_REPLAY = SVG('<path d="M5.5 12 a6.5 6.5 0 1 0 2-4.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M4.5 4.5 v4.6 h4.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>');

  const fmt = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ICON_KINDS = ["info", "warn", "ok", "tip", "bad", "q"];

  function cardHTML(p) {
    const k = ICON_KINDS.includes(p.icon) ? p.icon : "info";
    const lines = (p.lines || []).map((l) => `<li class="acv-film-cl">${esc(l)}</li>`).join("");
    return `<div class="acv-film-card acv-film-k-${k}">
      <div class="acv-film-cico"><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">${ICON[k]}</svg></div>
      ${p.big ? `<div class="acv-film-big">${esc(p.big)}</div>` : ""}
      ${lines ? `<ul class="acv-film-clines">${lines}</ul>` : ""}
    </div>`;
  }
  function stepsHTML(p) {
    const items = (p.items || []).map((t, i) => `<li class="acv-film-si"><span class="acv-film-sn">${i + 1}</span><span class="acv-film-st">${esc(t)}</span></li>`).join("");
    return `<div class="acv-film-steps">${p.title ? `<div class="acv-film-stitle">${esc(p.title)}</div>` : ""}<ol class="acv-film-sl">${items}</ol></div>`;
  }

  A.register("film", {
    title: "فيديو الدرس المتحرك",
    params: 'title: عنوان قصير; shots: [{w: "card"|"steps"|<أي widget موجود: cycle,fridge,split,washer,coldroom,compressor,pt,manifold,ohm,megger,capacitor,vacuum,...>, p: {...params}, say: "ترجمة ≤110 حرف", dur: ثوانٍ (2–30), full?: true لعرض الـ widget كاملاً (الافتراضي: الرسم الرئيسي فقط)}]. card.p = {big, lines:[...], icon:"info|warn|ok|tip|bad|q"}; steps.p = {title?, items:[...]}. 5–8 لقطات، المجموع 30–60 ث. لا تشغيل تلقائي؛ فيلم واحد يعمل في الصفحة.',
    demo: [
      {
        title: "كيف يبرّد البراد؟",
        shots: [
          { w: "card", p: { big: "البراد لا يصنع البرودة", lines: ["هو ينقل الحرارة من الداخل إلى الخارج", "والغاز (Refrigerant) هو الناقل"], icon: "info" }, say: "البراد لا يصنع البرودة، بل ينقل الحرارة من داخل الخزانة إلى الغرفة.", dur: 5 },
          { w: "cycle", p: { device: "capillary", mode: "basic", ref: "R600a" }, say: "الـ Compressor يضغط البخار، فيسخن ويخرج إلى الـ Condenser.", dur: 7 },
          { w: "cycle", p: { device: "capillary", mode: "basic", ref: "R600a", focus: ["cond", "cap"] }, say: "في الـ Condenser يتكثّف الغاز إلى سائل، ثم ينخفض ضغطه في الـ Capillary.", dur: 7 },
          { w: "fridge", p: { type: "nofrost", focus: ["evap", "efan"] }, say: "في الـ Evaporator يغلي السائل ويمتص حرارة الطعام، والمروحة توزّع الهواء البارد.", dur: 7 },
          { w: "steps", p: { title: "الدورة باختصار", items: ["ضغط (Compressor)", "تكثيف وطرد حرارة (Condenser)", "خفض ضغط (Capillary)", "تبخير وامتصاص حرارة (Evaporator)"] }, say: "أربع مراحل تتكرّر طوال عمل البراد.", dur: 8 },
          { w: "card", p: { big: "قاعدة الورشة", lines: ["ساخن = ضغط عالٍ", "بارد = ضغط منخفض"], icon: "tip" }, say: "تذكّر: الجهة الساخنة ضغطها عالٍ، والباردة ضغطها منخفض.", dur: 5 },
        ],
      },
      {
        title: "انسداد الكابيلاري: كيف تكشفه",
        shots: [
          { w: "card", p: { big: "الكباس يعمل… والفريزر دافئ", lines: ["المكثف بارد تقريباً", "الـ Evaporator بلا صقيع"], icon: "q" }, say: "شكوى شائعة: الكباس شغّال لكن البراد لا يبرّد أبداً.", dur: 5 },
          { w: "fridge", p: { type: "nofrost", focus: ["drier", "comp"] }, say: "أول نقطة نلمسها: الـ Filter drier ومدخل الـ Capillary.", dur: 6 },
          { w: "manifold", p: { ref: "R134a", scenario: "restriction" }, say: "مع الانسداد: ضغط السحب منخفض والـ Superheat عالٍ، فالغاز لا يصل بكميته إلى الـ Evaporator.", dur: 8 },
          { w: "card", p: { big: "تسريب أم انسداد؟", lines: ["أطفئ الكباس وراقب الضغط", "تعادل بطيء جداً = انسداد", "تعادل سريع وضغط ضعيف = نقص غاز"], icon: "warn" }, say: "الفرق المهم: مع الانسداد يبقى الضغط غير متعادل دقائق طويلة بعد الإطفاء.", dur: 7 },
          { w: "steps", p: { title: "الإصلاح", items: ["استرجاع الغاز (Recovery)", "تبديل الـ Filter drier وتنظيف أو تبديل الـ Capillary", "Pressure test بالنيتروجين", "Vacuum ≤ 500 micron", "شحن بالوزن حسب اللوحة"] }, say: "لا تزد غازاً على الانسداد: افتح الدورة، بدّل الـ drier، ثم Vacuum وشحن بالوزن.", dur: 10 },
          { w: "card", p: { big: "الدرس", lines: ["قِس قبل أن تبدّل أي قطعة"], icon: "ok" }, say: "القياس أولاً يوفّر الوقت والقطع.", dur: 4 },
        ],
      },
      {
        title: "كود P0 بعد المولّد",
        shots: [
          { w: "card", p: { big: "انقطع الكهرباء… ورجع المولّد", lines: ["المكيّف الـ Inverter لا يبرّد", "على الشاشة كود P0"], icon: "warn" }, say: "بعد تبديل الكهرباء إلى المولّد ظهر كود P0 والوحدة الخارجية لا تدور.", dur: 5 },
          { w: "split", p: { inverter: true, focus: ["opcb", "comp"] }, say: "الـ IPM على بورد الوحدة الخارجية هو الذي يغذّي الكباس بثلاث فازات متغيّرة.", dur: 7 },
          { w: "ohm", p: { scenario: "healthy" }, say: "قِس ملفات الكباس أولاً: قيم متقاربة تعني أن الملفات سليمة.", dur: 7 },
          { w: "megger", p: { scenario: "healthy" }, say: "والعزل فوق 2 MΩ بكثير: الكباس ليس السبب.", dur: 6 },
          { w: "steps", p: { items: ["افصل الكهرباء وانتظر تفريغ مكثفات الـ DC bus", "فحص الـ IPM بوضع الديود: P و N مع U و V و W", "قراءة صفر = شورت في الـ IPM", "بدّل الـ IPM أو البورد + حماية جهد للمولّد"] }, say: "فحص الـ IPM بالديود يكشف الشورت قبل أن تبدّل كباساً سليماً.", dur: 9 },
          { w: "card", p: { big: "ركّب حماية جهد", lines: ["تذبذب المولّد يقتل بوردات الـ Inverter"], icon: "tip" }, say: "اختم الشغل بتركيب Voltage protector مناسب.", dur: 5 },
        ],
      },
    ],
    render(host, p, ctx) {
      const R = A.reduce();
      const shots = (Array.isArray(p.shots) && p.shots.length ? p.shots : this.demo[0].shots)
        .map((s) => ({ w: s.w || "card", p: s.p || {}, say: s.say || "", dur: clamp(+s.dur || 6, 2, 30) }));
      const title = p.title || "فيديو الدرس";
      const total = shots.reduce((a, s) => a + s.dur, 0);
      const starts = []; shots.reduce((a, s, i) => (starts[i] = a, a + s.dur), 0);

      host.innerHTML = `<div class="acv-film-root acv-film-paused${R ? " acv-film-rm" : ""}">
        <div class="acv-film-stage" role="button" tabindex="0" aria-label="${esc(title)} — تشغيل أو إيقاف">
          <div class="acv-film-layers"></div>
          <div class="acv-film-chip" aria-hidden="true"><span class="acv-film-num">1/${shots.length}</span></div>
          <div class="acv-film-flash" aria-hidden="true"></div>
          <div class="acv-film-poster">
            <div class="acv-film-pkick">فيديو قصير</div>
            <div class="acv-film-ptitle">${esc(title)}</div>
            <button type="button" class="acv-film-bigplay" aria-label="تشغيل الفيديو: ${esc(title)}">${I_PLAY}</button>
            <div class="acv-film-pmeta"><span class="acv-film-num">${fmt(total)}</span> · <span class="acv-film-num">${shots.length}</span> لقطات</div>
          </div>
          <div class="acv-film-end" hidden>
            <div class="acv-film-endt">انتهى الفيديو</div>
            <button type="button" class="acv-film-endbtn">${I_REPLAY}<span>إعادة المشاهدة</span></button>
          </div>
        </div>
        <div class="acv-film-sub" aria-live="polite"><span class="acv-film-subt"></span></div>
        <div class="acv-film-prog" aria-hidden="true">${shots.map((s, i) => `<span class="acv-film-seg" style="flex:${s.dur} 1 0" data-i="${i}"><i></i></span>`).join("")}</div>
        <div class="acv-film-ctl">
          <button type="button" class="acv-film-b acv-film-prev" aria-label="اللقطة السابقة">${I_PREV}</button>
          <button type="button" class="acv-film-b acv-film-play" aria-label="تشغيل">${I_PLAY}</button>
          <button type="button" class="acv-film-b acv-film-next" aria-label="اللقطة التالية">${I_NEXT}</button>
          <button type="button" class="acv-film-b acv-film-rep" aria-label="إعادة من البداية">${I_REPLAY}</button>
          <span class="acv-film-time acv-film-num" aria-hidden="true">0:00 / ${fmt(total)}</span>
        </div>
      </div>`;

      const $ = (s) => host.querySelector(s);
      const root = $(".acv-film-root"), stage = $(".acv-film-stage"), layers = $(".acv-film-layers");
      const poster = $(".acv-film-poster"), endEl = $(".acv-film-end"), subT = $(".acv-film-subt"), sub = $(".acv-film-sub");
      const segs = [...host.querySelectorAll(".acv-film-seg i")], chip = $(".acv-film-chip .acv-film-num");
      const bPlay = $(".acv-film-play"), bPrev = $(".acv-film-prev"), bNext = $(".acv-film-next"), timeEl = $(".acv-film-time");
      const flash = $(".acv-film-flash");
      if (R) bPlay.hidden = true;

      let idx = 0, t = 0, playing = false, started = false, ended = false, raf = 0, last = 0, cur = null, dead = false;

      function buildLayer(shot) {
        const L = document.createElement("div"); L.className = "acv-film-layer";
        const kb = document.createElement("div"); kb.className = "acv-film-kb"; kb.style.setProperty("--d", shot.dur + "s");
        L.appendChild(kb);
        const o = { el: L, fit: null, upd: null };
        if (shot.w === "card") {
          kb.innerHTML = cardHTML(shot.p);
          const ls = [...kb.querySelectorAll(".acv-film-cl")];
          o.upd = (f) => ls.forEach((li, i) => li.classList.toggle("acv-film-on", f >= 0.1 + i * Math.min(0.2, 0.6 / Math.max(1, ls.length))));
        } else if (shot.w === "steps") {
          kb.innerHTML = stepsHTML(shot.p);
          const ls = [...kb.querySelectorAll(".acv-film-si")], n = ls.length || 1;
          o.upd = (f) => {
            const k = f >= 1 ? n : Math.min(n, Math.floor(f / 0.88 * n) + 1);
            ls.forEach((li, i) => { li.classList.toggle("acv-film-on", i < k); li.classList.toggle("acv-film-cur", i === k - 1 && f < 1); li.classList.toggle("acv-film-done", i < k - 1 || f >= 1); });
          };
        } else {
          kb.classList.add("acv-film-kbw");
          const fit = document.createElement("div"); fit.className = "acv-film-fit";
          const wh = document.createElement("div"); fit.appendChild(wh); kb.appendChild(fit);
          fit.inert = true; fit.setAttribute("aria-hidden", "true");
          let ok = false; try { ok = A.render(wh, { w: shot.w, p: shot.p }, ctx); } catch (e) { ok = false; }
          if (!ok) { kb.classList.remove("acv-film-kbw"); kb.innerHTML = cardHTML({ big: shot.say || "…", icon: "info" }); }
          else { o.fit = fit; o.wh = wh; o.full = !!shot.full; }
        }
        return o;
      }
      // keep only the widget's main illustration (largest SVG); hide its toolbars/lists/info panels unless shot.full
      function trim(o) {
        if (o.trimmed || o.full || !o.wh) return;
        let best = null, ba = 0;
        o.wh.querySelectorAll("svg").forEach((s) => { if (s.closest("button")) return; const r = s.getBoundingClientRect(); let a = r.width * r.height; if (!a) { const vb = (s.getAttribute("viewBox") || "").split(/[ ,]+/).map(Number); a = (vb[2] || 0) * (vb[3] || 0); } if (a > ba) { ba = a; best = s; } });
        if (!best || ba < 2000) return;
        o.trimmed = true;
        for (let n = best; n && n !== o.wh; n = n.parentElement) {
          [...n.parentElement.children].forEach((c) => { if (c !== n && !(c instanceof SVGElement)) c.style.display = "none"; });
        }
      }
      function fitLayer(o) {
        if (!o || !o.fit) return;
        trim(o);
        const W = layers.clientWidth, H = layers.clientHeight; if (!W || !H) return;
        o.fit.style.transform = "none";
        const h = o.fit.scrollHeight || o.fit.offsetHeight; if (!h) return;
        const s = Math.min(1, (H - 8) / h), ty = Math.max(4, (H - h * s) / 2);
        o.fit.style.transform = `translateY(${ty.toFixed(1)}px) scale(${s.toFixed(4)})`;
      }
      function show(i, dir) {
        const old = cur;
        idx = i; t = 0; cur = buildLayer(shots[i]);
        const el = cur.el;
        if (old && !R) el.classList.add("acv-film-enter", dir < 0 ? "acv-film-fromprev" : "acv-film-fromnext");
        layers.appendChild(el);
        fitLayer(cur); requestAnimationFrame(() => fitLayer(cur));
        if (old) {
          if (R) old.el.remove();
          else {
            void el.offsetWidth; el.classList.remove("acv-film-enter", "acv-film-fromprev", "acv-film-fromnext");
            old.el.classList.add("acv-film-leave", dir < 0 ? "acv-film-toprev" : "acv-film-tonext");
            setTimeout(() => old.el.remove(), 520);
          }
        }
        subT.textContent = shots[i].say;
        sub.classList.remove("acv-film-subin"); void sub.offsetWidth; sub.classList.add("acv-film-subin");
        chip.textContent = `${i + 1}/${shots.length}`;
        bPrev.disabled = i === 0; bNext.disabled = i === shots.length - 1;
        ui();
      }
      function ui() {
        const d = shots[idx].dur, f = R ? 1 : clamp(t / (d * 1000), 0, 1);
        segs.forEach((s, i) => { s.style.width = (ended || i < idx ? 100 : i > idx ? 0 : f * 100) + "%"; });
        if (cur && cur.upd) cur.upd(started ? f : 0);
        timeEl.textContent = `${fmt(ended ? total : starts[idx] + (R ? 0 : t / 1000))} / ${fmt(total)}`;
      }
      function setPlaying(v) {
        playing = v;
        root.classList.toggle("acv-film-paused", !v);
        root.classList.toggle("acv-film-playing", v);
        bPlay.innerHTML = v ? I_PAUSE : I_PLAY; bPlay.setAttribute("aria-label", v ? "إيقاف مؤقت" : "تشغيل");
        if (v) {
          if (active && active !== api) active.pause();
          active = api; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
        } else { cancelAnimationFrame(raf); if (active === api) active = null; }
      }
      function loop(now) {
        if (!host.isConnected) { kill(); return; }
        if (!playing) return;
        if (last) t += Math.min(250, now - last);
        last = now;
        if (t >= shots[idx].dur * 1000) {
          if (idx < shots.length - 1) show(idx + 1, 1);
          else { t = shots[idx].dur * 1000; finish(); return; }
        }
        ui(); raf = requestAnimationFrame(loop);
      }
      function finish() { ended = true; setPlaying(false); endEl.hidden = false; ui(); }
      function start() {
        started = true; poster.hidden = true; endEl.hidden = true; ended = false;
        root.classList.add("acv-film-started");
        if (idx !== 0 || !cur) show(0, 1); else { t = 0; ui(); }
        if (!R) setPlaying(true); else ui();
      }
      function replay() { ended = false; endEl.hidden = true; show(0, -1); if (!started) start(); else if (!R) setPlaying(true); }
      function toggle() {
        if (!started) return start();
        if (ended) return replay();
        if (R) return;
        setPlaying(!playing);
        flash.innerHTML = playing ? I_PLAY : I_PAUSE;
        flash.classList.remove("acv-film-fl"); void flash.offsetWidth; flash.classList.add("acv-film-fl");
      }
      function step(dir) {
        if (!started) { started = true; poster.hidden = true; root.classList.add("acv-film-started"); }
        const n = clamp(idx + dir, 0, shots.length - 1);
        if (ended) { ended = false; endEl.hidden = true; }
        if (n !== idx) show(n, dir); else { t = 0; ui(); }
      }
      function kill() {
        if (dead) return; dead = true; playing = false; cancelAnimationFrame(raf);
        if (active === api) active = null;
        try { io && io.disconnect(); ro && ro.disconnect(); } catch (e) { }
        document.removeEventListener("visibilitychange", onVis);
      }
      const api = { pause() { if (playing) setPlaying(false); } };
      function onVis() { if (!host.isConnected) return kill(); if (document.hidden) api.pause(); }

      $(".acv-film-bigplay").addEventListener("click", (e) => { e.stopPropagation(); start(); });
      $(".acv-film-endbtn").addEventListener("click", (e) => { e.stopPropagation(); replay(); });
      stage.addEventListener("click", toggle);
      stage.addEventListener("keydown", (e) => { if (e.target !== stage) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
      root.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") { e.preventDefault(); step(1); } else if (e.key === "ArrowRight") { e.preventDefault(); step(-1); }
      });
      bPlay.addEventListener("click", toggle);
      bPrev.addEventListener("click", () => step(-1));
      bNext.addEventListener("click", () => step(1));
      $(".acv-film-rep").addEventListener("click", replay);
      host.querySelectorAll(".acv-film-seg").forEach((s) => s.addEventListener("click", () => { const i = +s.dataset.i; if (!started) { started = true; poster.hidden = true; root.classList.add("acv-film-started"); } ended = false; endEl.hidden = true; show(i, i >= idx ? 1 : -1); }));

      const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => {
        if (!host.isConnected) return kill();
        es.forEach((e) => { if (!e.isIntersecting || e.intersectionRatio < 0.3) api.pause(); });
      }, { threshold: [0, 0.3] }) : null;
      if (io) io.observe(stage);
      const ro = "ResizeObserver" in window ? new ResizeObserver(() => { if (!host.isConnected) return kill(); fitLayer(cur); }) : null;
      if (ro) ro.observe(layers);
      document.addEventListener("visibilitychange", onVis);

      show(0, 1); // poster preview: first shot, frozen under the poster
      api.state = () => ({ idx, t, playing, started, ended });
      host._acvFilm = api;
    },
  });
})();
