// Easter eggs: subtle Neuro cameos. Self-contained, lazy (GIF <img> is created only when an egg fires).
const GIF_DIR = './assets/neuro/';
const STORE_KEY = 'lb.eggs.found';
const EGG_IDS = ['konami', 'poke', 'search', 'idle'];

const STR = {
  ru: {
    konami: 'Код Konami! +30 жизней 🎮',
    konamiTouch: 'Код Konami для пальцев! +30 жизней 🎮',
    idleHint: 'Psst… ↑↑↓↓←→←→ 👆👆',
    poke: 'Хватит тыкать! 👉👈',
    search: 'Кто-то звал меня? 👀',
    idle: 'Zzz... разбудишь, когда появятся новые ачивки...',
    dismiss: 'Закрыть',
    found: (n, t) => `Пасхалок найдено: ${n}/${t}`,
    own100: 'Все ачивки?! Ты легенда! 🏆',
    ownTop: 'Ты на первом месте! Я горжусь тобой! 👑',
    ownProud: (p) => `Уже ${p}% — просто отлично! ✨`,
    ownMid: (p) => `${p}% — хороший ход, так держать!`,
    ownLow: 'Отличное начало! Всё ещё впереди 💪',
  },
  en: {
    konami: 'Konami code! +30 lives 🎮',
    konamiTouch: 'Touch Konami code! +30 lives 🎮',
    idleHint: 'Psst… ↑↑↓↓←→←→ 👆👆',
    poke: 'Stop poking me! 👉👈',
    search: 'Did someone call me? 👀',
    idle: 'Zzz... wake me when new achievements drop...',
    dismiss: 'Dismiss',
    found: (n, t) => `Easter eggs found: ${n}/${t}`,
    own100: 'Every achievement?! You are a legend! 🏆',
    ownTop: 'You are #1! So proud of you! 👑',
    ownProud: (p) => `${p}% already, amazing! ✨`,
    ownMid: (p) => `${p}%, nice progress, keep going!`,
    ownLow: 'A great start! Plenty ahead 💪',
  },
};

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
const SPARK_COLORS = ['#ffd23f', '#ff5fa2', '#4cc9f0', '#7bd88f', '#b388ff'];

export function initEasterEggs({ getLang = () => 'ru' } = {}) {
  if (typeof document === 'undefined' || document.documentElement.dataset.eggsInit) return {};
  document.documentElement.dataset.eggsInit = '1';
  const S = () => (getLang() === 'en' ? STR.en : STR.ru);
  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let node = null;
  let hideTimer = 0;
  let idleTimer = 0;

  function loadFound() {
    try {
      const v = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      return Array.isArray(v) ? v.filter((x) => EGG_IDS.includes(x)) : [];
    } catch {
      return [];
    }
  }
  function markFound(id) {
    if (!id) return '';
    try {
      const f = loadFound();
      if (!f.includes(id)) {
        f.push(id);
        localStorage.setItem(STORE_KEY, JSON.stringify(f));
      }
      return S().found(f.length, EGG_IDS.length);
    } catch {
      return '';
    }
  }

  function hide() {
    clearTimeout(hideTimer);
    if (dismissOff) dismissOff();
    if (!node) return;
    const n = node;
    node = null;
    n.classList.add('lb-neuro--out');
    setTimeout(() => n.remove(), reduced() ? 0 : 300);
  }

  function show({ gif, text, id, side = 'right', ms = 4200, sleepy = false, hint = '' }) {
    hide();
    const foundLine = markFound(id);
    const wrap = document.createElement('div');
    wrap.className = `lb-neuro lb-neuro--${side}${sleepy ? ' lb-neuro--sleepy' : ''}`;
    wrap.setAttribute('role', 'status');
    wrap.setAttribute('aria-live', 'polite');
    const bubble = document.createElement('div');
    bubble.className = 'lb-neuro-bubble';
    const p = document.createElement('div');
    p.textContent = text;
    bubble.appendChild(p);
    if (hint) {
      const h = document.createElement('div');
      h.className = 'lb-neuro-hint';
      h.textContent = hint;
      bubble.appendChild(h);
    }
    if (foundLine) {
      const f = document.createElement('div');
      f.className = 'lb-neuro-found';
      f.textContent = foundLine;
      bubble.appendChild(f);
    }
    const img = document.createElement('img');
    img.className = 'lb-neuro-img';
    img.alt = '';
    img.decoding = 'async';
    img.src = GIF_DIR + gif + '.gif';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lb-neuro-close';
    btn.setAttribute('aria-label', S().dismiss);
    btn.textContent = '×';
    wrap.append(bubble, img, btn);
    // The wrapper ignores pointer events (CSS); only the bubble and the close button are interactive.
    bubble.addEventListener('click', hide);
    btn.addEventListener('click', hide);
    document.body.appendChild(wrap);
    node = wrap;
    hideTimer = setTimeout(hide, ms);
    armEarlyDismiss(wrap);
  }

  // Hide early when the user scrolls or taps elsewhere (after a short grace period).
  let dismissOff = null;
  function armEarlyDismiss(wrap) {
    if (dismissOff) dismissOff();
    const startedAt = Date.now();
    const onAway = (e) => {
      if (Date.now() - startedAt < 500) return;
      if (e.type === 'pointerdown' && wrap.contains(e.target)) return;
      hide();
    };
    document.addEventListener('pointerdown', onAway, { passive: true, capture: true });
    window.addEventListener('scroll', onAway, { passive: true, capture: true });
    window.addEventListener('touchmove', onAway, { passive: true, capture: true });
    dismissOff = () => {
      document.removeEventListener('pointerdown', onAway, { capture: true });
      window.removeEventListener('scroll', onAway, { capture: true });
      window.removeEventListener('touchmove', onAway, { capture: true });
      dismissOff = null;
    };
  }

  function burst() {
    if (reduced()) return;
    const layer = document.createElement('div');
    layer.className = 'lb-sparkles';
    layer.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 48; i++) {
      const s = document.createElement('i');
      const ang = Math.random() * Math.PI * 2;
      const dist = 120 + Math.random() * Math.min(window.innerWidth, 700) * 0.5;
      s.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
      s.style.setProperty('--dy', `${Math.sin(ang) * dist - 60}px`);
      s.style.setProperty('--c', SPARK_COLORS[i % SPARK_COLORS.length]);
      s.style.animationDelay = `${Math.random() * 120}ms`;
      layer.appendChild(s);
    }
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 1600);
  }

  // 1. Konami
  let kpos = 0;
  document.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kpos = k === KONAMI[kpos] ? kpos + 1 : k === KONAMI[0] ? 1 : 0;
    if (kpos === KONAMI.length) {
      kpos = 0;
      show({ gif: 'mood-fired', text: S().konami, id: 'konami', side: 'right', ms: 5000 });
      burst();
    }
  });

  // 1b. Touch Konami: swipes U U D D L R L R, then tap tap. Passive listeners, never blocks scrolling.
  const TOUCH_SEQ = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'tap', 'tap'];
  const isTouchDevice = () => 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
  let tpos = 0;
  let tResetTimer = 0;
  let tStart = null;
  const scrollsX = (el) => {
    for (let n = el; n && n.nodeType === 1 && n !== document.documentElement; n = n.parentElement) {
      if (n.scrollWidth > n.clientWidth + 1) {
        const ox = getComputedStyle(n).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
    }
    return false;
  };
  const ignoredTarget = (el) =>
    !!el?.closest?.('input, textarea, select, [contenteditable]') || scrollsX(el);
  function touchStep(step) {
    clearTimeout(tResetTimer);
    tpos = step === TOUCH_SEQ[tpos] ? tpos + 1 : step === TOUCH_SEQ[0] ? 1 : 0;
    if (tpos === TOUCH_SEQ.length) {
      tpos = 0;
      show({ gif: 'mood-fired', text: S().konamiTouch, id: 'konami', side: 'right', ms: 5000 });
      burst();
    } else if (tpos > 0) {
      tResetTimer = setTimeout(() => (tpos = 0), 4000);
    }
  }
  document.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) {
        tStart = null;
        tpos = 0; // multi-touch: abandon gesture and sequence
        return;
      }
      const t = e.touches[0];
      tStart = { id: t.identifier, x: t.clientX, y: t.clientY, time: Date.now(), skip: ignoredTarget(e.target) };
    },
    { passive: true },
  );
  document.addEventListener(
    'touchend',
    (e) => {
      const s = tStart;
      tStart = null;
      if (!s || s.skip || e.touches.length !== 0) return;
      const t = [...e.changedTouches].find((x) => x.identifier === s.id);
      if (!t) return;
      const dx = t.clientX - s.x;
      const dy = t.clientY - s.y;
      const dt = Date.now() - s.time;
      const ax = Math.abs(dx);
      const ay = Math.abs(dy);
      let step = '';
      if (Math.max(ax, ay) < 10 && dt <= 300) step = 'tap';
      else if (Math.max(ax, ay) >= 40 && dt <= 600) {
        step = ay >= ax ? (dy < 0 ? 'up' : 'down') : dx < 0 ? 'left' : 'right';
      }
      if (step) touchStep(step);
      else tpos = 0; // ambiguous gesture counts as a wrong step
    },
    { passive: true },
  );
  document.addEventListener(
    'touchcancel',
    () => {
      tStart = null;
    },
    { passive: true },
  );

  // 2. Hero title x7 clicks within 3 s
  let clicks = [];
  document.addEventListener('click', (e) => {
    if (!e.target.closest?.('#lb-hero-title')) return;
    const now = Date.now();
    clicks = clicks.filter((t) => now - t < 3000);
    clicks.push(now);
    if (clicks.length >= 7) {
      clicks = [];
      show({ gif: 'emo-surprised', text: S().poke, id: 'poke', side: 'right' });
    }
  });

  // 3. Search words (delegated: search input is re-rendered)
  let searchShown = false;
  document.addEventListener('input', (e) => {
    if (!e.target.classList?.contains('lb-search-input')) return;
    const v = String(e.target.value || '').trim().toLowerCase();
    if (/^(neuro|нейро|nwero)$/.test(v)) {
      if (searchShown) return;
      searchShown = true;
      show({ gif: 'emo-curious', text: S().search, id: 'search', side: 'peek' });
    } else if (!v) {
      searchShown = false;
    }
  });

  // 4. Idle 60 s -> sleeping Neuro (once per idle period)
  function armIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      show({ gif: 'mood-sleeping', text: S().idle, id: 'idle', side: 'left', ms: 6000, sleepy: true, hint: isTouchDevice() ? S().idleHint : '' });
    }, 60000);
  }
  ['pointermove', 'keydown', 'scroll', 'pointerdown'].forEach((ev) =>
    document.addEventListener(ev, armIdle, { passive: true }),
  );
  armIdle();

  // Own-profile reaction (top-right under the header; does not cover bottom buttons)
  function onOwnProfileOpened({ pct = 0, rank = null } = {}) {
    const s = S();
    let text;
    let gif = 'emo-happy';
    if (rank === 1) text = s.ownTop;
    else if (pct >= 100) text = s.own100;
    else if (pct >= 80) text = s.ownProud(pct);
    else if (pct >= 30) {
      text = s.ownMid(pct);
      gif = 'mood-cheerful';
    } else {
      text = s.ownLow;
      gif = 'mood-cheerful';
    }
    show({ gif, text, side: 'own', ms: 4500 });
    if (rank === 1 || pct >= 80) burst();
  }

  return { onOwnProfileOpened, show };
}
