(() => {
  "use strict";

  /* =========================================================
     VERIFIED US THANKSGIVING DATES (4th Thursday of November)
     2026–2031 — Edit or add future years in YYYY-MM-DD format.
     ========================================================= */
  const DATES = {
    2026: "2026-11-26",
    2027: "2027-11-25",
    2028: "2028-11-23",
    2029: "2029-11-22",
    2030: "2030-11-28",
    2031: "2031-11-27"
  };

  const FUN_FACTS = [
    "In 1863, Sarah Josepha Hale's decades-long campaign inspired Abraham Lincoln to establish a national Thanksgiving Day.",
    "The first autumn harvest feast in Plymouth in 1621 lasted three full days.",
    "Americans bake an estimated 50 million pumpkin pies every Thanksgiving week.",
    "Maple leaves turn crimson and gold in autumn as chlorophyll fades and warm pigments shine through.",
    "In 1941, Congress formally set Thanksgiving as the fourth Thursday of November.",
    "Cranberries bounce when ripe — a quick farmers' test still known as the 'bounce test'.",
    "Tap anywhere to stir up a warm gust of falling autumn maple leaves."
  ];

  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas.getContext("2d");
  const targetDateLabel = document.getElementById("target-date-label");
  const milestoneBadge = document.getElementById("milestone-badge");
  const finalPulseEl = document.getElementById("final-pulse");
  const progressFill = document.getElementById("progress-fill");
  const progressPercent = document.getElementById("progress-percent");
  const progressLabel = document.getElementById("progress-label");
  const factEl = document.getElementById("fact-text");
  const celebrationEl = document.getElementById("celebration");
  const stageEl = document.getElementById("stage");
  const soundBtn = document.getElementById("sound-btn");
  const shareBtn = document.getElementById("share-btn");
  const fullscreenBtn = document.getElementById("fullscreen-btn");
  const toastEl = document.getElementById("toast");

  const digitContainers = {
    days: document.getElementById("days-digits"),
    hours: document.getElementById("hours-digits"),
    minutes: document.getElementById("minutes-digits"),
    seconds: document.getElementById("seconds-digits")
  };

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const params = new URLSearchParams(window.location.search);
  const testSeconds = parseInt(params.get("test"), 10);
  const isTestMode = Number.isFinite(testSeconds) && testSeconds > 0;
  const testTargetMs = isTestMode ? Date.now() + testSeconds * 1000 : null;
  const testStartMs = isTestMode ? Date.now() : null;
  let celebrationTriggered = false;

  function parseLocalDate(str) {
    const [y, m, d] = str.split("-").map(Number);
    return new Date(y, m - 1, d, 0, 0, 0, 0);
  }

  function formatFriendlyDate(date) {
    return date.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
  }

  function getTargetInfo(now) {
    if (isTestMode) {
      return {
        isCelebration: testTargetMs - now.getTime() <= 0,
        target: new Date(testTargetMs),
        prev: new Date(testStartMs),
        year: now.getFullYear()
      };
    }

    const entries = Object.keys(DATES).map(Number).sort((a, b) => a - b).map((y) => ({ year: y, date: parseLocalDate(DATES[y]) }));
    for (let i = 0; i < entries.length; i++) {
      const start = entries[i].date;
      const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1, 0, 0, 0, 0);
      const prev = i > 0 ? entries[i - 1].date : new Date(start.getFullYear() - 1, 10, 27);
      if (now >= start && now < end) return { isCelebration: true, target: start, prev, year: entries[i].year };
      if (now < start) return { isCelebration: false, target: start, prev, year: entries[i].year };
    }
    const nextYear = now.getFullYear() + 1;
    const nov1 = new Date(nextYear, 10, 1);
    const thuOffset = (4 - nov1.getDay() + 7) % 7;
    const next = new Date(nextYear, 10, 1 + thuOffset + 21);
    return { isCelebration: false, target: next, prev: entries[entries.length - 1].date, year: nextYear };
  }

  const prevStrings = { days: "", hours: "", minutes: "", seconds: "" };
  function renderDigits(unit, valueStr) {
    const container = digitContainers[unit];
    const prev = prevStrings[unit];
    if (prev === valueStr) return;

    if (container.children.length !== valueStr.length) {
      container.innerHTML = "";
      for (let i = 0; i < valueStr.length; i++) {
        const slot = document.createElement("span");
        slot.className = "digit-slot";
        const ch = document.createElement("span");
        ch.className = "digit-char active";
        ch.textContent = valueStr[i];
        slot.appendChild(ch);
        container.appendChild(slot);
      }
      prevStrings[unit] = valueStr;
      return;
    }

    for (let i = 0; i < valueStr.length; i++) {
      if (prev[i] === valueStr[i]) continue;
      const slot = container.children[i];
      if (prefersReducedMotion) { slot.firstChild.textContent = valueStr[i]; continue; }
      slot.querySelectorAll(".digit-char").forEach((el) => {
        el.classList.remove("active", "enter");
        el.classList.add("exit");
        setTimeout(() => el.remove(), 360);
      });
      const nextEl = document.createElement("span");
      nextEl.className = "digit-char enter";
      nextEl.textContent = valueStr[i];
      slot.appendChild(nextEl);
      void nextEl.offsetHeight;
      nextEl.classList.remove("enter");
      nextEl.classList.add("active");
    }
    prevStrings[unit] = valueStr;
  }

  /* Web Audio: Warm Acoustic Folk Pluck */
  let audioCtx = null;
  let soundEnabled = false;
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }

  function playAcoustic(freq, delay = 0, vol = 0.065) {
    if (!soundEnabled || !audioCtx) return;
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.7);
  }

  function playHarvestStrum() {
    // Warm G major acoustic triad
    [392, 493.88, 587.33].forEach((f, i) => playAcoustic(f, i * 0.045, 0.045));
  }

  /* Falling Maple & Oak Leaves Canvas */
  let w = 0, h = 0, dpr = 1;
  const mouse = { x: -9999, y: -9999, active: false };
  const leaves = [];
  const bursts = [];
  const autumnPalette = ["#d45b18", "#e6a938", "#b33a16", "#cf7b21", "#8c3b15", "#f0be59"];

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawLeaf(x, y, size, rot, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.78, -size * 0.25, 0, size);
    ctx.quadraticCurveTo(-size * 0.78, -size * 0.25, 0, -size);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 236, 196, 0.25)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.75);
    ctx.lineTo(0, size * 1.15);
    ctx.stroke();
    ctx.restore();
  }

  function createLeaf(randomY = false) {
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : -22,
      size: 7 + Math.random() * 11,
      vy: 0.55 + Math.random() * 1.25,
      vx: 0.25 + Math.random() * 0.45,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.035,
      phase: Math.random() * Math.PI * 2,
      color: autumnPalette[Math.floor(Math.random() * autumnPalette.length)],
      alpha: 0.42 + Math.random() * 0.45
    };
  }

  function initLeaves() {
    leaves.length = 0;
    const count = prefersReducedMotion ? 16 : Math.min(58, Math.max(28, Math.floor((w * h) / 22000)));
    for (let i = 0; i < count; i++) leaves.push(createLeaf(true));
  }

  function spawnLeafBurst(x, y, count = 22) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 1.8 + Math.random() * 4.5;
      bursts.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 1.5,
        size: 7 + Math.random() * 9,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.16,
        life: 1,
        decay: 0.014 + Math.random() * 0.014,
        color: autumnPalette[Math.floor(Math.random() * autumnPalette.length)]
      });
    }
  }

  let frame = 0;
  function animate() {
    frame++;
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < leaves.length; i++) {
      const lf = leaves[i];
      if (!prefersReducedMotion) {
        lf.y += lf.vy;
        lf.x += lf.vx + Math.sin(frame * 0.018 + lf.phase) * 0.9;
        lf.rot += lf.vRot;
        if (mouse.active) {
          const dx = lf.x - mouse.x;
          const dy = lf.y - mouse.y;
          const d = Math.hypot(dx, dy);
          if (d < 140 && d > 1) {
            lf.x += (dx / d) * (1 - d / 140) * 2.8;
            lf.y += (dy / d) * (1 - d / 140) * 2.8;
          }
        }
        if (lf.y > h + 25) leaves[i] = createLeaf(false);
        if (lf.x > w + 25) lf.x = -20;
      }
      drawLeaf(lf.x, lf.y, lf.size, lf.rot, lf.color, lf.alpha);
    }

    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.055;
      b.rot += b.vRot;
      b.life -= b.decay;
      if (b.life <= 0) { bursts.splice(i, 1); continue; }
      drawLeaf(b.x, b.y, b.size, b.rot, b.color, b.life);
    }

    if (celebrationTriggered && !prefersReducedMotion && frame % 36 === 0) {
      spawnLeafBurst(w * (0.18 + Math.random() * 0.64), h * (0.2 + Math.random() * 0.45), 22);
    }

    requestAnimationFrame(animate);
  }

  let factIdx = 0;
  factEl.textContent = FUN_FACTS[0];
  setInterval(() => {
    factIdx = (factIdx + 1) % FUN_FACTS.length;
    factEl.classList.add("fading");
    setTimeout(() => {
      factEl.textContent = FUN_FACTS[factIdx];
      factEl.classList.remove("fading");
    }, prefersReducedMotion ? 0 : 300);
  }, 6000);

  let lastFinalSec = null;
  function tick() {
    const now = new Date();
    const info = getTargetInfo(now);

    if (info.isCelebration) {
      if (!celebrationTriggered) {
        celebrationTriggered = true;
        document.body.classList.remove("final-ten");
        celebrationEl.hidden = false;
        stageEl.style.opacity = "0.14";
        progressFill.style.width = "100%";
        progressPercent.textContent = "100%";
        [392, 493.88, 587.33, 783.99].forEach((f, i) => playAcoustic(f, i * 0.12, 0.07));
        if (!prefersReducedMotion) spawnLeafBurst(w * 0.5, h * 0.44, 44);
      }
      return;
    }

    if (celebrationTriggered) {
      celebrationTriggered = false;
      celebrationEl.hidden = true;
      stageEl.style.opacity = "1";
    }

    targetDateLabel.textContent = isTestMode
      ? `Test Mode (${testSeconds}s Preview)`
      : formatFriendlyDate(info.target);

    const diffMs = Math.max(0, info.target.getTime() - now.getTime());
    const totalSec = Math.ceil(diffMs / 1000);
    const days = Math.floor(diffMs / 86400000);
    const hours = Math.floor((diffMs / 3600000) % 24);
    const minutes = Math.floor((diffMs / 60000) % 60);
    const seconds = Math.floor((diffMs / 1000) % 60);

    const p2 = (n) => String(n).padStart(2, "0");
    renderDigits("days", days >= 100 ? String(days) : p2(days));
    renderDigits("hours", p2(hours));
    renderDigits("minutes", p2(minutes));
    renderDigits("seconds", p2(seconds));

    const span = Math.max(1, info.target.getTime() - info.prev.getTime());
    const pct = Math.min(100, Math.max(0, ((now.getTime() - info.prev.getTime()) / span) * 100));
    progressFill.style.width = `${pct.toFixed(2)}%`;
    progressPercent.textContent = `${pct.toFixed(1)}%`;
    progressLabel.textContent = isTestMode ? "Harvest preview" : `Gathering toward Thanksgiving ${info.year}`;

    if (totalSec <= 10 && totalSec > 0) {
      milestoneBadge.textContent = "Final 10 Seconds — Gather Around!";
      milestoneBadge.hidden = false;
      document.body.classList.add("final-ten");
      if (lastFinalSec !== totalSec) {
        lastFinalSec = totalSec;
        finalPulseEl.textContent = String(totalSec);
        finalPulseEl.classList.remove("pop");
        void finalPulseEl.offsetWidth;
        finalPulseEl.classList.add("pop");
        playAcoustic(392 + (10 - totalSec) * 32, 0, 0.06);
      }
    } else {
      document.body.classList.remove("final-ten");
      lastFinalSec = null;
      if ([100, 50, 10, 1].includes(days)) {
        milestoneBadge.textContent = days === 1 ? "Tomorrow Is Thanksgiving!" : `${days} Days Until Thanksgiving`;
        milestoneBadge.hidden = false;
      } else {
        milestoneBadge.hidden = true;
      }
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  soundBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    soundEnabled = !soundEnabled;
    soundBtn.setAttribute("aria-pressed", String(soundEnabled));
    soundBtn.title = soundEnabled ? "Sound: On" : "Sound: Off";
    if (soundEnabled) { ensureAudio(); playHarvestStrum(); showToast("Acoustic chimes enabled"); }
    else showToast("Sound muted");
  });

  shareBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    try { await navigator.clipboard.writeText(window.location.href); showToast("Thanksgiving link copied!"); }
    catch { showToast("Copy URL from address bar"); }
  });

  fullscreenBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });
  document.addEventListener("fullscreenchange", () => document.body.classList.toggle("is-fullscreen", Boolean(document.fullscreenElement)));

  window.addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; });
  window.addEventListener("pointerleave", () => { mouse.active = false; });
  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".controls")) return;
    spawnLeafBurst(e.clientX, e.clientY, 22);
    if (soundEnabled) { ensureAudio(); playHarvestStrum(); }
  });
  window.addEventListener("resize", () => { resize(); initLeaves(); });

  resize();
  initLeaves();
  animate();
  tick();
  setInterval(tick, 200);
})();
