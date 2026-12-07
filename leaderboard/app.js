// Nwero Achievements Leaderboard — Standalone GitHub Pages Interactive Frontend (Target A)
// Pure ES module, zero external runtime dependencies, strict DOM text-node rendering.

import {
  TOTAL_ACHIEVEMENTS,
  TOTAL_LEVELS,
  TOTAL_SECRETS,
  CANONICAL_GROUPS,
  GROUP_LABELS_EN,
  CATALOG,
  CATALOG_BY_ID,
  resolveUnlockedLevel,
  achievementPoints,
  computeScoreBreakdown,
  totalLevels,
  secretCount,
  computeRarityMap,
  computeCommunityStats,
  annotateGlobalRanks,
  countActiveFilters,
  filterRecords,
  sortRecordsView,
  splitSearchHighlight,
  computePidHashHex16,
  selectHighlightBadges,
  normalizeLeaderboardRecords,
  decodePlayerExportCode,
  verifyDevPasswordHash,
  encodeAdminCommandToken,
} from './leaderboard-shared.mjs';

const GITHUB_SUBMIT_URL = 'https://github.com/NweroAI/nwero-leaderboard/issues/new?template=leaderboard.yml';
const EMAIL_SUBMIT_URL = 'mailto:achievementsnwero@gmail.com?subject=%5BLeaderboard%20Submission%5D%20Neuro';
const STORAGE_KEYS = Object.freeze({
  theme: 'nwero_lb_theme',
  lang: 'nwero_lb_lang',
  me: 'nwero_lb_me',
  profile: 'neuro_lb_profile_v1',
  cache: 'nwero_lb_cache_v1',
});
const FETCH_TIMEOUT_MS = 8000;
const PID_HASH_RE = /^[0-9a-f]{16}$/;

const I18N = Object.freeze({
  ru: {
    pageTitle: 'Neuro Leaderboard — Глобальный рейтинг достижений',
    hudTag: 'SYS // NEURO LEADERBOARD',
    refresh: '↻ Обновить',
    refreshing: '↻ Загрузка…',
    refreshAria: 'Обновить таблицу лидеров',
    themeToLight: '☀ Светлая',
    themeToDark: '🌙 Тёмная',
    themeAria: 'Переключить тему оформления',
    langAria: 'Переключить язык на английский (Switch to English)',
    heroTitle: 'NEURO LEADERBOARD',
    heroSubtitle: 'Глобальный рейтинг достижений Neuro · 52 ачивки · 90 уровней',
    submitGithub: 'Отправить через GitHub',
    submitEmail: 'Отправить по почте',
    previewDemo: 'Посмотреть демо-лидерборд',
    exitDemoHero: 'Вернуться к live-данным',
    demoBadge: 'DEMO',
    demoBannerText: 'Просмотр демонстрационных данных (18 игроков). Реальная таблица лидеров не изменена.',
    demoBannerExit: 'Вернуться к реальным данным',
    sourceCache: 'Локальный кэш',
    sourceOffline: 'Офлайн-снимок',
    sourceUpdatedPrefix: 'Обновлено:',
    sourceOfflineNote: 'Не удалось получить свежий leaderboard.json — показана сохранённая копия.',
    ctaTitle: 'Как попасть в лидерборд',
    ctaSubtitle: 'Экспортируйте одноразовый подписанный код в приложении Neuro и отправьте его через GitHub Issue или почту.',
    ctaBadge: 'NO ACCOUNT NEEDED',
    ctaSteps: [
      ['Откройте ', 'Настройки → Лидерборд', ' в приложении Neuro и укажите никнейм.'],
      ['Нажмите ', '«Сгенерировать и скопировать код»', ' (одноразовая подпись HMAC).'],
      ['Отправьте код через ', 'GitHub Issue', ' или на ', 'achievementsnwero@gmail.com', '.'],
    ],
    statsSectionAria: 'Статистика сообщества',
    statPlayersLabel: 'Игроков в рейтинге',
    statPlatinumSub: (n) => `Платину открыли: ${n}`,
    statRarestLabel: 'Редчайшая открытая ачивка',
    statRarestNone: 'Пока нет открытых ачивок',
    statRarestRate: (pct, count) => `${pct}% игроков (${count})`,
    statCompletionLabel: 'Среднее завершение',
    statCompletionSub: (avg) => `${avg} / ${TOTAL_ACHIEVEMENTS} ачивок`,
    statActivityLabel: 'Активность сообщества',
    statMsgsKey: '💬 сообщений',
    statTracksKey: '🎤 караоке',
    podiumAria: 'Тройка лидеров',
    podiumCardAria: (rank, name, score) => `Место #${rank}: ${name}, ${score} очков`,
    youBadge: 'Вы',
    levelsShort: (cur) => `${cur} / ${TOTAL_LEVELS} ур.`,
    levelsRowShort: (cur) => `${cur}/${TOTAL_LEVELS} ур.`,
    domainTitles: {
      m: 'Сообщения',
      k: 'Караоке-треки',
      d: 'Серия дней подряд',
      p: 'Поглаживания и печеньки',
    },
    toolbarAria: 'Поиск, сортировка и фильтры',
    searchPlaceholder: 'Поиск по никнейму…',
    searchAria: 'Поиск игрока по никнейму',
    searchClearAria: 'Очистить поиск',
    sortLabel: 'Сортировка',
    sortOptions: {
      s: 'Очки (s)',
      a: 'Ачивки (a)',
      m: 'Сообщения (m)',
      k: 'Караоке (k)',
      d: 'Серия дней (d)',
      p: 'Касания и печеньки (p)',
      updatedAt: 'Обновлено',
    },
    sortDirDescAria: 'Направление сортировки: по убыванию',
    sortDirAscAria: 'Направление сортировки: по возрастанию',
    sortDirTitle: 'По убыванию / по возрастанию',
    jumpMyRank: 'К моему месту',
    clearFilters: 'Сбросить',
    filtersToggle: 'Фильтры',
    filterCategoryLabel: 'Категория',
    filterAllCategories: 'Все категории (7)',
    filterAchLabel: 'Ачивка',
    filterAnyAch: 'Любая ачивка (a01–a52)',
    secretOptionMask: (id) => `${id} · ??? (Секретная)`,
    filterRarityLabel: 'Редкость и тип',
    filterRarityGroupAria: 'Фильтры по редкости',
    chips: {
      platinum: 'Платина',
      secret: 'Секретные',
      ultra: 'Ультраредкие <10%',
      rare: 'Редкие <25%',
      multilevel: 'Многоуровневые',
      streak7: 'Серия 7+',
      tracks100: '100+ треков',
      msgs250: '250+ сообщений',
    },
    filterActivityLabel: 'Пороги активности',
    filterActivityGroupAria: 'Фильтры по статистике',
    resultsCount: (shown, total) => `Показано ${shown} из ${total} игроков`,
    resultsRankPreserved: 'Глобальный ранг #N сохранён',
    tableAria: 'Таблица игроков',
    colRank: '#',
    colPlayer: 'Игрок',
    colScore: 'Очки',
    colCompletion: 'Прогресс',
    colBadges: 'Редкие бейджи',
    colStats: 'Активность',
    colUpdated: 'Обновлён',
    rowAria: (rank, name, score, unlocked) =>
      `Место #${rank}: ${name}, ${score} очков, ${unlocked} из ${TOTAL_ACHIEVEMENTS} ачивок`,
    platinumStarTitle: 'Платина открыта',
    emptyTitle: 'Таблица лидеров пока пуста',
    emptyText:
      'Станьте первым игроком в рейтинге Neuro: экспортируйте одноразовый код в приложении Neuro и отправьте его через GitHub или почту.',
    emptySubmitFirst: 'Отправить первый результат',
    filteredEmptyTitle: 'Игроки не найдены',
    filteredEmptyText: 'По текущим параметрам поиска и фильтрации нет совпадений.',
    filteredResetBtn: 'Сбросить фильтры',
    skeletonAria: 'Загрузка таблицы лидеров',
    errorTitle: 'Не удалось загрузить таблицу лидеров',
    errorText: 'Проверьте подключение к сети или обновите данные позже.',
    errorRetry: 'Повторить',
    errorOpenDemo: 'Открыть демо',
    drawerCloseAria: 'Закрыть профиль игрока',
    kpiScore: 'Очки',
    kpiAch: (pct) => `Ачивки (${pct}%)`,
    kpiLevels: 'Уровни',
    kpiSecrets: 'Секретные',
    breakdownAria: 'Разбивка очков',
    bdRegular: 'Обычные (×20)',
    bdLevels: 'Уровни (×10)',
    bdSecret: 'Секретные (×35)',
    bdPlatinum: 'Платина',
    drawerDomains: {
      m: (v) => `💬 ${v} сообщ.`,
      k: (v) => `🎤 ${v} треков`,
      d: (v) => `🔥 ${v} дн.`,
      p: (v) => `🍪 ${v} касаний`,
    },
    drawerFilterAria: 'Показать достижения игрока',
    drawerAll: (n) => `Все (${n})`,
    drawerUnlocked: (n) => `Открытые (${n})`,
    drawerLocked: (n) => `Закрытые (${n})`,
    drawerUpdated: (d) => `Обновлено: ${d}`,
    secretMaskedTitle: '???',
    secretMaskedCond: 'Секретная ачивка — откроется сама',
    secretHiddenCond: 'Секретная ачивка — скрыта от чужих глаз',
    profileTitle: 'Мой профиль по коду',
    profileSubtitle: 'Вставьте ваш код из «Настройки → Лидерборд» в Neuro, чтобы увидеть свой профиль, открытые и закрытые ачивки (код декодируется локально в браузере).',
    profileBadge: 'LOCAL DECODE',
    profilePlaceholder: 'Вставьте код из Neuro (eyJ...)',
    profileSubmit: 'Открыть профиль',
    profileOpenDrawer: 'Мои ачивки (открытые / закрытые)',
    profileLogout: 'Выйти',
    profileNotRanked: 'Ещё не в рейтинге',
    profileSubmitCodeGh: 'Отправить этот код в GitHub',
    devBtnLabel: '⚙ Dev',
    devBtnActive: '⚙ Dev: ON',
    devTitle: 'Режим разработчика',
    devSubtitle: 'Пароль задаётся в GitHub Secrets (LEADERBOARD_ADMIN_PASSWORD) и никогда не публикуется открытым текстом.',
    devPlaceholder: 'Пароль разработчика',
    devLogin: 'Войти',
    devLogout: 'Выйти из режима разработчика',
    devWrongPass: 'Неверный пароль разработчика.',
    devNotConfigured: 'Секрет LEADERBOARD_ADMIN_PASSWORD ещё не задан в GitHub Secrets этого репозитория.',
    devActiveHint: 'Режим разработчика активен: выберите «Изменить ник» или «Удалить» на любой строке игрока.',
    devRenameBtn: 'Ник',
    devDeleteBtn: 'Удалить',
    devRenamePrompt: (nick) => `Переименование игрока «${nick}»`,
    devNewNickPlaceholder: 'Новый никнейм (2–24 символа)',
    devConfirmRename: 'Подписать и открыть GitHub Issue',
    devDeletePrompt: (nick, hash) => `Удалить игрока «${nick}» (${hash}) с лидерборда?`,
    devConfirmDelete: 'Подписать удаление (GitHub Issue)',
    devCancel: 'Отмена',
    devOpenIssueLink: 'Открыть предзаполненный GitHub Issue ↗',
    devSignedReady: 'Одноразовая команда подписана (HMAC) и скопирована. Подтвердите создание Issue на GitHub.',
    footerCopy: 'NEURO ACHIEVEMENTS LEADERBOARD // ПРИВАТНЫЕ ПОДПИСАННЫЕ СНИМКИ',
    footerRepo: 'GitHub Репозиторий',
    footerSubmit: 'Отправить код (Issue)',
  },
  en: {
    pageTitle: 'Neuro Leaderboard — Global Achievements Ranking',
    hudTag: 'SYS // NEURO LEADERBOARD',
    refresh: '↻ Refresh',
    refreshing: '↻ Loading…',
    refreshAria: 'Refresh leaderboard data',
    themeToLight: '☀ Light',
    themeToDark: '🌙 Dark',
    themeAria: 'Toggle color theme',
    langAria: 'Switch language to Russian (Переключить на русский)',
    heroTitle: 'NEURO LEADERBOARD',
    heroSubtitle: 'Global Neuro Achievements Ranking · 52 Achievements · 90 Levels',
    submitGithub: 'Submit via GitHub',
    submitEmail: 'Submit via Email',
    previewDemo: 'Preview Demo',
    exitDemoHero: 'Back to Live Data',
    demoBadge: 'DEMO',
    demoBannerText: 'Viewing 18-player demonstration dataset. Live leaderboard data is unchanged.',
    demoBannerExit: 'Return to Live Data',
    sourceCache: 'Local Cache',
    sourceOffline: 'Offline Snapshot',
    sourceUpdatedPrefix: 'Cached:',
    sourceOfflineNote: 'Could not reach live leaderboard.json — showing last cached snapshot.',
    ctaTitle: 'How to Join the Leaderboard',
    ctaSubtitle: 'Export a single-use HMAC-signed code inside the Neuro desktop app and submit it via GitHub Issue or Email.',
    ctaBadge: 'NO ACCOUNT NEEDED',
    ctaSteps: [
      ['Open ', 'Settings → Leaderboard', ' in the Neuro desktop app and pick a nickname.'],
      ['Click ', '“Generate & Copy Code”', ' (single-use local HMAC signature).'],
      ['Submit your code via ', 'GitHub Issue', ' or email it to ', 'achievementsnwero@gmail.com', '.'],
    ],
    statsSectionAria: 'Community statistics',
    statPlayersLabel: 'Ranked Players',
    statPlatinumSub: (n) => `Platinum unlocked: ${n}`,
    statRarestLabel: 'Rarest Unlocked Badge',
    statRarestNone: 'No achievements unlocked yet',
    statRarestRate: (pct, count) => `${pct}% of players (${count})`,
    statCompletionLabel: 'Average Completion',
    statCompletionSub: (avg) => `${avg} / ${TOTAL_ACHIEVEMENTS} achievements`,
    statActivityLabel: 'Community Activity',
    statMsgsKey: '💬 messages',
    statTracksKey: '🎤 karaoke',
    podiumAria: 'Top 3 Podium',
    podiumCardAria: (rank, name, score) => `Rank #${rank}: ${name}, ${score} points`,
    youBadge: 'You',
    levelsShort: (cur) => `${cur} / ${TOTAL_LEVELS} lv.`,
    levelsRowShort: (cur) => `${cur}/${TOTAL_LEVELS} lv.`,
    domainTitles: {
      m: 'Messages sent',
      k: 'Karaoke tracks',
      d: 'Daily streak',
      p: 'Headpats & cookies',
    },
    toolbarAria: 'Search, sort, and filters',
    searchPlaceholder: 'Search by nickname…',
    searchAria: 'Search player by nickname',
    searchClearAria: 'Clear search',
    sortLabel: 'Sort by',
    sortOptions: {
      s: 'Score (s)',
      a: 'Achievements (a)',
      m: 'Messages (m)',
      k: 'Karaoke (k)',
      d: 'Streak days (d)',
      p: 'Pats & cookies (p)',
      updatedAt: 'Last updated',
    },
    sortDirDescAria: 'Sort direction: descending',
    sortDirAscAria: 'Sort direction: ascending',
    sortDirTitle: 'Toggle descending / ascending',
    jumpMyRank: 'Jump to my rank',
    clearFilters: 'Clear filters',
    filtersToggle: 'Filters',
    filterCategoryLabel: 'Category',
    filterAllCategories: 'All categories (7)',
    filterAchLabel: 'Achievement',
    filterAnyAch: 'Any achievement (a01–a52)',
    secretOptionMask: (id) => `${id} · ??? (Secret)`,
    filterRarityLabel: 'Rarity & Type',
    filterRarityGroupAria: 'Filter by rarity and type',
    chips: {
      platinum: 'Platinum',
      secret: 'Secret',
      ultra: 'Ultra-Rare <10%',
      rare: 'Rare <25%',
      multilevel: 'Multi-Level',
      streak7: 'Streak 7+',
      tracks100: '100+ Tracks',
      msgs250: '250+ Messages',
    },
    filterActivityLabel: 'Activity Thresholds',
    filterActivityGroupAria: 'Filter by activity stats',
    resultsCount: (shown, total) => `Showing ${shown} of ${total} players`,
    resultsRankPreserved: 'Global rank #N preserved',
    tableAria: 'Ranked players list',
    colRank: '#',
    colPlayer: 'Player',
    colScore: 'Score',
    colCompletion: 'Progress',
    colBadges: 'Rare Badges',
    colStats: 'Activity',
    colUpdated: 'Updated',
    rowAria: (rank, name, score, unlocked) =>
      `Rank #${rank}: ${name}, ${score} points, ${unlocked} of ${TOTAL_ACHIEVEMENTS} achievements`,
    platinumStarTitle: 'Platinum unlocked',
    emptyTitle: 'The Leaderboard Is Empty So Far',
    emptyText:
      'Be the first ranked Neuro player: export a single-use signed code from the Neuro app and submit it via GitHub or Email.',
    emptySubmitFirst: 'Submit First Score',
    filteredEmptyTitle: 'No Players Match Your Filters',
    filteredEmptyText: 'Try adjusting your nickname search or clearing active filter chips.',
    filteredResetBtn: 'Clear filters',
    skeletonAria: 'Loading leaderboard',
    errorTitle: 'Could Not Load Leaderboard Data',
    errorText: 'Please check your network connection or refresh again in a moment.',
    errorRetry: 'Retry',
    errorOpenDemo: 'Preview Demo',
    drawerCloseAria: 'Close player profile',
    kpiScore: 'Score',
    kpiAch: (pct) => `Achievements (${pct}%)`,
    kpiLevels: 'Levels',
    kpiSecrets: 'Secrets',
    breakdownAria: 'Score breakdown',
    bdRegular: 'Regular (×20)',
    bdLevels: 'Levels (×10)',
    bdSecret: 'Secrets (×35)',
    bdPlatinum: 'Platinum',
    drawerDomains: {
      m: (v) => `💬 ${v} msgs`,
      k: (v) => `🎤 ${v} tracks`,
      d: (v) => `🔥 ${v}d streak`,
      p: (v) => `🍪 ${v} pats`,
    },
    drawerFilterAria: 'Filter player achievements',
    drawerAll: (n) => `All (${n})`,
    drawerUnlocked: (n) => `Unlocked (${n})`,
    drawerLocked: (n) => `Locked (${n})`,
    drawerUpdated: (d) => `Updated: ${d}`,
    secretMaskedTitle: '???',
    secretMaskedCond: 'Secret achievement — unlocks automatically',
    secretHiddenCond: 'Secret achievement — hidden from others',
    profileTitle: 'My Profile via Code',
    profileSubtitle: 'Paste your exported code from Neuro (Settings → Leaderboard) to view your own profile and unlocked/locked achievements (decoded 100% locally in your browser).',
    profileBadge: 'LOCAL DECODE',
    profilePlaceholder: 'Paste your Neuro code (eyJ...)',
    profileSubmit: 'Open Profile',
    profileOpenDrawer: 'My Achievements (Unlocked / Locked)',
    profileLogout: 'Sign Out',
    profileNotRanked: 'Not ranked yet',
    profileSubmitCodeGh: 'Submit This Code via GitHub',
    devBtnLabel: '⚙ Dev',
    devBtnActive: '⚙ Dev: ON',
    devTitle: 'Developer Mode',
    devSubtitle: 'Password is configured in GitHub Secrets (LEADERBOARD_ADMIN_PASSWORD) and is never exposed in plaintext.',
    devPlaceholder: 'Developer password',
    devLogin: 'Unlock',
    devLogout: 'Exit Developer Mode',
    devWrongPass: 'Incorrect developer password.',
    devNotConfigured: 'LEADERBOARD_ADMIN_PASSWORD secret is not configured in GitHub Secrets yet.',
    devActiveHint: 'Developer mode active: use Rename or Delete on any player row or profile drawer.',
    devRenameBtn: 'Rename',
    devDeleteBtn: 'Delete',
    devRenamePrompt: (nick) => `Rename player "${nick}"`,
    devNewNickPlaceholder: 'New nickname (2–24 chars)',
    devConfirmRename: 'Sign & Open GitHub Issue',
    devDeletePrompt: (nick, hash) => `Delete player "${nick}" (${hash}) from the leaderboard?`,
    devConfirmDelete: 'Sign Deletion (GitHub Issue)',
    devCancel: 'Cancel',
    devOpenIssueLink: 'Open Prefilled GitHub Issue ↗',
    devSignedReady: 'Single-use admin command signed (HMAC) and copied. Submit the GitHub Issue to apply.',
    footerCopy: 'NEURO ACHIEVEMENTS LEADERBOARD // PRIVACY-FIRST SIGNED SNAPSHOTS',
    footerRepo: 'GitHub Repository',
    footerSubmit: 'Submit Code (Issue)',
  },
});

const FILTER_CHIP_KEYS = Object.freeze([
  'platinum',
  'secret',
  'ultra',
  'rare',
  'multilevel',
  'streak7',
  'tracks100',
  'msgs250',
]);

function safeStorageGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key, val) {
  try {
    window.localStorage.setItem(key, val);
  } catch {
    // Ignore storage quota / private-mode restrictions.
  }
}

function setElementHidden(node, isHidden) {
  if (!node) return;
  node.hidden = Boolean(isHidden);
  if (isHidden) {
    node.style.setProperty('display', 'none', 'important');
  } else {
    node.style.removeProperty('display');
  }
}

/**
 * Pure DOM element constructor using `createElement` + `createTextNode` only.
 */
function el(tag, attrs = null, ...children) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [key, val] of Object.entries(attrs)) {
      if (val === undefined || val === null || val === false) continue;
      if (key === 'className') {
        node.className = String(val);
      } else if (key === 'dataset' && typeof val === 'object') {
        for (const [dk, dv] of Object.entries(val)) {
          if (dv !== undefined && dv !== null) {
            node.dataset[dk] = String(dv);
          }
        }
      } else if (key === 'style' && typeof val === 'object') {
        for (const [sk, sv] of Object.entries(val)) {
          if (sv !== undefined && sv !== null) {
            node.style[sk] = String(sv);
          }
        }
      } else if (key.startsWith('on') && typeof val === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), val);
      } else if (key === 'raw') {
        if (val === true) node.setAttribute('data-raw', '');
      } else if (key === 'hidden') {
        setElementHidden(node, Boolean(val));
      } else if (key === 'disabled') {
        node.disabled = Boolean(val);
      } else if (key === 'value' && (tag === 'input' || tag === 'select' || tag === 'option')) {
        node.value = String(val);
      } else {
        node.setAttribute(key, val === true ? '' : String(val));
      }
    }
  }

  for (const child of children.flat()) {
    if (child === undefined || child === null || child === false) continue;
    if (child instanceof Node) {
      node.appendChild(child);
    } else {
      node.appendChild(document.createTextNode(String(child)));
    }
  }
  return node;
}

function createEmptyFilters() {
  return {
    query: '',
    group: '',
    achievementId: '',
    platinum: false,
    secret: false,
    ultra: false,
    rare: false,
    multilevel: false,
    streak7: false,
    tracks100: false,
    msgs250: false,
  };
}

const state = {
  theme: 'dark',
  hasManualTheme: false,
  lang: 'ru',
  myPidHash: '',
  myProfile: null, // { code, pidHash, record } decoded locally from user's Neuro code
  profileError: '',
  devPanelOpen: false,
  devUnlocked: false,
  devPassword: '', // kept strictly in memory
  devError: '',
  devPendingAction: null, // { op: 'rename'|'delete', pidHash, currentNick }
  devSignedUrl: '',
  loading: true,
  error: null,
  sourceMode: 'live', // 'live' | 'cache' | 'offline'
  cachedAt: '',
  liveRecords: null,
  filters: createEmptyFilters(),
  filtersCollapsedMobile: false,
  sortBy: 's',
  sortDir: 'desc',
  drawerPidHash: null,
  drawerCustomRecord: null,
  drawerFilter: 'all', // 'all' | 'unlocked' | 'locked'
  drawerTriggerEl: null,
};

let activeFetchController = null;
let mountedShell = null;

function t() {
  return I18N[state.lang] || I18N.ru;
}

function formatInt(n) {
  const locale = state.lang === 'en' ? 'en-US' : 'ru-RU';
  return new Intl.NumberFormat(locale).format(Math.trunc(Number(n) || 0));
}

function formatDateShort(iso) {
  if (typeof iso !== 'string' || !iso) return '—';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return iso.slice(0, 10);
  const d = new Date(ts);
  const locale = state.lang === 'en' ? 'en-GB' : 'ru-RU';
  try {
    return new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(d);
  } catch {
    return iso.slice(0, 10);
  }
}

function achTitle(ach) {
  if (!ach) return '';
  return state.lang === 'en' && ach.name_en ? ach.name_en : ach.name;
}

function achCondition(ach) {
  if (!ach) return '';
  return state.lang === 'en' && ach.cond_en ? ach.cond_en : ach.cond;
}

function groupTitle(groupName) {
  if (state.lang === 'en' && GROUP_LABELS_EN[groupName]) {
    return GROUP_LABELS_EN[groupName];
  }
  return groupName;
}

function getActiveRawRecords() {
  return Array.isArray(state.liveRecords) ? state.liveRecords : [];
}

function createAchievementSprite(ach, { className = '', size = 28, alt = '' } = {}) {
  const img = el('img', {
    className: className ? `${className} lb-pixel-art` : 'lb-pixel-art',
    src: `./assets/icons/px-ach-${ach.id}.webp`,
    alt,
    width: size,
    height: size,
    loading: 'lazy',
    onError: () => {
      const fallback = el(
        'span',
        { className: 'lb-ach-glyph', 'aria-hidden': 'true' },
        ach.glyph || '🏆'
      );
      img.replaceWith(fallback);
    },
  });
  return img;
}

function renderHighlightedNickname(targetEl, nickname, query) {
  targetEl.setAttribute('data-raw', '');
  const segments = splitSearchHighlight(String(nickname ?? ''), query);
  const frag = document.createDocumentFragment();
  for (const seg of segments) {
    if (seg.match) {
      const mark = document.createElement('mark');
      mark.className = 'lb-match';
      mark.textContent = seg.text;
      frag.appendChild(mark);
    } else {
      frag.appendChild(document.createTextNode(seg.text));
    }
  }
  targetEl.replaceChildren(frag);
}

function resolveInitialTheme() {
  const saved = safeStorageGet(STORAGE_KEYS.theme);
  if (saved === 'dark' || saved === 'light') {
    state.hasManualTheme = true;
    return saved;
  }
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
}

function applyTheme(nextTheme, persist = false) {
  state.theme = nextTheme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);
  if (persist) {
    state.hasManualTheme = true;
    safeStorageSet(STORAGE_KEYS.theme, state.theme);
  }
  syncStaticChrome();
}

function resolveInitialLang(params) {
  const urlLang = params.get('lang');
  if (urlLang === 'en' || urlLang === 'ru') {
    return urlLang;
  }
  const saved = safeStorageGet(STORAGE_KEYS.lang);
  if (saved === 'en' || saved === 'ru') {
    return saved;
  }
  return 'ru';
}

function applyLang(nextLang, persist = true) {
  state.lang = nextLang === 'en' ? 'en' : 'ru';
  document.documentElement.setAttribute('lang', state.lang);
  if (persist) {
    safeStorageSet(STORAGE_KEYS.lang, state.lang);
  }
  mountedShell = null;
  syncStaticChrome();
  renderBanners();
  renderMain();
  if (state.drawerPidHash || state.drawerCustomRecord) {
    renderDrawer();
  }
  renderProfileCard();
  renderDevPanel();
}

function syncStaticChrome() {
  const tr = t();
  document.title = tr.pageTitle;

  const hudLabel = document.getElementById('lb-hud-label');
  if (hudLabel) hudLabel.textContent = tr.hudTag;

  const refreshBtn = document.getElementById('lb-hero-refresh');
  if (refreshBtn) {
    refreshBtn.textContent = state.loading ? tr.refreshing : tr.refresh;
    refreshBtn.setAttribute('aria-label', tr.refreshAria);
    refreshBtn.classList.toggle('is-loading', Boolean(state.loading));
  }

  const themeBtn = document.getElementById('lb-theme-toggle');
  if (themeBtn) {
    themeBtn.textContent = state.theme === 'dark' ? tr.themeToLight : tr.themeToDark;
    themeBtn.setAttribute('aria-label', tr.themeAria);
    themeBtn.setAttribute('aria-pressed', state.theme === 'light' ? 'true' : 'false');
  }

  const langBtn = document.getElementById('lb-lang-toggle');
  if (langBtn) {
    langBtn.textContent = state.lang === 'ru' ? 'RU / EN' : 'EN / RU';
    langBtn.setAttribute('aria-label', tr.langAria);
  }

  const devBtn = document.getElementById('lb-dev-toggle');
  if (devBtn) {
    devBtn.textContent = state.devUnlocked ? tr.devBtnActive : tr.devBtnLabel;
    devBtn.setAttribute('aria-pressed', state.devUnlocked ? 'true' : 'false');
    devBtn.setAttribute('aria-expanded', state.devPanelOpen ? 'true' : 'false');
  }

  const heroTitle = document.getElementById('lb-hero-title');
  if (heroTitle) heroTitle.textContent = tr.heroTitle;

  const heroSub = document.getElementById('lb-hero-subtitle');
  if (heroSub) heroSub.textContent = tr.heroSubtitle;

  const heroGh = document.getElementById('lb-hero-github');
  if (heroGh) heroGh.textContent = tr.submitGithub;

  const heroEmail = document.getElementById('lb-hero-email');
  if (heroEmail) heroEmail.textContent = tr.submitEmail;

  const ctaHeading = document.getElementById('lb-cta-heading');
  if (ctaHeading) ctaHeading.textContent = tr.ctaTitle;

  const ctaSubtitle = document.getElementById('lb-cta-subtitle');
  if (ctaSubtitle) ctaSubtitle.textContent = tr.ctaSubtitle;

  const ctaBadge = document.getElementById('lb-cta-badge');
  if (ctaBadge) ctaBadge.textContent = tr.ctaBadge;

  const ctaSteps = document.getElementById('lb-cta-steps');
  if (ctaSteps) {
    const step1 = el(
      'li',
      { className: 'lb-export-step' },
      el('span', { className: 'lb-export-step-num' }, '1'),
      el('span', null, tr.ctaSteps[0][0], el('strong', null, tr.ctaSteps[0][1]), tr.ctaSteps[0][2])
    );
    const step2 = el(
      'li',
      { className: 'lb-export-step' },
      el('span', { className: 'lb-export-step-num' }, '2'),
      el('span', null, tr.ctaSteps[1][0], el('strong', null, tr.ctaSteps[1][1]), tr.ctaSteps[1][2])
    );
    const step3 = el(
      'li',
      { className: 'lb-export-step' },
      el('span', { className: 'lb-export-step-num' }, '3'),
      el(
        'span',
        null,
        tr.ctaSteps[2][0],
        el('strong', null, tr.ctaSteps[2][1]),
        tr.ctaSteps[2][2],
        el('code', null, tr.ctaSteps[2][3]),
        tr.ctaSteps[2][4]
      )
    );
    ctaSteps.replaceChildren(step1, step2, step3);
  }

  const ctaGh = document.getElementById('lb-cta-github');
  if (ctaGh) ctaGh.textContent = tr.submitGithub;

  const ctaEmail = document.getElementById('lb-cta-email');
  if (ctaEmail) ctaEmail.textContent = tr.submitEmail;

  const footerCopy = document.getElementById('lb-footer-copy');
  if (footerCopy) footerCopy.textContent = tr.footerCopy;

  const footerRepo = document.getElementById('lb-footer-repo');
  if (footerRepo) footerRepo.textContent = tr.footerRepo;

  const footerSubmit = document.getElementById('lb-footer-submit');
  if (footerSubmit) footerSubmit.textContent = tr.footerSubmit;
}

function renderBanners() {
  const slot = document.getElementById('lb-banners-slot');
  if (!slot) return;
  const tr = t();
  const nodes = [];

  if (state.sourceMode === 'cache' || state.sourceMode === 'offline') {
    const sourceLabel = state.sourceMode === 'cache' ? tr.sourceCache : tr.sourceOffline;
    const stamp = state.cachedAt ? ` ${formatDateShort(state.cachedAt)} ·` : '';
    nodes.push(
      el(
        'div',
        {
          className: 'lb-offline-bar',
          role: 'status',
          'aria-live': 'polite',
          dataset: {
            source: state.sourceMode,
            testid: 'lb-source-bar',
          },
        },
        el(
          'span',
          { className: 'lb-source-pill' },
          el('span', { className: 'lb-source-dot', 'aria-hidden': 'true' }),
          el('span', null, sourceLabel)
        ),
        el('span', { className: 'lb-offline-meta' }, `${tr.sourceUpdatedPrefix}${stamp} ${tr.sourceOfflineNote}`),
        el(
          'div',
          { className: 'lb-offline-actions' },
          el(
            'button',
            {
              type: 'button',
              className: `lb-btn lb-btn--sm lb-btn-refresh${state.loading ? ' is-loading' : ''}`,
              onClick: () => void loadLiveLeaderboard({ manual: true }),
            },
            state.loading ? tr.refreshing : tr.refresh
          )
        )
      )
    );
  }

  slot.replaceChildren(...nodes);
  if (nodes.length === 0) {
    setElementHidden(slot, true);
  } else {
    slot.hidden = false;
    slot.style.display = 'flex';
    slot.style.flexDirection = 'column';
    slot.style.gap = '10px';
  }
}

function buildSkeletonSection() {
  const tr = t();
  return el(
    'section',
    {
      className: 'lb-skeleton',
      'aria-busy': 'true',
      'aria-label': tr.skeletonAria,
      dataset: { testid: 'lb-skeleton' },
    },
    el(
      'div',
      { className: 'lb-skeleton-stats' },
      el('div', { className: 'lb-skeleton-card' }),
      el('div', { className: 'lb-skeleton-card' }),
      el('div', { className: 'lb-skeleton-card' }),
      el('div', { className: 'lb-skeleton-card' })
    ),
    el(
      'div',
      { className: 'lb-skeleton-podium' },
      el('div', { className: 'lb-skeleton-card' }),
      el('div', { className: 'lb-skeleton-card' }),
      el('div', { className: 'lb-skeleton-card' })
    ),
    el(
      'div',
      { className: 'lb-skeleton-list' },
      el('div', { className: 'lb-skeleton-row' }),
      el('div', { className: 'lb-skeleton-row' }),
      el('div', { className: 'lb-skeleton-row' }),
      el('div', { className: 'lb-skeleton-row' })
    )
  );
}

function buildErrorSection() {
  const tr = t();
  return el(
    'section',
    {
      className: 'lb-error',
      role: 'alert',
      dataset: { testid: 'lb-error' },
    },
    el('div', { className: 'lb-error-icon', 'aria-hidden': 'true' }, '!'),
    el(
      'div',
      { className: 'lb-error-body' },
      el('h3', { className: 'lb-error-title' }, tr.errorTitle),
      el('p', { className: 'lb-error-text' }, tr.errorText),
      el(
        'div',
        { className: 'lb-error-actions' },
        el(
          'button',
          {
            type: 'button',
            className: 'lb-btn lb-btn--primary lb-btn-refresh',
            onClick: () => void loadLiveLeaderboard({ manual: true }),
          },
          tr.errorRetry
        )
      )
    )
  );
}

function buildEmptySection() {
  const tr = t();
  const trophyImg = el('img', {
    className: 'lb-pixel-art',
    src: './assets/icons/px-emoji-trophy.webp',
    alt: '',
    width: 44,
    height: 44,
    onError: () => {
      trophyImg.replaceWith(document.createTextNode('🏆'));
    },
  });

  return el(
    'section',
    {
      className: 'lb-empty',
      dataset: { testid: 'lb-empty' },
    },
    el('div', { className: 'lb-empty-art', 'aria-hidden': 'true' }, trophyImg),
    el('h2', { className: 'lb-empty-title' }, tr.emptyTitle),
    el('p', { className: 'lb-empty-text' }, tr.emptyText),
    el(
      'div',
      { className: 'lb-empty-actions' },
      el(
        'a',
        {
          className: 'lb-btn lb-btn--primary lb-btn--github',
          href: GITHUB_SUBMIT_URL,
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        tr.emptySubmitFirst
      )
    )
  );
}

function buildStatsGrid(stats) {
  const tr = t();

  let rarestBody;
  if (stats.rarestUnlocked) {
    const { ach, pct, count } = stats.rarestUnlocked;
    rarestBody = el(
      'div',
      { className: 'lb-stat-rarest' },
      createAchievementSprite(ach, { className: 'lb-stat-rarest-icon', size: 44, alt: '' }),
      el(
        'div',
        { className: 'lb-stat-rarest-info' },
        el('div', { className: 'lb-stat-rarest-name' }, achTitle(ach)),
        el('div', { className: 'lb-stat-rarest-rate' }, tr.statRarestRate(pct, count))
      )
    );
  } else {
    rarestBody = el('div', { className: 'lb-stat-sub' }, tr.statRarestNone);
  }

  return el(
    'section',
    {
      className: 'lb-stats-grid',
      'aria-label': tr.statsSectionAria,
      dataset: { testid: 'lb-stats-grid' },
    },
    el(
      'article',
      { className: 'lb-stat-card lb-stat-card--players' },
      el('div', { className: 'lb-stat-label' }, tr.statPlayersLabel),
      el('div', { className: 'lb-stat-value' }, formatInt(stats.totalPlayers)),
      el('div', { className: 'lb-stat-sub' }, tr.statPlatinumSub(formatInt(stats.platinumCount)))
    ),
    el(
      'article',
      { className: 'lb-stat-card lb-stat-card--rarest' },
      el('div', { className: 'lb-stat-label' }, tr.statRarestLabel),
      rarestBody
    ),
    el(
      'article',
      { className: 'lb-stat-card lb-stat-card--completion' },
      el('div', { className: 'lb-stat-label' }, tr.statCompletionLabel),
      el('div', { className: 'lb-stat-value' }, `${stats.avgCompletionPct}%`),
      el(
        'div',
        { className: 'lb-progress', 'aria-hidden': 'true' },
        el('span', { className: 'lb-progress-fill', style: { width: `${Math.min(100, Math.max(0, stats.avgCompletionPct))}%` } })
      ),
      el('div', { className: 'lb-stat-sub' }, tr.statCompletionSub(stats.avgUnlockedCount))
    ),
    el(
      'article',
      { className: 'lb-stat-card lb-stat-card--activity' },
      el('div', { className: 'lb-stat-label' }, tr.statActivityLabel),
      el(
        'div',
        { className: 'lb-stat-pairs' },
        el(
          'div',
          { className: 'lb-stat-pair' },
          el('span', { className: 'lb-stat-pair-val' }, formatInt(stats.totalMessages)),
          el('span', { className: 'lb-stat-pair-key' }, tr.statMsgsKey)
        ),
        el(
          'div',
          { className: 'lb-stat-pair' },
          el('span', { className: 'lb-stat-pair-val' }, formatInt(stats.totalTracks)),
          el('span', { className: 'lb-stat-pair-key' }, tr.statTracksKey)
        )
      )
    )
  );
}

function buildDomainPill(metricKey, glyph, val) {
  const tr = t();
  return el(
    'span',
    {
      className: `lb-domain-pill lb-domain-pill--${metricKey}`,
      title: tr.domainTitles[metricKey] || '',
    },
    el('span', { className: 'lb-domain-icon', 'aria-hidden': 'true' }, glyph),
    el('span', { className: 'lb-domain-val' }, formatInt(val))
  );
}

function isOwnCodeProfile(pidHash) {
  return Boolean(pidHash && state.myProfile && state.myProfile.pidHash === pidHash);
}

function buildBadgeStrip(rec, rarityMap, { extraClass = '', limit = 4, iconSize = 22, revealSecrets = false } = {}) {
  const { visible, remainingCount } = selectHighlightBadges(rec, rarityMap, limit, revealSecrets);
  const children = visible.map(({ ach, tier }) => {
    const title = achTitle(ach);
    return el(
      'span',
      {
        className: `lb-badge-thumb lb-rarity--${tier}`,
        title,
      },
      createAchievementSprite(ach, { size: iconSize, alt: title })
    );
  });

  if (remainingCount > 0) {
    children.push(el('span', { className: 'lb-badge-more' }, `+${remainingCount}`));
  }

  return el('div', { className: extraClass ? `lb-badge-strip ${extraClass}` : 'lb-badge-strip' }, ...children);
}

function attachPlayerActivation(node, pidHash) {
  node.addEventListener('click', (event) => {
    openDrawer(pidHash, event.currentTarget);
  });
  node.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openDrawer(pidHash, event.currentTarget);
    }
  });
}

function buildPodiumSection(rankedRecords, rarityMap) {
  const tr = t();
  const top3 = rankedRecords.slice(0, 3);
  if (top3.length === 0) return null;

  const cards = top3.map((rec) => {
    const rank = rec.globalRank;
    const isYou = Boolean(state.myPidHash && rec.pidHash === state.myPidHash);
    const unlockedCount = rec.a.length;
    const pct = Math.round((unlockedCount / TOTAL_ACHIEVEMENTS) * 100);
    const lvTotal = typeof rec.totalLevels === 'number' ? rec.totalLevels : totalLevels(rec.a, rec.lv);

    const nameEl = el('div', { className: 'lb-podium-name', raw: true }, rec.u);

    const card = el(
      'article',
      {
        className: `lb-podium-card lb-podium-card--${rank}${isYou ? ' lb-podium-card--you' : ''}`,
        tabindex: '0',
        role: 'button',
        dataset: { pid: rec.pidHash },
        'aria-label': tr.podiumCardAria(rank, rec.u, formatInt(rec.s)),
      },
      el(
        'div',
        { className: 'lb-podium-top' },
        el(
          'span',
          { className: 'lb-podium-rank' },
          rank === 1 ? el('span', { className: 'lb-podium-crown', 'aria-hidden': 'true' }, '👑') : null,
          `#${rank}`
        ),
        isYou ? el('span', { className: 'lb-you-pill' }, tr.youBadge) : null
      ),
      el(
        'div',
        { className: 'lb-podium-identity' },
        nameEl,
        el(
          'div',
          { className: 'lb-podium-score-wrap' },
          el('span', { className: 'lb-podium-score' }, formatInt(rec.s)),
          el('span', { className: 'lb-podium-score-label' }, 'pts')
        )
      ),
      el(
        'div',
        { className: 'lb-podium-completion' },
        el(
          'div',
          { className: 'lb-podium-completion-meta' },
          el('span', null, `${unlockedCount} / ${TOTAL_ACHIEVEMENTS} (${pct}%)`),
          el('span', null, tr.levelsShort(lvTotal))
        ),
        el(
          'div',
          { className: `lb-progress${rank === 1 ? ' lb-progress--gold' : ''}`, 'aria-hidden': 'true' },
          el('span', { className: 'lb-progress-fill', style: { width: `${pct}%` } })
        )
      ),
      el(
        'div',
        { className: 'lb-domain-stats lb-podium-stats' },
        buildDomainPill('m', '💬', rec.m),
        buildDomainPill('k', '🎤', rec.k),
        buildDomainPill('d', '🔥', rec.d),
        buildDomainPill('p', '🍪', rec.p)
      ),
      buildBadgeStrip(rec, rarityMap, {
        extraClass: 'lb-podium-badges',
        limit: 5,
        iconSize: 22,
        revealSecrets: isOwnCodeProfile(rec.pidHash),
      })
    );

    attachPlayerActivation(card, rec.pidHash);
    return card;
  });

  return el(
    'section',
    {
      className: 'lb-podium-section',
      'aria-label': tr.podiumAria,
      dataset: { testid: 'lb-podium' },
    },
    el('div', { className: 'lb-podium' }, ...cards)
  );
}

function resetAllFilters() {
  state.filters = createEmptyFilters();
  if (mountedShell) {
    mountedShell.searchInput.value = '';
    mountedShell.groupSelect.value = '';
    mountedShell.achSelect.value = '';
  }
  updatePopulatedShellResults();
}

function jumpToMyRank() {
  if (!state.myPidHash) return;
  let row = document.querySelector(`.lb-row[data-pid="${state.myPidHash}"]`);
  if (!row && countActiveFilters(state.filters) > 0) {
    resetAllFilters();
    row = document.querySelector(`.lb-row[data-pid="${state.myPidHash}"]`);
  }
  if (row) {
    row.scrollIntoView({ behavior: 'smooth', block: 'center' });
    row.classList.remove('lb-row--flash');
    void row.offsetWidth;
    row.classList.add('lb-row--flash');
    row.focus({ preventScroll: true });
  }
}

function createToolbarShell() {
  const tr = t();

  const searchInput = el('input', {
    type: 'search',
    className: 'lb-input lb-search-input',
    placeholder: tr.searchPlaceholder,
    'aria-label': tr.searchAria,
    value: state.filters.query,
    onInput: (e) => {
      state.filters.query = e.target.value;
      updatePopulatedShellResults();
    },
  });

  const searchClearBtn = el(
    'button',
    {
      type: 'button',
      className: 'lb-search-clear',
      'aria-label': tr.searchClearAria,
      hidden: !state.filters.query,
      onClick: () => {
        state.filters.query = '';
        searchInput.value = '';
        updatePopulatedShellResults();
        searchInput.focus();
      },
    },
    '✕'
  );

  const sortSelect = el(
    'select',
    {
      id: 'lb-sort-select',
      className: 'lb-select lb-sort-select',
      onChange: (e) => {
        state.sortBy = e.target.value;
        updatePopulatedShellResults();
      },
    },
    ...Object.entries(tr.sortOptions).map(([key, label]) =>
      el('option', { value: key, selected: state.sortBy === key ? 'selected' : null }, label)
    )
  );
  sortSelect.value = state.sortBy;

  const sortDirBtn = el(
    'button',
    {
      type: 'button',
      className: 'lb-btn lb-btn--sm lb-sort-dir',
      dataset: { dir: state.sortDir },
      title: tr.sortDirTitle,
      'aria-label': state.sortDir === 'asc' ? tr.sortDirAscAria : tr.sortDirDescAria,
      onClick: () => {
        state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
        sortDirBtn.dataset.dir = state.sortDir;
        sortDirBtn.textContent = state.sortDir === 'desc' ? '↓' : '↑';
        sortDirBtn.setAttribute(
          'aria-label',
          state.sortDir === 'asc' ? tr.sortDirAscAria : tr.sortDirDescAria
        );
        updatePopulatedShellResults();
      },
    },
    state.sortDir === 'desc' ? '↓' : '↑'
  );

  const jumpBtn = el(
    'button',
    {
      type: 'button',
      className: 'lb-btn lb-btn--sm lb-btn-jump',
      onClick: jumpToMyRank,
    },
    tr.jumpMyRank
  );

  const filterCountSpan = el('span', { className: 'lb-filter-count' }, '0');
  const clearBtn = el(
    'button',
    {
      type: 'button',
      className: 'lb-btn lb-btn--sm lb-btn-clear',
      onClick: resetAllFilters,
    },
    el('span', null, tr.clearFilters),
    filterCountSpan
  );

  const filtersPanel = el('div', {
    className: `lb-toolbar-filters${state.filtersCollapsedMobile ? ' is-collapsed' : ''}`,
  });

  const filterToggleBtn = el(
    'button',
    {
      type: 'button',
      className: 'lb-btn lb-btn--sm lb-filter-toggle',
      'aria-expanded': state.filtersCollapsedMobile ? 'false' : 'true',
      onClick: () => {
        state.filtersCollapsedMobile = !state.filtersCollapsedMobile;
        filtersPanel.classList.toggle('is-collapsed', state.filtersCollapsedMobile);
        filterToggleBtn.setAttribute('aria-expanded', state.filtersCollapsedMobile ? 'false' : 'true');
      },
    },
    tr.filtersToggle
  );

  const groupSelect = el(
    'select',
    {
      className: 'lb-select',
      'aria-label': tr.filterCategoryLabel,
      onChange: (e) => {
        state.filters.group = e.target.value;
        updatePopulatedShellResults();
      },
    },
    el('option', { value: '' }, tr.filterAllCategories),
    ...CANONICAL_GROUPS.map((g) => el('option', { value: g }, groupTitle(g)))
  );
  groupSelect.value = state.filters.group;

  const achSelect = el(
    'select',
    {
      className: 'lb-select lb-select--ach',
      'aria-label': tr.filterAchLabel,
      onChange: (e) => {
        state.filters.achievementId = e.target.value;
        updatePopulatedShellResults();
      },
    },
    el('option', { value: '' }, tr.filterAnyAch),
    ...CATALOG.filter((ach) => !ach.secret).map((ach) =>
      el('option', { value: ach.id }, `${ach.id} · ${achTitle(ach)}`)
    )
  );
  achSelect.value = state.filters.achievementId;

  const chipsByKey = Object.create(null);
  const makeChip = (key) => {
    const btn = el(
      'button',
      {
        type: 'button',
        className: 'lb-chip',
        'aria-pressed': state.filters[key] ? 'true' : 'false',
        dataset: { filter: key },
        onClick: () => {
          state.filters[key] = !state.filters[key];
          btn.setAttribute('aria-pressed', state.filters[key] ? 'true' : 'false');
          updatePopulatedShellResults();
        },
      },
      tr.chips[key]
    );
    chipsByKey[key] = btn;
    return btn;
  };

  filtersPanel.append(
    el(
      'div',
      { className: 'lb-filter-group' },
      el('span', { className: 'lb-filter-group-label' }, tr.filterCategoryLabel),
      groupSelect
    ),
    el(
      'div',
      { className: 'lb-filter-group' },
      el('span', { className: 'lb-filter-group-label' }, tr.filterAchLabel),
      achSelect
    ),
    el(
      'div',
      { className: 'lb-filter-group lb-filter-group--chips' },
      el('span', { className: 'lb-filter-group-label' }, tr.filterRarityLabel),
      el(
        'div',
        { className: 'lb-chip-row', role: 'group', 'aria-label': tr.filterRarityGroupAria },
        makeChip('platinum'),
        makeChip('secret'),
        makeChip('ultra'),
        makeChip('rare'),
        makeChip('multilevel')
      )
    ),
    el(
      'div',
      { className: 'lb-filter-group lb-filter-group--chips' },
      el('span', { className: 'lb-filter-group-label' }, tr.filterActivityLabel),
      el(
        'div',
        { className: 'lb-chip-row', role: 'group', 'aria-label': tr.filterActivityGroupAria },
        makeChip('streak7'),
        makeChip('tracks100'),
        makeChip('msgs250')
      )
    )
  );

  const resultsCountSpan = el('span', {
    className: 'lb-results-count',
    role: 'status',
    'aria-live': 'polite',
  });
  const resultsActiveSpan = el('span', { className: 'lb-results-active' }, tr.resultsRankPreserved);

  const toolbarSection = el(
    'section',
    {
      className: 'lb-toolbar',
      'aria-label': tr.toolbarAria,
      dataset: { testid: 'lb-toolbar' },
    },
    el(
      'div',
      { className: 'lb-toolbar-primary' },
      el(
        'div',
        { className: 'lb-search-wrap' },
        el('span', { className: 'lb-search-icon', 'aria-hidden': 'true' }, '⌕'),
        searchInput,
        searchClearBtn
      ),
      el(
        'div',
        { className: 'lb-sort-wrap' },
        el('label', { className: 'lb-sort-label', for: 'lb-sort-select' }, tr.sortLabel),
        sortSelect,
        sortDirBtn
      ),
      el('div', { className: 'lb-toolbar-actions' }, jumpBtn, clearBtn, filterToggleBtn)
    ),
    filtersPanel,
    el('div', { className: 'lb-results-meta' }, resultsCountSpan, resultsActiveSpan)
  );

  return {
    toolbarSection,
    searchInput,
    searchClearBtn,
    sortSelect,
    sortDirBtn,
    jumpBtn,
    clearBtn,
    filterCountSpan,
    groupSelect,
    achSelect,
    chipsByKey,
    resultsCountSpan,
    resultsActiveSpan,
  };
}

function buildPlayerRow(rec, rarityMap, activeQuery) {
  const tr = t();
  const rank = rec.globalRank;
  const isYou = Boolean(state.myPidHash && rec.pidHash === state.myPidHash);
  const unlockedCount = rec.a.length;
  const pct = Math.round((unlockedCount / TOTAL_ACHIEVEMENTS) * 100);
  const lvTotal = typeof rec.totalLevels === 'number' ? rec.totalLevels : totalLevels(rec.a, rec.lv);
  const hasPlatinum = rec.a.includes('a51');

  const nameSpan = el('span', { className: 'lb-player-name', raw: true });
  renderHighlightedNickname(nameSpan, rec.u, activeQuery);

  const rankModifier = rank >= 1 && rank <= 3 ? ` lb-rank-badge--${rank}` : '';

  const row = el(
    'li',
    {
      className: `lb-row${isYou ? ' lb-row--you' : ''}`,
      tabindex: '0',
      role: 'button',
      dataset: {
        pid: rec.pidHash,
        rank: String(rank),
      },
      'aria-label': tr.rowAria(rank, rec.u, formatInt(rec.s), unlockedCount),
    },
    el(
      'div',
      { className: 'lb-col-rank' },
      el('span', { className: `lb-rank-badge${rankModifier}` }, `#${rank}`)
    ),
    el(
      'div',
      { className: 'lb-col-player lb-player-cell' },
      el(
        'div',
        { className: 'lb-player-name-row' },
        nameSpan,
        isYou ? el('span', { className: 'lb-you-pill' }, tr.youBadge) : null,
        hasPlatinum ? el('span', { className: 'lb-plat-tag', title: tr.platinumStarTitle }, '★') : null
      ),
      state.devUnlocked
        ? el(
            'div',
            { className: 'lb-dev-row-actions', dataset: { testid: 'lb-dev-row-actions' } },
            el(
              'button',
              {
                type: 'button',
                className: 'lb-btn lb-btn--sm',
                dataset: { action: 'dev-rename', pid: rec.pidHash },
                onClick: (e) => {
                  e.stopPropagation();
                  openDevModeration('rename', rec);
                },
              },
              tr.devRenameBtn
            ),
            el(
              'button',
              {
                type: 'button',
                className: 'lb-btn lb-btn--sm lb-btn--danger',
                dataset: { action: 'dev-delete', pid: rec.pidHash },
                onClick: (e) => {
                  e.stopPropagation();
                  openDevModeration('delete', rec);
                },
              },
              tr.devDeleteBtn
            )
          )
        : null
    ),
    el(
      'div',
      { className: 'lb-col-score lb-score-cell' },
      el('span', { className: 'lb-score-val' }, formatInt(rec.s)),
      el('span', { className: 'lb-score-unit' }, 'pts')
    ),
    el(
      'div',
      { className: 'lb-col-completion lb-completion-cell' },
      el(
        'div',
        { className: 'lb-completion-nums' },
        el('span', { className: 'lb-completion-count' }, `${unlockedCount}/${TOTAL_ACHIEVEMENTS}`),
        el('span', { className: 'lb-completion-pct' }, `${pct}%`),
        el('span', { className: 'lb-completion-levels' }, tr.levelsRowShort(lvTotal))
      ),
      el(
        'div',
        { className: 'lb-progress lb-progress--sm', 'aria-hidden': 'true' },
        el('span', { className: 'lb-progress-fill', style: { width: `${pct}%` } })
      )
    ),
    buildBadgeStrip(rec, rarityMap, {
      extraClass: 'lb-col-badges',
      limit: 4,
      iconSize: 22,
      revealSecrets: isOwnCodeProfile(rec.pidHash),
    }),
    el(
      'div',
      { className: 'lb-col-stats lb-domain-stats' },
      buildDomainPill('m', '💬', rec.m),
      buildDomainPill('k', '🎤', rec.k),
      buildDomainPill('d', '🔥', rec.d),
      buildDomainPill('p', '🍪', rec.p)
    ),
    el(
      'div',
      { className: 'lb-col-updated lb-updated-cell' },
      el('time', { datetime: rec.updatedAt || '' }, formatDateShort(rec.updatedAt))
    )
  );

  attachPlayerActivation(row, rec.pidHash);
  return row;
}

function buildFilteredEmptySection() {
  const tr = t();
  return el(
    'section',
    {
      className: 'lb-empty lb-empty--filtered',
      dataset: { testid: 'lb-empty-filtered' },
    },
    el('h3', { className: 'lb-empty-title' }, tr.filteredEmptyTitle),
    el('p', { className: 'lb-empty-text' }, tr.filteredEmptyText),
    el(
      'div',
      { className: 'lb-empty-actions' },
      el(
        'button',
        {
          type: 'button',
          className: 'lb-btn lb-btn--primary',
          onClick: resetAllFilters,
        },
        tr.filteredResetBtn
      )
    )
  );
}

function updatePopulatedShellResults() {
  if (!mountedShell) return;
  const tr = t();
  const { rankedRecords, rarityMap } = mountedShell;

  const activeCount = countActiveFilters(state.filters);
  setElementHidden(mountedShell.searchClearBtn, !state.filters.query);
  setElementHidden(mountedShell.clearBtn, activeCount === 0);
  mountedShell.filterCountSpan.textContent = String(activeCount);

  for (const key of FILTER_CHIP_KEYS) {
    const chip = mountedShell.chipsByKey[key];
    if (chip) {
      chip.setAttribute('aria-pressed', state.filters[key] ? 'true' : 'false');
    }
  }

  const hasMeInBoard = Boolean(
    state.myPidHash && rankedRecords.some((r) => r.pidHash === state.myPidHash)
  );
  setElementHidden(mountedShell.jumpBtn, !hasMeInBoard);

  const filtered = filterRecords(rankedRecords, state.filters, rarityMap);
  const sorted = sortRecordsView(filtered, state.sortBy, state.sortDir);

  mountedShell.resultsCountSpan.textContent = tr.resultsCount(sorted.length, rankedRecords.length);

  if (sorted.length === 0) {
    mountedShell.listSlot.replaceChildren(buildFilteredEmptySection());
    return;
  }

  const listWrap = el(
    'section',
    {
      className: 'lb-list-wrap',
      'aria-label': tr.tableAria,
      dataset: { testid: 'lb-list' },
    },
    el(
      'div',
      { className: 'lb-list-head', 'aria-hidden': 'true' },
      el('span', { className: 'lb-col-rank' }, tr.colRank),
      el('span', { className: 'lb-col-player' }, tr.colPlayer),
      el('span', { className: 'lb-col-score' }, tr.colScore),
      el('span', { className: 'lb-col-completion' }, tr.colCompletion),
      el('span', { className: 'lb-col-badges' }, tr.colBadges),
      el('span', { className: 'lb-col-stats' }, tr.colStats),
      el('span', { className: 'lb-col-updated' }, tr.colUpdated)
    ),
    el(
      'ol',
      { className: 'lb-list' },
      ...sorted.map((rec) => buildPlayerRow(rec, rarityMap, state.filters.query))
    )
  );

  mountedShell.listSlot.replaceChildren(listWrap);
}

function renderMain() {
  const main = document.getElementById('lb-main');
  if (!main) return;

  if (state.loading && state.liveRecords === null) {
    mountedShell = null;
    main.replaceChildren(buildSkeletonSection());
    return;
  }

  if (state.error && state.liveRecords === null) {
    mountedShell = null;
    main.replaceChildren(buildErrorSection());
    return;
  }

  const rawRecords = getActiveRawRecords();
  if (rawRecords.length === 0) {
    mountedShell = null;
    main.replaceChildren(buildEmptySection());
    renderProfileCard();
    return;
  }

  const rankedRecords = annotateGlobalRanks(rawRecords);
  const rarityMap = computeRarityMap(rankedRecords);
  const communityStats = computeCommunityStats(rankedRecords, rarityMap);

  const statsEl = buildStatsGrid(communityStats);
  const podiumEl = buildPodiumSection(rankedRecords, rarityMap);
  const toolbarShell = createToolbarShell();
  const listSlot = el('div', { style: { display: 'contents' } });

  mountedShell = {
    ...toolbarShell,
    rankedRecords,
    rarityMap,
    listSlot,
  };

  main.replaceChildren(statsEl, podiumEl, toolbarShell.toolbarSection, listSlot);
  updatePopulatedShellResults();
  renderProfileCard();
}

function findCurrentPlayerRecord(pidHash) {
  if (state.drawerCustomRecord) {
    const liveMatch = pidHash
      ? (mountedShell?.rankedRecords || annotateGlobalRanks(getActiveRawRecords())).find((r) => r.pidHash === pidHash)
      : null;
    return liveMatch || state.drawerCustomRecord;
  }
  if (!pidHash) return null;
  if (mountedShell?.rankedRecords) {
    return mountedShell.rankedRecords.find((r) => r.pidHash === pidHash) || null;
  }
  const ranked = annotateGlobalRanks(getActiveRawRecords());
  return ranked.find((r) => r.pidHash === pidHash) || null;
}

function buildDrawerAchievementCard(ach, isUnlocked, lvMap, rarityInfo, revealSecrets = false) {
  const tr = t();
  const pct = rarityInfo ? rarityInfo.pct : 0;
  const tier = rarityInfo ? rarityInfo.tier : 'common';

  // Secret achievements are ALWAYS masked for other players, and masked when locked for the owner.
  if (ach.secret && (!revealSecrets || !isUnlocked)) {
    return el(
      'li',
      {
        className: 'lb-ach-card lb-ach-card--secret-locked',
        dataset: { open: isUnlocked ? 'true' : 'false', secret: 'true', achId: ach.id },
      },
      el(
        'span',
        { className: 'lb-ach-icon-wrap' },
        el('span', { className: 'lb-ach-glyph', 'aria-hidden': 'true' }, '❓')
      ),
      el(
        'div',
        { className: 'lb-ach-info' },
        el(
          'div',
          { className: 'lb-ach-head' },
          el('span', { className: 'lb-ach-name' }, tr.secretMaskedTitle),
          el('span', { className: 'lb-ach-pts' }, '+35')
        ),
        el('div', { className: 'lb-ach-cond' }, isUnlocked ? tr.secretHiddenCond : tr.secretMaskedCond),
        el('div', { className: 'lb-ach-tags' }, el('span', { className: 'lb-rarity-tag' }, `${pct}%`))
      )
    );
  }

  let lvl = 0;
  if (isUnlocked) {
    try {
      lvl = resolveUnlockedLevel(ach, true, lvMap);
    } catch {
      lvl = 1;
    }
  }
  const maxLvl = ach.levels.length;
  const pts = isUnlocked
    ? achievementPoints(ach, lvl)
    : achievementPoints(ach, maxLvl > 0 ? maxLvl : 1);

  const tags = [];
  if (maxLvl > 0) {
    tags.push(el('span', { className: 'lb-level-pill' }, `Lv. ${lvl}/${maxLvl}`));
    const dots = [];
    for (let i = 0; i < maxLvl; i += 1) {
      dots.push(el('i', { className: `lb-level-dot${i < lvl ? ' is-on' : ''}` }));
    }
    tags.push(el('span', { className: 'lb-level-dots', 'aria-hidden': 'true' }, ...dots));
  }
  tags.push(el('span', { className: 'lb-rarity-tag' }, `${pct}%`));

  let condText = achCondition(ach);
  if (maxLvl > 0) {
    const targetIdx = isUnlocked ? Math.max(0, lvl - 1) : maxLvl - 1;
    const threshold = ach.levels[targetIdx];
    if (threshold !== undefined) {
      condText = `${condText}: ${formatInt(threshold)}`;
    }
  }

  return el(
    'li',
    {
      className: `lb-ach-card lb-rarity--${tier}`,
      dataset: {
        open: isUnlocked ? 'true' : 'false',
        secret: ach.secret ? 'true' : 'false',
        achId: ach.id,
      },
    },
    el(
      'span',
      { className: 'lb-ach-icon-wrap' },
      createAchievementSprite(ach, { className: 'lb-ach-icon', size: 40, alt: '' })
    ),
    el(
      'div',
      { className: 'lb-ach-info' },
      el(
        'div',
        { className: 'lb-ach-head' },
        el('span', { className: 'lb-ach-name' }, achTitle(ach)),
        el('span', { className: 'lb-ach-pts' }, `+${pts}`)
      ),
      el('div', { className: 'lb-ach-cond' }, condText),
      el('div', { className: 'lb-ach-tags' }, ...tags)
    )
  );
}

function buildDrawerGroupsNodes(rec, rarityMap, revealSecrets = false) {
  const unlockedSet = new Set(rec.a);
  const sections = [];

  for (const groupName of CANONICAL_GROUPS) {
    const groupCatalog = CATALOG.filter((a) => a.group === groupName);
    const unlockedInGroup = groupCatalog.filter((a) => unlockedSet.has(a.id)).length;
    const visibleItems = groupCatalog.filter((ach) => {
      const isOpen = unlockedSet.has(ach.id);
      if (state.drawerFilter === 'unlocked') return isOpen;
      if (state.drawerFilter === 'locked') return !isOpen;
      return true;
    });

    if (visibleItems.length === 0) continue;

    sections.push(
      el(
        'section',
        { className: 'lb-ach-group' },
        el(
          'div',
          { className: 'lb-ach-group-head' },
          el('h3', { className: 'lb-ach-group-title' }, groupTitle(groupName)),
          el('span', { className: 'lb-ach-group-count' }, `${unlockedInGroup} / ${groupCatalog.length}`)
        ),
        el(
          'ul',
          { className: 'lb-ach-grid' },
          ...visibleItems.map((ach) =>
            buildDrawerAchievementCard(ach, unlockedSet.has(ach.id), rec.lv, rarityMap[ach.id], revealSecrets)
          )
        )
      )
    );
  }

  return sections;
}

function renderDrawer() {
  const root = document.getElementById('lb-drawer-root');
  if (!root) return;

  const rec = findCurrentPlayerRecord(state.drawerPidHash);
  if (!rec) {
    root.replaceChildren();
    document.body.style.overflow = '';
    return;
  }

  const tr = t();
  const rarityMap = mountedShell?.rarityMap || computeRarityMap(annotateGlobalRanks(getActiveRawRecords()));
  const rank = typeof rec.globalRank === 'number' ? rec.globalRank : 0;
  const isYou = Boolean(state.myPidHash && rec.pidHash === state.myPidHash);
  const revealSecrets = isOwnCodeProfile(rec.pidHash);
  const unlockedCount = rec.a.length;
  const lockedCount = TOTAL_ACHIEVEMENTS - unlockedCount;
  const pct = Math.round((unlockedCount / TOTAL_ACHIEVEMENTS) * 100);
  const lvTotal = typeof rec.totalLevels === 'number' ? rec.totalLevels : totalLevels(rec.a, rec.lv);
  const secTotal = secretCount(rec.a);
  const breakdown = computeScoreBreakdown(rec.a, rec.lv);

  const rankMod = rank >= 1 && rank <= 3 ? ` lb-rank-badge--${rank}` : '';
  const closeBtn = el(
    'button',
    {
      type: 'button',
      className: 'lb-btn lb-btn--icon lb-drawer-close',
      'aria-label': tr.drawerCloseAria,
      onClick: () => closeDrawer(),
    },
    '✕'
  );

  const groupsSlot = el('div', { style: { display: 'contents' } });
  const filterButtons = Object.create(null);

  const setDrawerTab = (mode) => {
    state.drawerFilter = mode;
    for (const [k, btn] of Object.entries(filterButtons)) {
      btn.setAttribute('aria-pressed', k === mode ? 'true' : 'false');
    }
    groupsSlot.replaceChildren(...buildDrawerGroupsNodes(rec, rarityMap, revealSecrets));
  };

  filterButtons.all = el(
    'button',
    {
      type: 'button',
      className: 'lb-chip',
      'aria-pressed': state.drawerFilter === 'all' ? 'true' : 'false',
      onClick: () => setDrawerTab('all'),
    },
    tr.drawerAll(TOTAL_ACHIEVEMENTS)
  );
  filterButtons.unlocked = el(
    'button',
    {
      type: 'button',
      className: 'lb-chip',
      'aria-pressed': state.drawerFilter === 'unlocked' ? 'true' : 'false',
      onClick: () => setDrawerTab('unlocked'),
    },
    tr.drawerUnlocked(unlockedCount)
  );
  filterButtons.locked = el(
    'button',
    {
      type: 'button',
      className: 'lb-chip',
      'aria-pressed': state.drawerFilter === 'locked' ? 'true' : 'false',
      onClick: () => setDrawerTab('locked'),
    },
    tr.drawerLocked(lockedCount)
  );

  groupsSlot.replaceChildren(...buildDrawerGroupsNodes(rec, rarityMap, revealSecrets));

  const devDrawerBar =
    state.devUnlocked && rank > 0
      ? el(
          'div',
          { className: 'lb-dev-drawer-actions', dataset: { testid: 'lb-dev-drawer-actions' } },
          el(
            'button',
            {
              type: 'button',
              className: 'lb-btn lb-btn--sm',
              onClick: () => {
                closeDrawer();
                openDevModeration('rename', rec);
              },
            },
            tr.devRenameBtn
          ),
          el(
            'button',
            {
              type: 'button',
              className: 'lb-btn lb-btn--sm lb-btn--danger',
              onClick: () => {
                closeDrawer();
                openDevModeration('delete', rec);
              },
            },
            tr.devDeleteBtn
          )
        )
      : null;

  const drawerEl = el(
    'aside',
    {
      className: 'lb-drawer',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'lb-drawer-title',
      tabindex: '-1',
      dataset: { testid: 'lb-drawer' },
    },
    el(
      'header',
      { className: 'lb-drawer-header' },
      el(
        'div',
        { className: 'lb-drawer-title-group' },
        rank > 0 ? el('span', { className: `lb-rank-badge${rankMod} lb-drawer-rank` }, `#${rank}`) : null,
        el('h2', { id: 'lb-drawer-title', className: 'lb-drawer-name', raw: true }, rec.u),
        isYou ? el('span', { className: 'lb-you-pill' }, tr.youBadge) : null
      ),
      closeBtn
    ),
    el(
      'div',
      { className: 'lb-drawer-body' },
      devDrawerBar,
      el(
        'div',
        { className: 'lb-drawer-kpis' },
        el(
          'div',
          { className: 'lb-kpi' },
          el('span', { className: 'lb-kpi-val' }, formatInt(rec.s)),
          el('span', { className: 'lb-kpi-label' }, tr.kpiScore)
        ),
        el(
          'div',
          { className: 'lb-kpi' },
          el('span', { className: 'lb-kpi-val' }, `${unlockedCount}/${TOTAL_ACHIEVEMENTS}`),
          el('span', { className: 'lb-kpi-label' }, tr.kpiAch(pct))
        ),
        el(
          'div',
          { className: 'lb-kpi' },
          el('span', { className: 'lb-kpi-val' }, `${lvTotal}/${TOTAL_LEVELS}`),
          el('span', { className: 'lb-kpi-label' }, tr.kpiLevels)
        ),
        el(
          'div',
          { className: 'lb-kpi' },
          el('span', { className: 'lb-kpi-val' }, `${secTotal}/${TOTAL_SECRETS}`),
          el('span', { className: 'lb-kpi-label' }, tr.kpiSecrets)
        )
      ),
      el(
        'div',
        { className: 'lb-score-breakdown', 'aria-label': tr.breakdownAria },
        el(
          'div',
          { className: 'lb-breakdown-item' },
          el('span', { className: 'lb-breakdown-label' }, tr.bdRegular),
          el('span', { className: 'lb-breakdown-val' }, `+${formatInt(breakdown.regular)}`)
        ),
        el(
          'div',
          { className: 'lb-breakdown-item' },
          el('span', { className: 'lb-breakdown-label' }, tr.bdLevels),
          el('span', { className: 'lb-breakdown-val' }, `+${formatInt(breakdown.levels)}`)
        ),
        el(
          'div',
          { className: 'lb-breakdown-item' },
          el('span', { className: 'lb-breakdown-label' }, tr.bdSecret),
          el('span', { className: 'lb-breakdown-val' }, `+${formatInt(breakdown.secret)}`)
        ),
        el(
          'div',
          { className: 'lb-breakdown-item' },
          el('span', { className: 'lb-breakdown-label' }, tr.bdPlatinum),
          el('span', { className: 'lb-breakdown-val' }, `+${formatInt(breakdown.platinum)}`)
        )
      ),
      el(
        'div',
        { className: 'lb-domain-stats lb-drawer-domains' },
        el('span', { className: 'lb-domain-pill lb-domain-pill--m' }, tr.drawerDomains.m(formatInt(rec.m))),
        el('span', { className: 'lb-domain-pill lb-domain-pill--k' }, tr.drawerDomains.k(formatInt(rec.k))),
        el('span', { className: 'lb-domain-pill lb-domain-pill--d' }, tr.drawerDomains.d(formatInt(rec.d))),
        el('span', { className: 'lb-domain-pill lb-domain-pill--p' }, tr.drawerDomains.p(formatInt(rec.p)))
      ),
      el(
        'div',
        { className: 'lb-drawer-controls' },
        el(
          'div',
          { className: 'lb-drawer-filter-pills', role: 'group', 'aria-label': tr.drawerFilterAria },
          filterButtons.all,
          filterButtons.unlocked,
          filterButtons.locked
        ),
        el('span', { className: 'lb-drawer-meta' }, tr.drawerUpdated(formatDateShort(rec.updatedAt)))
      ),
      groupsSlot
    )
  );

  const backdrop = el(
    'div',
    {
      className: 'lb-drawer-backdrop',
      role: 'presentation',
      dataset: { open: 'true', testid: 'lb-drawer-backdrop' },
      onClick: (event) => {
        if (event.target === backdrop) {
          closeDrawer();
        }
      },
    },
    drawerEl
  );

  root.replaceChildren(backdrop);
  document.body.style.overflow = 'hidden';
  closeBtn.focus();
}

function openDrawer(pidHash, triggerEl = null, customRecord = null) {
  state.drawerPidHash = pidHash;
  state.drawerCustomRecord = customRecord;
  state.drawerFilter = 'all';
  state.drawerTriggerEl = triggerEl || document.activeElement;
  renderDrawer();
}

function closeDrawer() {
  const root = document.getElementById('lb-drawer-root');
  if (root) {
    root.replaceChildren();
  }
  document.body.style.overflow = '';
  const returnTo = state.drawerTriggerEl;
  state.drawerPidHash = null;
  state.drawerCustomRecord = null;
  state.drawerTriggerEl = null;
  if (returnTo && typeof returnTo.focus === 'function' && returnTo.isConnected) {
    returnTo.focus();
  }
}

function loadSavedProfile() {
  const raw = safeStorageGet(STORAGE_KEYS.profile);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.pidHash === 'string' && PID_HASH_RE.test(parsed.pidHash) && parsed.record) {
      return parsed;
    }
  } catch {
    // Ignore corrupted storage
  }
  return null;
}

function saveProfile(profile) {
  if (!profile) {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.profile);
      window.localStorage.removeItem(STORAGE_KEYS.me);
    } catch {
      // ignore
    }
    return;
  }
  safeStorageSet(STORAGE_KEYS.profile, JSON.stringify(profile));
  safeStorageSet(STORAGE_KEYS.me, profile.pidHash);
}

function renderProfileCard() {
  const slot = document.getElementById('lb-profile-slot');
  if (!slot) return;
  const tr = t();

  if (state.myProfile) {
    const prof = state.myProfile;
    const liveMatch = (mountedShell?.rankedRecords || annotateGlobalRanks(getActiveRawRecords())).find(
      (r) => r.pidHash === prof.pidHash
    );
    const activeRec = liveMatch || prof.record;
    const unlockedCount = activeRec.a.length;
    const lvTotal = totalLevels(activeRec.a, activeRec.lv);
    const ghWithCode = prof.code
      ? `${GITHUB_SUBMIT_URL}&code=${encodeURIComponent(prof.code)}`
      : GITHUB_SUBMIT_URL;

    slot.replaceChildren(
      el(
        'section',
        { className: 'lb-profile-card', dataset: { testid: 'lb-profile-card' } },
        el(
          'div',
          { className: 'lb-profile-head' },
          el(
            'div',
            null,
            el('h2', { className: 'lb-export-title' }, tr.profileTitle),
            el('p', { className: 'lb-export-subtitle' }, tr.profileSubtitle)
          ),
          el('span', { className: 'lb-export-badge' }, tr.profileBadge)
        ),
        el(
          'div',
          { className: 'lb-profile-summary' },
          el(
            'div',
            { className: 'lb-profile-meta' },
            liveMatch
              ? el('span', { className: 'lb-rank-badge' }, `#${liveMatch.globalRank}`)
              : el('span', { className: 'lb-you-pill' }, tr.profileNotRanked),
            el('strong', { raw: true, dataset: { testid: 'lb-profile-name' } }, activeRec.u),
            el('span', { className: 'lb-pill' }, `${formatInt(activeRec.s)} pts`),
            el('span', { className: 'lb-pill' }, `${unlockedCount}/${TOTAL_ACHIEVEMENTS}`),
            el('span', { className: 'lb-pill' }, `${lvTotal}/${TOTAL_LEVELS} lv`)
          ),
          el(
            'div',
            { className: 'lb-profile-actions' },
            el(
              'button',
              {
                type: 'button',
                className: 'lb-btn lb-btn--primary lb-btn--sm',
                dataset: { testid: 'lb-profile-open-ach' },
                onClick: (e) => openDrawer(prof.pidHash, e.currentTarget, activeRec),
              },
              tr.profileOpenDrawer
            ),
            prof.code
              ? el(
                  'a',
                  {
                    className: 'lb-btn lb-btn--sm lb-btn--github',
                    href: ghWithCode,
                    target: '_blank',
                    rel: 'noopener noreferrer',
                  },
                  tr.profileSubmitCodeGh
                )
              : null,
            el(
              'button',
              {
                type: 'button',
                className: 'lb-btn lb-btn--sm lb-btn--ghost',
                dataset: { testid: 'lb-profile-logout' },
                onClick: () => {
                  state.myProfile = null;
                  state.myPidHash = '';
                  state.profileError = '';
                  saveProfile(null);
                  renderProfileCard();
                  renderMain();
                },
              },
              tr.profileLogout
            )
          )
        )
      )
    );
    return;
  }

  const input = el('input', {
    type: 'text',
    className: 'lb-input',
    raw: true,
    placeholder: tr.profilePlaceholder,
    'aria-label': tr.profileTitle,
    dataset: { testid: 'lb-profile-code-input' },
  });

  const handleDecode = async () => {
    state.profileError = '';
    try {
      const decoded = await decodePlayerExportCode(input.value);
      state.myProfile = decoded;
      state.myPidHash = decoded.pidHash;
      saveProfile(decoded);
      renderProfileCard();
      renderMain();
      openDrawer(decoded.pidHash, null, decoded.record);
    } catch (err) {
      state.profileError = err?.message || 'Invalid code';
      renderProfileCard();
    }
  };

  const form = el(
    'form',
    {
      className: 'lb-profile-form',
      onSubmit: (e) => {
        e.preventDefault();
        void handleDecode();
      },
    },
    input,
    el(
      'button',
      {
        type: 'submit',
        className: 'lb-btn lb-btn--primary lb-btn--sm',
        dataset: { testid: 'lb-profile-submit' },
      },
      tr.profileSubmit
    )
  );

  slot.replaceChildren(
    el(
      'section',
      { className: 'lb-profile-card', dataset: { testid: 'lb-profile-card' } },
      el(
        'div',
        { className: 'lb-profile-head' },
        el(
          'div',
          null,
          el('h2', { className: 'lb-export-title' }, tr.profileTitle),
          el('p', { className: 'lb-export-subtitle' }, tr.profileSubtitle)
        ),
        el('span', { className: 'lb-export-badge' }, tr.profileBadge)
      ),
      form,
      state.profileError
        ? el('div', { className: 'lb-field-error', role: 'alert', dataset: { testid: 'lb-profile-error' } }, state.profileError)
        : null
    )
  );
}

function openDevModeration(op, rec) {
  state.devPanelOpen = true;
  state.devPendingAction = { op, pidHash: rec.pidHash, currentNick: rec.u };
  state.devSignedUrl = '';
  state.devError = '';
  syncStaticChrome();
  renderDevPanel();
  const slot = document.getElementById('lb-dev-slot');
  if (slot && typeof slot.scrollIntoView === 'function') {
    slot.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

async function handleDevUnlock(rawPassword) {
  const tr = t();
  const pw = String(rawPassword ?? '').trim();
  state.devError = '';
  if (pw.length < 6) {
    state.devError = tr.devWrongPass;
    renderDevPanel();
    return;
  }
  try {
    const resp = await fetch('./dev-meta.json', { cache: 'no-cache' });
    if (resp.ok) {
      const meta = await resp.json();
      if (!meta || meta.enabled !== true) {
        state.devError = tr.devNotConfigured;
        renderDevPanel();
        return;
      }
      const ok = await verifyDevPasswordHash(pw, meta);
      if (!ok) {
        state.devError = tr.devWrongPass;
        renderDevPanel();
        return;
      }
    }
  } catch {
    // Local preview without dev-meta.json: proceed; real check is enforced server-side in GitHub Actions.
  }

  state.devUnlocked = true;
  state.devPassword = pw;
  state.devError = '';
  syncStaticChrome();
  renderDevPanel();
  renderMain();
}

async function executeDevModeration(newNick = '') {
  const action = state.devPendingAction;
  if (!action || !state.devUnlocked || !state.devPassword) return;
  state.devError = '';
  try {
    const token = await encodeAdminCommandToken(
      { op: action.op, pidHash: action.pidHash, u: newNick },
      state.devPassword
    );
    const issueUrl = `${GITHUB_SUBMIT_URL}&title=${encodeURIComponent(
      `[Leaderboard Admin] ${action.op} ${action.pidHash}`
    )}&code=${encodeURIComponent(token)}`;
    state.devSignedUrl = issueUrl;
    try {
      await navigator.clipboard?.writeText(token);
    } catch {
      // Clipboard optional
    }
    renderDevPanel();
    window.open(issueUrl, '_blank', 'noopener,noreferrer');
  } catch (err) {
    state.devError = err?.message || 'Failed to sign admin command';
    renderDevPanel();
  }
}

function renderDevPanel() {
  const slot = document.getElementById('lb-dev-slot');
  if (!slot) return;
  if (!state.devPanelOpen) {
    slot.replaceChildren();
    setElementHidden(slot, true);
    return;
  }

  const tr = t();
  slot.hidden = false;
  slot.style.display = 'block';

  if (!state.devUnlocked) {
    const pwInput = el('input', {
      type: 'password',
      className: 'lb-input',
      autocomplete: 'current-password',
      placeholder: tr.devPlaceholder,
      'aria-label': tr.devPlaceholder,
      dataset: { testid: 'lb-dev-password-input' },
    });
    const form = el(
      'form',
      {
        className: 'lb-dev-form',
        onSubmit: (e) => {
          e.preventDefault();
          void handleDevUnlock(pwInput.value);
        },
      },
      pwInput,
      el(
        'button',
        { type: 'submit', className: 'lb-btn lb-btn--primary lb-btn--sm', dataset: { testid: 'lb-dev-login-btn' } },
        tr.devLogin
      )
    );
    slot.replaceChildren(
      el(
        'section',
        { className: 'lb-dev-panel', dataset: { testid: 'lb-dev-panel' } },
        el(
          'div',
          { className: 'lb-dev-head' },
          el('div', null, el('h2', { className: 'lb-export-title' }, tr.devTitle), el('p', { className: 'lb-export-subtitle' }, tr.devSubtitle))
        ),
        form,
        state.devError ? el('div', { className: 'lb-field-error', role: 'alert', dataset: { testid: 'lb-dev-error' } }, state.devError) : null
      )
    );
    return;
  }

  let pendingNode = null;
  if (state.devPendingAction) {
    const act = state.devPendingAction;
    if (act.op === 'rename') {
      const nickInput = el('input', {
        type: 'text',
        className: 'lb-input',
        raw: true,
        minlength: '2',
        maxlength: '24',
        value: act.currentNick,
        placeholder: tr.devNewNickPlaceholder,
        dataset: { testid: 'lb-dev-rename-input' },
      });
      pendingNode = el(
        'form',
        {
          className: 'lb-dev-action-box',
          dataset: { testid: 'lb-dev-action-box' },
          onSubmit: (e) => {
            e.preventDefault();
            void executeDevModeration(nickInput.value);
          },
        },
        el('strong', { raw: true }, tr.devRenamePrompt(act.currentNick)),
        el(
          'div',
          { className: 'lb-dev-form' },
          nickInput,
          el('button', { type: 'submit', className: 'lb-btn lb-btn--primary lb-btn--sm', dataset: { testid: 'lb-dev-confirm' } }, tr.devConfirmRename),
          el(
            'button',
            {
              type: 'button',
              className: 'lb-btn lb-btn--sm lb-btn--ghost',
              onClick: () => {
                state.devPendingAction = null;
                state.devSignedUrl = '';
                renderDevPanel();
              },
            },
            tr.devCancel
          )
        )
      );
    } else {
      pendingNode = el(
        'div',
        { className: 'lb-dev-action-box', dataset: { testid: 'lb-dev-action-box' } },
        el('strong', { raw: true }, tr.devDeletePrompt(act.currentNick, act.pidHash)),
        el(
          'div',
          { className: 'lb-dev-form' },
          el(
            'button',
            {
              type: 'button',
              className: 'lb-btn lb-btn--sm lb-btn--danger',
              dataset: { testid: 'lb-dev-confirm' },
              onClick: () => void executeDevModeration(),
            },
            tr.devConfirmDelete
          ),
          el(
            'button',
            {
              type: 'button',
              className: 'lb-btn lb-btn--sm lb-btn--ghost',
              onClick: () => {
                state.devPendingAction = null;
                state.devSignedUrl = '';
                renderDevPanel();
              },
            },
            tr.devCancel
          )
        )
      );
    }
  }

  slot.replaceChildren(
    el(
      'section',
      { className: 'lb-dev-panel lb-dev-panel--active', dataset: { testid: 'lb-dev-panel' } },
      el(
        'div',
        { className: 'lb-dev-head' },
        el('div', null, el('h2', { className: 'lb-export-title' }, tr.devTitle), el('p', { className: 'lb-export-subtitle' }, tr.devActiveHint)),
        el(
          'button',
          {
            type: 'button',
            className: 'lb-btn lb-btn--sm lb-btn--ghost',
            dataset: { testid: 'lb-dev-logout' },
            onClick: () => {
              state.devUnlocked = false;
              state.devPassword = '';
              state.devPendingAction = null;
              state.devSignedUrl = '';
              state.devError = '';
              state.devPanelOpen = false;
              syncStaticChrome();
              renderDevPanel();
              renderMain();
            },
          },
          tr.devLogout
        )
      ),
      pendingNode,
      state.devSignedUrl
        ? el(
            'div',
            { className: 'lb-dev-action-box', role: 'status', dataset: { testid: 'lb-dev-signed-box' } },
            el('span', null, tr.devSignedReady),
            el(
              'a',
              {
                className: 'lb-btn lb-btn--primary lb-btn--sm',
                href: state.devSignedUrl,
                target: '_blank',
                rel: 'noopener noreferrer',
              },
              tr.devOpenIssueLink
            )
          )
        : null,
      state.devError ? el('div', { className: 'lb-field-error', role: 'alert' }, state.devError) : null
    )
  );
}

function handleGlobalKeyDown(event) {
  if (!state.drawerPidHash) return;
  const drawer = document.querySelector('.lb-drawer');
  if (!drawer) return;

  if (event.key === 'Escape') {
    event.preventDefault();
    closeDrawer();
    return;
  }

  if (event.key === 'Tab') {
    const focusables = Array.from(
      drawer.querySelectorAll(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
    if (focusables.length === 0) {
      event.preventDefault();
      drawer.focus();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && (document.activeElement === first || !drawer.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
}

function readCachedLiveSnapshot() {
  const raw = safeStorageGet(STORAGE_KEYS.cache);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.records)) return null;
    const records = normalizeLeaderboardRecords(parsed.records);
    return {
      records,
      cachedAt: typeof parsed.cachedAt === 'string' ? parsed.cachedAt : '',
    };
  } catch {
    return null;
  }
}

function saveCachedLiveSnapshot(records) {
  const nowIso = new Date().toISOString();
  safeStorageSet(
    STORAGE_KEYS.cache,
    JSON.stringify({
      cachedAt: nowIso,
      records,
    })
  );
  return nowIso;
}

async function loadLiveLeaderboard({ manual = false } = {}) {
  if (activeFetchController) {
    activeFetchController.abort();
  }
  const controller = new AbortController();
  activeFetchController = controller;

  if (manual && state.demoMode) {
    state.demoMode = false;
    syncUrlDemoParam(false);
  }

  state.loading = true;
  state.error = null;
  syncStaticChrome();
  renderBanners();
  if (state.liveRecords === null && !state.demoMode) {
    renderMain();
  }

  const timeoutId = window.setTimeout(() => {
    controller.abort();
  }, FETCH_TIMEOUT_MS);

  try {
    const response = await window.fetch('./leaderboard.json', {
      cache: 'no-cache',
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const payload = await response.json();
    const normalized = normalizeLeaderboardRecords(payload);
    if (activeFetchController !== controller) return;

    state.liveRecords = normalized;
    state.sourceMode = 'live';
    state.cachedAt = saveCachedLiveSnapshot(normalized);
    state.error = null;
    state.loading = false;
  } catch (err) {
    if (activeFetchController !== controller) return;
    state.loading = false;

    if (state.liveRecords !== null) {
      state.sourceMode = 'offline';
      state.error = null;
    } else {
      const cached = err instanceof SyntaxError || err instanceof TypeError ? null : readCachedLiveSnapshot();
      if (cached && cached.records.length > 0) {
        state.liveRecords = cached.records;
        state.cachedAt = cached.cachedAt;
        state.sourceMode = 'cache';
        state.error = null;
      } else {
        state.error = err instanceof Error ? err.message : 'Network error';
      }
    }
  } finally {
    window.clearTimeout(timeoutId);
    if (activeFetchController === controller) {
      activeFetchController = null;
    }
  }

  syncStaticChrome();
  renderBanners();
  renderMain();
}

async function resolveMyPidHash(params) {
  const meParam = (params.get('me') || '').trim().toLowerCase();
  if (PID_HASH_RE.test(meParam)) {
    safeStorageSet(STORAGE_KEYS.me, meParam);
    return meParam;
  }

  // Optional local pid lookup (if a user pastes/passes ?pid=, hash client-side and scrub URL immediately).
  const rawPid = (params.get('pid') || '').trim();
  if (rawPid) {
    try {
      const derived = await computePidHashHex16(rawPid);
      safeStorageSet(STORAGE_KEYS.me, derived);
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('pid');
      cleanUrl.searchParams.set('me', derived);
      window.history.replaceState(null, '', `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
      return derived;
    } catch {
      // Fall through to saved pidHash.
    }
  }

  const savedMe = (safeStorageGet(STORAGE_KEYS.me) || '').trim().toLowerCase();
  if (PID_HASH_RE.test(savedMe)) {
    return savedMe;
  }
  return '';
}

async function initApp() {
  if (activeFetchController) {
    activeFetchController.abort();
    activeFetchController = null;
  }
  state.hasManualTheme = false;
  state.loading = true;
  state.error = null;
  state.sourceMode = 'live';
  state.cachedAt = '';
  state.liveRecords = null;
  state.filters = createEmptyFilters();
  state.filtersCollapsedMobile = false;
  state.sortBy = 's';
  state.sortDir = 'desc';
  state.drawerPidHash = null;
  state.drawerCustomRecord = null;
  state.drawerFilter = 'all';
  state.drawerTriggerEl = null;
  state.profileError = '';
  state.devPanelOpen = false;
  state.devUnlocked = false;
  state.devPassword = '';
  state.devError = '';
  state.devPendingAction = null;
  state.devSignedUrl = '';
  mountedShell = null;

  const params = new URLSearchParams(window.location.search);

  state.theme = resolveInitialTheme();
  document.documentElement.setAttribute('data-theme', state.theme);

  state.lang = resolveInitialLang(params);
  document.documentElement.setAttribute('lang', state.lang);

  state.myProfile = loadSavedProfile();
  state.myPidHash = state.myProfile?.pidHash || (await resolveMyPidHash(params));

  // Wire header controls
  document.getElementById('lb-hero-refresh')?.addEventListener('click', () => {
    void loadLiveLeaderboard({ manual: true });
  });

  document.getElementById('lb-theme-toggle')?.addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark', true);
  });

  document.getElementById('lb-lang-toggle')?.addEventListener('click', () => {
    applyLang(state.lang === 'ru' ? 'en' : 'ru', true);
  });

  document.getElementById('lb-dev-toggle')?.addEventListener('click', () => {
    state.devPanelOpen = !state.devPanelOpen;
    syncStaticChrome();
    renderDevPanel();
  });

  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onSchemeChange = (e) => {
      if (!state.hasManualTheme) {
        applyTheme(e.matches ? 'light' : 'dark', false);
      }
    };
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onSchemeChange);
    }
  }

  document.removeEventListener('keydown', handleGlobalKeyDown);
  document.addEventListener('keydown', handleGlobalKeyDown);

  syncStaticChrome();
  renderBanners();
  renderDevPanel();
  renderProfileCard();
  renderMain();
  await loadLiveLeaderboard({ manual: false });
}

export { initApp };

if (typeof document !== 'undefined' && !globalThis.__NWERO_LB_MANUAL_INIT__) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => void initApp());
  } else {
    void initApp();
  }
}
