// Onboarding helpers: "How to join" block + shareable profile deep links (#p=<pidHash>).
// Owns its RU/EN strings; every public function takes `lang`.

const GITHUB_URL = 'https://github.com/NweroAI/nwero-leaderboard/issues/new?template=leaderboard.yml';
const MAIL = 'achievementsnwero@gmail.com';
const MAIL_URL = `mailto:${MAIL}?subject=%5BLeaderboard%20Submission%5D%20Neuro`;
const SEEN_KEY = 'nwero_lb_join_seen';
const PID_RE = /^[0-9a-f]{16}$/;

const STR = {
  ru: {
    title: 'Как попасть в таблицу',
    toggleAria: 'Показать или скрыть инструкцию',
    steps: [
      'Откройте <b>Настройки → Лидерборд</b> в приложении Neuro и укажите никнейм.',
      'Нажмите <b>«Сгенерировать и скопировать код»</b>. Код одноразовый.',
      `Для <b>GitHub Issue</b> нужен вход в GitHub. Без аккаунта GitHub отправьте код на <code>${MAIL}</code>.`,
    ],
    github: 'Через GitHub (нужен вход)',
    email: 'Отправить по почте',
    share: 'Поделиться',
    shareAria: 'Поделиться ссылкой на профиль',
    copied: 'Ссылка скопирована',
    copyFail: 'Не удалось скопировать ссылку',
  },
  en: {
    title: 'How to join the leaderboard',
    toggleAria: 'Show or hide the instructions',
    steps: [
      'Open <b>Settings → Leaderboard</b> in the Neuro app and set a nickname.',
      'Press <b>"Generate and copy code"</b>. The code is single-use.',
      `Sign in to submit a <b>GitHub Issue</b>, or email the code to <code>${MAIL}</code> without a GitHub account.`,
    ],
    github: 'Via GitHub (sign-in required)',
    email: 'Send by email',
    share: 'Share',
    shareAria: 'Share a link to this profile',
    copied: 'Link copied',
    copyFail: 'Could not copy the link',
  },
};
const L = (lang) => STR[lang === 'en' ? 'en' : 'ru'];

const STEP_ICONS = ['a49', 'a42', 'a17'];

// ---------------------------------------------------------------- storage
function storageGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function storageSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // storage unavailable (private mode etc.) - the block then simply stays expanded.
  }
}

// ---------------------------------------------------------------- how to join
let joinOpen = null; // decided on the first render; kept across re-renders (language switch)

export function renderOnboarding(lang, onEmailClick) {
  const slot = document.getElementById('lb-onboarding-slot');
  if (!slot) return;
  if (joinOpen === null) {
    joinOpen = storageGet(SEEN_KEY) !== '1'; // first visit -> expanded
    storageSet(SEEN_KEY, '1');
  }
  const tr = L(lang);

  const card = document.createElement('section');
  card.className = 'lb-join';
  card.dataset.testid = 'lb-onboarding';

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'lb-join-toggle';
  toggle.id = 'lb-join-toggle';
  toggle.setAttribute('aria-controls', 'lb-join-body');
  toggle.setAttribute('aria-label', tr.toggleAria);
  const label = document.createElement('span');
  label.className = 'lb-join-title';
  label.textContent = tr.title;
  const chevron = document.createElement('span');
  chevron.className = 'lb-join-chevron';
  chevron.setAttribute('aria-hidden', 'true');
  toggle.append(label, chevron);

  const body = document.createElement('div');
  body.className = 'lb-join-body';
  body.id = 'lb-join-body';

  const ol = document.createElement('ol');
  ol.className = 'lb-join-steps';
  tr.steps.forEach((html, i) => {
    const li = document.createElement('li');
    li.className = 'lb-join-step';
    const num = document.createElement('span');
    num.className = 'lb-join-num';
    num.textContent = String(i + 1);
    const img = document.createElement('img');
    img.className = 'lb-join-icon';
    img.src = `./assets/icons/px-ach-${STEP_ICONS[i]}.webp`;
    img.alt = '';
    img.width = 32;
    img.height = 32;
    const text = document.createElement('span');
    text.className = 'lb-join-text';
    text.innerHTML = html; // static module-owned strings only
    li.append(num, img, text);
    ol.appendChild(li);
  });

  const actions = document.createElement('div');
  actions.className = 'lb-join-actions';
  const gh = document.createElement('a');
  gh.className = 'lb-btn lb-btn--primary lb-btn--github lb-btn--sm';
  gh.href = GITHUB_URL;
  gh.target = '_blank';
  gh.rel = 'noopener noreferrer';
  gh.textContent = tr.github;
  const mail = document.createElement('a');
  mail.className = 'lb-btn lb-btn--ghost lb-btn--sm';
  mail.href = MAIL_URL;
  mail.textContent = tr.email;
  if (onEmailClick) mail.addEventListener('click', onEmailClick);
  actions.append(gh, mail);
  body.append(ol, actions);

  const apply = () => {
    toggle.setAttribute('aria-expanded', joinOpen ? 'true' : 'false');
    body.hidden = !joinOpen;
    card.dataset.open = joinOpen ? 'true' : 'false';
  };
  toggle.addEventListener('click', () => {
    joinOpen = !joinOpen;
    apply();
  });
  apply();
  revealJoin = () => {
    joinOpen = true;
    apply();
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    toggle.focus({ preventScroll: true });
  };

  card.append(toggle, body);
  slot.replaceChildren(card);
}

let revealJoin = null;
/** Expand the "How to join" block and scroll to it (used by the bottom CTA link). */
export function revealOnboarding() {
  if (revealJoin) revealJoin();
}

// ---------------------------------------------------------------- deep links
export function parseProfileHash(hash = window.location.hash) {
  const m = /^#p=([0-9a-fA-F]{16})$/.exec(hash || '');
  const pid = m ? m[1].toLowerCase() : '';
  return PID_RE.test(pid) ? pid : null;
}

export function buildShareUrl(pidHash) {
  const u = new URL(window.location.href);
  u.hash = `p=${pidHash}`;
  return u.toString();
}

/** Keep the URL hash in sync with the open drawer (null clears our `#p=` only). */
export function syncProfileHash(pidHash) {
  try {
    const cur = parseProfileHash();
    if (pidHash) {
      if (cur === pidHash) return;
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#p=${pidHash}`);
    } else if (/^#p=/.test(window.location.hash)) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
  } catch {
    // history API unavailable - ignore.
  }
}

let hooks = null;
let initialDone = false;
let listening = false;

function applyHash() {
  if (!hooks) return;
  const pid = parseProfileHash();
  const open = hooks.getOpenPid();
  if (pid) {
    if (pid !== open && hooks.hasRecord(pid)) hooks.open(pid);
  } else if (open && !hooks.isCustomOpen()) {
    hooks.close();
  }
}

/**
 * Call after every data load. Registers the hashchange listener once and
 * opens the drawer for `#p=<pidHash>` on the first data load (call only once records exist).
 * hooks: {hasRecord(pid), open(pid), close(), getOpenPid(), isCustomOpen()}
 */
export function initDeepLinks(h) {
  hooks = h;
  if (!listening) {
    listening = true;
    window.addEventListener('hashchange', applyHash);
    // Safari may deliver only popstate for fragment-only history traversal; applyHash is idempotent.
    window.addEventListener('popstate', applyHash);
  }
  if (!initialDone) {
    initialDone = true; // an unknown pidHash is simply ignored
    const pid = parseProfileHash();
    if (pid && h.hasRecord(pid)) h.open(pid);
  }
}

// ---------------------------------------------------------------- share button
let toastTimer = 0;
function showToast(text) {
  let t = document.getElementById('lb-share-toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'lb-share-toast';
    t.className = 'lb-share-toast';
    t.setAttribute('role', 'status');
    t.setAttribute('aria-live', 'polite');
    document.body.appendChild(t);
  }
  t.textContent = text;
  t.dataset.show = 'true';
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    t.dataset.show = 'false';
  }, 2200);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export async function shareProfileLink(pidHash, lang, nick = '') {
  const tr = L(lang);
  const url = buildShareUrl(pidHash);
  const isMobile = window.matchMedia?.('(pointer: coarse)').matches;
  if (isMobile && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: nick || document.title, url });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return; // user dismissed the sheet
    }
  }
  showToast((await copyText(url)) ? tr.copied : tr.copyFail);
}

/** Header button for the profile drawer. */
export function createShareButton(pidHash, lang, nick = '') {
  const tr = L(lang);
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'lb-btn lb-btn--sm lb-drawer-share';
  b.dataset.testid = 'lb-drawer-share';
  b.setAttribute('aria-label', tr.shareAria);
  b.textContent = tr.share;
  b.addEventListener('click', () => void shareProfileLink(pidHash, lang, nick));
  return b;
}
