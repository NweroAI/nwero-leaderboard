// Easter eggs: subtle Neuro cameos. Self-contained, lazy (GIF <img> is created only when an egg fires).
const GIF_DIR = './assets/neuro/';
const STORE_KEY = 'lb.eggs.found';
const EGG_IDS = ['konami', 'poke', 'search', 'idle', 'cookie'];

const STR = {
  ru: {
    konami: 'Код Konami! +30 жизней 🎮',
    konamiTouch: 'Код Konami для пальцев! +30 жизней 🎮',
    idleHint: 'Psst… свайпни по заголовку ↑↑↓↓←→←→ и тапни 2 раза 👆👆',
    poke: 'Хватит тыкать! 👉👈',
    search: 'Кто-то звал меня? 👀',
    idle: 'Zzz... разбудишь, когда появятся новые ачивки...',
    dismiss: 'Закрыть',
    found: (n, t) => `Пасхалок найдено: ${n}/${t}`,
    konamiMore: ['Ещё +30 жизней! Ты читер? 🎮', 'Снова Konami! Жизней теперь море 🎮'],
    konamiTouchMore: ['Ещё +30 жизней! Пальцы просто огонь 🎮', 'Опять Konami! Ты настоящий мастер 👆'],
    pokeMore: ['Опять тыкаешь?! 😤', 'Ай! Мне же щекотно! 😂'],
    searchMore: ['Ты опять меня звал? 👀', 'Я здесь! Что ищем? 🔍'],
    idleMore: ['Zzz... Снова сплю, не буди...', 'Zzz... Мне снятся новые ачивки...'],
    own100: 'Все ачивки?! Ты легенда! 🏆',
    ownTop: 'Ты на первом месте! Я горжусь тобой! 👑',
    ownProud: (p) => `Уже ${p}% — просто отлично! ✨`,
    ownMid: (p) => `${p}% — хороший ход, так держать!`,
    ownLow: 'Отличное начало! Всё ещё впереди 💪',
    cookie: 'Ням-ням! Спасибо за печеньки! 🍪',
    cookieMore: ['Ещё печеньки?! Ты лучший! 🍪', 'Хрум-хрум… Я больше не могу… Ладно, ещё одну 🍪'],
    hintBtn: 'Подсказка к секретному коду',
    hintKeys: 'Секретный код: ↑ ↑ ↓ ↓ ← → ← → B A',
    hintTouch: 'Секретный код: свайпни по заголовку ↑ ↑ ↓ ↓ ← → ← → и тапни 2 раза',
  },
  en: {
    konami: 'Konami code! +30 lives 🎮',
    konamiTouch: 'Touch Konami code! +30 lives 🎮',
    idleHint: 'Psst… swipe on the title ↑↑↓↓←→←→, then tap twice 👆👆',
    poke: 'Stop poking me! 👉👈',
    search: 'Did someone call me? 👀',
    idle: 'Zzz... wake me when new achievements drop...',
    dismiss: 'Dismiss',
    found: (n, t) => `Easter eggs found: ${n}/${t}`,
    konamiMore: ['Another +30 lives! Are you cheating? 🎮', 'Konami again! So many lives now 🎮'],
    konamiTouchMore: ['Another +30 lives! Those fingers are on fire 🎮', 'Konami again! A true master 👆'],
    pokeMore: ['Poking again?! 😤', 'Hey! That tickles! 😂'],
    searchMore: ['You called me again? 👀', 'I am here! What are we looking for? 🔍'],
    idleMore: ['Zzz... sleeping again, do not wake me...', 'Zzz... dreaming of new achievements...'],
    own100: 'Every achievement?! You are a legend! 🏆',
    ownTop: 'You are #1! So proud of you! 👑',
    ownProud: (p) => `${p}% already, amazing! ✨`,
    ownMid: (p) => `${p}%, nice progress, keep going!`,
    ownLow: 'A great start! Plenty ahead 💪',
    cookie: 'Nom nom! Thanks for the cookies! 🍪',
    cookieMore: ['More cookies?! You are the best! 🍪', 'Crunch crunch… I cannot… okay, one more 🍪'],
    hintBtn: 'Secret code hint',
    hintKeys: 'Secret code: ↑ ↑ ↓ ↓ ← → ← → B A',
    hintTouch: 'Secret code: swipe ↑ ↑ ↓ ↓ ← → ← → on the title, then tap twice',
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

  function hide(instant = false) {
    clearTimeout(hideTimer);
    if (dismissOff) dismissOff();
    if (!node) return;
    const n = node;
    node = null;
    if (instant === true) return void n.remove();
    n.classList.add('lb-neuro--out');
    setTimeout(() => n.remove(), reduced() ? 0 : 300);
  }

  // Repeatable eggs: short cooldown against double-fire from one gesture, and varied lines on repeats.
  const lastFire = {};
  const lastLine = {};
  function fireOk(id) {
    const now = Date.now();
    if (now - (lastFire[id] || 0) < 800) return false;
    lastFire[id] = now;
    return true;
  }
  // First time in this session: the original line; afterwards a random different one.
  function pickLine(key) {
    const s = S();
    const pool = [s[key], ...(s[key + 'More'] || [])];
    let i = 0;
    if (lastLine[key] !== undefined && pool.length > 1) {
      do i = Math.floor(Math.random() * pool.length);
      while (i === lastLine[key]);
    }
    lastLine[key] = i;
    return pool[i];
  }

  function show({ gif, text, id, side = 'right', ms = 4200, sleepy = false, hint = '' }) {
    hide(true);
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
    bubble.addEventListener('click', () => hide());
    btn.addEventListener('click', () => hide());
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

  let burstNode = null;
  let burstTimer = 0;
  function burst() {
    clearTimeout(burstTimer);
    burstNode?.remove();
    burstNode = null;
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
    burstNode = layer;
    burstTimer = setTimeout(() => {
      layer.remove();
      if (burstNode === layer) burstNode = null;
    }, 1600);
  }

  // 1. Konami
  let kpos = 0;
  document.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kpos = k === KONAMI[kpos] ? kpos + 1 : k === KONAMI[0] ? 1 : 0;
    if (kpos === KONAMI.length) {
      kpos = 0;
      if (!fireOk('konami')) return;
      show({ gif: 'mood-fired', text: pickLine('konami'), id: 'konami', side: 'right', ms: 5000 });
      burst();
    }
  });

  // 1b. Touch Konami on a dedicated pad (the hero title): swipes U U D D L R L R, then tap tap.
  // Only gestures that START on the title count; the title gets touch-action:none so they don't scroll
  // or trigger browser navigation, while the rest of the page keeps native scrolling.
  const TOUCH_SEQ = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'tap', 'tap'];
  const ARROWS = { up: '↑', down: '↓', left: '←', right: '→', tap: '●' };
  const PAD_SEL = '#lb-hero-title';
  const EDGE = 24; // px: OS back/forward gesture zone
  const isTouchDevice = () =>
    'ontouchstart' in window ||
    (navigator.maxTouchPoints || 0) > 0 ||
    !!window.matchMedia?.('(pointer: coarse)').matches;
  let tpos = 0;
  let tResetTimer = 0;
  let tStart = null;
  let lastMoveAt = 0; // time of the last pointer gesture that moved (to keep swipes out of "poke")
  let flashNode = null;
  let flashTimer = 0;

  function flash(step, x, y, bad) {
    clearTimeout(flashTimer);
    flashNode?.remove();
    const el = document.createElement('div');
    el.className = 'lb-konami-flash' + (bad ? ' lb-konami-flash--bad' : '');
    el.setAttribute('aria-hidden', 'true');
    el.textContent = ARROWS[step] || '●';
    const w = window.innerWidth;
    el.style.left = `${Math.max(16, Math.min(w - 16, x))}px`;
    el.style.top = `${Math.max(16, y - 34)}px`;
    document.body.appendChild(el);
    flashNode = el;
    flashTimer = setTimeout(() => {
      el.remove();
      if (flashNode === el) flashNode = null;
    }, 700);
  }

  function touchStep(step, x, y) {
    clearTimeout(tResetTimer);
    const had = tpos;
    tpos = step === TOUCH_SEQ[tpos] ? tpos + 1 : step === TOUCH_SEQ[0] ? 1 : 0;
    if (tpos === TOUCH_SEQ.length) {
      tpos = 0;
      flash(step, x, y, false);
      if (!fireOk('konami')) return;
      show({ gif: 'mood-fired', text: pickLine('konamiTouch'), id: 'konami', side: 'right', ms: 5000 });
      burst();
      return;
    }
    if (tpos > 0) {
      flash(step, x, y, false);
      tResetTimer = setTimeout(() => (tpos = 0), 5000);
    } else if (had > 0) {
      flash(step, x, y, true); // wrong step: little shake
    }
  }

  function classify(s, x, y, t) {
    const dx = x - s.x;
    const dy = y - s.y;
    const dt = t - s.time;
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);
    if (Math.max(ax, ay) < 10 && dt <= 300) return 'tap';
    if (Math.max(ax, ay) >= 24 && dt <= 700) {
      return ay >= ax ? (dy < 0 ? 'up' : 'down') : dx < 0 ? 'left' : 'right';
    }
    return '';
  }

  function padStart(id, x, y, target) {
    const onPad = !!target?.closest?.(PAD_SEL);
    if (!onPad) return void (tStart = null);
    if (x < EDGE || x > window.innerWidth - EDGE) return void (tStart = null);
    tStart = { id, x, y, time: Date.now(), moved: false };
  }
  function padEnd(id, x, y) {
    const s = tStart;
    tStart = null;
    if (!s || s.id !== id) return;
    const step = classify(s, x, y, Date.now());
    if (Math.max(Math.abs(x - s.x), Math.abs(y - s.y)) >= 10) lastMoveAt = Date.now();
    if (step) touchStep(step, x, y);
    else if (tpos > 0) {
      tpos = 0; // ambiguous gesture counts as a wrong step
      clearTimeout(tResetTimer);
      flash('tap', x, y, true);
    }
  }
  function padAbort() {
    tStart = null;
  }

  function initPad() {
    if (!isTouchDevice()) return;
    document.querySelector(PAD_SEL)?.classList.add('lb-konami-pad');
    if (window.PointerEvent) {
      const activeTouches = new Set();
      document.addEventListener(
        'pointerdown',
        (e) => {
          if (e.pointerType !== 'touch') return;
          activeTouches.add(e.pointerId);
          if (activeTouches.size > 1) {
            tStart = null;
            tpos = 0; // multi-touch: abandon gesture and sequence
            return;
          }
          padStart(e.pointerId, e.clientX, e.clientY, e.target);
        },
        { passive: true },
      );
      document.addEventListener(
        'pointerup',
        (e) => {
          if (e.pointerType !== 'touch') return;
          activeTouches.delete(e.pointerId);
          padEnd(e.pointerId, e.clientX, e.clientY);
        },
        { passive: true },
      );
      document.addEventListener(
        'pointercancel',
        (e) => {
          if (e.pointerType !== 'touch') return;
          activeTouches.delete(e.pointerId);
          padAbort();
        },
        { passive: true },
      );
    } else {
      document.addEventListener(
        'touchstart',
        (e) => {
          if (e.touches.length !== 1) {
            tStart = null;
            tpos = 0;
            return;
          }
          const t = e.touches[0];
          padStart(t.identifier, t.clientX, t.clientY, e.target);
        },
        { passive: true },
      );
      document.addEventListener(
        'touchend',
        (e) => {
          if (e.touches.length !== 0) return padAbort();
          const t = e.changedTouches[0];
          if (t) padEnd(t.identifier, t.clientX, t.clientY);
        },
        { passive: true },
      );
      document.addEventListener('touchcancel', padAbort, { passive: true });
    }
  }
  initPad();
  if (isTouchDevice() && document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => document.querySelector(PAD_SEL)?.classList.add('lb-konami-pad'), { once: true });
  }

  // 2. Hero title x7 clicks within 3 s (a swipe that started on the title is not a click)
  let clicks = [];
  document.addEventListener('click', (e) => {
    if (!e.target.closest?.('#lb-hero-title')) return;
    if (Date.now() - lastMoveAt < 400) return;
    const now = Date.now();
    clicks = clicks.filter((t) => now - t < 3000);
    clicks.push(now);
    if (clicks.length >= 7) {
      clicks = [];
      if (!fireOk('poke')) return;
      show({ gif: 'emo-surprised', text: pickLine('poke'), id: 'poke', side: 'right' });
    }
  });

  // 3. Search words (delegated: search input is re-rendered)
  let searchWord = ''; // last trigger word that fired; reset when the box is cleared
  document.addEventListener('input', (e) => {
    if (!e.target.classList?.contains('lb-search-input')) return;
    const v = String(e.target.value || '').trim().toLowerCase();
    if (/^(neuro|нейро|nwero)$/.test(v)) {
      if (searchWord === v) return;
      searchWord = v;
      if (!fireOk('search')) return;
      show({ gif: 'emo-curious', text: pickLine('search'), id: 'search', side: 'peek' });
    } else if (!v) {
      searchWord = '';
    }
  });

  // The clear button empties the box without an input event.
  document.addEventListener('click', (e) => {
    if (e.target.closest?.('.lb-search-clear')) searchWord = '';
  });

  // 4. Idle 60 s -> sleeping Neuro (repeats every idle period)
  function armIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      armIdle(); // keep going: the next 60 s of inactivity fires it again
      if (!fireOk('idle')) return;
      show({ gif: 'mood-sleeping', text: pickLine('idle'), id: 'idle', side: 'left', ms: 6000, sleepy: true, hint: isTouchDevice() ? S().idleHint : '' });
    }, 60000);
  }
  ['pointermove', 'keydown', 'scroll', 'pointerdown'].forEach((ev) =>
    document.addEventListener(ev, armIdle, { passive: true }),
  );
  armIdle();

  // Own-profile reaction (top-right under the header; does not cover bottom buttons)
  function onOwnProfileOpened({ pct = 0, rank = null } = {}) {
    if (!fireOk('own')) return;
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

  // 5. Cookies for Neuro: tap the 🍪 stat in a profile (drawer or own card) 5 times quickly -> cookie rain
  let cookieTaps = 0;
  let cookieTimer = 0;
  let rainNode = null;
  let rainTimer = 0;
  function cookieRain() {
    clearTimeout(rainTimer);
    rainNode?.remove();
    rainNode = null;
    if (reduced()) return;
    const layer = document.createElement('div');
    layer.className = 'lb-cookie-rain';
    layer.setAttribute('aria-hidden', 'true');
    const n = window.innerWidth < 500 ? 18 : 30;
    for (let i = 0; i < n; i++) {
      const c = document.createElement('img');
      c.src = `${GIF_DIR}px-cookie.svg`;
      c.alt = '';
      const size = 20 + Math.round(Math.random() * 3) * 6;
      c.style.left = `${Math.random() * 100}%`;
      c.style.width = c.style.height = `${size}px`;
      c.style.setProperty('--dur', `${1600 + Math.random() * 1200}ms`);
      c.style.setProperty('--rot', `${(Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 360)}deg`);
      c.style.setProperty('--drift', `${(Math.random() - 0.5) * 80}px`);
      c.style.animationDelay = `${Math.random() * 700}ms`;
      layer.appendChild(c);
    }
    document.body.appendChild(layer);
    rainNode = layer;
    rainTimer = setTimeout(() => {
      layer.remove();
      if (rainNode === layer) rainNode = null;
    }, 3800);
  }
  function cookiePop(pill) {
    if (reduced()) return;
    const r = pill.getBoundingClientRect();
    const f = document.createElement('span');
    f.className = 'lb-cookie-pop';
    f.setAttribute('aria-hidden', 'true');
    f.textContent = '+1 🍪';
    f.style.left = `${r.left + r.width / 2}px`;
    f.style.top = `${r.top}px`;
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 700);
  }
  document.addEventListener('click', (e) => {
    const pill = e.target.closest?.('.lb-domain-pill--p');
    if (!pill || pill.closest('.lb-row') || !pill.closest('#lb-drawer-root, #lb-profile-slot')) return;
    cookiePop(pill);
    clearTimeout(cookieTimer);
    cookieTimer = setTimeout(() => (cookieTaps = 0), 2500);
    cookieTaps += 1;
    if (cookieTaps < 5) return;
    cookieTaps = 0;
    if (!fireOk('cookie')) return;
    cookieRain();
    show({ gif: 'emo-happy', text: pickLine('cookie'), id: 'cookie', side: 'left', ms: 4500 });
  });

  // Konami hint: a tiny 🎮 in the footer; tapping it reveals the code (doesn't spoil it unasked).
  function mountKonamiHint() {
    const footer = document.querySelector('.lb-footer');
    if (!footer || footer.querySelector('.lb-konami-hint')) return;
    const wrap = document.createElement('span');
    wrap.className = 'lb-konami-hint';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lb-konami-hint-btn';
    btn.textContent = '🎮';
    const text = document.createElement('span');
    text.className = 'lb-konami-hint-text';
    text.setAttribute('aria-live', 'polite');
    const label = () => {
      btn.setAttribute('aria-label', S().hintBtn);
      btn.title = S().hintBtn;
      if (wrap.classList.contains('is-open')) text.textContent = isTouchDevice() ? S().hintTouch : S().hintKeys;
    };
    btn.addEventListener('click', () => {
      wrap.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', wrap.classList.contains('is-open') ? 'true' : 'false');
      text.textContent = wrap.classList.contains('is-open') ? (isTouchDevice() ? S().hintTouch : S().hintKeys) : '';
    });
    btn.setAttribute('aria-expanded', 'false');
    wrap.append(btn, text);
    footer.appendChild(wrap);
    label();
    new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountKonamiHint, { once: true });
  else mountKonamiHint();

  return { onOwnProfileOpened, show };
}
