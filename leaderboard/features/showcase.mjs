// Showcase achievement: the player picks one unlocked, non-secret achievement to show next to their nickname.
// The choice travels beside the signed code as a separate `showcase: aXX` line (outside the HMAC);
// the backend honors it only on an accepted submission. Self-contained: owns its RU/EN strings.
import { CATALOG } from '../leaderboard-shared.mjs?v=20261209h';

const STORE_KEY = 'nwero_lb_showcase';
const BY_ID = new Map(CATALOG.map((ach) => [ach.id, ach]));

const STR = {
  ru: {
    title: 'Отображаемая ачивка',
    hint: 'Покажется рядом с ником после отправки кода. Секретные ачивки выбрать нельзя.',
    none: 'Не менять',
    noneTitle: 'Не менять отображаемую ачивку',
    current: (n) => `Выбрано: ${n}`,
    unset: 'Не выбрано',
    badge: (n) => `Отображаемая ачивка: ${n}`,
    badgeOpen: (n) => `Отображаемая ачивка: ${n} — открыть`,
    drawer: 'Витрина',
  },
  en: {
    title: 'Showcase achievement',
    hint: 'Shown next to your nickname after you submit the code. Secret achievements cannot be chosen.',
    none: 'Keep current',
    noneTitle: 'Keep the current showcase achievement',
    current: (n) => `Selected: ${n}`,
    unset: 'Not selected',
    badge: (n) => `Showcase achievement: ${n}`,
    badgeOpen: (n) => `Showcase achievement: ${n} — open`,
    drawer: 'Showcase',
  },
};

const strings = (lang) => (lang === 'en' ? STR.en : STR.ru);
const nameOf = (ach, lang) => (lang === 'en' && ach.name_en ? ach.name_en : ach.name);

/** True if `id` is a catalog, non-secret achievement the record has unlocked. */
export function isValidShowcase(id, unlockedIds) {
  const ach = typeof id === 'string' ? BY_ID.get(id) : null;
  return Boolean(ach && !ach.secret && Array.isArray(unlockedIds) && unlockedIds.includes(id));
}

/** Unlocked non-secret achievements, in catalog order. */
export function selectableAchievements(unlockedIds) {
  const set = new Set(unlockedIds || []);
  return CATALOG.filter((ach) => !ach.secret && set.has(ach.id));
}

export function loadSavedShowcase() {
  try {
    return localStorage.getItem(STORE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveShowcase(id) {
  try {
    if (id) localStorage.setItem(STORE_KEY, id);
    else localStorage.removeItem(STORE_KEY);
  } catch {
    /* storage unavailable */
  }
}

/** Initial choice for a record: saved selection if still valid, else the one already on the board, else none. */
export function initialShowcase(record, liveRecord) {
  const saved = loadSavedShowcase();
  if (isValidShowcase(saved, record?.a)) return saved;
  if (isValidShowcase(liveRecord?.sc, record?.a)) return liveRecord.sc;
  return '';
}

function sprite(ach, size) {
  const img = document.createElement('img');
  img.className = 'lb-pixel-art lb-sc-img';
  img.src = `./assets/icons/px-ach-${ach.id}.webp`;
  img.alt = '';
  img.width = size;
  img.height = size;
  img.loading = 'lazy';
  img.addEventListener('error', () => {
    const span = document.createElement('span');
    span.className = 'lb-ach-glyph';
    span.setAttribute('aria-hidden', 'true');
    span.textContent = ach.glyph || '🏆';
    img.replaceWith(span);
  });
  return img;
}

/**
 * Icon-grid selector for the profile card.
 * @param {{lang: string, record: {a: string[]}, selected: string, onChange: (id: string) => void}} opts
 */
export function buildShowcasePicker({ lang, record, selected = '', onChange }) {
  const s = strings(lang);
  let current = selected;
  const wrap = document.createElement('div');
  wrap.className = 'lb-sc-picker';
  wrap.dataset.testid = 'lb-showcase-picker';

  const head = document.createElement('div');
  head.className = 'lb-sc-head';
  const title = document.createElement('strong');
  title.className = 'lb-sc-title';
  title.textContent = s.title;
  const label = document.createElement('span');
  label.className = 'lb-sc-current';
  label.setAttribute('aria-live', 'polite');
  head.append(title, label);

  const grid = document.createElement('div');
  grid.className = 'lb-sc-grid';
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', s.title);

  const buttons = new Map();
  const refresh = () => {
    for (const [id, btn] of buttons) btn.setAttribute('aria-pressed', id === current ? 'true' : 'false');
    const ach = BY_ID.get(current);
    label.textContent = ach ? s.current(nameOf(ach, lang)) : s.unset;
  };
  const choose = (id) => {
    current = id;
    saveShowcase(id);
    refresh();
    if (typeof onChange === 'function') onChange(id);
  };

  const noneBtn = document.createElement('button');
  noneBtn.type = 'button';
  noneBtn.className = 'lb-sc-opt lb-sc-opt--none';
  noneBtn.textContent = s.none;
  noneBtn.title = s.noneTitle;
  noneBtn.addEventListener('click', () => choose(''));
  buttons.set('', noneBtn);
  grid.append(noneBtn);

  for (const ach of selectableAchievements(record?.a)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lb-sc-opt';
    btn.dataset.id = ach.id;
    const name = nameOf(ach, lang);
    btn.title = name;
    btn.setAttribute('aria-label', name);
    btn.append(sprite(ach, 28));
    btn.addEventListener('click', () => choose(ach.id));
    buttons.set(ach.id, btn);
    grid.append(btn);
  }

  const hint = document.createElement('p');
  hint.className = 'lb-sc-hint';
  hint.textContent = s.hint;

  wrap.append(head, grid, hint);
  refresh();
  return wrap;
}

/** Small icon for table rows / drawer header, or null when the record has no valid showcase. */
export function buildShowcaseBadge(rec, { lang, size = 18, extraClass = '', onOpen = null } = {}) {
  if (!rec || !isValidShowcase(rec.sc, rec.a)) return null;
  const ach = BY_ID.get(rec.sc);
  const name = nameOf(ach, lang);
  if (typeof onOpen === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `lb-sc-badge lb-sc-badge--btn${extraClass ? ` ${extraClass}` : ''}`;
    btn.title = name;
    btn.setAttribute('aria-label', strings(lang).badgeOpen(name));
    btn.dataset.testid = 'lb-showcase-badge';
    btn.append(sprite(ach, size));
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      onOpen(event, rec.sc);
    });
    // Enter/Space on the badge must not bubble to the row's own keydown activation.
    btn.addEventListener('keydown', (event) => event.stopPropagation());
    return btn;
  }
  const span = document.createElement('span');
  span.className = `lb-sc-badge${extraClass ? ` ${extraClass}` : ''}`;
  span.title = name;
  span.setAttribute('role', 'img');
  span.setAttribute('aria-label', strings(lang).badge(name));
  span.dataset.testid = 'lb-showcase-badge';
  span.append(sprite(ach, size));
  return span;
}

/** Append the showcase line to an email body. */
export function withShowcaseLine(body, id) {
  return id ? `${body}${body.endsWith('\n') ? '' : '\n'}showcase: ${id}\n` : body;
}
