/* iCOOL Academy visual widgets — registry. Each widget file calls ACV.register(name, def). */
(function () {
  const W = {};
  // bidi: in Arabic text, isolate number(+unit) runs as LTR (U+2066…U+2069) so "+2…+8 °C" doesn't render reversed
  const NUM = /(?<![\w.\-−+])[+\-−±≈≤≥<>~]?\d[\d.,:/]*(?:\s?(?:[–\-…~]|to)\s?[+\-−]?\d[\d.,]*)*(?:\s?(?:°C|°F|bar\s?\(g\)|bar|psi|MΩ|kΩ|Ω|µF|μF|kW|W|mA|A|V|Hz|N·m|Nm|mm|cm|m|kg|g|K|%|microns?|min|s))?(?![\w\u0600-\u06FF])/g;
  const bidi = (t) => /[\u0600-\u06FF]/.test(t) ? t.replace(NUM, (m) => "\u2066" + m + "\u2069") : t;
  const esc = (s) => bidi(String(s == null ? "" : s)).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const svgEl = (tag, attrs = {}, parent) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.ACV = {
    W,
    register(name, def) { W[name] = def; },
    // ctx: { kb } — kb.ptables available for P/T widgets
    render(host, spec, ctx = {}) {
      const def = W[spec.w];
      if (!def) { host.innerHTML = ""; return false; }
      host.classList.add("acv", "acv-" + spec.w);
      try { def.render(host, spec.p || {}, { esc, svgEl, reduce, kb: ctx.kb || (window.SVC && window.SVC.KB) || null, ...ctx }); }
      catch (e) { console.warn("acv", spec.w, e); host.innerHTML = ""; return false; }
      return true;
    },
    esc, svgEl, reduce, bidi,
  };
})();
