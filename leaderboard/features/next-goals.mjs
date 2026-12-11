// "Next goals" — locked achievements / next levels closest to completion.
// Pure logic (computeNextGoals) + small DOM renderer (renderNextGoals). Owns its RU/EN strings.

import { CATALOG } from '../leaderboard-shared.mjs?v=20261211a';

// Which record counter drives which multi-level achievement (see core leaderboard_codec.validate_payload).
const STAT_BY_ACH = Object.freeze({ a01: 'k', a02: 'm', a12: 'd' });
const META_IDS = new Set(['a50', 'a51']);

const STRINGS = {
  ru: {
    title: 'Ближайшие цели',
    left: (n) => `осталось ${n}`,
    level: (n) => `уровень ${n}`,
    aria: (name, cur, target) => `${name}: ${cur} из ${target}`,
    open: (name) => `Открыть ачивку «${name}»`,
  },
  en: {
    title: 'Next goals',
    left: (n) => `${n} to go`,
    level: (n) => `level ${n}`,
    aria: (name, cur, target) => `${name}: ${cur} of ${target}`,
    open: (name) => `Open achievement “${name}”`,
  },
};

function toCount(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

/**
 * @param {object} rec record {a:string[], lv:object, m,k,d}
 * @param {{isOwnProfile?:boolean, limit?:number, catalog?:readonly object[]}} [opts]
 * @returns {Array<{id:string, kind:'unlock'|'level', level:number, current:number, target:number, remaining:number, ratio:number}>}
 */
export function computeNextGoals(rec, { isOwnProfile = false, limit = 3, catalog = CATALOG } = {}) {
  if (!rec || !Array.isArray(rec.a)) return [];
  const unlocked = new Set(rec.a);
  const lv = rec.lv && typeof rec.lv === 'object' ? rec.lv : {};
  const goals = [];

  const push = (ach, current, target, level, kind) => {
    const remaining = target - current;
    if (!(target > 0) || remaining <= 0) return;
    goals.push({ id: ach.id, kind, level, current, target, remaining, ratio: current / target });
  };

  // Multi-level achievements, with the "level" number being the NEXT level to reach.
  const stepGoal = (ach, current) => {
    const levels = ach.levels;
    if (!levels.length) return;
    const isUn = unlocked.has(ach.id);
    const cur = isUn ? Math.min(Math.max(Number(lv[ach.id]) || 1, 1), levels.length) : 0;
    if (cur >= levels.length) return; // maxed
    push(ach, current, levels[cur], cur + 1, isUn ? 'level' : 'unlock');
  };

  for (const ach of catalog) {
    if (ach.secret) continue; // secrets are never suggested (their conditions stay hidden)
    if (STAT_BY_ACH[ach.id]) {
      stepGoal(ach, toCount(rec[STAT_BY_ACH[ach.id]]));
    } else if (ach.id === 'a50' && isOwnProfile) {
      // Collector counts every non-meta achievement, secrets included -> only safe on one's own profile.
      stepGoal(ach, rec.a.filter((id) => !META_IDS.has(id)).length);
    } else if (ach.id === 'a51' && !unlocked.has('a51')) {
      const needed = catalog.filter((a) => !a.secret && a.id !== 'a51');
      const have = needed.filter((a) => unlocked.has(a.id)).length;
      push(ach, have, needed.length, 1, 'unlock');
    }
  }

  goals.sort((x, y) => y.ratio - x.ratio || x.remaining - y.remaining || x.id.localeCompare(y.id));
  return goals.slice(0, Math.max(0, limit));
}

/**
 * Build the section node, or null when there are no goals.
 * @param {object} rec
 * @param {{lang?:'ru'|'en', isOwnProfile?:boolean, titleOf?:(ach:object)=>string, iconBase?:string}} [opts]
 */
export function renderNextGoals(rec, { lang = 'ru', isOwnProfile = false, titleOf, onOpen, iconBase = './assets/icons' } = {}) {
  const goals = computeNextGoals(rec, { isOwnProfile });
  if (goals.length === 0) return null;
  const tr = STRINGS[lang === 'en' ? 'en' : 'ru'];
  const byId = new Map(CATALOG.map((a) => [a.id, a]));
  const mk = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };

  const section = mk('section', 'lb-goals');
  section.dataset.testid = 'lb-next-goals';
  section.setAttribute('aria-label', tr.title);
  section.appendChild(mk('h3', 'lb-goals-title', tr.title));
  const list = mk('ul', 'lb-goals-list');

  for (const g of goals) {
    const ach = byId.get(g.id);
    const name = titleOf ? titleOf(ach) : lang === 'en' && ach.name_en ? ach.name_en : ach.name;
    const li = mk('li', 'lb-goal-item');
    const row = mk('button', 'lb-goal');
    row.type = 'button';
    row.dataset.achId = g.id;
    row.setAttribute('aria-label', `${tr.open(name)}, ${tr.left(g.remaining)}`);
    if (typeof onOpen === 'function') row.addEventListener('click', () => onOpen(g.id, g));
    const icon = document.createElement('img');
    icon.className = 'lb-goal-icon';
    icon.src = `${iconBase}/px-ach-${g.id}.webp`;
    icon.alt = '';
    icon.width = 28;
    icon.height = 28;
    icon.loading = 'lazy';
    const body = mk('div', 'lb-goal-body');
    const head = mk('div', 'lb-goal-head');
    head.appendChild(mk('span', 'lb-goal-name', name));
    if (g.kind === 'level') head.appendChild(mk('span', 'lb-goal-tag', tr.level(g.level)));
    head.appendChild(mk('span', 'lb-goal-left', tr.left(g.remaining)));
    const bar = mk('div', 'lb-goal-bar');
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', String(g.target));
    bar.setAttribute('aria-valuenow', String(g.current));
    bar.setAttribute('aria-label', tr.aria(name, g.current, g.target));
    const fill = mk('span', 'lb-goal-fill');
    fill.style.width = `${Math.max(2, Math.min(100, Math.round(g.ratio * 100)))}%`;
    bar.appendChild(fill);
    body.append(head, bar, mk('span', 'lb-goal-count', `${g.current} / ${g.target}`));
    row.append(icon, body);
    li.appendChild(row);
    list.appendChild(li);
  }
  section.appendChild(list);
  return section;
}
