/* Opening video interactive hover layer for the 1600x900 widescreen master.
 *
 * Stage 2 upgrades:
 *   1. Replaces the circular magnifier (.oh-loupe) with detached zero-gravity
 *      hardware levitation using standalone transparent RGBA .webp cutouts
 *      (01 BCI headband, 02 Wearable exoskeleton, 03 Intelligent wheelchair).
 *      Hovering or focusing either the device zone or its paired editorial card
 *      dims/softens the human backdrop inside the <video> and floats the
 *      hardware independently with 3D pointer tilt and cyan rim illumination.
 *   2. Adds ambient + interactive Option A neural pulse & hover-base levitation
 *      SVG overlay (.oh-robot-fx) locked to Stage 4 embodied humanoid robot.
 *   3. Preserves pixel-exact .oh-layer scaling (--hero-cam-x / --hero-cam-y / camScale)
 *      and direct section links (research.html#dir-*).
 */
(() => {
  const stage = document.querySelector('[data-fusion-stage]');
  if (!stage) return;

  const figure = stage.querySelector('[data-fusion-figure]');
  const video = stage.querySelector('[data-opening-video]');
  if (!figure || !video) return;

  const NATIVE_W = 1600;
  const NATIVE_H = 900;
  let aspect = NATIVE_W / NATIVE_H;
  const coarse = window.matchMedia('(pointer: coarse)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const PARTS = [
    {
      id: 'bci',
      hoverKey: 'bci',
      mode: 'inlayer',
      href: 'research.html#dir-bci',
      cleanSrc: 'assets/human-fusion/bci-forehead-clean.webp?v=rev1',
      maskSrc: 'assets/human-fusion/bci-live-mask.webp?v=rev1',
      roi: { x: 960, y: 40, w: 640, h: 480 },
      pivot: { x: 327.5, y: 329.16 },
      trackKeys: [
        [2.05, -5.0, -2.5],
        [2.50, -4.0, -2.0],
        [3.50, -2.0, -1.0],
        [3.96, 0.0, 0.0],
        [4.50, 4.0, 2.0],
        [5.05, 5.0, 2.5],
      ],
      from: 2.05,
      to: 5.05,
      zone: { x: 80.2, y: 35.5, w: 31.0, h: 27.0 },
      dot: { x: 66.1, y: 56.3 },
      pillSide: 'left',
      kicker: '01 · Neural',
      kickerEn: '01 · Neural',
      zh: '脑机接口头环',
      en: 'BCI Headband',
      ctaZh: '点击进入脑机接口板块 ↗',
      ctaEn: 'Open BCI Section ↗'
    },
    {
      id: 'exo',
      hoverKey: 'exo',
      mode: 'float',
      href: 'research.html#dir-exo',
      cutout: 'assets/human-fusion/device-exo-cutout.webp',
      from: 6.75,
      to: 8.35,
      zone: { x: 34.5, y: 35.0, w: 23.0, h: 37.0 },
      dot: { x: 23.5, y: 46.8 },
      pillSide: 'bottom',
      float: { x: 34.5, y: 34.5, w: 25.5, liftY: -20, scale: 1.13 },
      kicker: '02 · Actuation',
      kickerEn: '02 · Actuation',
      zh: '穿戴式外骨骼',
      en: 'Wearable Exoskeleton',
      ctaZh: '点击进入外骨骼板块 ↗',
      ctaEn: 'Open Exoskeleton Section ↗'
    },
    {
      id: 'mobility',
      hoverKey: 'mobility',
      mode: 'float',
      href: 'research.html#dir-mobility',
      cutout: 'assets/human-fusion/device-mobility-cutout.webp',
      from: 10.65,
      to: 12.95,
      zone: { x: 62.5, y: 58.0, w: 35.0, h: 66.0 },
      dot: { x: 37.1, y: 54.5 },
      pillSide: 'top',
      float: { x: 62.0, y: 54.0, w: 35.5, liftY: -22, scale: 1.09 },
      kicker: '03 · Mobility',
      kickerEn: '03 · Mobility',
      zh: '智能轮椅平台',
      en: 'Intelligent Wheelchair',
      ctaZh: '点击进入智能移动板块 ↗',
      ctaEn: 'Open Mobility Section ↗'
    },
    {
      id: 'robot',
      hoverKey: 'embodied',
      mode: 'robot',
      href: 'research.html#dir-embodied',
      from: 14.85,
      to: 16.67,
      zone: { x: 37.4, y: 49.5, w: 24.0, h: 86.0 },
      dot: { x: 47.5, y: 5.5 },
      pillSide: 'top',
      kicker: '04 · Embodied',
      kickerEn: '04 · Embodied',
      zh: '具身智能机器人',
      en: 'Embodied Humanoid',
      ctaZh: '点击进入具身智能板块 ↗',
      ctaEn: 'Open Embodied Section ↗'
    }
  ];

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lang = () => (document.documentElement.dataset.lang === 'en' ? 'en' : 'zh');

  const layer = document.createElement('div');
  layer.className = 'oh-layer is-off';

  /* Detached floating device containers (02 Exo, 03 Mobility) */
  const floats = new Map();
  for (const part of PARTS) {
    if (part.mode !== 'float') continue;
    const wrap = document.createElement('div');
    wrap.className = 'oh-float-device';
    wrap.dataset.ohFloat = part.id;
    wrap.dataset.ohMode = part.mode;
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.left = part.float.x + '%';
    wrap.style.top = part.float.y + '%';
    wrap.style.setProperty('--float-w', part.float.w + '%');
    wrap.style.setProperty('--float-rot', (part.float.rot || 0).toFixed(2) + 'deg');
    wrap.style.setProperty('--lift-y', part.float.liftY + 'px');
    wrap.style.setProperty('--float-scale', String(part.float.scale));

    wrap.innerHTML =
      '<div class="oh-float-shadow"></div>' +
      '<div class="oh-float-lift">' +
        '<div class="oh-float-tilt">' +
          `<img src="${part.cutout}" alt="" decoding="async">` +
        '</div>' +
      '</div>';

    layer.appendChild(wrap);
    floats.set(part.id, wrap);
  }

  /* Single-layer live-video <canvas> in-place expansion (01 BCI) */
  const inlayers = new Map();
  for (const part of PARTS) {
    if (part.mode !== 'inlayer') continue;
    const canvas = document.createElement('canvas');
    canvas.className = 'oh-inlayer-canvas';
    canvas.dataset.ohInlayer = part.id;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = part.roi.w;
    canvas.height = part.roi.h;
    canvas.style.left = (part.roi.x / NATIVE_W * 100).toFixed(4) + '%';
    canvas.style.top = (part.roi.y / NATIVE_H * 100).toFixed(4) + '%';
    canvas.style.width = (part.roi.w / NATIVE_W * 100).toFixed(4) + '%';
    canvas.style.height = (part.roi.h / NATIVE_H * 100).toFixed(4) + '%';

    const scratch = document.createElement('canvas');
    scratch.width = part.roi.w;
    scratch.height = part.roi.h;

    const cleanImg = new Image();
    cleanImg.decoding = 'async';
    cleanImg.src = part.cleanSrc;

    const maskImg = new Image();
    maskImg.decoding = 'async';
    maskImg.src = part.maskSrc;

    layer.appendChild(canvas);
    inlayers.set(part.id, {
      part,
      canvas,
      ctx: canvas.getContext('2d'),
      scratch,
      sctx: scratch.getContext('2d'),
      cleanImg,
      maskImg,
      u: 0,
      ptrX: 0,
      ptrY: 0,
      ptrTargetX: 0,
      ptrTargetY: 0,
      dirty: false,
    });
  }

  function sampleTrack(keys, t) {
    if (!keys || !keys.length) return [0, 0];
    if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
    const last = keys[keys.length - 1];
    if (t >= last[0]) return [last[1], last[2]];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i];
      const b = keys[i + 1];
      if (t >= a[0] && t <= b[0]) {
        const frac = (t - a[0]) / Math.max(1e-5, b[0] - a[0]);
        return [a[1] + (b[1] - a[1]) * frac, a[2] + (b[2] - a[2]) * frac];
      }
    }
    return [0, 0];
  }

  function renderInlayer(st, t, dt, nowSec, isActive, isLive) {
    const { ctx, sctx, scratch, canvas, cleanImg, maskImg, part } = st;
    if (!ctx || !sctx) return;

    const assetsReady = cleanImg.complete && cleanImg.naturalWidth > 0 &&
      maskImg.complete && maskImg.naturalWidth > 0 &&
      video.readyState >= 2;
    const targetU = (assetsReady && isLive && isActive) ? 1 : 0;

    if (reducedMotion.matches) {
      st.u = targetU;
    } else {
      if (targetU > 0 && st.u < 0.015) st.u = 0.015;
      const k = 1 - Math.exp(-dt * (targetU > st.u ? 11.5 : 10.5));
      st.u += (targetU - st.u) * k;
    }

    const txTarget = (isLive && isActive && !reducedMotion.matches) ? st.ptrTargetX : 0;
    const tyTarget = (isLive && isActive && !reducedMotion.matches) ? st.ptrTargetY : 0;
    const pk = 1 - Math.exp(-dt * 12);
    st.ptrX += (txTarget - st.ptrX) * pk;
    st.ptrY += (tyTarget - st.ptrY) * pk;

    if (!assetsReady || !isLive || (st.u < 0.004 && targetU === 0)) {
      st.u = 0;
      if (st.dirty) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        st.dirty = false;
      }
      canvas.classList.remove('is-active');
      return;
    }

    canvas.classList.add('is-active');
    st.dirty = true;

    const vw = video.videoWidth || NATIVE_W;
    const vh = video.videoHeight || NATIVE_H;
    const sx = vw / NATIVE_W;
    const sy = vh / NATIVE_H;
    const { roi, pivot, trackKeys } = part;
    const [dx, dy] = sampleTrack(trackKeys, t);

    // 1. Extract live headband pixels directly from current <video> frame
    sctx.globalCompositeOperation = 'source-over';
    sctx.clearRect(0, 0, roi.w, roi.h);
    sctx.drawImage(video, roi.x * sx, roi.y * sy, roi.w * sx, roi.h * sy, 0, 0, roi.w, roi.h);
    sctx.globalCompositeOperation = 'destination-in';
    sctx.drawImage(maskImg, dx, dy, roi.w, roi.h);
    sctx.globalCompositeOperation = 'source-over';

    // 2. Erase resting headband with aligned skin/hair clean patch, then draw expanded live headband
    ctx.clearRect(0, 0, roi.w, roi.h);
    ctx.drawImage(cleanImg, dx, dy, roi.w, roi.h);

    const rm = reducedMotion.matches;
    const breathe = rm ? 0 : Math.sin(nowSec * 2.1);
    const sc = 1 + (rm ? 0.048 : 0.072) * st.u + (rm ? 0 : 0.005 * st.u * breathe);
    const liftY = -(rm ? 5.5 : 9.0) * st.u - (rm ? 0 : 1.4 * st.u * breathe);
    const px = pivot.x + dx;
    const py = pivot.y + dy;

    ctx.save();
    ctx.translate(px + st.ptrX * st.u, py + liftY + st.ptrY * st.u);
    ctx.scale(sc, sc);
    ctx.translate(-px, -py);
    if (!rm) {
      ctx.shadowColor = 'rgba(24, 212, 240, ' + (0.46 * st.u).toFixed(3) + ')';
      ctx.shadowBlur = 12 * st.u;
    }
    ctx.drawImage(scratch, 0, 0, roi.w, roi.h);
    ctx.restore();
  }

  /* Option A Robot Holographic Neural Pulse + Magnetic Hover-Base Halo (1600x900) */
  const robotSvg = document.createElementNS(SVG_NS, 'svg');
  robotSvg.setAttribute('class', 'oh-robot-fx');
  robotSvg.setAttribute('viewBox', '0 0 1600 900');
  robotSvg.setAttribute('preserveAspectRatio', 'none');
  robotSvg.setAttribute('aria-hidden', 'true');
  robotSvg.innerHTML = `
    <defs>
      <radialGradient id="oh-dome-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#6ef2ff" stop-opacity="0.52"/>
        <stop offset="55%" stop-color="#17c3db" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#17c3db" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="oh-base-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#58ebff" stop-opacity="0.46"/>
        <stop offset="65%" stop-color="#0ea5c6" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#0ea5c6" stop-opacity="0"/>
      </radialGradient>
      <filter id="oh-cyan-soft" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="4" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>

    <!-- Magnetic levitation hover-base ground halo & breathing ellipses -->
    <ellipse class="oh-base-floor" cx="598" cy="846" rx="200" ry="26" fill="url(#oh-base-glow)"/>
    <ellipse class="oh-base-ring oh-base-ring--outer" cx="598" cy="804" rx="212" ry="54"/>
    <ellipse class="oh-base-ring oh-base-ring--inner" cx="598" cy="804" rx="182" ry="46"/>
    <ellipse class="oh-base-beacon" cx="507" cy="800" rx="34" ry="8"/>

    <!-- Cranial transparent dome neural field & rotating telemetry arc -->
    <circle class="oh-dome-aura" cx="588" cy="96" r="54" fill="url(#oh-dome-glow)"/>
    <g class="oh-dome-orbit" style="transform-origin: 588px 96px">
      <circle class="oh-dome-arc" cx="588" cy="96" r="68"/>
      <circle class="oh-dome-ring" cx="588" cy="96" r="54"/>
    </g>
    <path class="oh-synapse" d="M 564 82 Q 588 60 612 84 M 558 104 Q 588 94 616 106 M 572 118 Q 588 128 605 116"/>

    <!-- Bidirectional neural bus: cranial dome -> shoulder actuators / arm pistons -> torso -> hover base -->
    <g filter="url(#oh-cyan-soft)">
      <path class="oh-neural-track" d="M 588 138 L 593 175 L 590 250 L 586 340 L 582 435"/>
      <path class="oh-neural-track" d="M 592 188 Q 542 198 512 220 L 496 310 L 482 396"/>
      <path class="oh-neural-track" d="M 594 188 Q 645 198 688 222 L 714 312 L 718 396"/>
      <path class="oh-neural-track" d="M 582 435 Q 554 495 545 580 L 542 732"/>
      <path class="oh-neural-track" d="M 582 435 Q 614 495 630 580 L 632 732"/>

      <path class="oh-neural-stream" d="M 588 138 L 593 175 L 590 250 L 586 340 L 582 435"/>
      <path class="oh-neural-stream" d="M 592 188 Q 542 198 512 220 L 496 310 L 482 396"/>
      <path class="oh-neural-stream" d="M 594 188 Q 645 198 688 222 L 714 312 L 718 396"/>
      <path class="oh-neural-stream" d="M 582 435 Q 554 495 545 580 L 542 732"/>
      <path class="oh-neural-stream" d="M 582 435 Q 614 495 630 580 L 632 732"/>
    </g>

    <!-- Joint telemetry pulse nodes -->
    <circle class="oh-joint-node" cx="588" cy="96" r="5"/>
    <circle class="oh-joint-node" cx="590" cy="250" r="4.5"/>
    <circle class="oh-joint-node" cx="512" cy="220" r="4.5"/>
    <circle class="oh-joint-node" cx="496" cy="310" r="4"/>
    <circle class="oh-joint-node" cx="688" cy="222" r="4.5"/>
    <circle class="oh-joint-node" cx="714" cy="312" r="4"/>
    <circle class="oh-joint-node" cx="582" cy="435" r="5"/>
  `;
  layer.appendChild(robotSvg);

  /* Interactive click/hover proximity zones for 01-04 */
  const zones = new Map();
  let zoneHoverId = null;
  let activeHoverId = null;
  let leaveTimer = 0;
  let hinted = false;
  const liveSet = new Set();
  const teachTimers = new Map();

  function setTilt(partId, rxDeg, ryDeg) {
    const floatEl = floats.get(partId);
    if (!floatEl) return;
    const tiltEl = floatEl.querySelector('.oh-float-tilt');
    if (!tiltEl) return;
    tiltEl.style.setProperty('--tilt-x', rxDeg.toFixed(2) + 'deg');
    tiltEl.style.setProperty('--tilt-y', ryDeg.toFixed(2) + 'deg');
  }

  function applyHoverVisual(partId, syncStage) {
    if (activeHoverId === partId) return;
    activeHoverId = partId || null;

    const activePart = PARTS.find(p => p.id === activeHoverId) || null;
    const floatMode = Boolean(activePart && activePart.mode === 'float');
    video.classList.toggle('is-device-focus', floatMode);

    for (const [id, wrap] of floats.entries()) {
      const match = id === activeHoverId;
      wrap.classList.toggle('is-floating', match);
      if (!match) setTilt(id, 0, 0);
    }

    for (const [id, st] of inlayers.entries()) {
      if (id !== activeHoverId) {
        st.ptrTargetX = 0;
        st.ptrTargetY = 0;
      }
    }

    for (const [id, zEl] of zones.entries()) {
      const match = id === activeHoverId;
      zEl.classList.toggle('is-active', match);
      if (match) zEl.classList.remove('is-teach');
    }

    robotSvg.classList.toggle('is-charged', activeHoverId === 'robot');

    if (syncStage) {
      if (activePart) {
        if (stage.dataset.hoverPart !== activePart.hoverKey) {
          stage.dataset.hoverPart = activePart.hoverKey;
        }
      } else if (stage.dataset.hoverPart) {
        delete stage.dataset.hoverPart;
      }
    }
  }

  function clearLeaveTimer() {
    if (leaveTimer) {
      clearTimeout(leaveTimer);
      leaveTimer = 0;
    }
  }

  function activateZone(partId) {
    clearLeaveTimer();
    zoneHoverId = partId;
    hinted = true;
    hint.classList.remove('is-on');
    if (!liveSet.has(partId)) return;
    applyHoverVisual(partId, true);
  }

  function scheduleDeactivateZone(partId) {
    if (zoneHoverId === partId) zoneHoverId = null;
    clearLeaveTimer();
    leaveTimer = setTimeout(() => {
      leaveTimer = 0;
      if (zoneHoverId) return;
      const part = PARTS.find(p => p.id === partId);
      const fromCard = stage.dataset.hoverPart &&
        (!part || stage.dataset.hoverPart !== part.hoverKey);
      if (!fromCard) applyHoverVisual(null, true);
    }, 140);
  }

  for (const part of PARTS) {
    const a = document.createElement('a');
    a.className = 'oh-zone';
    a.href = part.href;
    a.dataset.ohPart = part.id;
    a.dataset.pillSide = part.pillSide;
    a.tabIndex = -1;
    a.setAttribute('aria-hidden', 'true');
    a.style.left = part.zone.x + '%';
    a.style.top = part.zone.y + '%';
    a.style.width = part.zone.w + '%';
    a.style.height = part.zone.h + '%';
    a.style.setProperty('--dot-x', part.dot.x + '%');
    a.style.setProperty('--dot-y', part.dot.y + '%');
    a.innerHTML =
      '<span class="oh-beacon" aria-hidden="true"></span>' +
      '<span class="oh-pill">' +
        '<i class="oh-pill-kicker"></i>' +
        '<b class="oh-pill-title"></b>' +
        '<em class="oh-pill-cta"></em>' +
      '</span>';

    a.addEventListener('pointerenter', () => activateZone(part.id));
    a.addEventListener('pointerleave', () => scheduleDeactivateZone(part.id));
    a.addEventListener('focusin', () => activateZone(part.id));
    a.addEventListener('focusout', () => scheduleDeactivateZone(part.id));
    a.addEventListener('pointermove', e => {
      if ((part.mode !== 'float' && part.mode !== 'inlayer') || reducedMotion.matches || e.pointerType === 'touch') return;
      if (activeHoverId !== part.id) return;
      const rect = a.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = clamp(((e.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
      const ny = clamp(((e.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
      if (part.mode === 'inlayer') {
        const st = inlayers.get(part.id);
        if (st) {
          st.ptrTargetX = nx * 3.2;
          st.ptrTargetY = ny * 2.2;
        }
        return;
      }
      setTilt(part.id, -ny * 5.5, nx * 6.5);
    });

    layer.appendChild(a);
    zones.set(part.id, a);
  }

  const hint = document.createElement('div');
  hint.className = 'oh-hint';
  hint.innerHTML = '<span class="dot" aria-hidden="true"></span><span></span>';
  layer.appendChild(hint);
  figure.appendChild(layer);

  function paintLabels() {
    const en = lang() === 'en';
    for (const part of PARTS) {
      const a = zones.get(part.id);
      if (!a) continue;
      a.querySelector('.oh-pill-kicker').textContent = en ? part.kickerEn : part.kicker;
      a.querySelector('.oh-pill-title').textContent = en ? part.en : part.zh;
      a.querySelector('.oh-pill-cta').textContent = en ? part.ctaEn : part.ctaZh;
      a.setAttribute(
        'aria-label',
        (en ? part.en : part.zh) + (en ? ' · Open lab section' : ' · 点击进入对应实验板块')
      );
    }
    hint.lastElementChild.textContent = en
      ? 'Hover a device on the subject to levitate & click to inspect'
      : '悬停人物身上的设备可独立悬浮，点击进入对应实验室板块';
  }

  /* Sync external hover state (e.g. hovering side .beat-card[data-hover-target]) */
  const stageObserver = new MutationObserver(() => {
    const hp = stage.dataset.hoverPart || '';
    if (!hp) {
      if (!zoneHoverId && activeHoverId) applyHoverVisual(null, false);
      return;
    }
    const targetPart = PARTS.find(p => p.hoverKey === hp);
    if (targetPart && liveSet.has(targetPart.id) && activeHoverId !== targetPart.id) {
      applyHoverVisual(targetPart.id, false);
    }
  });
  stageObserver.observe(stage, { attributes: true, attributeFilter: ['data-hover-part'] });

  const langObserver = new MutationObserver(paintLabels);
  langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang'] });

  /* Measure object-fit: cover drawing rectangle for the 1600x900 widescreen master */
  let drawW = 0;
  let drawH = 0;
  let offsetX = 0;
  let offsetY = 0;

  function measure() {
    const w = figure.clientWidth;
    const h = figure.clientHeight;
    if (!w || !h) return false;
    if (w / h > aspect) {
      drawW = w;
      drawH = w / aspect;
    } else {
      drawH = h;
      drawW = h * aspect;
    }
    offsetX = (w - drawW) / 2;
    offsetY = (h - drawH) / 2;
    layer.style.left = offsetX.toFixed(1) + 'px';
    layer.style.top = offsetY.toFixed(1) + 'px';
    layer.style.width = drawW.toFixed(1) + 'px';
    layer.style.height = drawH.toFixed(1) + 'px';
    return true;
  }

  let lastCamScale = 1;
  let lastFrameMs = 0;

  function frame(nowMs) {
    requestAnimationFrame(frame);
    const dt = lastFrameMs ? clamp((nowMs - lastFrameMs) / 1000, 0.001, 0.05) : (1 / 60);
    lastFrameMs = nowMs;
    const nowSec = nowMs / 1000;

    if (!stage.classList.contains('is-interactive')) {
      layer.classList.add('is-off');
      if (activeHoverId) applyHoverVisual(null, true);
      for (const st of inlayers.values()) renderInlayer(st, 0, dt, nowSec, false, false);
      robotSvg.classList.remove('is-visible');
      return;
    }
    layer.classList.remove('is-off');

    if (video.videoWidth > 0 && video.videoHeight > 0) {
      const liveAspect = video.videoWidth / video.videoHeight;
      if (Math.abs(liveAspect - aspect) > 0.0005) aspect = liveAspect;
    }
    if (!measure()) return;

    const camScale = window.__exoFusionCam?.scale || 1;
    if (Math.abs(camScale - lastCamScale) > 0.0005) {
      lastCamScale = camScale;
    }
    layer.style.transform =
      `translate3d(calc(var(--hero-cam-x, 0vw) + var(--px, 0px) * 0.45), ` +
      `calc(var(--hero-cam-y, 0svh) + var(--py, 0px) * 0.35), 0) scale(${camScale.toFixed(4)})`;

    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;
    const t = video.currentTime || 0;

    let anyLive = false;
    for (const part of PARTS) {
      const zEl = zones.get(part.id);
      if (!zEl) continue;
      const isLive = t >= part.from && t <= part.to;
      if (isLive) anyLive = true;

      if (!isLive) {
        if (liveSet.has(part.id)) {
          liveSet.delete(part.id);
          zEl.classList.remove('is-live', 'is-teach', 'is-active');
          zEl.style.opacity = '0';
          zEl.tabIndex = -1;
          zEl.setAttribute('aria-hidden', 'true');
          if (zoneHoverId === part.id) zoneHoverId = null;
          if (activeHoverId === part.id) applyHoverVisual(null, true);
        }
        continue;
      }

      const edge = 0.24;
      let alpha = 1;
      if (t < part.from + edge) alpha = clamp((t - part.from) / edge, 0, 1);
      else if (t > part.to - edge) alpha = clamp((part.to - t) / edge, 0, 1);

      if (!liveSet.has(part.id)) {
        liveSet.add(part.id);
        zEl.classList.add('is-live');
        zEl.tabIndex = 0;
        zEl.removeAttribute('aria-hidden');
        if (!hinted && !coarse.matches && t > 1.8) {
          zEl.classList.add('is-teach');
          clearTimeout(teachTimers.get(part.id));
          teachTimers.set(part.id, setTimeout(() => zEl.classList.remove('is-teach'), 1600));
        }
      }

      zEl.style.opacity = alpha.toFixed(3);
      zEl.style.setProperty('--oh-inv-scale', (1 / camScale).toFixed(3));
    }

    /* Live single-layer canvas expansion (01 BCI) */
    for (const [id, st] of inlayers.entries()) {
      renderInlayer(st, t, dt, nowSec, activeHoverId === id, liveSet.has(id));
    }

    /* Ambient Option A robot neural hologram visibility */
    const robotLive = t >= 14.85;
    robotSvg.classList.toggle('is-visible', robotLive);

    const showHint = anyLive && !hinted && !coarse.matches && t > 1.85;
    hint.classList.toggle('is-on', showHint);
  }

  paintLabels();
  measure();
  requestAnimationFrame(frame);

  window.addEventListener('resize', () => { measure(); }, { passive: true });
  window.addEventListener('exo:langchange', paintLabels);
})();
