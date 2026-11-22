/* =========================================================
   The score — flowing staves with notes that fly as you scroll.

   Two ribbons (a five-line staff each) are drawn on a fixed 2D canvas.
   Notes ride the ribbons: they drift on their own, and scrolling sends
   them flying along the staff, trailing sparks. Click (or tap) a note
   and it rings like a soft piano. Hovering makes it swell and sparkle,
   and with sound switched on in the nav it chimes on hover too.

   Scroll re-routes the ribbons chapter by chapter so they stay out of
   the reading column. The page marks where each route belongs with
   <i class="key" data-scene="…" data-side="left|right">:

     hero    nothing: the landing page is left to the piano
     sideA   an S-curve down the empty half of a chapter
     sideB   a rising arc in the empty half
     rush    a fast horizontal stream in the empty half
     margin  two quiet ribbons in the page margins   (reading sections)
     coda    a swirl around the contact block

   No dependencies. Reduced motion: the score is drawn once, static.
   ========================================================= */
(function () {
  "use strict";

  const canvas = document.getElementById("notes");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const html = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const CP = 6;                 // control points per ribbon
  const M = 96;                 // samples per ribbon
  const TAU = Math.PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  let W = 0, H = 0, portrait = false;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    portrait = W / H < 0.85;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  /* ---------- routes: six control points per ribbon, as fractions of the viewport ----------
     Side routes are written for "the empty half is on the left" and mirrored for the right.
     Each returns [points, staffGap(px), alpha, speed]. Ribbon 0 is the main one. */
  const HIDE = 0;
  const TOPWAVE = [[-0.08, 0.2], [0.2, 0.12], [0.42, 0.3], [0.62, 0.14], [0.82, 0.32], [1.08, 0.2]];
  const ROUTE = {
    hero(r) {                                  // landing page: no staves, just the piano
      const out = ROUTE.margin(r);
      out[2] = HIDE;
      return out;
    },
    sideA(r) {
      if (portrait) return [TOPWAVE, 9, r ? HIDE : 0.95, 1];
      return r
        ? [[[0.43, -0.06], [0.31, 0.2], [0.45, 0.4], [0.29, 0.62], [0.43, 0.85], [0.37, 1.06]], 7, 0.34, 0.8]
        : [[[0.06, -0.06], [0.36, 0.18], [0.13, 0.42], [0.38, 0.62], [0.15, 0.84], [0.3, 1.08]], 15, 1, 1];
    },
    sideB(r) {
      if (portrait) return [[[-0.08, 0.3], [0.2, 0.34], [0.45, 0.14], [0.65, 0.3], [0.85, 0.12], [1.08, 0.22]], 9, r ? HIDE : 0.95, 1];
      return r
        ? [[[0.4, 1.06], [0.44, 0.74], [0.3, 0.52], [0.42, 0.3], [0.36, 0.12], [0.44, -0.06]], 7, 0.34, 0.8]
        : [[[0.02, 1.06], [0.1, 0.64], [0.34, 0.46], [0.38, 0.22], [0.2, 0.1], [0.3, -0.08]], 15, 1, 1];
    },
    rush(r) {
      if (portrait) return [TOPWAVE, 9, r ? HIDE : 0.95, 3];
      return r
        ? [[[-0.08, 0.74], [0.06, 0.7], [0.18, 0.78], [0.3, 0.7], [0.42, 0.77], [0.54, 0.72]], 7, 0.36, 3.4]
        : [[[-0.08, 0.44], [0.04, 0.52], [0.16, 0.4], [0.28, 0.54], [0.4, 0.4], [0.53, 0.5]], 14, 1, 3];
    },
    margin(r) {
      const m = Math.min(0.05, Math.max(0.012, (W - 1200) / 4 / W));
      const x = r ? m : 1 - m, a = W >= 1320 ? 0.55 : 0.13;
      return [[[x, -0.06], [x - 0.008, 0.2], [x + 0.006, 0.4], [x - 0.006, 0.6], [x + 0.008, 0.8], [x, 1.06]], 6, a, 1];
    },
    coda(r) {
      const a = (portrait ? 0.62 : Math.min(0.44, 580 / W)) * (r ? 1.2 : 1), b = (portrait ? 0.44 : 0.41) * (r ? 1.22 : 1);
      const pts = [];
      for (let k = 0; k < CP; k++) {
        const th = (205 - k * 64) * Math.PI / 180, s = 1.1 - k * 0.025;
        pts.push([0.5 + Math.cos(th) * a * s, 0.5 - Math.sin(th) * b * s]);
      }
      return [pts, r ? 7 : (portrait ? 9 : 12), r ? (portrait ? HIDE : 0.3) : (portrait ? 0.7 : 0.95), 1];
    }
  };

  /* ---------- scroll keys ---------- */
  let keys = [];
  function measureKeys() {
    keys = Array.from(document.querySelectorAll(".key[data-scene]")).map((el) => ({
      y: el.getBoundingClientRect().top + window.scrollY,
      scene: ROUTE[el.dataset.scene] ? el.dataset.scene : "margin",
      side: el.dataset.side || ""
    })).sort((a, b) => a.y - b.y);
  }
  measureKeys();
  window.addEventListener("load", measureKeys);
  window.addEventListener("resize", () => { resize(); measureKeys(); });
  if ("ResizeObserver" in window) new ResizeObserver(measureKeys).observe(document.body);

  /* ---------- ribbons + their notes ---------- */
  const TYPES = ["quarter", "quarter", "eighth", "eighth", "pair", "pair", "half"];
  function makeRibbon(n, clefs) {
    const notes = [];
    for (let i = 0; i < n; i++) {
      const clef = clefs.indexOf(i) >= 0;
      notes.push({
        s: (i + (Math.random() - 0.5) * 0.35) / n,
        idx: clef ? 0 : ((Math.random() * 9) | 0) - 4,          // staff position: -4 (low) … 4 (high)
        step: ((Math.random() * 3) | 0) - 1,                    // second head of a beamed pair
        type: clef ? "clef" : TYPES[(Math.random() * TYPES.length) | 0],
        pop: 0, hot: false, last: 0, x: 0, y: 0, a: 0
      });
    }
    return {
      notes,
      px: new Float32Array(CP), py: new Float32Array(CP),       // control points (px)
      x: new Float32Array(M), y: new Float32Array(M),           // sampled centre line
      nx: new Float32Array(M), ny: new Float32Array(M),         // unit normal
      len: new Float32Array(M),                                 // cumulative arc length
      gap: 12, alpha: 1, speed: 1
    };
  }
  const RIBBONS = [makeRibbon(17, [0, 9]), makeRibbon(11, [0])];

  const tmpA = [], tmpB = [];
  function route(name, side, r) {
    const out = ROUTE[name](r);
    if (side === "right" && name !== "hero" && name !== "margin" && name !== "coda" && !portrait) {
      out[0] = out[0].map((p) => [1 - p[0], p[1]]);
    }
    return out;
  }

  /* Catmull–Rom through the control points, sampled M times */
  function sample(rb) {
    const segs = CP - 1;
    for (let j = 0; j < M; j++) {
      const f = (j / (M - 1)) * segs, k = Math.min(segs - 1, f | 0), u = f - k;
      const i0 = Math.max(0, k - 1), i1 = k, i2 = k + 1, i3 = Math.min(CP - 1, k + 2);
      const u2 = u * u, u3 = u2 * u;
      const c0 = -0.5 * u3 + u2 - 0.5 * u, c1 = 1.5 * u3 - 2.5 * u2 + 1, c2 = -1.5 * u3 + 2 * u2 + 0.5 * u, c3 = 0.5 * u3 - 0.5 * u2;
      rb.x[j] = c0 * rb.px[i0] + c1 * rb.px[i1] + c2 * rb.px[i2] + c3 * rb.px[i3];
      rb.y[j] = c0 * rb.py[i0] + c1 * rb.py[i1] + c2 * rb.py[i2] + c3 * rb.py[i3];
    }
    rb.len[0] = 0;
    for (let j = 0; j < M; j++) {
      const a = Math.max(0, j - 1), b = Math.min(M - 1, j + 1);
      const dx = rb.x[b] - rb.x[a], dy = rb.y[b] - rb.y[a], l = Math.hypot(dx, dy) || 1;
      rb.nx[j] = -dy / l; rb.ny[j] = dx / l;
      if (j) rb.len[j] = rb.len[j - 1] + Math.hypot(rb.x[j] - rb.x[j - 1], rb.y[j] - rb.y[j - 1]);
    }
  }
  const at = { x: 0, y: 0, nx: 0, ny: 0 };
  function pointAt(rb, s) {             // s: 0..1 by arc length
    const target = s * rb.len[M - 1];
    let lo = 0, hi = M - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (rb.len[mid] <= target) lo = mid; else hi = mid; }
    const span = rb.len[hi] - rb.len[lo] || 1, u = (target - rb.len[lo]) / span;
    at.x = lerp(rb.x[lo], rb.x[hi], u); at.y = lerp(rb.y[lo], rb.y[hi], u);
    at.nx = lerp(rb.nx[lo], rb.nx[hi], u); at.ny = lerp(rb.ny[lo], rb.ny[hi], u);
  }
  const fadeEnds = (s) => smooth(0, 0.1, s) * smooth(1, 0.9, s);

  /* ---------- sparks ---------- */
  const sparks = [];
  function spark(x, y, power) {
    if (sparks.length > 170) return;
    const a = Math.random() * TAU, v = (0.2 + Math.random() * 0.9) * power;
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.25, life: 0, max: 0.6 + Math.random() * 0.9, size: 1.5 + Math.random() * 3 });
  }

  /* ---------- sound: a soft struck tone, rendered once per pitch ---------- */
  // C major pentatonic across the nine staff positions, so any notes touched in a row sound good together
  const PITCH = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
  let actx = null, master = null, buffers = null, soundOn = false;
  function renderTone(f, sr) {
    const len = Math.round(sr * 2.2), out = new Float32Array(len);
    for (let h = 1; h <= 6; h++) {
      const amp = 1 / Math.pow(h, 1.7), decay = 2.0 + h * 1.1, w = TAU * f * h * (1 + 0.0004 * h * h) / sr;
      for (let k = 0; k < len; k++) out[k] += amp * Math.sin(w * k) * Math.exp(-decay * k / sr);
    }
    const attack = Math.round(sr * 0.004);
    for (let k = 0; k < attack; k++) out[k] *= k / attack;
    for (let k = 0; k < len; k++) out[k] *= 0.5;
    return out;
  }
  function ensureAudio() {
    if (actx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    actx = new AC();
    master = actx.createGain();
    master.gain.value = 0.3;
    master.connect(actx.destination);
    buffers = PITCH.map((f) => {
      const b = actx.createBuffer(1, Math.round(actx.sampleRate * 2.2), actx.sampleRate);
      b.getChannelData(0).set(renderTone(f, actx.sampleRate));
      return b;
    });
    return true;
  }
  function chime(idx, gain, force) {
    if ((!soundOn && !force) || !actx || actx.state !== "running") return;
    const src = actx.createBufferSource(), g = actx.createGain();
    src.buffer = buffers[Math.max(0, Math.min(8, idx + 4))];
    g.gain.value = gain;
    src.connect(g); g.connect(master);
    src.start();
  }
  const toggle = document.getElementById("soundToggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      if (!soundOn && !ensureAudio()) return;
      soundOn = !soundOn;
      toggle.setAttribute("aria-pressed", String(soundOn));
      toggle.setAttribute("aria-label", soundOn ? "Turn note sound off" : "Turn note sound on");
      if (soundOn) actx.resume().then(() => [-4, -2, 0, 1, 3].forEach((n, i) => setTimeout(() => chime(n, 0.6), i * 90)));
    });
  }

  /* ---------- click / tap a note: it always rings ---------- */
  function noteAt(x, y) {
    let best = null, bd = Infinity;
    for (const rb of RIBBONS) {
      if (rb.alpha < 0.05) continue;
      const reach = Math.max(36, rb.gap * 3.4);
      for (const n of rb.notes) {
        if (n.a < 0.08) continue;
        const d = Math.hypot(x - n.x, y - n.y);
        if (d < reach && d < bd) { bd = d; best = n; }
      }
    }
    return best;
  }
  window.addEventListener("click", (e) => {
    // real controls keep their clicks; notes only answer on the open page
    if (e.target.closest && e.target.closest("a, button, input, label, select, textarea, summary, [role='button'], .gallery__item")) return;
    const n = noteAt(e.clientX, e.clientY);
    if (!n || !ensureAudio()) return;
    n.pop = 1.5;
    n.last = performance.now();
    for (let k = 0; k < 14; k++) spark(n.x, n.y, 3);
    actx.resume().then(() => chime(n.type === "clef" ? 0 : n.idx, 0.7, true));
  });

  /* ---------- pointer ---------- */
  let mx = -999, my = -999;
  window.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") { mx = e.clientX; my = e.clientY; } }, { passive: true });
  const touch = (e) => { const t = e.touches[0]; if (t) { mx = t.clientX; my = t.clientY; } };
  window.addEventListener("touchstart", touch, { passive: true });
  window.addEventListener("touchmove", touch, { passive: true });
  window.addEventListener("touchend", () => { mx = my = -999; }, { passive: true });
  document.addEventListener("mouseleave", () => { mx = my = -999; });

  /* ---------- colours follow the page tone; clef glyph needs its font ---------- */
  const INK = {
    light: { note: "23, 19, 14", staff: "150, 102, 18", glow: false },      // ink on ivory, like a printed score
    dark:  { note: "246, 232, 200", staff: "240, 184, 72", glow: true }     // lamplit gold on ebony
  };
  let theme = "dark", noteRgb = INK.dark.note, staffRgb = INK.dark.staff;
  function readColour() {
    theme = html.getAttribute("data-theme") === "light" ? "light" : "dark";
    noteRgb = INK[theme].note; staffRgb = INK[theme].staff;
  }
  readColour();
  new MutationObserver(readColour).observe(html, { attributes: true, attributeFilter: ["data-theme"] });
  let clefReady = false;
  if (document.fonts && document.fonts.load) {
    document.fonts.load('48px "Noto Music"', "\uD834\uDD1E").then((f) => { clefReady = f.length > 0; }).catch(() => {});
  }

  /* ---------- note sprites ----------
     Each kind of note is painted once, glow included, into a small offscreen canvas and then
     stamped with drawImage. Blurring a glow per note per frame on a full-screen 2× canvas
     was the single most expensive thing on the page.
     Sprite frame: staff runs along +x, up is -y, G = staff gap, note head at the origin. */
  const G = 16, SW = 8 * G, SH = 10 * G, OX = 2.5 * G, OY = 5 * G, SPR_SCALE = 2;
  const sprites = new Map();
  function paintHead(c, x, y, hollow) {
    c.beginPath();
    c.ellipse(x, y, G * 0.68, G * 0.46, -0.36, 0, TAU);
    if (hollow) { c.lineWidth = G * 0.17; c.stroke(); } else c.fill();
  }
  function paintNote(c, type, up, step) {
    if (type === "clef") {
      c.font = (G * 4.2) + 'px "Noto Music"';
      c.textAlign = "center";
      c.textBaseline = "alphabetic";
      c.fillText("\uD834\uDD1E", 0, G * 1.02);          // the curl of the G clef sits on the second line
      return;
    }
    const dir = up ? -1 : 1, sx = up ? G * 0.6 : -G * 0.6, tip = dir * G * 3.3;
    paintHead(c, 0, 0, type === "half");
    c.lineWidth = G * 0.15;
    c.beginPath(); c.moveTo(sx, dir * G * 0.1); c.lineTo(sx, tip); c.stroke();
    if (type === "eighth") {
      c.lineWidth = G * 0.2;
      c.beginPath();
      c.moveTo(sx, tip);
      c.bezierCurveTo(sx + G * 0.3, tip - dir * G * 0.9, sx + G * 1.5, tip - dir * G * 1.1, sx + G * 1.05, tip - dir * G * 2.4);
      c.stroke();
    } else if (type === "pair") {
      const dx = G * 2.6, y2 = -step * G * 0.5, tip2 = y2 + dir * G * 3.3;
      paintHead(c, dx, y2, false);
      c.lineWidth = G * 0.15;
      c.beginPath(); c.moveTo(sx + dx, y2 + dir * G * 0.1); c.lineTo(sx + dx, tip2); c.stroke();
      c.beginPath();                                     // the beam
      c.moveTo(sx, tip); c.lineTo(sx + dx, tip2);
      c.lineTo(sx + dx, tip2 - dir * G * 0.52); c.lineTo(sx, tip - dir * G * 0.52);
      c.closePath(); c.fill();
    }
  }
  function sprite(type, up, step, hot, th) {
    if (type === "clef" && !clefReady) return null;
    const ink = INK[th], rgb = hot ? ink.staff : ink.note;
    const key = th + type + (up ? "u" : "d") + (type === "pair" ? step : "") + (hot ? "h" : "");
    let cv = sprites.get(key);
    if (cv) return cv;
    cv = document.createElement("canvas");
    cv.width = SW * SPR_SCALE; cv.height = SH * SPR_SCALE;
    const c = cv.getContext("2d");
    c.scale(SPR_SCALE, SPR_SCALE);
    c.translate(OX, OY);
    c.fillStyle = c.strokeStyle = "rgb(" + rgb + ")";
    c.lineCap = "round"; c.lineJoin = "round";
    if (ink.glow) { c.shadowColor = "rgba(" + ink.staff + ",0.85)"; c.shadowBlur = hot ? 18 : 8; }
    paintNote(c, type, up, step);
    sprites.set(key, cv);
    return cv;
  }
  /* Paint every sprite for both tones ahead of time, a few per idle slice, so none of that
     work lands in the frame where a section (and its tone) arrives. */
  (function warm() {
    const jobs = [];
    for (const th of ["dark", "light"]) {
      for (const up of [true, false]) {
        for (const type of ["quarter", "eighth", "half"]) jobs.push([type, up, 0, th]);
        for (const step of [-1, 0, 1]) jobs.push(["pair", up, step, th]);
      }
      jobs.push(["clef", false, 0, th]);
    }
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 60));
    (function slice() {
      for (let n = 0; n < 3 && jobs.length; n++) {
        const j = jobs[0];
        if (j[0] === "clef" && !clefReady) { jobs.push(jobs.shift()); if (jobs.every((q) => q[0] === "clef")) { setTimeout(slice, 300); return; } continue; }
        jobs.shift();
        sprite(j[0], j[1], j[2], false, j[3]);
      }
      if (jobs.length) idle(slice);
    })();
  })();

  /* ---------- frame ---------- */
  let last = performance.now(), lastY = window.scrollY, vel = 0, kick = 0, drawnOnce = false, wasHot = false;

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    if (reduce && drawnOnce && window.scrollY === lastY) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;

    /* scroll speed drives the notes */
    const sy = window.scrollY;
    vel += ((sy - lastY) - vel) * 0.18;
    lastY = sy;
    kick *= Math.pow(0.05, dt);

    /* which two routes are we between? */
    const centre = sy + H * 0.5;
    let anyHot = false;
    let i0 = 0;
    while (i0 < keys.length - 2 && keys[i0 + 1].y <= centre) i0++;
    const ka = keys[i0] || { scene: "hero", side: "", y: 0 };
    const kb = keys[i0 + 1] || ka;
    const tt = kb === ka ? 0 : smooth(0.24, 0.76, (centre - ka.y) / Math.max(1, kb.y - ka.y));

    const moving = ka.scene !== kb.scene || ka.side !== kb.side;

    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = "butt";
    ctx.lineJoin = "round";

    for (let r = 0; r < RIBBONS.length; r++) {
      const rb = RIBBONS[r];
      const A = route(ka.scene, ka.side, r), B = tt > 0 ? route(kb.scene, kb.side, r) : A;
      rb.gap = lerp(A[1], B[1], tt) * (W < 768 ? 0.9 : 1);
      // while a ribbon travels from one route to the next it dims right down, so notes
      // never sweep across text in full ink on their way to the other side of the page
      rb.alpha = lerp(A[2], B[2], tt) * (moving ? 1 - 0.92 * Math.sin(Math.PI * tt) : 1);
      rb.speed = lerp(A[3], B[3], tt);
      const sway = reduce ? 0 : rb.gap * 0.7;
      for (let k = 0; k < CP; k++) {
        rb.px[k] = lerp(A[0][k][0], B[0][k][0], tt) * W + Math.sin(t * 0.42 + k * 1.7 + r * 2) * sway;
        rb.py[k] = lerp(A[0][k][1], B[0][k][1], tt) * H + Math.cos(t * 0.35 + k * 2.1 + r) * sway;
      }
      if (rb.alpha < 0.01) { for (const n of rb.notes) { n.a = 0; n.hot = false; } continue; }
      sample(rb);

      /* the five staff lines, in short runs so both ends can fade out */
      ctx.lineWidth = Math.max(0.7, rb.gap * 0.075);
      for (let l = -2; l <= 2; l++) {
        const o = l * rb.gap;
        for (let j = 0; j < M - 1; j += 3) {
          const e = Math.min(M - 1, j + 3), a = rb.alpha * 0.5 * fadeEnds((j + 1.5) / (M - 1));
          if (a < 0.01) continue;
          ctx.strokeStyle = "rgba(" + staffRgb + "," + a.toFixed(3) + ")";
          ctx.beginPath();
          ctx.moveTo(rb.x[j] + rb.nx[j] * o, rb.y[j] + rb.ny[j] * o);
          for (let q = j + 1; q <= e; q++) ctx.lineTo(rb.x[q] + rb.nx[q] * o, rb.y[q] + rb.ny[q] * o);
          ctx.stroke();
        }
      }

      /* the notes */
      const ds = reduce ? 0 : ((0.011 + kick * 0.5) * dt + vel * 0.00032) * rb.speed;
      const fast = Math.abs(ds) * 60;
      for (let i = 0; i < rb.notes.length; i++) {
        const n = rb.notes[i];
        n.s += ds; n.s -= Math.floor(n.s);
        const a = rb.alpha * fadeEnds(n.s);
        n.a = a;
        if (a < 0.02) { n.hot = false; continue; }
        pointAt(rb, n.s);
        let ang = Math.atan2(-at.nx, at.ny);                // tangent direction
        n.x = at.x; n.y = at.y;
        const flip = Math.cos(ang) < 0;                     // keep notes the right way up on a returning ribbon
        if (flip) ang += Math.PI;

        /* pointer: a touched note swells, sparks and chimes */
        const near = Math.hypot(mx - n.x, my - n.y) < Math.max(34, rb.gap * 3.2);
        if (near && !n.hot && now - n.last > 350 && !reduce) {
          n.last = now;
          for (let k = 0; k < 9; k++) spark(n.x, n.y, 2.4);
          chime(n.type === "clef" ? 0 : n.idx, 0.55);
        }
        n.hot = near;
        if (near) anyHot = true;
        n.pop += ((near ? 1 : 0) - n.pop) * 0.16;
        if (!reduce && fast > 0.03 && Math.random() < Math.min(0.45, fast * 2.2) * a) spark(n.x, n.y, 0.8);

        const clef = n.type === "clef";
        const idx = flip ? -n.idx : n.idx;                  // the normal flipped with the direction
        const img = sprite(n.type, idx < 0, n.step, n.pop > 0.05, theme);
        if (!img) continue;
        const k = (1 + n.pop * 0.5) * rb.gap / G;
        ctx.save();
        ctx.translate(n.x, n.y);
        ctx.rotate(ang);
        ctx.scale(k, k);
        ctx.globalAlpha = Math.min(1, a + n.pop * 0.4);
        ctx.drawImage(img, -OX, -OY - (clef ? 0 : idx * G * 0.5), SW, SH);
        ctx.restore();
      }
    }

    /* sparks: little four-point stars that drift and fade */
    ctx.lineWidth = 1.2;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life += dt;
      if (p.life >= p.max) { sparks.splice(i, 1); continue; }
      p.x += p.vx; p.y += p.vy; p.vx *= 0.97; p.vy = p.vy * 0.97 - 0.004;
      const k = 1 - p.life / p.max, s = p.size * (0.4 + k);
      ctx.strokeStyle = "rgba(" + staffRgb + "," + (k * 0.9).toFixed(3) + ")";
      ctx.beginPath();
      ctx.moveTo(p.x - s, p.y); ctx.lineTo(p.x + s, p.y);
      ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x, p.y + s);
      ctx.stroke();
    }
    if (anyHot !== wasHot) { wasHot = anyHot; html.classList.toggle("note-hover", anyHot); }
    drawnOnce = true;
  }
  requestAnimationFrame(frame);

  /* each chapter arrives with the notes surging forward */
  window.NOTES = { surge() { if (!reduce) kick = Math.min(1.6, kick + 1); } };
})();
