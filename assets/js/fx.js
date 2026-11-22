/* =========================================================
   FX layer.
   - preloader
   - tone: each section is ivory or ebony; the one under the middle of
     the screen sets data-theme (light / dark) for the whole page
   - the piano photo: faded in while its section is on screen, with a slow drift
   - chapter text reveals (the notes surge as each arrives), scroll progress,
     scramble text
   No dependencies.
   ========================================================= */
(function () {
  "use strict";

  const html = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Preloader ---------- */
  const preBar = document.getElementById("preBar");
  const prePct = document.getElementById("prePct");
  const preStatus = document.getElementById("preStatus");
  const BOOT_LINES = ["tuning…", "finding middle C…", "lifting the lid…", "ready."];

  function finishBoot() {
    html.classList.remove("is-booting");
    html.classList.add("is-ready");
    scrambleText();
  }
  if (reduce || !preBar) {
    finishBoot();
  } else {
    const DUR = 1000;
    const t0 = performance.now();
    (function tick(now) {
      const p = Math.min((now - t0) / DUR, 1);
      const eased = 1 - Math.pow(1 - p, 2.2);
      preBar.style.transform = "scaleX(" + eased.toFixed(3) + ")";
      prePct.textContent = Math.round(eased * 100) + "%";
      preStatus.textContent = BOOT_LINES[Math.min(BOOT_LINES.length - 1, Math.floor(p * BOOT_LINES.length))];
      if (p < 1) requestAnimationFrame(tick);
      else setTimeout(finishBoot, 120);
    })(t0);
  }

  /* ---------- Scramble / decode effect (hero eyebrow) ---------- */
  function scrambleText() {
    const el = document.querySelector("[data-scramble]");
    if (!el || reduce) return;
    const final = el.textContent;
    const CHARS = "▓▒░<>/[]{}|=+*#01";
    const DUR = 900;
    const t0 = performance.now();
    (function tick(now) {
      const p = Math.min((now - t0) / DUR, 1);
      const n = Math.floor(p * final.length);
      let s = final.slice(0, n);
      for (let i = n; i < final.length; i++) s += final[i] === " " ? " " : CHARS[(Math.random() * CHARS.length) | 0];
      el.textContent = s;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = final;
    })(t0);
  }

  /* ---------- Section titles: wrap each line so it can rise out of a mask ---------- */
  document.querySelectorAll(".section__title").forEach((h) => {
    const lines = h.innerHTML.split(/<br\s*\/?>/i);
    h.innerHTML = lines.map((l) => '<span class="ln"><span>' + l.trim() + "</span></span>").join("");
  });

  /* ---------- Local time in the hero strip ---------- */
  const clock = document.getElementById("localTime");
  if (clock && window.Intl) {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
    const tick = () => { clock.textContent = fmt.format(new Date()); };
    tick();
    setInterval(tick, 20000);
  }

  /* ---------- Chapter reveals ---------- */
  const chapterTexts = Array.from(document.querySelectorAll(".chapter__text"));
  if (reduce || !("IntersectionObserver" in window)) {
    chapterTexts.forEach((el) => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        io.unobserve(e.target);
        if (window.NOTES && window.scrollY > 40) window.NOTES.surge();   // each chapter arrives with the notes surging
      });
    }, { threshold: 0.3 });
    chapterTexts.forEach((el) => io.observe(el));
  }

  /* ---------- Tone: ivory or ebony, set by the section under the middle of the screen ---------- */
  const scrollBar = document.getElementById("scrollBar");
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const TONE = { ivory: { theme: "light", meta: "#F3EEE4" }, ebony: { theme: "dark", meta: "#0D0C0A" } };

  let spans = [];
  function measure() {
    spans = Array.from(document.querySelectorAll("[data-tone]")).map((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top + window.scrollY, tone: el.dataset.tone };
    }).sort((a, b) => a.top - b.top);
  }

  const pianos = Array.from(document.querySelectorAll(".piano[data-for]")).map((el) => ({ el, sec: document.getElementById(el.dataset.for) }));
  function updatePianos() {
    const vh = window.innerHeight;
    pianos.forEach((p) => {
      if (!p.sec) return;
      const r = p.sec.getBoundingClientRect();
      const off = (r.top + r.height / 2 - vh / 2) / vh;                 // 0 when the section is centred
      // gone before the section is half off screen, i.e. before the page tone can flip to ivory
      const v = Math.max(0, 1 - Math.abs(off) / 0.45);
      const vis = v * v * (3 - 2 * v);
      p.el.style.opacity = vis.toFixed(3);
      p.el.style.visibility = vis < 0.005 ? "hidden" : "visible";
      p.el.style.transform = "translate3d(0," + (off * vh * 0.22).toFixed(1) + "px,0) scale(" + (1.04 + (1 - vis) * 0.06).toFixed(4) + ")";
    });
  }

  function setTone(name) {
    const tone = TONE[name] || TONE.ivory;
    if (html.getAttribute("data-theme") === tone.theme) return;
    html.setAttribute("data-theme", tone.theme);
    if (themeMeta) themeMeta.setAttribute("content", tone.meta);
  }

  function update() {
    const y = window.scrollY + window.innerHeight * 0.5;
    let name = spans.length ? spans[0].tone : "ivory";
    for (let i = 0; i < spans.length; i++) { if (spans[i].top <= y) name = spans[i].tone; else break; }
    setTone(name);
    updatePianos();
    if (scrollBar) {
      const max = html.scrollHeight - window.innerHeight;
      scrollBar.style.setProperty("--p", max > 0 ? (window.scrollY / max).toFixed(4) : "0");
    }
  }

  let raf = null;
  const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = null; update(); }); };
  measure(); update();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", () => { measure(); schedule(); });
  window.addEventListener("load", () => { measure(); schedule(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { measure(); schedule(); }).observe(document.body);
})();
