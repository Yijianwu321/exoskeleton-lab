/* Native menu and links remain usable without enhancement. */
const LANG_KEY = 'exo.preview.lang';
let currentLang = (() => {
  for (const m of ['localStorage', 'sessionStorage']) {
    try { if (window[m].getItem(LANG_KEY) === 'en') return 'en'; } catch {}
  }
  return document.documentElement.dataset.lang === 'en' ? 'en' : 'zh';
})();

function syncLangNode(el, attr, targetAttr, lang, isHtml = false) {
  const enVal = el.getAttribute(attr);
  if (enVal == null) return;
  const zhKey = 'zh' + attr.slice(7).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  if (el.dataset[zhKey] === undefined) {
    el.dataset[zhKey] = isHtml ? el.innerHTML : (targetAttr ? (el.getAttribute(targetAttr) || '') : el.textContent);
  }
  const next = lang === 'en' ? enVal : el.dataset[zhKey];
  if (isHtml) el.innerHTML = next;
  else if (targetAttr) el.setAttribute(targetAttr, next);
  else el.textContent = next;
}

function syncLangTree(rootEl = document, lang = currentLang) {
  const applyAll = (selector, fn) => {
    if (rootEl && rootEl !== document && rootEl.matches?.(selector)) fn(rootEl);
    rootEl?.querySelectorAll?.(selector).forEach(fn);
  };
  applyAll('[data-en]', el => syncLangNode(el, 'data-en', null, lang, false));
  applyAll('[data-en-html]', el => syncLangNode(el, 'data-en-html', null, lang, true));
  applyAll('[data-en-aria]', el => syncLangNode(el, 'data-en-aria', 'aria-label', lang, false));
  applyAll('[data-en-alt]', el => syncLangNode(el, 'data-en-alt', 'alt', lang, false));
  applyAll('[data-en-title]', el => syncLangNode(el, 'data-en-title', 'title', lang, false));
}

function applyLang(lang, persist = false) {
  currentLang = lang === 'en' ? 'en' : 'zh';
  document.documentElement.lang = currentLang === 'en' ? 'en' : 'zh-CN';
  document.documentElement.dataset.lang = currentLang;
  if (persist) {
    for (const m of ['localStorage', 'sessionStorage']) {
      try { window[m].setItem(LANG_KEY, currentLang); } catch {}
    }
  }
  if (document.body.dataset.titleZh === undefined) document.body.dataset.titleZh = document.title;
  document.title = currentLang === 'en' && document.body.dataset.titleEn
    ? document.body.dataset.titleEn
    : document.body.dataset.titleZh;
  syncLangTree(document, currentLang);
  document.querySelectorAll('[data-lang-btn]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.langBtn === currentLang));
  });
  window.dispatchEvent(new CustomEvent('exo:langchange', { detail: { lang: currentLang } }));
}

window.__exoSyncLang = (el) => syncLangTree(el || document, currentLang);
document.querySelectorAll('[data-lang-btn]').forEach(btn => {
  btn.addEventListener('click', () => applyLang(btn.dataset.langBtn, true));
});
applyLang(currentLang, false);

const menu = document.querySelector('.menu');
const sequence = document.querySelector('[data-sequence]');
const stageElement = sequence?.querySelector('.stage');

function syncMenu() { document.documentElement.classList.toggle('menu-open', !!menu?.open); }
menu?.addEventListener('toggle', syncMenu);
menu?.addEventListener('focusout', event => {
  if (menu.open && event.relatedTarget && !menu.contains(event.relatedTarget)) {
    menu.open = false;
    syncMenu();
  }
});
menu?.querySelectorAll('nav a').forEach(link => link.addEventListener('click', () => { menu.open = false; syncMenu(); }));
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !menu?.open) return;
  menu.open = false;
  syncMenu();
  menu.querySelector('summary').focus();
});
let restoreMenuOnOutsideClick = false;
document.addEventListener('pointerdown', event => {
  restoreMenuOnOutsideClick = false;
  if (!menu?.open || menu.contains(event.target)) return;
  restoreMenuOnOutsideClick = menu.contains(document.activeElement) &&
    !event.target.closest('a,button,input,select,textarea,[tabindex]');
  menu.open = false;
  syncMenu();
});
document.addEventListener('click', () => {
  if (!restoreMenuOnOutsideClick) return;
  restoreMenuOnOutsideClick = false;
  if (document.activeElement === document.body) menu.querySelector('summary').focus({preventScroll:true});
});

function onImageFailure(img, report) {
  let reported = false;
  function once(){
    if (reported) return;
    reported = true;
    report();
  }
  img.addEventListener('error', once, {once:true});
  if (img.getAttribute('src') && img.complete && !img.naturalWidth) once();
}

document.querySelectorAll('.detail-photo img').forEach(img => onImageFailure(img, () => {
  const message = document.createElement('p');
  message.className = 'photo-error';
  message.textContent = '照片暂不可用';
  message.setAttribute('data-en', 'Photo unavailable');
  syncLangTree(message, currentLang);
  img.hidden = true;
  img.after(message);
}));

const capsule = document.querySelector('.capsule');
function headerTone() {
  const middle = capsule ? capsule.offsetTop + capsule.offsetHeight / 2 : 45;
  const bottom = sequence?.getBoundingClientRect().bottom ?? 0;
  document.documentElement.dataset.headerTone = bottom >= middle + (menu?.open ? 380 : 0) ? 'dark' : 'paper';
}
let toneFrame = 0;
function queueTone() {
  if (!toneFrame) toneFrame = requestAnimationFrame(() => { toneFrame = 0; headerTone(); });
}
addEventListener('scroll', queueTone, {passive:true});
addEventListener('resize', queueTone, {passive:true});
window.addEventListener('exo:langchange', queueTone);
menu?.addEventListener('toggle', headerTone);
headerTone();
if (capsule && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  capsule.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const r = capsule.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const gx = Math.min(96, Math.max(4, ((event.clientX - r.left) / r.width) * 100)).toFixed(1) + '%';
    const gy = Math.min(100, Math.max(0, ((event.clientY - r.top) / r.height) * 100)).toFixed(1) + '%';
    capsule.style.setProperty('--gx', gx);
    capsule.style.setProperty('--gy', gy);
  }, {passive:true});
  capsule.addEventListener('pointerleave', () => {
    capsule.style.removeProperty('--gx');
    capsule.style.removeProperty('--gy');
  }, {passive:true});
}
if (sequence && stageElement) {
  const range = matchMedia('(min-width:841px) and (min-height:561px) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const connection = navigator.connection;
  const frame = sequence.querySelector('.vitrine');
  const mediaError = sequence.querySelector('[data-concept-error]');
  const media = Object.fromEntries([...frame.querySelectorAll('[data-view-angle]')].map(img => [img.dataset.viewAngle,img]));
  const hotspots = [...sequence.querySelectorAll('[data-hotspot]')];
  const step = sequence.querySelector('[data-step]');
  const label = sequence.querySelector('[data-step-label]');
  const meter = sequence.querySelector('[data-meter]');
  const stages = [
    {id:'bci', lo:.12, hi:.32, view:'front', name:'脑机接口', nameEn:'Brain–Computer Interface'},
    {id:'exo', lo:.32, hi:.52, view:'side', name:'外骨骼', nameEn:'Exoskeleton'},
    {id:'mobility', lo:.52, hi:.72, view:'back', name:'智能移动设备', nameEn:'Intelligent Mobility'},
    {id:'embodied', lo:.72, hi:.90, view:'front', name:'具身智能', nameEn:'Embodied Intelligence'}
  ];
  let pending = 0, pointer = null, enabled = false, activeId = null, fallback = false;

const key = 'exo.preview.iter3.introSeen';
  const contents = document.querySelector('#contents');
  const skip = sequence.querySelector('[data-intro-skip]');
  const replay = sequence.querySelector('[data-intro-replay]');
  const actions = sequence.querySelector('.intro-controls');
  function saved() {
    try { if (localStorage.getItem(key) === '1') return true; } catch {}
    try { return sessionStorage.getItem(key) === '1'; } catch { return false; }
  }
  function remember(value) {
    for (const medium of ['localStorage','sessionStorage']) {
      try { if (value) window[medium].setItem(key,'1'); else window[medium].removeItem(key); } catch {}
    }
  }
  function contentTarget() {
    try {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      return target && contents.contains(target) ? target : null;
    } catch { return null; }
  }
  let intro = saved() ? 'seen' : 'pending';
  const deepLink = contentTarget();
  if (deepLink) { intro = 'seen'; remember(true); }
  function finishIntro(moveFocus) {
    const offsetPastExit = Math.max(0,-contents.getBoundingClientRect().top);
    const shouldFocusModel = moveFocus || document.activeElement === skip;
    intro = 'seen';
    remember(true);
    configure(false);
    if (moveFocus || offsetPastExit < 98) {
      document.querySelector('#model').scrollIntoView({block:'start'});
      if (shouldFocusModel) document.querySelector('#model-title').focus({preventScroll:true});
    } else {
      const start = contents.getBoundingClientRect().top + scrollY;
      scrollTo({top:start+offsetPastExit,behavior:'instant'});
      if (shouldFocusModel) document.querySelector('#model-title').focus({preventScroll:true});
    }
    headerTone();
  }
  skip.addEventListener('click', () => finishIntro(true));
  replay.addEventListener('click', () => {
    remember(false);
    intro = 'replay';
    if (location.hash && location.hash !== '#hero') history.replaceState(null,'',location.pathname+location.search+'#hero');
    window.scrollTo({top:0,behavior:'instant'});
    configure();
    if (enabled) skip.focus({preventScroll:true});
    else sequence.querySelector('h1').focus({preventScroll:true});
  });
  addEventListener('hashchange', () => {
    const target = contentTarget();
    if (!target) return;
    intro = 'seen';
    remember(true);
    configure();
    target.scrollIntoView({block:'start'});
    headerTone();
  });
  addEventListener('pageshow', event => {
    if (event.persisted && saved() && intro !== 'seen') {
      intro = 'seen';
      configure();
    }
    headerTone();
  });
  // Leave keyboard focus where the user put it. An outgoing focused annotation
  // temporarily becomes an ordinary docked link, without a misleading leader.
  function syncHotspots() {
    for (const item of hotspots) {
      const current = enabled && item.dataset.hotspot === activeId;
      const held = !current && item.contains(document.activeElement);
      item.classList.toggle('is-held', held);
      item.classList.toggle('is-active', current);
      item.hidden = !(current || held);
      item.tabIndex = current ? 0 : -1;
    }
  }
  function draw(){
    pending = 0;
    if (!enabled) return;
    const rect = sequence.getBoundingClientRect();
    const distance = Math.max(1, rect.height - stageElement.offsetHeight);
    const p = Math.min(1, Math.max(0, -rect.top / distance));
    if (p >= .90) { finishIntro(false); return; }
    const index = stages.findIndex(s => p >= s.lo && p < s.hi);
    const active = stages[index];
    activeId = active?.id ?? null;
    syncHotspots();
    const view = active?.view ?? 'front';
    const nextView = media[view].naturalWidth > 0 ? view : 'front';
    if (frame.dataset.angle !== nextView) frame.dataset.angle = nextView;
    step.textContent = String(index + 1);
    label.textContent = currentLang === 'en' ? (active?.nameEn ?? 'Scroll to explore') : (active?.name ?? '滚动探索');
    meter.style.transform = 'scaleX(' + p + ')';
    if (pointer) {
      stageElement.style.setProperty('--mx', pointer[0] + '%');
      stageElement.style.setProperty('--my', pointer[1] + '%');
    }
  }
  function update() { if (enabled && !pending) pending = requestAnimationFrame(draw); }
  function configure(manageFocus = true) {
    const focusedControl = document.activeElement === skip ? 'skip' : document.activeElement === replay ? 'replay' : null;
    const eligible = range.matches && !fallback && !connection?.saveData && !['slow-2g','2g','3g'].includes(connection?.effectiveType);
    enabled = eligible && intro !== 'seen' && !contentTarget();
    sequence.dataset.intro = intro;
    skip.hidden = !enabled;
    replay.hidden = intro !== 'seen' || !eligible;
    actions.hidden = skip.hidden && replay.hidden;
    if (manageFocus !== false && ((focusedControl === 'skip' && skip.hidden) || (focusedControl === 'replay' && replay.hidden))) {
      const fallbackTarget = focusedControl === 'skip' && !replay.hidden ? replay : sequence.querySelector('h1');
      fallbackTarget?.focus({preventScroll:true});
    }
    if (!enabled) {
      activeId = null;
      frame.dataset.angle = 'front';
      stageElement.style.removeProperty('--mx'); stageElement.style.removeProperty('--my');
    }
    syncHotspots();
    sequence.classList.toggle('is-interactive', enabled);
    if (enabled) {
      for (const img of Object.values(media)) {
        if (img.dataset.src && !img.hasAttribute('src')) img.src = img.dataset.src;
      }
      update();
    }
  }
  for (const img of Object.values(media)) {
    img.addEventListener('load', () => { if (img === media.front) img.hidden = false; update(); });
    onImageFailure(img, () => {
      fallback = true;
      delete mediaError.dataset.zh;
      if (img === media.front) {
        mediaError.textContent = '概念静帧暂不可用。可继续浏览下方四个研究方向。';
        mediaError.setAttribute('data-en', 'Concept preview frame unavailable. Continue reading the four research directions below.');
      } else {
        mediaError.textContent = '部分概念静帧暂不可用。已切回静态展示。';
        mediaError.setAttribute('data-en', 'Some concept frames are unavailable. Reverted to static view.');
      }
      syncLangTree(mediaError, currentLang);
      mediaError.hidden = false;
      frame.classList.add('has-media-error');
      frame.querySelector('.view-front').hidden = !media.front.naturalWidth;
      configure();
    });
  }
  sequence.addEventListener('focusout', () => queueMicrotask(syncHotspots));
  stageElement.addEventListener('pointermove', event => {
    if (!enabled || event.pointerType !== 'mouse') return;
    const r = stageElement.getBoundingClientRect();
    pointer = [Math.round((event.clientX-r.left)/r.width*100), Math.round((event.clientY-r.top)/r.height*100)];
    update();
  }, {passive:true});
  stageElement.addEventListener('pointerleave', () => { pointer = [70,45]; update(); });
  addEventListener('scroll', update, {passive:true});
  addEventListener('resize', update, {passive:true});
  window.addEventListener('exo:langchange', () => { update(); });
  range.addEventListener('change', configure);
  connection?.addEventListener?.('change', configure);
  configure();
  if (deepLink) requestAnimationFrame(() => deepLink.scrollIntoView({block:'start'}));
}

/* KYBRE 3-tier motion: once-only big titles + reversible scroll-fill + re-revealing small titles/text (reduced-motion safe). */
(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const isInner = document.body.classList.contains('inner');
  const homeBody = document.querySelector('.home-body');
  const fusionStage = document.querySelector('[data-fusion-stage]');
  if (!isInner && !homeBody && !fusionStage) return;

  let enterIO = null;
  let exitIO = null;
  let fillTargets = [];
  let allTargets = [];
  let reRevealTargets = [];
  let fillFrame = 0;
  let active = false;
  let readyToReveal = false;
  let latestFusionFrame = null;
  const sectionTitleTime = new WeakMap();
  const settleTimers = new WeakMap();
  const fusionBeatNodes = new Map();

  function isFusionInteractive() {
    return Boolean(fusionStage && fusionStage.classList.contains('is-interactive'));
  }

  function isHomeBodyEl(el) {
    return !!(homeBody && el && homeBody.contains(el));
  }

  function getScope(el) {
    return el.closest('.beat-panel, section, aside, .model-shell') || document.body;
  }

  function isExcluded(el, opts = {}) {
    if (!el || el.closest('[data-model-live], noscript, .site-header, .sequence, .fusion-rail, .beat-still, .fusion-canvas')) return true;
    if (opts.allowHidden) return false;
    return getComputedStyle(el).display === 'none';
  }


  function unwrapFillLines(el) {
    el.querySelectorAll(".m-fill-line").forEach(span => {
      const parent = span.parentNode;
      while (span.firstChild) parent.insertBefore(span.firstChild, span);
      span.remove();
    });
    el.classList.remove("is-m-multiline");
  }

  function wrapFillLines(el) {
    if (!el || !el.hasAttribute("data-m-fill")) return;
    unwrapFillLines(el);
    const nodes = [...el.childNodes];
    if (!nodes.some(n => n.nodeName === "BR")) return;
    const lines = [[]];
    for (const node of nodes) {
      if (node.nodeName === "BR") lines.push([]);
      else lines[lines.length - 1].push(node);
    }
    const packed = lines
      .map(line => line.filter(n => n.nodeType !== 3 || /\S/.test(n.textContent)))
      .filter(line => line.length);
    if (packed.length < 2) return;
    el.classList.add("is-m-multiline");
    el.replaceChildren();
    packed.forEach((line, i) => {
      const s = document.createElement("span");
      s.className = "m-fill-line";
      line.forEach(n => s.appendChild(n));
      el.appendChild(s);
      if (i < packed.length - 1) el.appendChild(document.createElement("br"));
    });
  }

  function tag(el, type, opts = {}) {
    if (isExcluded(el, opts) || el.hasAttribute('data-m')) return null;
    el.setAttribute('data-m', type);
    if (opts.fill) {
      el.setAttribute('data-m-fill', '1');
      fillTargets.push(el);
    }
    const canReReveal = opts.reReveal ?? (type === 'small');
    if (canReReveal) {
      el.dataset.mRereveal = '1';
      reRevealTargets.push(el);
    }
    allTargets.push(el);
    return el;
  }

  function collect() {
    allTargets = [];
    fillTargets = [];
    reRevealTargets = [];
    fusionBeatNodes.clear();
    if (isInner) {
      const main = document.querySelector('main');
      if (!main) return;
      main.querySelectorAll('.page-title h1, .k-copy h2, .k-asymmetric h2, .model-gate-copy h2').forEach(el => tag(el, 'title', { fill: true }));
      main.querySelectorAll('.k-next-title').forEach(el => tag(el, 'title', { fill: false }));

      main.querySelectorAll(
        '.k-hero-bar, .k-title-en, .k-chapter-head, .model-gate-copy .k-eyebrow, .k-next-top, ' +
        '.k-meta-strip > div, .k-specs > div, .k-ledger-row, .k-ledger-link, ' +
        '.k-media figcaption, .k-plate figcaption, .k-placeholder-code, .k-placeholder-foot, .fact-list > div'
      ).forEach(el => tag(el, 'small'));

      main.querySelectorAll(
        '.page-title .lede, .k-copy > p, .k-asymmetric .k-aside-copy, .model-gate-copy > p:not(.model-state), ' +
        '.k-copy .inline-actions, .k-asymmetric .inline-actions, .model-gate-copy .actions, ' +
        '.k-media, .model-gate .detail-photo, .k-gallery-grid .k-plate'
      ).forEach(el => tag(el, 'body'));
    } else {
      if (homeBody) {
      homeBody.querySelectorAll('.home-heading h2').forEach(el => tag(el, 'title', { fill: true }));

      homeBody.querySelectorAll(
        '.home-heading .home-code, .chapter-meta, .home-study h3, .home-row, .team-excerpt h3, ' +
        '.engineering h3, .fact-list > div, .home-album figcaption, .home-study figcaption'
      ).forEach(el => tag(el, 'small'));

      homeBody.querySelectorAll(
        '.home-heading .lede, .home-heading .content-status, .home-study .detail-content > p, ' +
        '.engineering p, .engineering figure, .home-study .detail-photo, ' +
        '.home-album > *:not(.photo-empty), .team-excerpt .portrait-type, .home-hardware .detail-photo, .home-cta'
      ).forEach(el => tag(el, 'body'));
      }
      if (fusionStage) {
      fusionStage.querySelectorAll('.beat-panel').forEach(panel => {
        const beatId = panel.dataset.beat;
        const bucket = { panel, titles: [], small: [], body: [] };
        panel.querySelectorAll('h1, h2').forEach(el => {
          const tagged = tag(el, 'title', { fill: true, reReveal: false });
          if (tagged) {
            wrapFillLines(tagged);
            bucket.titles.push(tagged);
          }
        });
        panel.querySelectorAll('.beat-eyebrow, .beat-kicker, .beat-num').forEach(el => {
          const tagged = tag(el, 'small', { reReveal: true });
          if (tagged) bucket.small.push(tagged);
        });
        panel.querySelectorAll('.beat-lede, .beat-desc, .beat-links, .intro-controls, .beat-note').forEach(el => {
          const tagged = tag(el, 'body', {
            reReveal: true,
            allowHidden: el.classList.contains('intro-controls')
          });
          if (tagged) bucket.body.push(tagged);
        });
        if (beatId) fusionBeatNodes.set(beatId, bucket);
      });
      }
    }
  }

  function clearSettleTimer(el) {
    const t = settleTimers.get(el);
    if (t) {
      clearTimeout(t);
      settleTimers.delete(el);
    }
  }

  function reveal(el, batchIdx = 0) {
    if (!el || el.classList.contains('is-in')) return;
    const type = el.getAttribute('data-m');
    const reReveal = el.dataset.mRereveal === '1';
    const now = performance.now();
    const scope = getScope(el);
    let delay = 0;

    if (type === 'title') {
      sectionTitleTime.set(scope, now);
      el.dataset.mInAt = String(now);
      enterIO?.unobserve(el);
    } else if (type === 'body') {
      const titleAt = sectionTitleTime.get(scope);
      delay = (titleAt && now - titleAt < 400 ? 360 : 60) + (reReveal ? Math.min(batchIdx, 3) * 50 : 0);
      if (reReveal) {
        el.dataset.mCount = String((parseInt(el.dataset.mCount || '0', 10) || 0) + 1);
      } else {
        el.dataset.mInAt = String(now);
        enterIO?.unobserve(el);
      }
    } else if (type === 'small') {
      delay = Math.min(batchIdx, 4) * 60;
      el.dataset.mCount = String((parseInt(el.dataset.mCount || '0', 10) || 0) + 1);
    }

    if (delay > 0) el.style.setProperty('--m-delay', delay + 'ms');
    else el.style.removeProperty('--m-delay');

    el.classList.remove('is-settled');
    el.classList.add('is-in');

    clearSettleTimer(el);
    const dur = type === 'title' ? 1120 : 720;
    const timer = setTimeout(() => {
      settleTimers.delete(el);
      if (!active || !el.classList.contains('is-in')) return;
      el.classList.add('is-settled');
      el.style.removeProperty('--m-delay');
    }, delay + dur);
    settleTimers.set(el, timer);
  }

  function resetNode(el) {
    if (!el || !el.classList.contains('is-in')) return;
    clearSettleTimer(el);
    el.classList.add('m-reset');
    el.classList.remove('is-in', 'is-settled');
    el.style.removeProperty('--m-delay');
    void el.offsetWidth;
    el.classList.remove('m-reset');
  }

  function checkVisible(initial = false, predicate = null) {
    const vh = window.innerHeight || 900;
    const threshold = initial ? vh + 24 : vh * 0.94;
    let smallBatch = 0;
    let bodyBatch = 0;
    for (const el of allTargets) {
      if (predicate && !predicate(el)) continue;
      if (el.classList.contains('is-in')) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      const type = el.getAttribute('data-m');
      if (type === 'small') {
        if (rect.bottom > 0 && rect.top <= threshold) reveal(el, smallBatch++);
      } else if (el.dataset.mRereveal === '1') {
        if (rect.bottom > 0 && rect.top <= threshold) reveal(el, bodyBatch++);
      } else if (rect.top <= threshold) {
        reveal(el, 0);
      }
    }
  }

  function resetOffscreenReReveal(predicate = null) {
    const vh = window.innerHeight || 900;
    for (const el of reRevealTargets) {
      if (predicate && !predicate(el)) continue;
      if (!el.classList.contains('is-in')) continue;
      const rect = el.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= vh) {
        resetNode(el);
      }
    }
  }

  function drawFill(predicate = null) {
    fillFrame = 0;
    if (!active) return;
    if (isFusionInteractive() && !predicate) predicate = isHomeBodyEl;
    const vh = window.innerHeight || 900;
    const startY = 0.92 * vh;
    const span = Math.max(1, 0.42 * vh);
    for (const el of fillTargets) {
      if (predicate && !predicate(el)) continue;
      const rect = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (startY - rect.top) / span));
      el.style.setProperty('--m-fill-p', p.toFixed(4));
    }
  }

  function queueFill() {
    if (active && !fillFrame) fillFrame = requestAnimationFrame(() => drawFill(isFusionInteractive() ? isHomeBodyEl : null));
  }

  function detachIO() {
    enterIO?.disconnect();
    exitIO?.disconnect();
    enterIO = null;
    exitIO = null;
  }

  function attachIO(predicate = null) {
    if (enterIO || exitIO) return;
    enterIO = new IntersectionObserver(entries => {
      let smallBatch = 0;
      let bodyBatch = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        const type = el.getAttribute('data-m');
        if (type === 'small') reveal(el, smallBatch++);
        else if (el.dataset.mRereveal === '1') reveal(el, bodyBatch++);
        else reveal(el, 0);
      }
    }, { rootMargin: '0px 2400px -6% 2400px', threshold: 0 });

    exitIO = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) resetNode(entry.target);
      }
    }, { rootMargin: '0px 2400px 0px 2400px', threshold: 0 });

    for (const el of allTargets) {
      if (predicate && !predicate(el)) continue;
      if (el.dataset.mRereveal === '1') {
        enterIO.observe(el);
        exitIO.observe(el);
      } else if (!el.classList.contains('is-in')) {
        enterIO.observe(el);
      }
    }
  }

  function applyFusionFrame(frame) {
    if (!active || !isFusionInteractive() || !frame) return;
    for (const [beatId, nodes] of fusionBeatNodes.entries()) {
      const rawFill = frame.fill?.[beatId];
      if (typeof rawFill === 'number' && !Number.isNaN(rawFill)) {
        const clamped = Math.min(1, Math.max(0, rawFill));
        for (const el of nodes.titles) {
          el.style.setProperty('--m-fill-p', clamped.toFixed(4));
        }
      }
      if (!readyToReveal) continue;
      const alpha = frame.alphas?.[beatId] ?? 0;
      if (alpha > 0.35) {
        for (const el of nodes.titles) reveal(el, 0);
        let smallIdx = 0;
        for (const el of nodes.small) {
          if (!el.classList.contains('is-in')) reveal(el, smallIdx++);
        }
        let bodyIdx = 0;
        for (const el of nodes.body) {
          if (!el.classList.contains('is-in') && !el.hidden && getComputedStyle(el).display !== 'none') {
            reveal(el, bodyIdx++);
          }
        }
      } else if (alpha < 0.02) {
        for (const el of nodes.small) resetNode(el);
        for (const el of nodes.body) resetNode(el);
      }
    }
  }

  if (fusionStage) {
    window.__exoFusionMotion = {
      sync(frame) {
        latestFusionFrame = frame;
        if (!active || !isFusionInteractive()) return;
        applyFusionFrame(frame);
      },
      setMode(interactiveMode) {
        if (!active) return;
        if (interactiveMode) {
          detachIO();
          if (fillFrame) {
            cancelAnimationFrame(fillFrame);
            fillFrame = 0;
          }
          if (latestFusionFrame) applyFusionFrame(latestFusionFrame);
          if (homeBody) {
            attachIO(isHomeBodyEl);
            if (readyToReveal) {
              resetOffscreenReReveal(isHomeBodyEl);
              checkVisible(false, isHomeBodyEl);
              drawFill(isHomeBodyEl);
            }
          }
        } else {
          attachIO();
          if (readyToReveal) {
            resetOffscreenReReveal();
            checkVisible(false);
            drawFill();
          }
        }
      },
      replayCover() {
        if (!active || !isFusionInteractive()) return;
        const cover = fusionBeatNodes.get('cover');
        if (!cover) return;
        for (const el of [...cover.titles, ...cover.small, ...cover.body]) {
          resetNode(el);
        }
        sectionTitleTime.delete(cover.panel);
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (active && isFusionInteractive() && latestFusionFrame) {
            applyFusionFrame(latestFusionFrame);
          }
        }));
      }
    };
  }


  window.addEventListener('exo:langchange', () => {
    for (const el of fillTargets) wrapFillLines(el);
  });

  function onScroll() {
    if (!active) return;
    if (isFusionInteractive()) {
      resetOffscreenReReveal(isHomeBodyEl);
      checkVisible(false, isHomeBodyEl);
      drawFill(isHomeBodyEl);
      queueFill();
      return;
    }
    resetOffscreenReReveal();
    checkVisible(false);
    drawFill();
    queueFill();
  }

  function disable() {
    active = false;
    readyToReveal = false;
    latestFusionFrame = null;
    detachIO();
    if (fillFrame) {
      cancelAnimationFrame(fillFrame);
      fillFrame = 0;
    }
    root.classList.remove('k-motion-ready');
    for (const el of allTargets) {
      clearSettleTimer(el);
      el.classList.remove('is-in', 'is-settled', 'm-reset');
      el.style.removeProperty('--m-delay');
      el.style.removeProperty('--m-fill-p');
      el.removeAttribute('data-m');
      el.removeAttribute('data-m-fill');
      delete el.dataset.mInAt;
      delete el.dataset.mCount;
      delete el.dataset.mRereveal;
    }
    allTargets = [];
    fillTargets = [];
    reRevealTargets = [];
    fusionBeatNodes.clear();
  }

  function enable() {
    if (reducedMotion.matches || active) return;
    active = true;
    readyToReveal = false;
    collect();
    if (!isFusionInteractive()) drawFill();
    root.classList.add('k-motion-ready');
    void root.offsetHeight;

    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!active) return;
      readyToReveal = true;
      if (isFusionInteractive()) {
        if (latestFusionFrame) applyFusionFrame(latestFusionFrame);
        if (homeBody) {
          checkVisible(true, isHomeBodyEl);
          drawFill(isHomeBodyEl);
          attachIO(isHomeBodyEl);
        }
      } else {
        checkVisible(true);
        drawFill();
        attachIO();
      }
    }));
  }

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => {
    if (!active) return;
    if (isFusionInteractive()) {
      resetOffscreenReReveal(isHomeBodyEl);
      checkVisible(false, isHomeBodyEl);
      queueFill();
      return;
    }
    resetOffscreenReReveal();
    checkVisible(false);
    queueFill();
  }, { passive: true });
  addEventListener('hashchange', () => {
    if (active) {
      setTimeout(() => {
        if (isFusionInteractive()) {
          resetOffscreenReReveal(isHomeBodyEl);
          checkVisible(false, isHomeBodyEl);
          queueFill();
        } else {
          resetOffscreenReReveal();
          checkVisible(false);
          queueFill();
        }
      }, 60);
    }
  });
  window.addEventListener('exo:langchange', () => {
    if (!active) return;
    setTimeout(() => {
      if (!active) return;
      if (isFusionInteractive()) {
        if (latestFusionFrame) applyFusionFrame(latestFusionFrame);
      } else {
        resetOffscreenReReveal();
        checkVisible(false);
        drawFill();
        queueFill();
      }
    }, 40);
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) disable();
    else enable();
  });

  if (!reducedMotion.matches) enable();
})();

(() => {
  const dialog = document.querySelector('[data-gallery-lightbox]');
  if (!dialog) return;
  const triggers = [...document.querySelectorAll('[data-lightbox-trigger]')];
  if (!triggers.length) return;

  const imgEl = dialog.querySelector('[data-lb-img]');
  const indexEl = dialog.querySelector('[data-lb-index]');
  const codeEl = dialog.querySelector('[data-lb-code]');
  const capEl = dialog.querySelector('[data-lb-cap]');
  const prevBtn = dialog.querySelector('[data-lb-prev]');
  const nextBtn = dialog.querySelector('[data-lb-next]');
  const closeBtn = dialog.querySelector('[data-lb-close]');
  let activeIdx = 0;

  function renderPlate(idx) {
    activeIdx = (idx + triggers.length) % triggers.length;
    const btn = triggers[activeIdx];
    const plateImg = btn.querySelector('img');
    const isEn = document.documentElement.dataset.lang === 'en';
    const code = (isEn ? btn.dataset.lbCodeEn : btn.dataset.lbCodeZh) || '';
    const cap = (isEn ? btn.dataset.lbCapEn : btn.dataset.lbCapZh) || '';
    if (plateImg && imgEl) {
      imgEl.src = plateImg.getAttribute('src') || '';
      imgEl.alt = plateImg.getAttribute('alt') || cap;
    }
    if (indexEl) indexEl.textContent = `${String(activeIdx + 1).padStart(2, '0')} / ${String(triggers.length).padStart(2, '0')}`;
    if (codeEl) codeEl.textContent = code;
    if (capEl) capEl.textContent = cap;
  }

  triggers.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      renderPlate(idx);
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      closeBtn?.focus({ preventScroll: true });
    });
  });

  prevBtn?.addEventListener('click', () => renderPlate(activeIdx - 1));
  nextBtn?.addEventListener('click', () => renderPlate(activeIdx + 1));
  closeBtn?.addEventListener('click', () => dialog.close());

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      renderPlate(activeIdx - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      renderPlate(activeIdx + 1);
    }
  });

  window.addEventListener('exo:langchange', () => {
    if (dialog.open) renderPlate(activeIdx);
  });
})();
