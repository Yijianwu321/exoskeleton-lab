/* Continuous futuristic-human scroll timeline, part levitation, and leader-line interactions for preview/index.html */
(() => {
  const stage = document.querySelector('[data-fusion-stage]');
  if (!stage) return;

  const root = document.documentElement;
  const pageBody = document.body;
  const viewportEl = stage.querySelector('.fusion-viewport');
  const skipBtn = stage.querySelector('[data-intro-skip]');
  const replayBtn = stage.querySelector('[data-intro-replay]');
  const introControls = stage.querySelector('.intro-controls');
  const errorEl = stage.querySelector('[data-fusion-error]');
  const figureEl = stage.querySelector('[data-fusion-figure]');
  const openingVideo = stage.querySelector('[data-opening-video]');
  const shadowEl = stage.querySelector('[data-fusion-shadow]');
  const haloEl = stage.querySelector('[data-embodied-halo]');
  const embodiedOverlay = stage.querySelector('[data-embodied-overlay]');
  const embodiedNodes = [...stage.querySelectorAll('[data-embodied-node]')];
  const backdropEl = stage.querySelector('[data-backdrop-type]');
  const ambienceEl = stage.querySelector('[data-stage-ambience]');
  const ambCodeEl = stage.querySelector('[data-amb-code]');
  const leaderSvg = stage.querySelector('[data-leader-svg]');
  const leaderPath = stage.querySelector('[data-leader-path]');
  const leaderDotStart = stage.querySelector('[data-leader-dot-start]');
  const leaderDotEnd = stage.querySelector('[data-leader-dot-end]');
  const coverPeekCard = stage.querySelector('#cover-bci-peek');
  const meterEl = stage.querySelector('[data-fusion-meter]');
  const phaseEl = stage.querySelector('[data-fusion-phase]');
  const navButtons = [...stage.querySelectorAll('[data-jump-beat]')];
  const hotspots = [...stage.querySelectorAll('[data-hotspot-part]')];
  const hoverTargets = [...stage.querySelectorAll('[data-hover-target]')];

  const layers = {
    cover: stage.querySelector('[data-layer="cover"]'),
    bci: stage.querySelector('[data-layer="bci"]'),
    exo: stage.querySelector('[data-layer="exo"]'),
    mobility: stage.querySelector('[data-layer="mobility"]')
  };

  const baseStills = [...stage.querySelectorAll('.fusion-still[data-still]')];
  const floatImgs = [...stage.querySelectorAll('.part-float-layer')];
  const matteCache = new Map();

  function buildStudioMatteUrl(img) {
    try {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (!w || !h) return null;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;
      const total = w * h;
      const visited = new Uint8Array(total);
      const bg = new Uint8Array(total);
      const queue = new Int32Array(total);
      let head = 0;
      let tail = 0;

      const isStudioBg = (idx) => {
        const o = idx * 4;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
        const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
        return r >= 222 && g >= 224 && b >= 230 && (mx - mn) <= 22;
      };

      const seed = (idx) => {
        if (visited[idx]) return;
        visited[idx] = 1;
        if (isStudioBg(idx)) {
          bg[idx] = 1;
          queue[tail++] = idx;
        }
      };

      for (let x = 0; x < w; x++) {
        seed(x);
        seed((h - 1) * w + x);
      }
      for (let y = 1; y < h - 1; y++) {
        seed(y * w);
        seed(y * w + (w - 1));
      }

      const wrapBeat = img.closest('[data-float-beat]')?.dataset.floatBeat;
      if (wrapBeat === 'mobility') {
        const extraSeeds = [
          [0.245, 0.35],
          [0.58, 0.80],
          [0.39, 0.85],
          [0.72, 0.76]
        ];
        for (const [sx, sy] of extraSeeds) {
          seed(Math.round(sy * h) * w + Math.round(sx * w));
        }
      }

      while (head < tail) {
        const cur = queue[head++];
        const x = cur % w;
        const y = (cur - x) / w;
        if (x > 0) seed(cur - 1);
        if (x < w - 1) seed(cur + 1);
        if (y > 0) seed(cur - w);
        if (y < h - 1) seed(cur + w);
      }

      for (let i = 0; i < total; i++) {
        if (bg[i]) {
          data[i * 4 + 3] = 0;
        } else {
          const x = i % w;
          const y = (i - x) / w;
          const touchesBg =
            (x > 0 && bg[i - 1]) ||
            (x < w - 1 && bg[i + 1]) ||
            (y > 0 && bg[i - w]) ||
            (y < h - 1 && bg[i + w]);
          if (touchesBg) {
            const o = i * 4;
            const avg = (data[o] + data[o + 1] + data[o + 2]) / 3;
            if (avg > 212) data[o + 3] = 120;
          }
        }
      }

      ctx.putImageData(imageData, 0, 0);
      return canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  function prepareStudioMatte(img) {
    const src = img.getAttribute('src');
    if (!src || img.dataset.matted === '1') return;
    const applyMatte = () => {
      if (img.dataset.matted === '1') return;
      let url = matteCache.get(src);
      if (!url) {
        url = buildStudioMatteUrl(img);
        if (url) matteCache.set(src, url);
      }
      if (url) {
        img.dataset.matted = '1';
        img.src = url;
      }
    };
    if (img.complete && img.naturalWidth) applyMatte();
    else img.addEventListener('load', applyMatte, { once: true });
  }

  for (const fImg of floatImgs) {
    prepareStudioMatte(fImg);
  }

  const panels = {
    cover: stage.querySelector('.beat-panel[data-beat="cover"]'),
    bci: stage.querySelector('.beat-panel[data-beat="bci"]'),
    exo: stage.querySelector('.beat-panel[data-beat="exo"]'),
    mobility: stage.querySelector('.beat-panel[data-beat="mobility"]'),
    embodied: stage.querySelector('.beat-panel[data-beat="embodied"]')
  };

  const INTRO_KEY = 'exo.preview.iter3.introSeen';
  const BEAT_TARGETS = {
    cover: 0.0,
    bci: 0.265,
    exo: 0.51,
    mobility: 0.745,
    embodied: 0.955
  };

  const VIDEO_TIME_CURVE = [
    [0.00, 1.167],
    [0.07, 1.42],
    [0.17, 2.55],
    [0.34, 5.05],
    [0.43, 6.75],
    [0.57, 8.55],
    [0.62, 9.20],
    [0.65, 10.00],
    [0.69, 10.65],
    [0.80, 12.92],
    [0.85, 13.85],
    [0.90, 14.65],
    [1.00, 16.667]
  ];

  const STUDIO_TONES = [
    [0.0, [235, 234, 244]],
    [0.25, [238, 237, 245]],
    [0.5, [236, 235, 243]],
    [0.75, [237, 236, 245]],
    [0.92, [239, 238, 247]],
    [1.0, [244, 245, 250]]
  ];

  const desktopQuery = matchMedia('(min-width: 841px) and (min-height: 480px) and (prefers-reduced-motion: no-preference)');
  const coarseNarrowQuery = matchMedia('(pointer: coarse) and (max-width: 1024px)');

  let mediaFatalError = false;
  let interactive = false;
  let introTimer = 0;
  let introState = 'seen';
  let rafId = 0;
  let lastTick = 0;
  let targetP = 0;
  let smoothP = 0;
  let pointerTarget = [0, 0];
  let pointerSmooth = [0, 0];
  let activeBeat = 'cover';
  let hoverPart = '';
  let hoverLeaveTimer = 0;

  const reducedMotionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const COVER_FILL_MS = 680;
  const AMB_CLEAR_CURVE = [
    [0.00, 72.0],
    [0.08, 72.0],
    [0.18, 79.0],
    [0.36, 79.0],
    [0.45, 34.0],
    [0.59, 34.0],
    [0.66, 62.0],
    [0.82, 62.0],
    [0.89, 37.0],
    [1.00, 37.0]
  ];
  const AMB_CODES = {
    cover: 'ACT 00',
    bci: 'ACT 01',
    exo: 'ACT 02',
    mobility: 'ACT 03',
    embodied: 'ACT 04'
  };

  let coverFillP = reducedMotionQuery.matches ? 1 : 0;
  let coverFillStart = 0;
  let coverWasAway = false;

  function resetCoverFill() {
    coverFillP = reducedMotionQuery.matches ? 1 : 0;
    coverFillStart = 0;
  }

  function updateCoverFill(now) {
    if (coverFillP >= 1) return 1;
    if (!coverFillStart) coverFillStart = now;
    const progress = clamp((now - coverFillStart) / COVER_FILL_MS, 0, 1);
    coverFillP = 1 - Math.pow(1 - progress, 3);
    return coverFillP;
  }

  function sampleAmbClearX(p) {
    if (p <= AMB_CLEAR_CURVE[0][0]) return AMB_CLEAR_CURVE[0][1];
    for (let i = 1; i < AMB_CLEAR_CURVE.length; i++) {
      const [p0, v0] = AMB_CLEAR_CURVE[i - 1];
      const [p1, v1] = AMB_CLEAR_CURVE[i];
      if (p <= p1) {
        return lerp(v0, v1, smoothstep(p0, p1, p));
      }
    }
    return AMB_CLEAR_CURVE[AMB_CLEAR_CURVE.length - 1][1];
  }

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const envelope = (p, in0, in1, out0, out1) => {
    const fin = in0 === in1 ? (p >= in1 ? 1 : 0) : smoothstep(in0, in1, p);
    const fout = out0 === out1 ? (p <= out0 ? 1 : 0) : 1 - smoothstep(out0, out1, p);
    return fin * fout;
  };

  function getLang() {
    return root.dataset.lang === 'en' ? 'en' : 'zh';
  }

  function isIntroSeen() {
    for (const medium of ['localStorage', 'sessionStorage']) {
      try {
        if (window[medium].getItem(INTRO_KEY) === '1') return true;
      } catch {}
    }
    return false;
  }

  function saveIntroSeen(value) {
    for (const medium of ['localStorage', 'sessionStorage']) {
      try {
        if (value) window[medium].setItem(INTRO_KEY, '1');
        else window[medium].removeItem(INTRO_KEY);
      } catch {}
    }
  }

  function hasDeepBeatHash() {
    const h = location.hash.replace(/^#/, '');
    const beats = h === 'beat-bci' || h === 'beat-exo' || h === 'beat-mobility' || h === 'beat-embodied';
    const later = h === 'contents' || h === 'results' || h === 'metrics' || h === 'hardware' || h === 'album' || h === 'milestones' || h === 'events' || h === 'team' || h === 'join';
    return beats || later;
  }

  function clearIntroTimer() {
    if (introTimer) {
      clearTimeout(introTimer);
      introTimer = 0;
    }
  }

  function syncIntroUI(manageFocus = false) {
    const focused = document.activeElement;
    stage.dataset.intro = introState;
    if (!introControls || !skipBtn || !replayBtn) return;

    const showSkip = interactive && (introState === 'playing' || introState === 'replay');
    const showReplay = interactive && introState === 'seen';
    skipBtn.hidden = !showSkip;
    replayBtn.hidden = !showReplay;
    introControls.hidden = !showSkip && !showReplay;

    if (manageFocus) {
      if (focused === skipBtn && skipBtn.hidden) {
        (replayBtn.hidden ? panels.cover?.querySelector('h1') : replayBtn)?.focus({ preventScroll: true });
      } else if (focused === replayBtn && replayBtn.hidden) {
        (skipBtn.hidden ? panels.cover?.querySelector('h1') : skipBtn)?.focus({ preventScroll: true });
      }
    }
  }

  function settleIntro(manageFocus = false) {
    clearIntroTimer();
    if (introState === 'seen') {
      syncIntroUI(manageFocus);
      return;
    }
    introState = 'seen';
    saveIntroSeen(true);
    syncIntroUI(manageFocus);
  }

  function startIntro(mode) {
    clearIntroTimer();
    introState = mode;
    syncIntroUI(false);
    introTimer = setTimeout(() => {
      settleIntro(true);
    }, 1300);
  }

  function computeScrollProgress() {
    const rect = stage.getBoundingClientRect();
    const travel = Math.max(1, stage.offsetHeight - window.innerHeight);
    return clamp(-rect.top / travel, 0, 1);
  }

  function setStudioTone(p) {
    let rgb = STUDIO_TONES[STUDIO_TONES.length - 1][1];
    for (let i = 0; i < STUDIO_TONES.length - 1; i++) {
      const [p0, c0] = STUDIO_TONES[i];
      const [p1, c1] = STUDIO_TONES[i + 1];
      if (p >= p0 && p <= p1) {
        const t = smoothstep(p0, p1, p);
        rgb = [
          Math.round(lerp(c0[0], c1[0], t)),
          Math.round(lerp(c0[1], c1[1], t)),
          Math.round(lerp(c0[2], c1[2], t))
        ];
        break;
      }
    }
    pageBody.style.setProperty('--studio-r', String(rgb[0]));
    pageBody.style.setProperty('--studio-g', String(rgb[1]));
    pageBody.style.setProperty('--studio-b', String(rgb[2]));
  }

  function getPhaseLabel(p) {
    const en = getLang() === 'en';
    if (p < 0.08) return en ? '↓ Scroll to explore' : '↓ 向下滚动探索';
    if (p < 0.14) return en ? 'Zooming to Headband · Neural Sensing' : '推近头部 · 脑机接口';
    if (p < 0.385) return en ? '01 · BCI Headband (Hover to levitate)' : '01 · 脑机接口（悬停头环独立悬浮）';
    if (p < 0.435) return en ? 'Pulling Back · Wearable Exoskeleton' : '拉远展臂 · 穿戴外骨骼';
    if (p < 0.615) return en ? '02 · Exoskeleton (Hover to levitate)' : '02 · 穿戴外骨骼（悬停机械臂独立悬浮）';
    if (p < 0.665) return en ? 'Stepping In · Seated Mobility' : '步入落座 · 智能移动设备';
    if (p < 0.84) return en ? '03 · Wheelchair (Hover to levitate)' : '03 · 智能轮椅（悬停轮椅独立悬浮）';
    if (p < 0.89) return en ? 'Solid Transition · Embodied Humanoid' : '实心交替 · 具身智能机器人';
    return en ? '04 · Embodied Intelligence (Hover to pulse)' : '04 · 具身智能（悬停激活神经脉冲）';
  }

  function clearHoverTimer() {
    if (hoverLeaveTimer) {
      clearTimeout(hoverLeaveTimer);
      hoverLeaveTimer = 0;
    }
  }

  function setHoverPart(part) {
    clearHoverTimer();
    const next = part || '';
    if (hoverPart === next) return;
    hoverPart = next;
    if (hoverPart) stage.dataset.hoverPart = hoverPart;
    else delete stage.dataset.hoverPart;
    updateLeaderLine();
  }

  function scheduleClearHover() {
    clearHoverTimer();
    hoverLeaveTimer = setTimeout(() => {
      hoverLeaveTimer = 0;
      setHoverPart('');
    }, 180);
  }

  let armedEmbodied = false;

  function isPartArmed(part) {
    if (part === 'embodied') return armedEmbodied;
    return hotspots.some(h => h.dataset.hotspotPart === part && h.classList.contains('is-armed'));
  }

  function updateArmedHotspots(p) {
    const armCover = p < 0.125;
    const armBci = p >= 0.15 && p <= 0.37;
    const armExo = p >= 0.41 && p <= 0.60;
    const armMob = p >= 0.65 && p <= 0.83;
    const armEmbodied = p >= 0.86;
    armedEmbodied = armEmbodied;

    const beatFlags = {
      cover: armCover,
      bci: armBci,
      exo: armExo,
      mobility: armMob
    };

    for (const h of hotspots) {
      const armed = Boolean(beatFlags[h.dataset.hotspotBeat]);
      h.classList.toggle('is-armed', armed);
      h.tabIndex = armed ? 0 : -1;
      h.setAttribute('aria-hidden', String(!armed));
    }

    for (const node of embodiedNodes) {
      node.classList.toggle('is-armed', armEmbodied);
      node.tabIndex = armEmbodied ? 0 : -1;
      node.setAttribute('aria-hidden', String(!armEmbodied));
    }

    if (hoverPart && !isPartArmed(hoverPart)) {
      setHoverPart('');
    }
  }

  function updateLeaderLine() {
    if (!leaderSvg || !leaderPath || !leaderDotStart || !leaderDotEnd || !viewportEl) return;

    if (!interactive || !hoverPart) {
      leaderSvg.classList.remove('is-visible');
      leaderPath.setAttribute('d', '');
      return;
    }

    const armedHotspot = hotspots.find(
      h => h.dataset.hotspotPart === hoverPart && h.classList.contains('is-armed')
    );
    const beacon = armedHotspot?.querySelector('.hotspot-beacon');
    const card = (activeBeat === 'cover' && hoverPart === 'bci')
      ? coverPeekCard
      : panels[activeBeat]?.querySelector('.beat-card');

    if (!armedHotspot || !beacon || !card) {
      leaderSvg.classList.remove('is-visible');
      leaderPath.setAttribute('d', '');
      return;
    }

    const vpRect = viewportEl.getBoundingClientRect();
    const bRect = beacon.getBoundingClientRect();
    const cRect = card.getBoundingClientRect();
    if (!vpRect.width || !vpRect.height || !cRect.width || !bRect.width) {
      leaderSvg.classList.remove('is-visible');
      return;
    }

    const x1 = bRect.left + bRect.width * 0.5 - vpRect.left;
    const y1 = bRect.top + bRect.height * 0.5 - vpRect.top;
    const cardCenterX = cRect.left + cRect.width * 0.5 - vpRect.left;
    const cardToRight = cardCenterX >= x1;
    const x2 = (cardToRight ? cRect.left : cRect.right) - vpRect.left;
    const y2 = clamp(y1, cRect.top - vpRect.top + 34, cRect.bottom - vpRect.top - 34);
    const stub = cardToRight ? -26 : 26;
    const xm = cardToRight ? Math.max(x1 + 12, x2 + stub) : Math.min(x1 - 12, x2 + stub);

    leaderSvg.setAttribute('viewBox', `0 0 ${Math.round(vpRect.width)} ${Math.round(vpRect.height)}`);
    leaderPath.setAttribute('d', `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${xm.toFixed(1)} ${y2.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`);
    leaderDotStart.setAttribute('cx', x1.toFixed(1));
    leaderDotStart.setAttribute('cy', y1.toFixed(1));
    leaderDotEnd.setAttribute('cx', x2.toFixed(1));
    leaderDotEnd.setAttribute('cy', y2.toFixed(1));
    leaderSvg.classList.add('is-visible');
  }

  function mapScrollToVideoTime(p, duration) {
    const refMax = VIDEO_TIME_CURVE[VIDEO_TIME_CURVE.length - 1][1];
    let t = refMax;
    if (p <= VIDEO_TIME_CURVE[0][0]) {
      t = VIDEO_TIME_CURVE[0][1];
    } else {
      for (let i = 1; i < VIDEO_TIME_CURVE.length; i++) {
        const [p0, t0] = VIDEO_TIME_CURVE[i - 1];
        const [p1, t1] = VIDEO_TIME_CURVE[i];
        if (p <= p1) {
          const u = clamp((p - p0) / Math.max(1e-5, p1 - p0), 0, 1);
          t = lerp(t0, t1, u);
          break;
        }
      }
    }
    return clamp((t / refMax) * duration, 0, Math.max(0, duration - 0.002));
  }

  function syncOpeningVideo(p) {
    if (!openingVideo) return 0;
    const duration = openingVideo.duration;
    if (!Number.isFinite(duration) || duration <= 0) return 0;
    const target = mapScrollToVideoTime(p, duration);
    if (Math.abs(openingVideo.currentTime - target) > 0.012) {
      try { openingVideo.currentTime = target; } catch (e) {}
    }
    return target;
  }

  function renderTimeline(p) {
    setStudioTone(p);
    const videoTime = syncOpeningVideo(p);

    // Page 1 natively starts from Frame 28 (1.167s half-body on right) with seamless 4K-restored cover handoff
    const heroCamScale = 1.0;
    const heroCamX = 0.0;
    const heroCamY = 0.0;
    const coverHdAlpha = 1 - smoothstep(0.002, 0.018, p);
    pageBody.style.setProperty('--hero-cam-scale', '1.0000');
    pageBody.style.setProperty('--hero-cam-x', '0vw');
    pageBody.style.setProperty('--hero-cam-y', '0svh');
    pageBody.style.setProperty('--cover-hd-alpha', coverHdAlpha.toFixed(4));
    pageBody.style.setProperty('--cover-mask-l', '0%');
    pageBody.style.setProperty('--cover-mask-t', '0%');
    window.__exoFusionCam = { scale: heroCamScale, xVw: heroCamX, ySvh: heroCamY, coverHdAlpha, p, videoTime };

    // Continuous lateral choreography (still-fallback mode only when no video)
    let figX = 56;
    if (p < 0.10) {
      figX = 56;
    } else if (p < 0.21) {
      figX = lerp(56, 70, smoothstep(0.10, 0.21, p));
    } else if (p < 0.34) {
      figX = 70;
    } else if (p < 0.45) {
      figX = lerp(70, 29, smoothstep(0.34, 0.45, p));
    } else if (p < 0.58) {
      figX = 29;
    } else if (p < 0.69) {
      figX = lerp(29, 70, smoothstep(0.58, 0.69, p));
    } else if (p < 0.80) {
      figX = 70;
    } else if (p < 0.90) {
      figX = lerp(70, 32, smoothstep(0.80, 0.90, p));
    } else {
      figX = 32;
    }
    if (openingVideo) figX = 50;
    const figXPct = `${figX.toFixed(2)}%`;
    const figScale = lerp(1.06, 1.0, smoothstep(0.06, 0.14, p));
    pageBody.style.setProperty('--fig-x', figXPct);
    pageBody.style.setProperty('--fig-scale', figScale.toFixed(4));
    if (figureEl) figureEl.style.left = figXPct;

    // Backdrop monumental typography visibility
    if (backdropEl) {
      const backdropAlpha = 1 - smoothstep(0.06, 0.16, p);
      pageBody.style.setProperty('--backdrop-alpha', backdropAlpha.toFixed(4));
    }

    // Act 0 Cover full-body futuristic human -> axial push-in to head
    const tCoverPush = smoothstep(0.08, 0.20, p);
    const coverOpacity = 1 - smoothstep(0.155, 0.205, p);
    const coverScale = lerp(1.0, 2.25, tCoverPush);
    const coverTx = lerp(0, -1.5, tCoverPush);
    const coverTy = lerp(0, 68.0, tCoverPush);
    if (layers.cover) {
      layers.cover.style.opacity = coverOpacity.toFixed(4);
      layers.cover.style.transform = `translate3d(${coverTx.toFixed(2)}%, ${coverTy.toFixed(2)}%, 0) scale(${coverScale.toFixed(4)})`;
    }

    // Act 1 Head close-up (BCI headband) -> pulls back out into full-body exoskeleton
    const tBciIn = smoothstep(0.15, 0.225, p);
    const tBciHold = smoothstep(0.225, 0.335, p);
    const tBciOut = smoothstep(0.335, 0.405, p);
    const bciOpacity = envelope(p, 0.155, 0.21, 0.34, 0.405);
    const bciScale = lerp(0.86, 1.0, tBciIn) + 0.03 * tBciHold - 0.38 * tBciOut;
    const bciTy = lerp(2.5, 0, tBciIn) - 14.0 * tBciOut;
    if (layers.bci) {
      layers.bci.style.opacity = bciOpacity.toFixed(4);
      layers.bci.style.transform = `translate3d(0, ${bciTy.toFixed(2)}%, 0) scale(${bciScale.toFixed(4)})`;
    }

    // Act 2 Full-body reveal + move left (Exoskeleton) -> transitions to right seated wheelchair
    const tExoIn = smoothstep(0.37, 0.455, p);
    const tExoHold = smoothstep(0.455, 0.575, p);
    const tExoOut = smoothstep(0.575, 0.65, p);
    const exoOpacity = envelope(p, 0.372, 0.428, 0.58, 0.648);
    const exoScale = lerp(1.42, 1.0, tExoIn) - 0.02 * tExoHold - 0.06 * tExoOut;
    const exoTy = lerp(18.0, 0, tExoIn) + 5.0 * tExoOut;
    if (layers.exo) {
      layers.exo.style.opacity = exoOpacity.toFixed(4);
      layers.exo.style.transform = `translate3d(0, ${exoTy.toFixed(2)}%, 0) scale(${exoScale.toFixed(4)})`;
    }

    // Act 3 Seated wheelchair on right -> continuously glides left into Act 4 Embodied loop (no cut!)
    const tMobIn = smoothstep(0.605, 0.69, p);
    const tSitMove = smoothstep(0.80, 0.90, p);
    const mobOpacity = smoothstep(0.61, 0.675, p);
    const mobScale = lerp(0.95, 1.0, tMobIn) - 0.015 * smoothstep(0.79, 0.85, p) + 0.015 * tSitMove;
    const mobTy = lerp(6.0, 0, tMobIn) + 1.5 * Math.sin(tSitMove * Math.PI);
    if (layers.mobility) {
      layers.mobility.style.opacity = mobOpacity.toFixed(4);
      layers.mobility.style.transform = `translate3d(0, ${mobTy.toFixed(2)}%, 0) scale(${mobScale.toFixed(4)})`;
    }

    // Act 4 Seated closed-loop circuit overlay & chassis halo
    const embOverlayOpacity = smoothstep(0.87, 0.935, p);
    if (embodiedOverlay) {
      embodiedOverlay.style.opacity = embOverlayOpacity.toFixed(4);
    }
    if (haloEl) {
      haloEl.style.opacity = embOverlayOpacity.toFixed(4);
      haloEl.style.transform = `translate(-50%, -50%) scale(${lerp(0.86, 1.02, embOverlayOpacity).toFixed(4)})`;
    }

    // Ground contact shadow
    if (shadowEl) {
      const sCover = 1 - smoothstep(0.08, 0.16, p);
      const sExo = envelope(p, 0.40, 0.46, 0.58, 0.64);
      const sSeated = smoothstep(0.635, 0.69, p);
      const shadowOpacity = clamp(Math.max(sCover, sExo, sSeated * 1.1), 0, 1);
      const shadowScale = 0.92 + 0.36 * sSeated;
      shadowEl.style.opacity = shadowOpacity.toFixed(4);
      shadowEl.style.transform = `translate(-50%, -50%) scaleX(${shadowScale.toFixed(3)})`;
    }

    // Two-tier staggered copy envelopes: kicker & title lead in early to erase dead-zones
    const headAlphas = {
      cover: 1 - smoothstep(0.035, 0.095, p),
      bci: envelope(p, 0.125, 0.185, 0.34, 0.385),
      exo: envelope(p, 0.39, 0.445, 0.575, 0.615),
      mobility: envelope(p, 0.62, 0.675, 0.80, 0.84),
      embodied: smoothstep(0.845, 0.905, p)
    };
    const bodyAlphas = {
      cover: 1 - smoothstep(0.035, 0.095, p),
      bci: envelope(p, 0.165, 0.22, 0.32, 0.365),
      exo: envelope(p, 0.425, 0.475, 0.555, 0.595),
      mobility: envelope(p, 0.665, 0.715, 0.785, 0.825),
      embodied: smoothstep(0.88, 0.935, p)
    };

    let bestBeat = activeBeat;
    let bestAlpha = -1;
    for (const [id, panel] of Object.entries(panels)) {
      if (!panel) continue;
      const a = headAlphas[id];
      const b = bodyAlphas[id];
      const xOffset = id === 'cover' ? 0 : (1 - a) * -38;
      panel.style.setProperty('--beat-alpha', a.toFixed(4));
      panel.style.setProperty('--beat-body-alpha', b.toFixed(4));
      panel.style.setProperty('--beat-x', `${xOffset.toFixed(2)}px`);
      panel.classList.toggle('is-active', a > 0.30);
      if (a > bestAlpha) {
        bestAlpha = a;
        bestBeat = id;
      }
    }

    if (bestAlpha > 0.25) {
      activeBeat = bestBeat;
    } else if (p < 0.125) {
      activeBeat = 'cover';
    } else if (p < 0.39) {
      activeBeat = 'bci';
    } else if (p < 0.62) {
      activeBeat = 'exo';
    } else if (p < 0.845) {
      activeBeat = 'mobility';
    } else {
      activeBeat = 'embodied';
    }
    stage.dataset.activeBeat = activeBeat;

    // Replay staggered Cover horizontal entrance when returning from deeper acts
    if (panels.cover) {
      if (p > 0.085) {
        coverWasAway = true;
        panels.cover.classList.remove('is-cover-motion-in');
      } else if (coverWasAway && p < 0.03) {
        coverWasAway = false;
        resetCoverFill();
        requestAnimationFrame(() => panels.cover?.classList.add('is-cover-motion-in'));
      }
    }

    // Sync Architectural Studio Ambience per scroll beat
    if (ambienceEl) {
      const clearX = sampleAmbClearX(p);
      ambienceEl.dataset.ambActive = activeBeat;
      ambienceEl.style.setProperty('--amb-clear-x', `${clearX.toFixed(1)}%`);
      const arcShift = (activeBeat === 'exo' || activeBeat === 'embodied') ? '32vw' : '0vw';
      ambienceEl.style.setProperty('--amb-arc-tx', arcShift);
      if (ambCodeEl) ambCodeEl.textContent = AMB_CODES[activeBeat] || 'ACT 00';
    }

    updateArmedHotspots(p);
    updateLeaderLine();

    for (const btn of navButtons) {
      const current = btn.dataset.jumpBeat === activeBeat;
      if (current) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    }

    if (meterEl) meterEl.style.transform = `scaleX(${p.toFixed(4)})`;
    if (phaseEl) phaseEl.textContent = getPhaseLabel(p);

    const fillProgress = {
      cover: clamp(coverFillP * (1 - smoothstep(0.012, 0.082, p)), 0, 1),
      bci: clamp((p - 0.13) / (0.255 - 0.13), 0, 1),
      exo: clamp((p - 0.395) / (0.505 - 0.395), 0, 1),
      mobility: clamp((p - 0.625) / (0.73 - 0.625), 0, 1),
      embodied: clamp((p - 0.85) / (0.945 - 0.85), 0, 1)
    };
    window.__exoFusionMotion?.sync({
      p,
      activeBeat,
      alphas: headAlphas,
      fill: fillProgress
    });
  }

  function tick(now) {
    rafId = 0;
    if (!interactive) return;

    const dt = lastTick ? Math.min(0.1, (now - lastTick) / 1000) : 0.016;
    lastTick = now;

    const k = 1 - Math.exp(-16 * dt);
    const pDiff = targetP - smoothP;
    if (Math.abs(pDiff) < 0.00035) smoothP = targetP;
    else smoothP += pDiff * k;

    const pxDiff = pointerTarget[0] - pointerSmooth[0];
    const pyDiff = pointerTarget[1] - pointerSmooth[1];
    pointerSmooth[0] = Math.abs(pxDiff) < 0.05 ? pointerTarget[0] : pointerSmooth[0] + pxDiff * k;
    pointerSmooth[1] = Math.abs(pyDiff) < 0.05 ? pointerTarget[1] : pointerSmooth[1] + pyDiff * k;

    const rx = clamp((pointerSmooth[0] / 12) * 3.0, -3.0, 3.0);
    const ry = clamp((-pointerSmooth[1] / 6) * 2.0, -2.0, 2.0);
    pageBody.style.setProperty('--px', `${pointerSmooth[0].toFixed(2)}px`);
    pageBody.style.setProperty('--py', `${pointerSmooth[1].toFixed(2)}px`);
    pageBody.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
    pageBody.style.setProperty('--ry', `${ry.toFixed(2)}deg`);

    updateCoverFill(now);
    renderTimeline(smoothP);

    const moving =
      Math.abs(targetP - smoothP) >= 0.00035 ||
      Math.abs(pointerTarget[0] - pointerSmooth[0]) >= 0.05 ||
      Math.abs(pointerTarget[1] - pointerSmooth[1]) >= 0.05 ||
      coverFillP < 0.999;

    if (moving) {
      rafId = requestAnimationFrame(tick);
    } else {
      lastTick = 0;
    }
  }

  function scheduleRender() {
    if (interactive && !rafId) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function handleScroll() {
    if (!interactive) return;
    targetP = computeScrollProgress();
    if ((introState === 'playing' || introState === 'replay') && window.scrollY > 2) {
      settleIntro(false);
    }
    scheduleRender();
  }

  function jumpToBeat(beatId, smooth = true) {
    const p = BEAT_TARGETS[beatId];
    if (p == null) return;
    if (!interactive) {
      panels[beatId]?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
      return;
    }
    const stageTop = stage.getBoundingClientRect().top + window.scrollY;
    const travel = Math.max(1, stage.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: stageTop + p * travel,
      behavior: smooth ? 'smooth' : 'instant'
    });
  }

  function configure() {
    const wasInteractive = interactive;
    interactive =
      window.innerWidth >= 841 &&
      window.innerHeight >= 480 &&
      desktopQuery.matches &&
      !coarseNarrowQuery.matches &&
      !mediaFatalError;
    stage.classList.toggle('is-interactive', interactive);

    if (!interactive) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTick = 0;
      clearIntroTimer();
      clearHoverTimer();
      hoverPart = '';
      delete stage.dataset.hoverPart;
      introState = 'seen';
      syncIntroUI(true);
      pageBody.style.removeProperty('--studio-r');
      pageBody.style.removeProperty('--studio-g');
      pageBody.style.removeProperty('--studio-b');
      pageBody.style.removeProperty('--fig-x');
      pageBody.style.removeProperty('--fig-scale');
      pageBody.style.removeProperty('--hero-cam-scale');
      pageBody.style.removeProperty('--hero-cam-x');
      pageBody.style.removeProperty('--hero-cam-y');
      pageBody.style.removeProperty('--cover-hd-alpha');
      pageBody.style.removeProperty('--cover-mask-l');
      pageBody.style.removeProperty('--cover-mask-t');
      pageBody.style.removeProperty('--backdrop-alpha');
      figureEl?.style.removeProperty('left');
      delete stage.dataset.activeBeat;
      pageBody.style.setProperty('--px', '0px');
      pageBody.style.setProperty('--py', '0px');
      pageBody.style.setProperty('--rx', '0deg');
      pageBody.style.setProperty('--ry', '0deg');
      leaderSvg?.classList.remove('is-visible');
      window.__exoFusionMotion?.setMode(false);
      return;
    }

    targetP = computeScrollProgress();
    smoothP = targetP;

    if (!wasInteractive) {
      resetCoverFill();
      panels.cover?.classList.remove('is-cover-motion-in');
      requestAnimationFrame(() => panels.cover?.classList.add('is-cover-motion-in'));
      if (isIntroSeen() || window.scrollY > 12 || hasDeepBeatHash()) {
        introState = 'seen';
        syncIntroUI(false);
      } else {
        startIntro('playing');
      }
    } else {
      syncIntroUI(false);
    }

    window.__exoFusionMotion?.setMode(true);
    renderTimeline(smoothP);
    scheduleRender();
  }

  // Intro & nav button events
  skipBtn?.addEventListener('click', () => {
    settleIntro(true);
  });

  replayBtn?.addEventListener('click', () => {
    saveIntroSeen(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
    targetP = 0;
    smoothP = 0;
    introState = 'pending';
    stage.dataset.intro = 'pending';
    void stage.offsetWidth;
    startIntro('replay');
    renderTimeline(0);
    resetCoverFill();
    window.__exoFusionMotion?.replayCover();
    if (skipBtn && !skipBtn.hidden) skipBtn.focus({ preventScroll: true });
  });

  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      jumpToBeat(btn.dataset.jumpBeat, true);
    });
  });

  // Bidirectional hover & keyboard focus across hotspots and side cards
  for (const hs of hotspots) {
    const part = hs.dataset.hotspotPart;
    hs.addEventListener('pointerenter', () => {
      if (!interactive || !hs.classList.contains('is-armed')) return;
      setHoverPart(part);
    });
    hs.addEventListener('pointerleave', () => {
      scheduleClearHover();
    });
    hs.addEventListener('focusin', () => {
      if (!interactive || !hs.classList.contains('is-armed')) return;
      setHoverPart(part);
    });
    hs.addEventListener('focusout', () => {
      scheduleClearHover();
    });
  }

  for (const card of hoverTargets) {
    const part = card.dataset.hoverTarget;
    card.addEventListener('pointerenter', () => {
      if (!interactive || !isPartArmed(part)) return;
      setHoverPart(part);
    });
    card.addEventListener('pointerleave', () => {
      scheduleClearHover();
    });
    card.addEventListener('focusin', () => {
      if (!interactive || !isPartArmed(part)) return;
      setHoverPart(part);
    });
    card.addEventListener('focusout', () => {
      scheduleClearHover();
    });
  }

  // Keyboard focus inside any off-phase beat jumps cleanly to that beat
  stage.addEventListener('focusin', event => {
    if (!interactive) return;
    const panel = event.target?.closest?.('.beat-panel');
    if (!panel) return;
    const alpha = parseFloat(panel.style.getPropertyValue('--beat-alpha') || '0');
    if (alpha < 0.72) {
      jumpToBeat(panel.dataset.beat, false);
    }
  });

  // NEX-style 3-layer pointer parallax (backdrop, futuristic human, floating module)
  stage.addEventListener('pointermove', event => {
    if (!interactive || event.pointerType !== 'mouse') return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / window.innerHeight - 0.5) * 2;
    pointerTarget = [clamp(nx * 12, -12, 12), clamp(ny * 6, -6, 6)];
    scheduleRender();
  }, { passive: true });

  stage.addEventListener('pointerleave', () => {
    pointerTarget = [0, 0];
    scheduleClearHover();
    scheduleRender();
  }, { passive: true });

  // Asset error handling without breaking copy readability
  for (const img of baseStills) {
    const handleFailure = () => {
      if (mediaFatalError) return;
      mediaFatalError = true;
      if (errorEl) {
        delete errorEl.dataset.zh;
        errorEl.textContent = '概念静帧暂不可用，已切换至静态浏览视图。';
        errorEl.setAttribute('data-en', 'Concept preview frames unavailable; switched to static reading view.');
        window.__exoSyncLang?.(errorEl);
        errorEl.hidden = false;
      }
      configure();
    };
    img.addEventListener('error', handleFailure, { once: true });
    if (img.getAttribute('src') && img.complete && !img.naturalWidth) handleFailure();
  }

  window.addEventListener('scroll', handleScroll, { passive: true });
  window.addEventListener('resize', () => {
    configure();
    if (interactive) {
      targetP = computeScrollProgress();
      scheduleRender();
    }
  }, { passive: true });

  window.addEventListener('exo:langchange', () => {
    if (phaseEl && interactive) phaseEl.textContent = getPhaseLabel(smoothP);
    requestAnimationFrame(() => updateLeaderLine());
  });

  window.addEventListener('pageshow', event => {
    if (event.persisted && isIntroSeen()) {
      settleIntro(false);
    }
  });

  desktopQuery.addEventListener('change', configure);
  coarseNarrowQuery.addEventListener('change', configure);

  configure();

  if (openingVideo) {
    openingVideo.pause();
    const bindOpeningSeek = () => {
      if (interactive) renderTimeline(smoothP);
      else syncOpeningVideo(smoothP);
    };
    openingVideo.addEventListener('loadedmetadata', bindOpeningSeek);
    if (openingVideo.readyState >= 1) bindOpeningSeek();
    const src = openingVideo.getAttribute('src');
    if (src) {
      fetch(src).then((res) => res.blob()).then((blob) => {
        openingVideo.src = URL.createObjectURL(blob);
        openingVideo.load();
      }).catch(() => {});
    }
  }

})();
