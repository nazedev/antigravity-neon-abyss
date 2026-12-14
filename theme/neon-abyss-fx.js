(() => {
  "use strict";

  if (window.__naFx && typeof window.__naFx.destroy === "function") {
    try { window.__naFx.destroy(); } catch (_) {}
  }

  const cfg = Object.assign({
    ambientCreature: "jellyfish",
    creatureCount: 5,
    enableCursorParticles: true,
    enableClickFish: true,
    maxFish: 12,
    neonColor: "#00d8ff",
    targetFps: 60,
  }, window.__NA_CONFIG || {});

  function parseHex(hex) {
    const m = /^#?([0-9a-fA-F]{6})$/.exec(String(hex || "").trim());
    if (!m) return { r: 0, g: 216, b: 255 };
    const n = parseInt(m[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  const neon = parseHex(cfg.neonColor);
  const coreR = Math.min(255, neon.r + 175);
  const coreG = Math.min(255, neon.g + 45);
  const coreB = Math.min(255, neon.b + 20);
  const deepR = Math.max(0, Math.round(neon.r * 0.25));
  const deepG = Math.max(0, Math.round(neon.g * 0.55));
  const deepB = Math.min(255, Math.round(neon.b * 1.0));

  const rgbaNeon = (a) => `rgba(${neon.r},${neon.g},${neon.b},${a})`;
  const rgbaCore = (a) => `rgba(${coreR},${coreG},${coreB},${a})`;
  const rgbaDeep = (a) => `rgba(${deepR},${deepG},${deepB},${a})`;

  const glowSprite = document.createElement("canvas");
  glowSprite.width = 32;
  glowSprite.height = 32;
  const gctx = glowSprite.getContext("2d");
  if (!gctx) return "no-ctx";
  {
    const grad = gctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0.0, rgbaCore(1.0));
    grad.addColorStop(0.24, rgbaNeon(0.85));
    grad.addColorStop(0.58, rgbaDeep(0.28));
    grad.addColorStop(1.0, rgbaDeep(0.0));
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 32, 32);
  }

  const host = document.body || document.documentElement;
  if (!host) return "no-host";
  const canvas = document.createElement("canvas");
  canvas.id = "na-fx-canvas";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) {
    try { canvas.remove(); } catch (_) {}
    return "no-ctx";
  }

  let W = 0, H = 0, dpr = 1;
  let resizeRaf = 0;
  function resize() {
    W = window.innerWidth || 1280;
    H = window.innerHeight || 720;
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    const nw = Math.round(W * dpr);
    const nh = Math.round(H * dpr);
    if (canvas.width !== nw || canvas.height !== nh) {
      canvas.width = nw;
      canvas.height = nh;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const onResize = () => {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      if (!destroyed) resize();
    });
  };
  resize();

  const rand = (lo, hi) => lo + Math.random() * (hi - lo);

  function createParticlePool(capacity) {
    const items = new Array(capacity);
    for (let i = 0; i < capacity; i++) {
      items[i] = { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 4 };
    }
    let cursor = 0;
    let activeCount = 0;

    return {
      spawn(x, y, vx, vy, maxLife, size) {
        const p = items[cursor];
        cursor = (cursor + 1) % capacity;
        if (!p.active) activeCount++;
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.life = 0;
        p.maxLife = maxLife;
        p.size = size;
      },
      updateAndDraw(ctx, dt) {
        if (activeCount === 0) return 0;
        let alive = 0;
        const drag = Math.pow(0.28, dt);
        for (let i = 0; i < capacity; i++) {
          const p = items[i];
          if (!p.active) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            continue;
          }
          alive++;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= drag;
          p.vy *= drag;
          const t = p.life / p.maxLife;
          const alpha = t < 0.15 ? (t / 0.15) : (1 - (t - 0.15) / 0.85);
          const r = p.size * (0.65 + 0.35 * (1 - t));
          ctx.globalAlpha = alpha * 0.88;
          ctx.drawImage(glowSprite, p.x - r, p.y - r, r * 2, r * 2);
        }
        activeCount = alive;
        return alive;
      },
      count() { return activeCount; }
    };
  }

  const bgParticles = createParticlePool(64);
  const fxParticles = createParticlePool(90);

  const jellyfishes = [];
  function createJellyfish(randomY) {
    const scale = rand(0.55, 1.12);
    return {
      x: rand(W * 0.06, W * 0.94),
      y: randomY ? rand(H * 0.08, H * 0.95) : H + 80 * scale,
      scale,
      baseSpeed: rand(14, 24) * scale,
      driftPhase: rand(0, Math.PI * 2),
      driftFreq: rand(0.35, 0.65),
      pulsePhase: rand(0, Math.PI * 2),
      pulseSpeed: rand(1.45, 2.05),
      tilt: rand(-0.22, 0.22),
      alpha: rand(0.24, 0.44),
      emitTimer: rand(0.15, 0.55),
    };
  }

  function updateAndDrawJellyfish(ctx, j, dt, time) {
    j.pulsePhase += j.pulseSpeed * dt;
    j.driftPhase += j.driftFreq * dt;

    const pulse = Math.sin(j.pulsePhase);

    const thrust = 0.55 + Math.max(0, pulse) * 0.95;
    const vx = Math.sin(j.driftPhase) * 14 * j.scale;
    const vy = -j.baseSpeed * thrust;

    j.x += vx * dt;
    j.y += vy * dt;

    const margin = 95 * j.scale;
    if (j.y < -margin) {
      j.y = H + margin;
      j.x = rand(W * 0.06, W * 0.94);
    }
    if (j.x < -margin) j.x = W + margin;
    if (j.x > W + margin) j.x = -margin;

    j.emitTimer -= dt;
    if (j.emitTimer <= 0) {
      j.emitTimer = rand(0.28, 0.58);
      bgParticles.spawn(
        j.x + rand(-14, 14) * j.scale,
        j.y + rand(8, 28) * j.scale,
        rand(-8, 8),
        rand(6, 18),
        rand(1.1, 1.9),
        rand(3.5, 6.5) * j.scale
      );
    }

    const s = j.scale;
    const bellW = (24 - pulse * 3.8) * s;
    const bellH = (18 + pulse * 2.6) * s;
    const lean = Math.atan2(vx, -vy) * 0.45 + j.tilt * 0.3;

    ctx.save();
    ctx.translate(j.x, j.y);
    ctx.rotate(lean);

    ctx.globalAlpha = j.alpha * 0.55;
    ctx.drawImage(glowSprite, -bellW * 1.45, -bellH * 1.45, bellW * 2.9, bellH * 2.6);

    ctx.lineCap = "round";
    for (let t = -2; t <= 2; t++) {
      const tx0 = t * bellW * 0.30;
      const len = (t === 0 ? 44 : Math.abs(t) === 1 ? 38 : 30) * s;
      const wave1 = Math.sin(time * 2.4 - t * 0.8 + j.pulsePhase * 0.5) * 7 * s;
      const wave2 = Math.cos(time * 1.9 + t * 1.1) * 9 * s;

      ctx.beginPath();
      ctx.moveTo(tx0, 2 * s);
      ctx.bezierCurveTo(
        tx0 + wave1 * 0.6, len * 0.35,
        tx0 - wave1 * 0.5, len * 0.72,
        tx0 + wave2, len
      );
      ctx.strokeStyle = rgbaNeon(j.alpha * 0.35);
      ctx.lineWidth = 3.2 * s;
      ctx.stroke();

      ctx.strokeStyle = rgbaCore(j.alpha * 0.75);
      ctx.lineWidth = 1.0 * s;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(-bellW, 2 * s);
    ctx.bezierCurveTo(-bellW * 1.05, -bellH * 1.35, bellW * 1.05, -bellH * 1.35, bellW, 2 * s);
    ctx.quadraticCurveTo(0, -3.5 * s, -bellW, 2 * s);
    ctx.closePath();

    ctx.fillStyle = rgbaNeon(j.alpha * 0.22);
    ctx.fill();

    ctx.strokeStyle = rgbaNeon(j.alpha * 0.45);
    ctx.lineWidth = 4.0 * s;
    ctx.stroke();

    ctx.strokeStyle = rgbaCore(j.alpha * 0.92);
    ctx.lineWidth = 1.3 * s;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -bellH * 0.38, bellW * 0.38, Math.PI * 1.15, Math.PI * 1.85);
    ctx.strokeStyle = rgbaCore(j.alpha * 0.65);
    ctx.lineWidth = 1.1 * s;
    ctx.stroke();

    ctx.restore();
  }

  const birds = [];
  function createBird(randomX) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const scale = rand(0.65, 1.15);
    return {
      x: randomX ? rand(0, W) : (dir > 0 ? -60 : W + 60),
      y: rand(H * 0.08, H * 0.72),
      dir,
      scale,
      speed: rand(34, 58) * scale,
      vyBase: rand(-6, 6),
      wingPhase: rand(0, Math.PI * 2),
      wingSpeed: rand(4.2, 6.2),
      alpha: rand(0.26, 0.46),
      emitTimer: rand(0.15, 0.45),
    };
  }

  function updateAndDrawBird(ctx, b, dt) {
    b.wingPhase += b.wingSpeed * dt;
    const flap = Math.sin(b.wingPhase);
    b.x += b.dir * b.speed * dt;
    b.y += (b.vyBase - flap * 8) * dt;

    const margin = 80;
    if (b.dir > 0 && b.x > W + margin) {
      b.x = -margin;
      b.y = rand(H * 0.08, H * 0.72);
    } else if (b.dir < 0 && b.x < -margin) {
      b.x = W + margin;
      b.y = rand(H * 0.08, H * 0.72);
    }
    if (b.y < 30) b.y = 30;
    if (b.y > H - 40) b.y = H - 40;

    b.emitTimer -= dt;
    if (b.emitTimer <= 0) {
      b.emitTimer = rand(0.22, 0.48);
      bgParticles.spawn(
        b.x - b.dir * 8 * b.scale,
        b.y + flap * 4 * b.scale,
        -b.dir * rand(8, 22),
        rand(-8, 10),
        rand(0.75, 1.35),
        rand(3.0, 5.5) * b.scale
      );
    }

    const s = b.scale;
    const wingSpan = 19 * s;
    const wingY = flap * 11 * s;

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(b.dir, 1);

    ctx.globalAlpha = b.alpha * 0.45;
    ctx.drawImage(glowSprite, -18 * s, -16 * s, 36 * s, 32 * s);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();

    ctx.moveTo(-2 * s, 0);
    ctx.quadraticCurveTo(-wingSpan * 0.55, -wingY * 1.05 - 5 * s, -wingSpan, -wingY * 0.75);

    ctx.moveTo(4 * s, 0);
    ctx.quadraticCurveTo(wingSpan * 0.45, -wingY * 1.15 - 3 * s, wingSpan * 0.92, -wingY * 0.55);

    ctx.strokeStyle = rgbaNeon(b.alpha * 0.45);
    ctx.lineWidth = 4.2 * s;
    ctx.stroke();

    ctx.strokeStyle = rgbaCore(b.alpha * 0.95);
    ctx.lineWidth = 1.5 * s;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-11 * s, 2.5 * s);
    ctx.quadraticCurveTo(0, -1.5 * s, 9 * s, 0.5 * s);
    ctx.strokeStyle = rgbaCore(b.alpha * 0.9);
    ctx.lineWidth = 1.8 * s;
    ctx.stroke();

    ctx.restore();
  }

  const rawCount = Number(cfg.creatureCount);
  const count = Math.max(0, Math.min(12, Number.isFinite(rawCount) ? rawCount : 5));
  const mode = String(cfg.ambientCreature || "jellyfish").toLowerCase();
  if (mode === "jellyfish") {
    for (let i = 0; i < count; i++) jellyfishes.push(createJellyfish(true));
  } else if (mode === "birds") {
    for (let i = 0; i < count; i++) birds.push(createBird(true));
  } else if (mode === "both") {
    const jCount = Math.ceil(count / 2);
    const bCount = Math.floor(count / 2);
    for (let i = 0; i < jCount; i++) jellyfishes.push(createJellyfish(true));
    for (let i = 0; i < bCount; i++) birds.push(createBird(true));
  }

  const fishes = [];
  const ripples = [];
  const maxFish = Math.max(1, Math.min(24, Number(cfg.maxFish) || 12));

  function spawnClickFish(x, y) {

    if (fishes.length >= maxFish) {
      fishes.shift();
    }
    const angle = rand(0, Math.PI * 2);
    const scale = rand(0.72, 1.18);
    fishes.push({
      x,
      y,
      angle,
      targetTurnRate: rand(-1.4, 1.4),
      turnTimer: rand(0.4, 1.1),
      speed: rand(165, 235),
      cruiseSpeed: rand(82, 128),
      scale,
      swimPhase: rand(0, Math.PI * 2),
      life: 0,
      maxLife: rand(4.2, 6.2),
      emitTimer: 0.04,
    });

    if (ripples.length >= 10) ripples.shift();
    ripples.push({ x, y, life: 0, maxLife: 0.45, maxR: 28 });

    for (let i = 0; i < 4; i++) {
      const a = angle + rand(-1.2, 1.2);
      const sp = rand(28, 70);
      fxParticles.spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0.38, 0.72), rand(3.5, 6.0));
    }
  }

  function updateAndDrawFish(ctx, f, dt) {
    f.life += dt;
    if (f.life >= f.maxLife) return false;

    f.speed += (f.cruiseSpeed - f.speed) * Math.min(1, dt * 2.8);

    f.turnTimer -= dt;
    if (f.turnTimer <= 0) {
      f.turnTimer = rand(0.45, 1.25);
      f.targetTurnRate = rand(-1.6, 1.6);
    }
    f.angle += f.targetTurnRate * dt;

    f.x += Math.cos(f.angle) * f.speed * dt;
    f.y += Math.sin(f.angle) * f.speed * dt;

    const fadeIn = Math.min(1, f.life / 0.18);
    const fadeOut = Math.min(1, (f.maxLife - f.life) / 1.1);
    const alpha = fadeIn * fadeOut * 0.88;

    f.swimPhase += (8.5 + f.speed * 0.045) * dt;
    const wag = Math.sin(f.swimPhase);

    f.emitTimer -= dt;
    if (f.emitTimer <= 0) {
      f.emitTimer = rand(0.08, 0.15);
      const tailDist = 14 * f.scale;
      const tx = f.x - Math.cos(f.angle) * tailDist;
      const ty = f.y - Math.sin(f.angle) * tailDist;
      fxParticles.spawn(
        tx + rand(-2, 2),
        ty + rand(-2, 2),
        -Math.cos(f.angle) * rand(10, 26) + rand(-8, 8),
        -Math.sin(f.angle) * rand(10, 26) + rand(-8, 8),
        rand(0.45, 0.85),
        rand(2.8, 5.2) * f.scale
      );
    }

    const s = f.scale;
    const tailY = wag * 6.5 * s;

    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle);

    ctx.globalAlpha = alpha * 0.55;
    ctx.drawImage(glowSprite, -18 * s, -14 * s, 36 * s, 28 * s);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(-8 * s, 0);
    ctx.quadraticCurveTo(-15 * s, tailY * 0.55 - 5.5 * s, -20 * s, tailY - 6.5 * s);
    ctx.quadraticCurveTo(-15.5 * s, tailY * 0.7, -14 * s, tailY * 0.45);
    ctx.quadraticCurveTo(-15.5 * s, tailY * 0.7, -20 * s, tailY + 6.5 * s);
    ctx.quadraticCurveTo(-15 * s, tailY * 0.55 + 5.5 * s, -8 * s, 0);
    ctx.fillStyle = rgbaNeon(alpha * 0.38);
    ctx.fill();
    ctx.strokeStyle = rgbaCore(alpha * 0.82);
    ctx.lineWidth = 1.0 * s;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(1 * s, -3 * s);
    ctx.quadraticCurveTo(-3 * s, -8.5 * s, -6 * s, -6.5 * s);
    ctx.moveTo(1 * s, 3 * s);
    ctx.quadraticCurveTo(-3 * s, 8.5 * s, -6 * s, 6.5 * s);
    ctx.strokeStyle = rgbaNeon(alpha * 0.65);
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(12 * s, 0);
    ctx.bezierCurveTo(7 * s, -5.8 * s, -3 * s, -4.6 * s, -10 * s, tailY * 0.18);
    ctx.bezierCurveTo(-3 * s, 4.6 * s, 7 * s, 5.8 * s, 12 * s, 0);
    ctx.closePath();

    ctx.fillStyle = rgbaNeon(alpha * 0.34);
    ctx.fill();

    ctx.strokeStyle = rgbaNeon(alpha * 0.48);
    ctx.lineWidth = 3.4 * s;
    ctx.stroke();

    ctx.strokeStyle = rgbaCore(alpha * 0.96);
    ctx.lineWidth = 1.25 * s;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(6.5 * s, -1.4 * s, 1.15 * s, 0, Math.PI * 2);
    ctx.fillStyle = rgbaCore(alpha);
    ctx.fill();

    ctx.restore();

    if (f.x < -80 || f.x > W + 80 || f.y < -80 || f.y > H + 80) {
      return false;
    }
    return true;
  }

  function updateAndDrawRipples(ctx, dt) {
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.life += dt;
      if (rp.life >= rp.maxLife) {
        ripples.splice(i, 1);
        continue;
      }
      const t = rp.life / rp.maxLife;
      const ease = 1 - Math.pow(1 - t, 3);
      const r = 4 + rp.maxR * ease;
      const a = (1 - t) * 0.65;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = rgbaNeon(a);
      ctx.lineWidth = 1.6 * (1 - t * 0.5);
      ctx.stroke();
    }
  }

  let lastMoveX = -9999;
  let lastMoveY = -9999;
  const MOVE_STEP_SQ = 18 * 18;

  const onPointerMove = (ev) => {
    if (!cfg.enableCursorParticles) return;
    const x = ev.clientX;
    const y = ev.clientY;
    if (lastMoveX === -9999) {
      lastMoveX = x;
      lastMoveY = y;
      return;
    }
    const dx = x - lastMoveX;
    const dy = y - lastMoveY;
    if (dx * dx + dy * dy < MOVE_STEP_SQ) return;
    lastMoveX = x;
    lastMoveY = y;

    fxParticles.spawn(
      x + rand(-2, 2),
      y + rand(-2, 2),
      dx * 0.25 + rand(-14, 14),
      dy * 0.25 + rand(-14, 14),
      rand(0.42, 0.72),
      rand(3.2, 5.8)
    );
  };

  const onPointerDown = (ev) => {
    if (!cfg.enableClickFish) return;
    if (ev.button !== 0) return;
    spawnClickFish(ev.clientX, ev.clientY);
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true, capture: true });
  window.addEventListener("pointerdown", onPointerDown, { passive: true, capture: true });
  window.addEventListener("resize", onResize, { passive: true });

  const minFrameMs = 1000 / Math.max(15, Math.min(120, Number(cfg.targetFps) || 60));
  let rafId = 0;
  let lastTime = 0;
  let wasDirty = false;
  let destroyed = false;

  function tick(now) {
    rafId = 0;
    if (destroyed || document.hidden) {
      lastTime = 0;
      return;
    }
    rafId = requestAnimationFrame(tick);

    if (!canvas.isConnected && document.body) {
      document.body.appendChild(canvas);
    }

    if (lastTime === 0) {
      lastTime = now;
      return;
    }

    const elapsedMs = now - lastTime;
    if (elapsedMs < minFrameMs * 0.92) return;
    lastTime = now;

    const dt = Math.min(0.05, elapsedMs / 1000);
    const timeSec = now * 0.001;

    const hasAnything =
      jellyfishes.length > 0 ||
      birds.length > 0 ||
      bgParticles.count() > 0 ||
      fishes.length > 0 ||
      ripples.length > 0 ||
      fxParticles.count() > 0;

    if (!hasAnything) {
      if (wasDirty) {
        ctx.clearRect(0, 0, W, H);
        wasDirty = false;
      }
      return;
    }

    ctx.clearRect(0, 0, W, H);

    for (let i = 0; i < jellyfishes.length; i++) {
      updateAndDrawJellyfish(ctx, jellyfishes[i], dt, timeSec);
    }
    for (let i = 0; i < birds.length; i++) {
      updateAndDrawBird(ctx, birds[i], dt);
    }
    bgParticles.updateAndDraw(ctx, dt);

    updateAndDrawRipples(ctx, dt);
    for (let i = fishes.length - 1; i >= 0; i--) {
      if (!updateAndDrawFish(ctx, fishes[i], dt)) {
        fishes.splice(i, 1);
      }
    }
    fxParticles.updateAndDraw(ctx, dt);
    ctx.globalAlpha = 1;
    wasDirty = true;
  }

  const onVisibilityChange = () => {
    if (destroyed) return;
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTime = 0;
    } else if (!rafId) {
      lastTime = 0;
      rafId = requestAnimationFrame(tick);
    }
  };
  document.addEventListener("visibilitychange", onVisibilityChange, { passive: true });

  if (!document.hidden) {
    rafId = requestAnimationFrame(tick);
  }

  const LAYOUT_TAGS = new Set(["DIV", "MAIN", "SECTION", "ASIDE", "ARTICLE", "NAV", "HEADER"]);
  const SKIP_ROLES = new Set(["alertdialog", "menu", "listbox", "tooltip", "button", "textbox"]);

  function isOpaqueBg(bg) {
    if (!bg || bg === "transparent" || bg === "rgba(0, 0, 0, 0)") return false;
    const slash = /\/\s*([\d.]+)(%?)\s*\)$/.exec(bg);
    if (slash) {
      const a = slash[2] ? parseFloat(slash[1]) / 100 : parseFloat(slash[1]);
      return a >= 0.55;
    }
    const comma = /^(?:rgba|hsla)\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\s*\)$/i.exec(bg);
    if (comma) {
      return parseFloat(comma[1]) >= 0.55;
    }
    return true;
  }

  function isSideDrawer(el) {
    const r = el.getBoundingClientRect();
    return r.height >= H * 0.55 && r.width >= 120 && r.width <= W * 0.55 && (r.left <= 48 || r.right >= W - 48);
  }

  function isInsideProtectedPopup(el) {
    let cur = el;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      const role = cur.getAttribute && cur.getAttribute("role");
      if (role && SKIP_ROLES.has(role)) return true;
      if (role === "dialog" && !isSideDrawer(cur)) return true;
      if (cur.hasAttribute && cur.hasAttribute("data-radix-menu-content")) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function scanTranslucentPanes() {
    if (!document.body || typeof document.elementsFromPoint !== "function") return;
    const leftX = Math.min(110, Math.max(40, W * 0.08));
    const points = [
      [leftX, H * 0.22],
      [leftX, H * 0.50],
      [leftX, H * 0.78],
      [W * 0.45, H * 0.25],
      [W * 0.50, H * 0.50],
      [W * 0.50, H * 0.78],
      [W * 0.85, H * 0.30],
      [W * 0.85, H * 0.65],
    ];

    const fullW = W * 0.72;
    const fullH = H * 0.72;
    const seen = new Set();

    for (let p = 0; p < points.length; p++) {
      const [px, py] = points[p];
      if (px < 0 || py < 0 || px >= W || py >= H) continue;
      const stack = document.elementsFromPoint(px, py);
      let hasTranslucentInColumn = false;

      for (let i = stack.length - 1; i >= 0; i--) {
        const el = stack[i];
        if (!el || el === document.documentElement || el === document.body || el.id === "na-fx-canvas") continue;
        if (!LAYOUT_TAGS.has(el.tagName)) continue;

        if (el.classList.contains("na-translucent-pane")) {
          hasTranslucentInColumn = true;
          continue;
        }
        if (el.classList.contains("na-transparent-wrap") || seen.has(el)) continue;
        seen.add(el);

        if (isInsideProtectedPopup(el)) continue;

        const r = el.getBoundingClientRect();
        if (r.width < 120 || r.height < H * 0.35) continue;

        const bg = getComputedStyle(el).backgroundColor;
        if (isOpaqueBg(bg)) {
          if ((r.width >= fullW && r.height >= fullH) || hasTranslucentInColumn) {
            el.classList.add("na-transparent-wrap");
          } else {
            el.classList.add("na-translucent-pane");
            hasTranslucentInColumn = true;
          }
        }
      }
    }
  }

  let paneScanTimer = null;
  const schedulePaneScan = () => {
    if (paneScanTimer || destroyed) return;
    paneScanTimer = setTimeout(() => {
      paneScanTimer = null;
      if (!destroyed && !document.hidden) scanTranslucentPanes();
    }, 350);
  };

  const bootTimer1 = setTimeout(() => { if (!destroyed) scanTranslucentPanes(); }, 180);
  const bootTimer2 = setTimeout(() => { if (!destroyed) scanTranslucentPanes(); }, 900);

  const onAnyClick = () => schedulePaneScan();
  window.addEventListener("click", onAnyClick, { passive: true, capture: true });

  let paneObserver = null;
  try {
    const observeTarget = document.body;
    if (observeTarget && typeof MutationObserver !== "undefined") {
      paneObserver = new MutationObserver((muts) => {
        for (let i = 0; i < muts.length; i++) {
          const added = muts[i].addedNodes;
          for (let j = 0; j < added.length; j++) {
            const node = added[j];
            if (node.nodeType === 1 && LAYOUT_TAGS.has(node.tagName)) {
              schedulePaneScan();
              return;
            }
          }
        }
      });
      paneObserver.observe(observeTarget, { childList: true, subtree: true });
    }
  } catch (_) {}

  window.__naFx = {
    destroy() {
      destroyed = true;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (resizeRaf) { cancelAnimationFrame(resizeRaf); resizeRaf = 0; }
      if (paneScanTimer) { clearTimeout(paneScanTimer); paneScanTimer = null; }
      clearTimeout(bootTimer1);
      clearTimeout(bootTimer2);
      if (paneObserver) { try { paneObserver.disconnect(); } catch (_) {} paneObserver = null; }
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pointermove", onPointerMove, { capture: true });
      window.removeEventListener("pointerdown", onPointerDown, { capture: true });
      window.removeEventListener("click", onAnyClick, { capture: true });
      window.removeEventListener("resize", onResize);
      try {
        canvas.width = 0;
        canvas.height = 0;
        glowSprite.width = 0;
        glowSprite.height = 0;
        canvas.remove();
      } catch (_) {}
      delete window.__naFx;
    }
  };

  return "installed";
})();
