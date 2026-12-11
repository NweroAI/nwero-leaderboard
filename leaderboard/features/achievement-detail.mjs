/**
 * Expandable achievement plate for the player profile drawer.
 *
 * Usage (app.js): bindAchievementDetail(sectionNodes, { rec, rarityMap, isOwnProfile, lang, catalog,
 * resolveUnlockedLevel, achievementPoints }) after the drawer's achievement grids are built, and
 * resetAchievementDetail() when the drawer closes.
 *
 * Secret masking: a card with data-masked="true" is rendered as a generic mystery plate; the catalog
 * entry (name, quote, icon) of a masked secret is never read.
 */

import { computeNextGoals } from './next-goals.mjs?v=20261211a';

const STR = {
  ru: {
    mysteryName: 'Секретная ачивка',
    mysteryOwn: 'Ещё не открыта. Подсказок не будет — Neuro любит сюрпризы.',
    mysteryOther: 'Секреты других игроков скрыты, даже открытые.',
    unlocked: 'Открыта',
    locked: 'Закрыта',
    notYet: 'Ещё не открыта',
    notYetLeft: (n) => `Ещё не открыта — осталось ${n}`,
    points: 'Очки',
    levels: 'Уровни',
    level: 'Уровень',
    rarity: (p) => `Есть у ${p}% игроков`,
    rarityNone: 'Пока ни у кого нет',
    rare: 'Редкая',
    legendary: 'Легендарная',
    close: 'Свернуть',
    region: (n) => `Подробности: ${n}`,
    open: (n) => `${n}: показать подробности`,
  },
  en: {
    mysteryName: 'Secret achievement',
    mysteryOwn: 'Not unlocked yet. No hints — Neuro likes surprises.',
    mysteryOther: "Other players' secrets stay hidden, even unlocked ones.",
    unlocked: 'Unlocked',
    locked: 'Locked',
    notYet: 'Not unlocked yet',
    notYetLeft: (n) => `Not unlocked yet — ${n} to go`,
    points: 'Points',
    levels: 'Levels',
    level: 'Level',
    rarity: (p) => `${p}% of players have it`,
    rarityNone: 'Nobody has it yet',
    rare: 'Rare',
    legendary: 'Legendary',
    close: 'Collapse',
    region: (n) => `Details: ${n}`,
    open: (n) => `${n}: show details`,
  },
};

const NEURO = './assets/neuro/';
const GIFS = {
  unlocked: ['emo-happy', 'mood-cheerful', 'mood-content'],
  locked: ['emo-curious', 'emo-question', 'mood-thinking'],
  rare: ['mood-fired', 'emo-surprised'],
  sleep: ['mood-sleeping'],
  mystery: ['mood-thinking', 'emo-question'],
};
const SLEEP_RE = /sleep|night|alone|asleep|сон|ноч|покое|спит/i;

let openKey = null; // `${pidHash}:${achId}`
let active = null; // { li, button, plate, key }
let escInstalled = false;
let boundPid = ''; // pid of the drawer the grids were last bound for
let pending = null; // { key } plate to open (animated) on the next bind

function prefersReducedMotion() {
  return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function revealPlate(plate, button) {
  const run = () => {
    if (!plate.isConnected) return;
    plate.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };
  requestAnimationFrame(run);
  // The drawer slides in on first open; re-run once it has settled (no-op when already in view).
  setTimeout(run, 420);
  if (button?.isConnected) button.focus({ preventScroll: true });
}

/**
 * Open (with animation) the plate of one achievement in a player's drawer, scroll it into view and
 * focus its card button. Works before the drawer is bound (opens on next bind) or while it is open.
 * @param {{showAll?: () => void}} [opts] showAll switches the drawer filter to "all" and re-renders
 */
export function requestAchievementPlate(pidHash, achId, { showAll } = {}) {
  if (!pidHash || !achId) return;
  const key = `${pidHash}:${achId}`;
  const find = () =>
    boundPid === pidHash
      ? document.querySelector(`.lb-drawer li.lb-ach-card[data-ach-id="${CSS.escape(achId)}"]`)
      : null;
  let card = find();
  if (!card && boundPid === pidHash && typeof showAll === 'function') {
    pending = { key };
    showAll(); // re-render consumes `pending` during bind
    if (!pending) return;
    pending = null;
    card = find();
  }
  if (!card) {
    pending = { key };
    return;
  }
  const button = card.querySelector(':scope > button.lb-ach-hit');
  if (!button) return;
  if (active && active.key === key) revealPlate(active.plate, button);
  else {
    pending = { key };
    button.click(); // click handler consumes `pending`
    pending = null;
  }
}

function h(tag, props, ...kids) {
  const node = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'className') node.className = v;
      else if (k === 'dataset') Object.assign(node.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
      else node.setAttribute(k, v === true ? '' : String(v));
    }
  }
  for (const kid of kids) {
    if (kid == null || kid === false) continue;
    node.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return node;
}

function hashStr(s) {
  let x = 0;
  for (let i = 0; i < s.length; i += 1) x = (x * 31 + s.charCodeAt(i)) >>> 0;
  return x;
}

function pickGif(list, id) {
  return `${NEURO}${list[hashStr(id) % list.length]}.gif`;
}

/**
 * Run a DOM change (collapse/insert plates) and keep `li` at the same on-screen position inside its
 * scroll container, so the tapped card never jumps when a plate above it collapses.
 */
function keepAnchored(li, fn) {
  const sc = li.isConnected ? li.closest('.lb-drawer-body') : null;
  if (!sc) {
    fn();
    return;
  }
  const top0 = li.getBoundingClientRect().top;
  fn();
  const d = li.getBoundingClientRect().top - top0;
  if (Math.abs(d) >= 0.5) sc.scrollTop += d;
}

/** Scroll the drawer only if the plate is cut off, and only as far as needed (card stays visible). */
function revealMinimal(li, plate) {
  const sc = li.closest('.lb-drawer-body');
  if (!sc || !plate.isConnected) return;
  const sr = sc.getBoundingClientRect();
  const pr = plate.getBoundingClientRect();
  const cr = li.getBoundingClientRect();
  const pad = 8;
  let delta = 0;
  if (pr.bottom > sr.bottom - pad) delta = Math.min(pr.bottom - sr.bottom + pad, cr.top - sr.top - pad);
  else if (pr.top < sr.top + pad) delta = pr.top - sr.top - pad;
  if (delta > 0.5 || delta < -0.5) {
    sc.scrollBy({ top: delta, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }
}

function collapse({ focus = false } = {}) {
  if (!active) {
    openKey = null;
    return;
  }
  const { li, button, plate } = active;
  plate.remove();
  li.parentElement?.classList.remove('lb-ach-grid--plate');
  button.setAttribute('aria-expanded', 'false');
  li.classList.remove('is-expanded');
  active = null;
  openKey = null;
  if (focus && button.isConnected) button.focus({ preventScroll: true });
}

function installEsc() {
  if (escInstalled) return;
  escInstalled = true;
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || !active || !active.plate.isConnected) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      collapse({ focus: true });
    },
    true
  );
}

function goalRemaining(rec, isOwnProfile, id) {
  try {
    return computeNextGoals(rec, { isOwnProfile, limit: 999 }).find((g) => g.id === id)?.remaining || 0;
  } catch {
    return 0;
  }
}

function buildPlate(info, s, instant) {
  const { ach, masked, unlocked, level, pts, rarity, isOwnProfile, lang, condText, remaining } = info;
  const tier = rarity?.tier || 'common';
  const pct = rarity ? rarity.pct : 0;
  const count = rarity ? rarity.count : 0;
  const rawPct = rarity ? rarity.rawPct : 0;
  const levels = !masked && ach.levels ? ach.levels : [];

  const name = masked ? s.mysteryName : lang === 'en' && ach.name_en ? ach.name_en : ach.name;
  const cond = masked
    ? isOwnProfile
      ? s.mysteryOwn
      : s.mysteryOther
    : condText ||
      (lang === 'en' && ach.cond_en ? ach.cond_en : ach.cond || ach.condition);

  let iconNode;
  if (masked) {
    iconNode = h('span', { className: 'lb-ach-plate-glyph', 'aria-hidden': 'true' }, '❓');
  } else {
    iconNode = h('img', {
      className: 'lb-ach-plate-icon lb-pixel-art',
      src: `./assets/icons/px-ach-${ach.id}.webp`,
      alt: '',
      width: 96,
      height: 96,
      decoding: 'async',
    });
  }

  const badges = [
    h(
      'span',
      { className: `lb-ach-plate-state ${unlocked ? 'is-on' : 'is-off'}` },
      unlocked ? s.unlocked : s.locked
    ),
  ];
  if (count > 0 && rawPct <= 5) {
    badges.push(h('span', { className: 'lb-ach-plate-rarity lb-ach-plate-rarity--legendary' }, s.legendary));
  } else if (count > 0 && rawPct <= 25) {
    badges.push(h('span', { className: 'lb-ach-plate-rarity lb-ach-plate-rarity--rare' }, s.rare));
  }

  const stats = h(
    'div',
    { className: 'lb-ach-plate-stats' },
    h(
      'span',
      { className: 'lb-ach-plate-stat' },
      `${s.points}: `,
      h('b', null, `+${pts}`)
    ),
    h('span', { className: 'lb-ach-plate-stat' }, count > 0 ? s.rarity(pct) : s.rarityNone)
  );

  let levelsNode = null;
  if (levels.length > 0) {
    levelsNode = h(
      'div',
      { className: 'lb-ach-plate-levels' },
      h('span', { className: 'lb-ach-plate-levels-label' }, s.levels),
      h(
        'ol',
        { className: 'lb-ach-plate-level-list' },
        ...levels.map((thr, i) => {
          const n = i + 1;
          const cls = n < level ? 'is-done' : n === level ? 'is-current' : '';
          return h(
            'li',
            {
              className: `lb-ach-plate-level ${cls}`.trim(),
              'aria-current': n === level ? 'true' : null,
              title: `${s.level} ${n}`,
            },
            h('i', null, `${n}`),
            h('span', null, new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'ru-RU').format(thr))
          );
        })
      )
    );
  }

  // Neuro reaction gif: created here, i.e. only when the plate opens.
  let gifList = unlocked ? GIFS.unlocked : GIFS.locked;
  if (masked) gifList = GIFS.mystery;
  else if (SLEEP_RE.test(`${ach.cond_en || ''} ${ach.cond || ''} ${ach.about_en || ''}`)) gifList = GIFS.sleep;
  else if (unlocked && count > 0 && rawPct <= 25) gifList = GIFS.rare;
  const gif = h('img', {
    className: 'lb-ach-plate-neuro',
    src: pickGif(gifList, masked ? 'secret' : ach.id),
    alt: '',
    width: 56,
    height: 56,
    loading: 'lazy',
    decoding: 'async',
    'aria-hidden': 'true',
  });

  return h(
    'li',
    {
      className: `lb-ach-plate lb-ach-plate--${tier}${unlocked ? ' is-unlocked' : ' is-locked'}${
        instant ? ' is-instant' : ''
      }`,
      role: 'region',
      'aria-label': s.region(name),
      dataset: { achPlate: masked ? 'masked' : ach.id, testid: 'lb-ach-plate' },
    },
    h(
      'div',
      { className: 'lb-ach-plate-inner' },
      h('div', { className: 'lb-ach-plate-hero' }, h('span', { className: 'lb-ach-plate-shine' }), iconNode),
      h(
        'div',
        { className: 'lb-ach-plate-body' },
        h('h4', { className: 'lb-ach-plate-name' }, name),
        h('div', { className: 'lb-ach-plate-badges' }, ...badges),
        h('p', { className: 'lb-ach-plate-cond' }, cond),
        !masked && !unlocked
          ? h('p', { className: 'lb-ach-plate-notyet' }, remaining > 0 ? s.notYetLeft(remaining) : s.notYet)
          : null,
        !masked && ach.quote && lang !== 'en' ? h('blockquote', { className: 'lb-ach-plate-quote' }, ach.quote) : null, // quotes exist only in Russian
        stats,
        levelsNode
      ),
      gif
    )
  );
}

/**
 * @param {Iterable<Element>} roots sections (or any elements) containing .lb-ach-grid lists
 */
export function bindAchievementDetail(roots, ctx) {
  const { rec, rarityMap = {}, isOwnProfile = false, lang = 'ru', catalog = [] } = ctx;
  const s = STR[lang] || STR.ru;
  const byId = new Map(catalog.map((a) => [a.id, a]));
  const unlockedSet = new Set(rec?.a || []);
  const pid = rec?.pidHash || rec?.u || '';
  installEsc();
  boundPid = pid;

  if (active && !active.plate.isConnected) active = null; // drawer re-rendered: old DOM is gone
  if (openKey && !openKey.startsWith(`${pid}:`)) openKey = null; // other player

  for (const root of roots) {
    if (!root?.querySelectorAll) continue;
    for (const ul of root.querySelectorAll('.lb-ach-grid')) {
      for (const li of ul.querySelectorAll(':scope > li.lb-ach-card[data-ach-id]')) {
        const id = li.dataset.achId;
        const ach = byId.get(id);
        if (!ach) continue;
        const masked = li.dataset.masked === 'true';
        const unlocked = unlockedSet.has(id);
        const nameText = masked ? s.mysteryName : lang === 'en' && ach.name_en ? ach.name_en : ach.name;
        const key = `${pid}:${id}`;
        const plateId = `lb-ach-plate-${id}`;

        const button = h('button', {
          type: 'button',
          className: 'lb-ach-hit',
          'aria-label': s.open(nameText),
          'aria-expanded': 'false',
          'aria-controls': plateId,
        });
        li.classList.add('lb-ach-card--expandable');
        li.append(button);

        const openInner = (instant, requested = false) => {
          if (active) collapse();
          let level = 0;
          if (unlocked && !masked && ach.levels?.length) {
            try {
              level = ctx.resolveUnlockedLevel(ach, true, rec.lv);
            } catch {
              level = 1;
            }
          }
          const lvlForPts = ach.levels?.length && unlocked ? level : 1; // locked: points for unlocking
          let pts = 0;
          try {
            pts = ctx.achievementPoints(ach, lvlForPts);
          } catch {
            pts = 0;
          }
          const plate = buildPlate(
            {
              ach,
              masked,
              unlocked,
              level,
              pts,
              rarity: rarityMap[id],
              isOwnProfile,
              lang,
              remaining: unlocked || masked ? 0 : goalRemaining(rec, isOwnProfile, id),
              // Same text the card shows (incl. the level threshold), so plate and card never disagree.
              condText: masked ? '' : li.querySelector('.lb-ach-cond')?.textContent?.trim() || '',
            },
            s,
            instant
          );
          plate.id = plateId;
          // Insert after the card; dense packing lets the card's right neighbour fill the row above.
          li.after(plate);
          ul.classList.add('lb-ach-grid--plate');
          li.classList.add('is-expanded');
          button.setAttribute('aria-expanded', 'true');
          active = { li, button, plate, key };
          openKey = key;
          if (requested) {
            revealPlate(plate, button);
          }
        };

        const open = (instant, requested = false) => {
          keepAnchored(li, () => openInner(instant, requested));
          // Tapped card is pinned in place; only nudge the drawer if the new plate is cut off.
          if (!instant && !requested && active) {
            const { plate } = active;
            requestAnimationFrame(() => revealMinimal(li, plate));
          }
        };

        button.addEventListener('click', () => {
          if (active && active.key === key) keepAnchored(li, () => collapse());
          else if (pending && pending.key === key) {
            pending = null;
            open(false, true);
          } else open(false);
        });

        if (pending && pending.key === key) {
          pending = null;
          open(false, true);
        } else if (openKey === key) open(true);
      }
    }
  }
  if (pending && pending.key.startsWith(`${pid}:`)) pending = null; // card not in this render
}

export function resetAchievementDetail() {
  if (active) {
    active.plate.remove();
  }
  active = null;
  openKey = null;
  pending = null;
  boundPid = '';
}
