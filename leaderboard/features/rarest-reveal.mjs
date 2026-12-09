// Rarest public achievement — cinematic reveal (pixel spotlight, rays, shockwave, particle burst).
// Opened from the «Редчайшая публичная ачивка» stats card. Pure DOM, no dependencies.

const STR = {
  ru: {
    kicker: 'Редчайшая ачивка',
    tierLegendary: 'Легендарная',
    tierRare: 'Редкая',
    tierUncommon: 'Необычная',
    have: (pct, n) => `Есть у ${pct}% игроков · ${n} ${plural(n, ['игрок', 'игрока', 'игроков'])}`,
    holders: 'Открыли',
    more: (n) => `и ещё ${n}`,
    close: 'Закрыть',
    hint: 'Нажмите, чтобы открыть',
    dialog: (name) => `Редчайшая ачивка: ${name}`,
    points: 'Очки',
  },
  en: {
    kicker: 'Rarest achievement',
    tierLegendary: 'Legendary',
    tierRare: 'Rare',
    tierUncommon: 'Uncommon',
    have: (pct, n) => `Unlocked by ${pct}% of players · ${n} ${n === 1 ? 'player' : 'players'}`,
    holders: 'Unlocked by',
    more: (n) => `and ${n} more`,
    close: 'Close',
    hint: 'Tap to reveal',
    dialog: (name) => `Rarest achievement: ${name}`,
    points: 'Points',
  },
};

function plural(n, forms) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return forms[0];
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1];
  return forms[2];
}

const s = (lang) => STR[lang] || STR.ru;

function h(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'className') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'style' && typeof v === 'object') {
      for (const [sk, sv] of Object.entries(v)) {
        if (sk.startsWith('--')) n.style.setProperty(sk, String(sv));
        else n.style[sk] = sv;
      }
    }
    else n.setAttribute(k, v === true ? '' : String(v));
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    n.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return n;
}

const reduced = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

let openState = null;

/** Small hint line for the stats card. */
export function rarestHint(lang) {
  return h('span', { className: 'lb-rr-hint', 'aria-hidden': 'true' }, `✦ ${s(lang).hint}`);
}

/**
 * Open the reveal.
 * @param {object} o
 * @param {object} o.ach catalog entry (non-secret)
 * @param {string} o.name localized name
 * @param {string} o.condition localized condition
 * @param {number} o.pct
 * @param {number} o.count
 * @param {number} o.points
 * @param {{u:string,pidHash:string}[]} o.holders
 * @param {string} o.lang
 * @param {(pidHash:string, trigger:Element)=>void} o.onOpenPlayer
 * @param {Element} [o.trigger]
 */
export function openRarestReveal(o) {
  closeRarestReveal(false);
  const t = s(o.lang);
  const tier = o.pct <= 5 ? t.tierLegendary : o.pct <= 25 ? t.tierRare : t.tierUncommon;
  const tierKey = o.pct <= 5 ? 'legendary' : o.pct <= 25 ? 'rare' : 'uncommon';

  const burst = h('div', { className: 'lb-rr-burst', 'aria-hidden': 'true' });
  if (!reduced()) {
    const colors = ['#f0d48a', '#ffe9a8', '#caa8ee', '#b98ce6', '#ffffff'];
    for (let i = 0; i < 36; i += 1) {
      const a = (Math.PI * 2 * i) / 36 + Math.random() * 0.2;
      const d = 90 + Math.random() * 120;
      const size = 4 + Math.round(Math.random() * 2) * 2;
      burst.append(
        h('i', {
          style: {
            '--dx': `${Math.cos(a) * d}px`,
            '--dy': `${Math.sin(a) * d}px`,
            '--delay': `${520 + Math.random() * 120}ms`,
            width: `${size}px`,
            height: `${size}px`,
            background: colors[i % colors.length],
          },
        })
      );
    }
  }

  const holders = (o.holders || []).slice(0, 5);
  const extra = Math.max(0, (o.holders || []).length - holders.length);

  const closeBtn = h(
    'button',
    { type: 'button', className: 'lb-rr-close', 'aria-label': t.close, onClick: () => closeRarestReveal(true) },
    '✕'
  );

  const neuro = h('img', {
    className: 'lb-rr-neuro lb-pixel-art',
    src: './assets/neuro/mood-fired.gif',
    alt: '',
    width: 72,
    height: 72,
    loading: 'lazy',
    'aria-hidden': 'true',
  });

  const card = h(
    'div',
    {
      className: `lb-rr-card lb-rr--${tierKey}`,
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': t.dialog(o.name),
      onClick: (e) => e.stopPropagation(),
    },
    closeBtn,
    h('div', { className: 'lb-rr-kicker' }, `✦ ${t.kicker} ✦`),
    h(
      'div',
      { className: 'lb-rr-stage' },
      h('div', { className: 'lb-rr-rays', 'aria-hidden': 'true' }),
      h('div', { className: 'lb-rr-glow', 'aria-hidden': 'true' }),
      h('div', { className: 'lb-rr-ring', 'aria-hidden': 'true' }),
      h('div', { className: 'lb-rr-ring lb-rr-ring--2', 'aria-hidden': 'true' }),
      burst,
      h(
        'div',
        { className: 'lb-rr-icon' },
        h('img', {
          className: 'lb-pixel-art',
          src: `./assets/icons/px-ach-${o.ach.id}.webp`,
          alt: '',
          width: 128,
          height: 128,
        }),
        h('span', { className: 'lb-rr-shine', 'aria-hidden': 'true' })
      )
    ),
    h('div', { className: 'lb-rr-tier' }, tier),
    h('h2', { className: 'lb-rr-name' }, ...[...o.name].map((ch, i) => h('span', { style: { '--i': i } }, ch))),
    h('p', { className: 'lb-rr-cond' }, o.condition),
    o.ach.quote && o.lang !== 'en' ? h('blockquote', { className: 'lb-rr-quote' }, o.ach.quote) : null,
    h(
      'div',
      { className: 'lb-rr-stats' },
      h('span', { className: 'lb-rr-rate' }, t.have(o.pct, o.count)),
      Number.isFinite(o.points) ? h('span', { className: 'lb-rr-pts' }, `${t.points}: +${o.points}`) : null
    ),
    holders.length
      ? h(
          'div',
          { className: 'lb-rr-holders' },
          h('span', { className: 'lb-rr-holders-label' }, t.holders),
          ...holders.map((p) =>
            h(
              'button',
              {
                type: 'button',
                className: 'lb-rr-holder',
                onClick: (e) => {
                  closeRarestReveal(false);
                  o.onOpenPlayer?.(p.pidHash, e.currentTarget);
                },
              },
              p.u
            )
          ),
          extra ? h('span', { className: 'lb-rr-more' }, t.more(extra)) : null
        )
      : null,
    neuro
  );

  const root = h(
    'div',
    { className: 'lb-rr-backdrop', onClick: () => closeRarestReveal(true) },
    h('div', { className: 'lb-rr-flash', 'aria-hidden': 'true' }),
    card
  );

  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeRarestReveal(true);
    } else if (e.key === 'Tab') {
      // keep focus inside the dialog
      const f = [...card.querySelectorAll('button')];
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  const prevOverflow = [document.documentElement.style.overflow, document.body.style.overflow];
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', onKey, true);
  document.body.append(root);
  openState = { root, onKey, prevOverflow, trigger: o.trigger || null };
  requestAnimationFrame(() => {
    root.classList.add('is-open');
    closeBtn.focus({ preventScroll: true });
  });
}

export function closeRarestReveal(restoreFocus = true) {
  if (!openState) return;
  const { root, onKey, prevOverflow, trigger } = openState;
  openState = null;
  document.removeEventListener('keydown', onKey, true);
  document.documentElement.style.overflow = prevOverflow[0];
  document.body.style.overflow = prevOverflow[1];
  root.classList.remove('is-open');
  root.classList.add('is-closing');
  setTimeout(() => root.remove(), reduced() ? 0 : 180);
  if (restoreFocus && trigger && typeof trigger.focus === 'function' && trigger.isConnected) {
    trigger.focus({ preventScroll: true });
  }
}
