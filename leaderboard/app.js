// Neuro Achievements Leaderboard — Standalone GitHub Pages Interactive Frontend
// Pure ES module, zero external runtime dependencies, strict DOM text-node rendering.

import { initEasterEggs } from './features/easter-eggs.mjs?v=20261211a';
import {
  renderOnboarding,
  initDeepLinks,
  syncProfileHash,
  parseProfileHash,
  revealOnboarding,
  createShareButton,
} from './features/onboarding.mjs?v=20261217a';
import { renderNextGoals } from './features/next-goals.mjs?v=20261211a';
import { openRarestReveal, rarestHint } from './features/rarest-reveal.mjs?v=20261211a';
import {
  buildShowcasePicker,
  buildShowcaseBadge,
  initialShowcase,
  withShowcaseLine,
} from './features/showcase.mjs?v=20261211a';

import {
  TOTAL_ACHIEVEMENTS,
  TOTAL_LEVELS,
  TOTAL_SECRETS,
  CANONICAL_GROUPS,
  GROUP_LABELS_EN,
  CATALOG,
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
  normalizeDevPassword,
} from './leaderboard-shared.mjs?v=20261211a';
import {
  bindAchievementDetail,
  resetAchievementDetail,
  requestAchievementPlate,
} from './features/achievement-detail.mjs?v=20261211a';

const GITHUB_SUBMIT_URL = 'https://github.com/NweroAI/nwero-leaderboard/issues/new?template=leaderboard.yml';
const GMAIL_SUBMIT_URL =
  'https://mail.google.com/mail/?view=cm&fs=1&to=achievementsnwero%40gmail.com&su=%5BLeaderboard%20Submission%5D%20Neuro';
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
const PUBLIC_CATALOG = Object.freeze(CATALOG.filter((ach) => !ach.secret));
const PUBLIC_ID_SET = new Set(PUBLIC_CATALOG.map((ach) => ach.id));

const I18N = Object.freeze({
  ru: {
    pageTitle: 'Neuro Leaderboard — Глобальный рейтинг достижений',
    hudTag: 'NEURO // ЛИДЕРБОРД',
    refresh: '↻ Обновить',
    refreshing: '↻ Загрузка…',
    refreshAria: 'Обновить таблицу лидеров',
    themeToLight: '☀ Светлая',
    themeToDark: '🌙 Тёмная',
    themeAria: 'Переключить тему оформления',
    langAria: 'Переключить язык на английский (Switch to English)',
    heroTitle: 'NEURO LEADERBOARD',
    heroSubtitle: 'Глобальный рейтинг достижений Neuro · 52 ачивки · 90 уровней',
    submitGithub: 'Через GitHub (нужен вход)',
    submitGmail: 'Отправить через Gmail',
    submitEmail: 'Отправить по почте',
    sourceCache: 'Локальный кэш',
    sourceOffline: 'Офлайн-снимок',
    sourceUpdatedPrefix: 'Сохранено:',
    sourceOfflineNote: 'Не удалось получить свежий leaderboard.json — показана сохранённая копия.',
    ctaTitle: 'Хотите попасть в таблицу?',
    ctaSubtitle: 'Войдите в GitHub, чтобы отправить одноразовый код из Neuro через Issue. Без аккаунта GitHub отправьте код по почте.',
    ctaBadge: 'ПОЧТА БЕЗ GITHUB',
    ctaHowTo: 'Как попасть в таблицу ↑',
    statsSectionAria: 'Статистика сообщества',
    statPlayersLabel: 'Игроков в рейтинге',
    statPlatinumSub: (n) => `Платину открыли: ${n}`,
    statRarestLabel: 'Редчайшая публичная ачивка',
    statRarestNone: 'Пока нет открытых публичных ачивок',
    statRarestRate: (pct, count) => `${pct}% игроков (${count})`,
    statCompletionLabel: 'Среднее завершение',
    statCompletionSub: (avg) => `${avg} / ${TOTAL_ACHIEVEMENTS} ачивок`,
    statActivityLabel: 'Активность сообщества',
    statMsgsKey: '💬 сообщений',
    statTracksKey: '🎤 караоке',
    podiumAria: 'Тройка лидеров',
    podiumCardAria: (rank, name, score) => `Место #${rank}: ${name}, ${score} очков`,
    youBadge: 'Вы',
    ownProfileBadge: 'Мой профиль',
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
    filterAchLabel: 'Публичная ачивка',
    filterAnyAch: `Любая публичная ачивка (${PUBLIC_CATALOG.length})`,
    filterRarityLabel: 'Редкость и тип',
    filterRarityGroupAria: 'Фильтры по редкости',
    chips: {
      platinum: 'Платина',
      secret: 'Есть секретные',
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
    resultsRankPreserved: 'Ранг игрока не меняется при фильтрах',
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
      'Станьте первым игроком в рейтинге Neuro: экспортируйте одноразовый код в приложении Neuro и отправьте его через GitHub или почту. Свой прогресс можно посмотреть уже сейчас в блоке «Мой профиль по коду» выше.',
    emptySubmitFirst: 'Отправить первый результат',
    emptyEnterCode: 'Войти по коду',
    emptyOpenMyProfile: 'Мои ачивки',
    filteredEmptyTitle: 'Игроки не найдены',
    filteredEmptyText: 'По текущим параметрам поиска и фильтрации нет совпадений.',
    filteredResetBtn: 'Сбросить фильтры',
    skeletonAria: 'Загрузка таблицы лидеров',
    errorTitle: 'Не удалось загрузить таблицу лидеров',
    errorText: 'Проверьте подключение к сети или обновите данные позже.',
    errorRetry: 'Повторить',
    drawerCloseAria: 'Закрыть профиль игрока',
    drawerPublicSecretHint:
      'Секретные ачивки других игроков скрыты. Вставьте свой код в «Мой профиль по коду», чтобы открыть свой профиль и свои секретные ачивки.',
    kpiScore: 'Очки',
    kpiAch: (pct) => `Ачивки (${pct}%)`,
    kpiLevels: 'Уровни',
    kpiSecrets: 'Секретные',
    breakdownAria: 'Разбивка очков',
    bdRegular: 'Обычные (×20)',
    bdLevels: 'Уровни (×10)',
    bdSecret: 'Секретные (×35)',
    bdPlatinum: 'Платина',
    bdShortRegular: (v) => `Обычные +${v}`,
    bdShortLevels: (v) => `Уровни +${v}`,
    bdShortSecret: (v) => `Секретные +${v}`,
    bdShortPlatinum: (v) => `Платина +${v}`,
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
    drawerGroupCount: (n, total) => `${n} из ${total}`,
    drawerGroupCountTitle: (n, total) => `Открыто ${n} из ${total}`,
    rarityTitle: (pct) => `Есть у ${pct}% игроков`,
    rarityLabel: (pct) => `${pct}% игроков`,
    drawerUnrankedBadge: 'Вне таблицы',
    secretMaskedTitle: '???',
    secretOwnLockedCond: 'Секретная ачивка — откроется сама',
    secretHiddenCond: 'Секретная ачивка — скрыта от чужих глаз',
    secretUnlockedHiddenTag: 'Открыта',
    profileTitle: '✦ Мой профиль по коду',
    profileSubtitle:
      'Вставьте одноразовый код из «Настройки → Лидерборд» в Neuro, чтобы увидеть свой ранг, разбивку очков, открытые и закрытые ачивки (включая ваши секретные).',
    profileBadge: 'ЛОКАЛЬНО В БРАУЗЕРЕ',
    profilePlaceholder: 'Вставьте код из Neuro (eyJ...)',
    profileInputAria: 'Одноразовый код профиля Neuro',
    profileSubmit: 'Войти по коду',
    profilePrivacyNote:
      'Код проверяется прямо в браузере и никуда не отправляется.',
    profileOpenDrawer: 'Мои ачивки (открытые / закрытые)',
    profileLogout: 'Выйти',
    profileNotRanked: 'Ещё не в таблице',
    profileSubmitCodeGh: 'Через GitHub (нужен вход)',
    profileSubmitCodeEmail: 'Отправить по почте',
    profileEmptyCodeError: 'Вставьте код из «Настройки → Лидерборд» в приложении Neuro.',
    devBtnLabel: '⚙ Dev',
    devBtnActive: '⚙ Dev: ON',
    devBtnAria: 'Режим разработчика',
    devBadge: 'DEV MODE',
    devTitle: '✦ Режим разработчика',
    devSubtitle:
      'Проверка пароля выполняется локально по PBKDF2-хешу из dev-meta.json (LEADERBOARD_ADMIN_PASSWORD). Пароль хранится только в оперативной памяти до выхода.',
    devPlaceholder: 'Пароль разработчика',
    devPasswordLabel: 'Пароль администратора',
    devLogin: 'Войти',
    devChecking: 'Проверка…',
    devLogout: 'Выйти',
    devWrongPass:
      'Неверный пароль разработчика. Если вы недавно меняли секрет LEADERBOARD_ADMIN_PASSWORD, перезапустите workflow «Deploy Leaderboard Pages» в GitHub Actions — сайт хранит хеш, созданный при последнем деплое.',
    devEmptyPass: 'Введите пароль разработчика (минимум 16 символов).',
    devShortSecret:
      'Секрет LEADERBOARD_ADMIN_PASSWORD короче 16 символов. Задайте пароль подлиннее в GitHub Secrets и перезапустите «Deploy Leaderboard Pages».',
    devNotConfigured:
      'Секрет LEADERBOARD_ADMIN_PASSWORD не настроен в GitHub Secrets или dev-meta.json недоступен.',
    devActiveHint:
      'Режим разработчика активен: «Изменить ник» и «Удалить» доступны в строках таблицы и в профиле игрока.',
    devDrawerLabel: 'Модерация',
    devRenameBtn: 'Изменить ник',
    devDeleteBtn: 'Удалить',
    devRenameModalTitle: '✦ Изменить ник игрока',
    devDeleteModalTitle: '✦ Удалить игрока из таблицы',
    devNewNickLabel: 'Новый никнейм (2–24 символа)',
    devNewNickPlaceholder: 'Введите новый никнейм',
    devNickError: 'Никнейм должен содержать от 2 до 24 символов.',
    devConfirmRename: 'Подписать команду',
    devDeleteWarning:
      'Подписанная одноразовая команда удалит этого игрока из leaderboard.json после отправки GitHub Issue.',
    devConfirmDelete: 'Подписать удаление',
    devCancel: 'Отмена',
    devClose: 'Закрыть',
    devSignedTitle: 'Одноразовая команда подписана (HMAC-SHA256)',
    devSignedHint:
      'Откройте предзаполненный GitHub Issue для применения действия, либо скопируйте команду вручную.',
    devOpenIssueLink: 'Открыть GitHub Issue ↗',
    devCopyCommand: 'Копировать команду',
    devCopiedFlash: 'Скопировано!',
    devSignError: 'Не удалось подписать команду разработчика.',
    noMailModalTitle: 'Отправка по почте',
    noMailLead: 'Выберите, где открыть черновик письма',
    noMailSub:
      'Откройте своё почтовое приложение или Gmail в браузере. Можно также скопировать адрес и отправить код самостоятельно.',
    noMailOpenGmail: 'Открыть Gmail в браузере ↗',
    noMailCopyAddr: 'Скопировать адрес',
    noMailCopiedAddr: 'Адрес скопирован!',
    noMailTrySystem: 'Открыть почтовое приложение',
    noMailOr: 'или',
    footerCopy: 'NEURO ACHIEVEMENTS LEADERBOARD · ПРИВАТНЫЕ ПОДПИСАННЫЕ СНИМКИ',
    footerRepo: 'GitHub Репозиторий',
    footerSubmit: 'Отправить код (Issue)',
  },
  en: {
    pageTitle: 'Neuro Leaderboard — Global Achievements Ranking',
    hudTag: 'NEURO // LEADERBOARD',
    refresh: '↻ Refresh',
    refreshing: '↻ Loading…',
    refreshAria: 'Refresh leaderboard data',
    themeToLight: '☀ Light',
    themeToDark: '🌙 Dark',
    themeAria: 'Toggle color theme',
    langAria: 'Switch language to Russian (Переключить на русский)',
    heroTitle: 'NEURO LEADERBOARD',
    heroSubtitle: 'Global Neuro Achievements Ranking · 52 Achievements · 90 Levels',
    submitGithub: 'Via GitHub (sign-in required)',
    submitGmail: 'Send via Gmail',
    submitEmail: 'Send by email',
    sourceCache: 'Local Cache',
    sourceOffline: 'Offline Snapshot',
    sourceUpdatedPrefix: 'Cached:',
    sourceOfflineNote: 'Could not reach live leaderboard.json — showing last cached snapshot.',
    ctaTitle: 'Want to join the leaderboard?',
    ctaSubtitle: 'Sign in to GitHub to submit your single-use Neuro code via an issue, or email it without a GitHub account.',
    ctaBadge: 'EMAIL WITHOUT GITHUB',
    ctaHowTo: 'How to join ↑',
    statsSectionAria: 'Community statistics',
    statPlayersLabel: 'Ranked Players',
    statPlatinumSub: (n) => `Platinum unlocked: ${n}`,
    statRarestLabel: 'Rarest Public Badge',
    statRarestNone: 'No public achievements unlocked yet',
    statRarestRate: (pct, count) => `${pct}% of players (${count})`,
    statCompletionLabel: 'Average Completion',
    statCompletionSub: (avg) => `${avg} / ${TOTAL_ACHIEVEMENTS} achievements`,
    statActivityLabel: 'Community Activity',
    statMsgsKey: '💬 messages',
    statTracksKey: '🎤 karaoke',
    podiumAria: 'Top 3 Podium',
    podiumCardAria: (rank, name, score) => `Rank #${rank}: ${name}, ${score} points`,
    youBadge: 'You',
    ownProfileBadge: 'My Profile',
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
    filterAchLabel: 'Public Achievement',
    filterAnyAch: `Any public achievement (${PUBLIC_CATALOG.length})`,
    filterRarityLabel: 'Rarity & Type',
    filterRarityGroupAria: 'Filter by rarity and type',
    chips: {
      platinum: 'Platinum',
      secret: 'Has Secrets',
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
    resultsRankPreserved: 'Ranks stay global when filtering',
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
      'Be the first ranked Neuro player: export a single-use signed code from the Neuro app and submit it via GitHub or Email. You can inspect your personal progress right now using “My Profile via Code” above.',
    emptySubmitFirst: 'Submit First Score',
    emptyEnterCode: 'Sign In via Code',
    emptyOpenMyProfile: 'My Achievements',
    filteredEmptyTitle: 'No Players Match Your Filters',
    filteredEmptyText: 'Try adjusting your nickname search or clearing active filter chips.',
    filteredResetBtn: 'Clear filters',
    skeletonAria: 'Loading leaderboard',
    errorTitle: 'Could Not Load Leaderboard Data',
    errorText: 'Please check your network connection or refresh again in a moment.',
    errorRetry: 'Retry',
    drawerCloseAria: 'Close player profile',
    drawerPublicSecretHint:
      'Other players’ secret achievements stay hidden. Paste your own code in “My Profile via Code” to unlock your personal profile and secrets.',
    kpiScore: 'Score',
    kpiAch: (pct) => `Achievements (${pct}%)`,
    kpiLevels: 'Levels',
    kpiSecrets: 'Secrets',
    breakdownAria: 'Score breakdown',
    bdRegular: 'Regular (×20)',
    bdLevels: 'Levels (×10)',
    bdSecret: 'Secrets (×35)',
    bdPlatinum: 'Platinum',
    bdShortRegular: (v) => `Regular +${v}`,
    bdShortLevels: (v) => `Levels +${v}`,
    bdShortSecret: (v) => `Secrets +${v}`,
    bdShortPlatinum: (v) => `Platinum +${v}`,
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
    drawerGroupCount: (n, total) => `${n} of ${total}`,
    drawerGroupCountTitle: (n, total) => `Unlocked ${n} of ${total}`,
    rarityTitle: (pct) => `Unlocked by ${pct}% of players`,
    rarityLabel: (pct) => `${pct}% of players`,
    drawerUnrankedBadge: 'Unranked',
    secretMaskedTitle: '???',
    secretOwnLockedCond: 'Secret achievement — unlocks automatically',
    secretHiddenCond: 'Secret achievement — hidden from others',
    secretUnlockedHiddenTag: 'Unlocked',
    profileTitle: '✦ My Profile via Code',
    profileSubtitle:
      'Paste your single-use code from Neuro (Settings → Leaderboard) to view your live rank, score breakdown, and unlocked/locked achievements (including your own secrets).',
    profileBadge: 'LOCAL DECODE',
    profilePlaceholder: 'Paste your Neuro code (eyJ...)',
    profileInputAria: 'Single-use Neuro profile code',
    profileSubmit: 'Open Profile',
    profilePrivacyNote:
      'The code is checked right in your browser and is not sent anywhere.',
    profileOpenDrawer: 'My Achievements (Unlocked / Locked)',
    profileLogout: 'Sign Out',
    profileNotRanked: 'Not on board yet',
    profileSubmitCodeGh: 'Via GitHub (sign-in required)',
    profileSubmitCodeEmail: 'Send by email',
    profileEmptyCodeError: 'Paste a code exported from Neuro (Settings → Leaderboard).',
    devBtnLabel: '⚙ Dev',
    devBtnActive: '⚙ Dev: ON',
    devBtnAria: 'Developer Mode',
    devBadge: 'DEV MODE',
    devTitle: '✦ Developer Mode',
    devSubtitle:
      'Password is verified locally against PBKDF2 metadata in dev-meta.json (LEADERBOARD_ADMIN_PASSWORD) and kept strictly in memory until you exit.',
    devPlaceholder: 'Developer password',
    devPasswordLabel: 'Admin password',
    devLogin: 'Unlock',
    devChecking: 'Verifying…',
    devLogout: 'Exit',
    devWrongPass:
      'Incorrect developer password. If you recently changed the LEADERBOARD_ADMIN_PASSWORD secret, re-run the “Deploy Leaderboard Pages” workflow in GitHub Actions — the site keeps the hash generated by the last deploy.',
    devEmptyPass: 'Enter the developer password (at least 16 characters).',
    devShortSecret:
      'The LEADERBOARD_ADMIN_PASSWORD secret is shorter than 16 characters. Set a longer one in GitHub Secrets and re-run “Deploy Leaderboard Pages”.',
    devNotConfigured:
      'LEADERBOARD_ADMIN_PASSWORD secret is not configured in GitHub Secrets or dev-meta.json is unavailable.',
    devActiveHint:
      'Developer mode active: Rename and Delete actions are enabled on every player row and inside player drawers.',
    devDrawerLabel: 'Moderation',
    devRenameBtn: 'Rename',
    devDeleteBtn: 'Delete',
    devRenameModalTitle: '✦ Rename Player',
    devDeleteModalTitle: '✦ Delete Player',
    devNewNickLabel: 'New nickname (2–24 chars)',
    devNewNickPlaceholder: 'Enter new nickname',
    devNickError: 'Nickname must be between 2 and 24 characters.',
    devConfirmRename: 'Sign Command',
    devDeleteWarning:
      'This single-use signed command removes the player from leaderboard.json once the GitHub Issue is submitted.',
    devConfirmDelete: 'Sign Deletion',
    devCancel: 'Cancel',
    devClose: 'Close',
    devSignedTitle: 'Single-use command signed (HMAC-SHA256)',
    devSignedHint:
      'Open the prefilled GitHub Issue to apply the action, or copy the signed command manually.',
    devOpenIssueLink: 'Open GitHub Issue ↗',
    devCopyCommand: 'Copy Command',
    devCopiedFlash: 'Copied!',
    devSignError: 'Could not sign developer moderation command.',
    noMailModalTitle: 'Send by email',
    noMailLead: 'Choose where to open your email draft',
    noMailSub:
      'Open your email app or Gmail in the browser. You can also copy the address and send the code yourself.',
    noMailOpenGmail: 'Open Gmail in Browser ↗',
    noMailCopyAddr: 'Copy Address',
    noMailCopiedAddr: 'Address copied!',
    noMailTrySystem: 'Open email app',
    noMailOr: 'or',
    footerCopy: 'NEURO ACHIEVEMENTS LEADERBOARD · PRIVACY-FIRST SIGNED SNAPSHOTS',
    footerRepo: 'GitHub Repository',
    footerSubmit: 'Submit Code (Issue)',
  },
});

const FILTER_CHIP_KEYS = Object.freeze([
  'platinum',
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

function safeStorageRemove(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage restrictions.
  }
}

async function safeCopyToClipboard(text) {
  if (typeof text !== 'string' || !text) return false;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    return false;
  }
  return false;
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

/** Lock/unlock page scroll under a modal or drawer (html + body, so iOS does not scroll the page behind). */
function setScrollLock(locked) {
  const v = locked ? 'hidden' : '';
  document.documentElement.style.overflow = v;
  document.body.style.overflow = v;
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
  profileDraft: '',
  devUnlocked: false,
  devPassword: '', // kept strictly in memory
  activeModal: null, // null | { type: 'dev-auth', error, busy } | { type: 'dev-rename'|'dev-delete', pidHash, currentNick, draftNick, error, signedToken, issueUrl, copied }
  modalTriggerEl: null,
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
    // RU: 09.12.2026; EN: "9 Dec 2026" (numeric dd/mm vs mm/dd is ambiguous for English readers).
    if (state.lang === 'en') {
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }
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

// 'Ваш список' is a catalog category (the 17 base achievements), not a heading addressed to the viewer,
// so it is shown with a neutral name on every profile (RU and EN consistent).
const GROUP_DISPLAY_RU = Object.freeze({ 'Ваш список': 'Основные' });
const GROUP_DISPLAY_EN = Object.freeze({ 'Ваш список': 'Core' });

function groupTitle(groupName) {
  if (state.lang === 'en') {
    return GROUP_DISPLAY_EN[groupName] || GROUP_LABELS_EN[groupName] || groupName;
  }
  return GROUP_DISPLAY_RU[groupName] || groupName;
}

function getActiveRawRecords() {
  return Array.isArray(state.liveRecords) ? state.liveRecords : [];
}

function buildPrefilledGithubSubmitUrl(code, title = '', showcase = '') {
  const params = new URLSearchParams();
  params.set('template', 'leaderboard.yml');
  if (title) params.set('title', title);
  if (code) params.set('code', code);
  if (showcase) params.set('showcase', showcase);
  return `https://github.com/NweroAI/nwero-leaderboard/issues/new?${params.toString()}`;
}

function emailSubmissionBody(code, showcase) {
  return code ? withShowcaseLine(`Neuro Leaderboard Single-Use Submission Code:\n\n${code}\n`, showcase) : '';
}

function buildMailtoSubmitUrl(code, showcase = '') {
  const body = emailSubmissionBody(code, showcase);
  return body ? `${EMAIL_SUBMIT_URL}&body=${encodeURIComponent(body)}` : EMAIL_SUBMIT_URL;
}

function buildPrefilledEmailSubmitUrl(code, showcase = '') {
  const subject = '[Leaderboard Submission] Neuro';
  const body = emailSubmissionBody(code, showcase);
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    'achievementsnwero@gmail.com'
  )}&su=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ''}`;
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
    // A shared language override applies on arrival, not after another manual choice.
    const url = new URL(window.location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', state.lang);
      window.history.replaceState(window.history.state, '', url);
    }
  }
  mountedShell = null;
  syncStaticChrome();
  renderBanners();
  renderDevStatusStrip();
  renderProfileCard();
  renderOnboarding(state.lang, onEmailLinkClick);
  renderMain();
  if (state.drawerPidHash || state.drawerCustomRecord) {
    renderDrawer();
  }
  if (state.activeModal) {
    renderModal();
  }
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
    devBtn.setAttribute('aria-label', tr.devBtnAria);
    devBtn.setAttribute('aria-pressed', state.devUnlocked ? 'true' : 'false');
  }

  const heroTitle = document.getElementById('lb-hero-title');
  if (heroTitle) heroTitle.textContent = tr.heroTitle;

  const heroSub = document.getElementById('lb-hero-subtitle');
  if (heroSub) heroSub.textContent = tr.heroSubtitle;

  const heroGh = document.getElementById('lb-hero-github');
  if (heroGh) heroGh.textContent = tr.submitGithub;

  const heroGmail = document.getElementById('lb-hero-gmail');
  if (heroGmail) heroGmail.textContent = tr.submitGmail;

  const heroEmail = document.getElementById('lb-hero-email');
  if (heroEmail) heroEmail.textContent = tr.submitEmail;

  const ctaHeading = document.getElementById('lb-cta-heading');
  if (ctaHeading) ctaHeading.textContent = tr.ctaTitle;

  const ctaSubtitle = document.getElementById('lb-cta-subtitle');
  if (ctaSubtitle) ctaSubtitle.textContent = tr.ctaSubtitle;

  const ctaBadge = document.getElementById('lb-cta-badge');
  if (ctaBadge) ctaBadge.textContent = tr.ctaBadge;

  const ctaHowTo = document.getElementById('lb-cta-howto');
  if (ctaHowTo) {
    ctaHowTo.textContent = tr.ctaHowTo;
    if (!ctaHowTo.dataset.bound) {
      ctaHowTo.dataset.bound = '1';
      ctaHowTo.addEventListener('click', (event) => {
        event.preventDefault();
        revealOnboarding();
      });
    }
  }

  const ctaGh = document.getElementById('lb-cta-github');
  if (ctaGh) ctaGh.textContent = tr.submitGithub;

  const ctaGmail = document.getElementById('lb-cta-gmail');
  if (ctaGmail) ctaGmail.textContent = tr.submitGmail;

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
    const saved = Date.parse(state.cachedAt);
    const stamp = Number.isFinite(saved)
      ? new Intl.DateTimeFormat(state.lang, { dateStyle: 'medium', timeStyle: 'short' }).format(saved)
      : '';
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
          el('span', { className: 'lb-source-square', 'aria-hidden': 'true' }),
          el('span', null, sourceLabel)
        ),
        el('span', { className: 'lb-offline-meta' }, stamp ? `${tr.sourceUpdatedPrefix} ${stamp} · ${tr.sourceOfflineNote}` : tr.sourceOfflineNote),
        el(
          'div',
          { className: 'lb-offline-actions' },
          el(
            'button',
            {
              type: 'button',
              className: `lb-btn lb-btn--sm lb-btn-refresh${state.loading ? ' is-loading' : ''}`,
              onClick: () => void loadLiveLeaderboard(),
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

/* ==========================================================================
   Personal Profile by Code ("Мой профиль по коду")
   ========================================================================== */

function restoreSavedProfile() {
  const raw = safeStorageGet(STORAGE_KEYS.profile);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed.code !== 'string' ||
      !PID_HASH_RE.test(String(parsed.pidHash || '')) ||
      !parsed.record ||
      typeof parsed.record.u !== 'string' ||
      !Array.isArray(parsed.record.a)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveProfile(profile) {
  safeStorageSet(STORAGE_KEYS.profile, JSON.stringify(profile));
}

async function signInWithProfileCode(rawInput) {
  const tr = t();
  const trimmed = String(rawInput ?? '').trim();
  state.profileDraft = trimmed;
  if (!trimmed) {
    state.profileError = tr.profileEmptyCodeError;
    renderProfileCard();
    return false;
  }

  try {
    const decoded = await decodePlayerExportCode(trimmed);
    state.myProfile = decoded;
    state.myPidHash = decoded.pidHash;
    state.profileError = '';
    state.profileDraft = '';
    saveProfile(decoded);
    safeStorageSet(STORAGE_KEYS.me, decoded.pidHash);
    renderProfileCard();
    renderMain();
    if (state.drawerPidHash || state.drawerCustomRecord) {
      renderDrawer();
    }
    try {
      const liveRec = findCurrentPlayerRecord(decoded.pidHash);
      eggs.onOwnProfileOpened?.({
        pct: Math.round((decoded.record.a.length / TOTAL_ACHIEVEMENTS) * 100),
        rank: liveRec ? liveRec.globalRank : null,
      });
    } catch {
      /* easter egg is optional */
    }
    return true;
  } catch (err) {
    state.profileError = err instanceof Error ? err.message : tr.profileEmptyCodeError;
    renderProfileCard();
    return false;
  }
}

function signOutProfile() {
  const prevHash = state.myProfile?.pidHash || '';
  state.myProfile = null;
  state.profileError = '';
  state.profileDraft = '';
  safeStorageRemove(STORAGE_KEYS.profile);

  if (prevHash && state.myPidHash === prevHash) {
    state.myPidHash = '';
    safeStorageRemove(STORAGE_KEYS.me);
  }
  if (state.drawerCustomRecord && (!prevHash || state.drawerCustomRecord.pidHash === prevHash)) {
    closeDrawer();
  }

  renderProfileCard();
  renderMain();
  if (state.drawerPidHash) {
    renderDrawer();
  }
}

function openOwnProfileDrawer(triggerEl = null) {
  if (!state.myProfile) return;
  const liveRec = findCurrentPlayerRecord(state.myProfile.pidHash);
  const decoded = state.myProfile.record;
  const mergedRecord = {
    ...decoded,
    globalRank: liveRec ? liveRec.globalRank : null,
  };
  state.drawerPidHash = mergedRecord.pidHash;
  state.drawerCustomRecord = mergedRecord;
  state.drawerFilter = 'all';
  state.drawerTriggerEl = triggerEl || document.activeElement;
  renderDrawer();
  // Own (code-based) drawer has no shareable hash, but still gets a history entry so Back closes it.
  if (!drawerHistoryPushed) {
    try {
      window.history.pushState(null, '', `${window.location.pathname}${window.location.search}#me`);
      drawerHistoryPushed = true;
    } catch {
      // history API unavailable - Back simply leaves the page.
    }
  }
}

let profileShowcaseChoice = ''; // showcase achievement id picked in the profile card ('' = keep current)

function renderProfileCard() {
  const slot = document.getElementById('lb-profile-slot');
  if (!slot) return;
  const tr = t();

  if (!state.myProfile) {
    const inputEl = el('input', {
      type: 'text',
      id: 'lb-profile-input',
      className: 'lb-input lb-profile-input',
      placeholder: tr.profilePlaceholder,
      'aria-label': tr.profileInputAria,
      autocomplete: 'off',
      spellcheck: 'false',
      raw: true,
      value: state.profileDraft,
      dataset: {
        testid: 'lb-profile-input',
        invalid: state.profileError ? 'true' : 'false',
      },
      onInput: (e) => {
        state.profileDraft = e.target.value;
        if (state.profileError) {
          state.profileError = '';
          e.target.dataset.invalid = 'false';
          const errEl = slot.querySelector('[data-testid="lb-profile-error"]');
          if (errEl) errEl.textContent = '';
          const noticeEl = slot.querySelector('.lb-profile-notice');
          if (noticeEl) noticeEl.dataset.state = 'info';
        }
      },
    });

    const formEl = el(
      'form',
      {
        className: 'lb-profile-form',
        onSubmit: (e) => {
          e.preventDefault();
          void signInWithProfileCode(inputEl.value);
        },
      },
      inputEl,
      el(
        'button',
        {
          type: 'submit',
          className: 'lb-btn lb-btn--primary',
          dataset: { testid: 'lb-profile-submit' },
        },
        tr.profileSubmit
      )
    );

    // One notice box: the privacy note and the error share the same grid cell, so showing or
    // clearing an error swaps the text in place — no empty gap and no page shift.
    const noticeNode = el(
      'div',
      {
        className: 'lb-profile-notice lb-profile-privacy',
        dataset: { state: state.profileError ? 'error' : 'info', testid: 'lb-profile-privacy' },
      },
      el('span', { className: 'lb-profile-notice-info' }, tr.profilePrivacyNote),
      el(
        'span',
        {
          className: 'lb-field-error lb-profile-notice-error',
          role: 'alert',
          dataset: { testid: 'lb-profile-error' },
        },
        state.profileError || ''
      )
    );

    const card = el(
      'section',
      {
        className: 'lb-profile-card',
        'aria-labelledby': 'lb-profile-heading',
        dataset: { testid: 'lb-profile-card', signedIn: 'false' },
      },
      el(
        'div',
        { className: 'lb-profile-head' },
        el(
          'div',
          null,
          el('h2', { id: 'lb-profile-heading', className: 'lb-profile-title' }, tr.profileTitle),
          el('p', { className: 'lb-profile-subtitle' }, tr.profileSubtitle)
        ),
        el('span', { className: 'lb-profile-badge' }, tr.profileBadge)
      ),
      formEl,
      noticeNode
    );

    slot.replaceChildren(card);
    return;
  }

  // Signed-in Personal Profile Panel
  const { code, pidHash, record } = state.myProfile;
  const liveRec = findCurrentPlayerRecord(pidHash);
  const rank = liveRec ? liveRec.globalRank : null;
  const unlockedCount = record.a.length;
  const pct = Math.round((unlockedCount / TOTAL_ACHIEVEMENTS) * 100);
  const lvTotal = totalLevels(record.a, record.lv);
  const breakdown = computeScoreBreakdown(record.a, record.lv);
  const rankMod = rank && rank >= 1 && rank <= 3 ? ` lb-rank-badge--${rank}` : '';
  profileShowcaseChoice = initialShowcase(record, liveRec);

  const rankBadge = rank
    ? el(
        'span',
        {
          className: `lb-rank-badge${rankMod}`,
          dataset: { testid: 'lb-profile-rank' },
        },
        `#${rank}`
      )
    : el(
        'span',
        {
          className: 'lb-profile-unranked',
          dataset: { testid: 'lb-profile-rank' },
        },
        tr.profileNotRanked
      );

  const openDrawerBtn = el(
    'button',
    {
      type: 'button',
      className: 'lb-btn lb-btn--primary',
      dataset: { testid: 'lb-profile-open-drawer' },
      onClick: (e) => openOwnProfileDrawer(e.currentTarget),
    },
    tr.profileOpenDrawer
  );

  const jumpBtn = rank
    ? el(
        'button',
        {
          type: 'button',
          className: 'lb-btn',
          dataset: { testid: 'lb-profile-jump' },
          onClick: () => jumpToMyRank(),
        },
        tr.jumpMyRank
      )
    : null;

  const card = el(
    'section',
    {
      className: 'lb-profile-card lb-profile-card--signed',
      'aria-labelledby': 'lb-profile-heading',
      dataset: { testid: 'lb-profile-card', signedIn: 'true' },
    },
    el(
      'div',
      { className: 'lb-profile-identity' },
      el(
        'div',
        { className: 'lb-profile-id-left' },
        rankBadge,
        el(
          'span',
          {
            id: 'lb-profile-heading',
            className: 'lb-profile-nick',
            raw: true,
            dataset: { testid: 'lb-profile-nick' },
          },
          record.u
        ),
        el('span', { className: 'lb-you-pill' }, tr.youBadge),
        el('span', { className: 'lb-profile-mode-pill' }, tr.ownProfileBadge)
      ),
      el(
        'button',
        {
          type: 'button',
          className: 'lb-btn lb-btn--sm lb-btn--ghost',
          dataset: { testid: 'lb-profile-logout' },
          onClick: () => signOutProfile(),
        },
        tr.profileLogout
      )
    ),
    el(
      'div',
      { className: 'lb-profile-metrics' },
      el(
        'div',
        { className: 'lb-profile-metric-box' },
        el(
          'div',
          { className: 'lb-profile-score-row' },
          el('span', { className: 'lb-profile-score-val' }, formatInt(record.s)),
          el('span', { className: 'lb-profile-score-unit' }, 'pts')
        ),
        el(
          'div',
          { className: 'lb-profile-tier-row' },
          el('span', { className: 'lb-profile-tier-tag' }, tr.bdShortRegular(formatInt(breakdown.regular))),
          el('span', { className: 'lb-profile-tier-tag' }, tr.bdShortLevels(formatInt(breakdown.levels))),
          el('span', { className: 'lb-profile-tier-tag' }, tr.bdShortSecret(formatInt(breakdown.secret))),
          breakdown.platinum > 0
            ? el('span', { className: 'lb-profile-tier-tag' }, tr.bdShortPlatinum(formatInt(breakdown.platinum)))
            : null
        )
      ),
      el(
        'div',
        { className: 'lb-profile-metric-box' },
        el(
          'div',
          { className: 'lb-profile-progress-head' },
          el('strong', null, `${unlockedCount} / ${TOTAL_ACHIEVEMENTS} (${pct}%)`),
          el('span', null, tr.levelsShort(lvTotal))
        ),
        el(
          'div',
          {
            className: `lb-progress${record.a.includes('a51') ? ' lb-progress--gold' : ''}`,
            'aria-hidden': 'true',
          },
          el('span', { className: 'lb-progress-fill', style: { width: `${pct}%` } })
        ),
        el(
          'div',
          { className: 'lb-domain-stats' },
          buildDomainPill('m', '💬', record.m),
          buildDomainPill('k', '🎤', record.k),
          buildDomainPill('d', '🔥', record.d),
          buildDomainPill('p', '🍪', record.p)
        )
      )
    ),
    el(
      'div',
      { className: 'lb-profile-actions' },
      openDrawerBtn,
      jumpBtn,
      el(
        'a',
        {
          className: 'lb-btn lb-btn--github',
          href: buildPrefilledGithubSubmitUrl(code, '', profileShowcaseChoice),
          target: '_blank',
          rel: 'noopener noreferrer',
          dataset: { testid: 'lb-profile-submit-gh' },
        },
        tr.profileSubmitCodeGh
      ),
      el(
        'a',
        {
          className: 'lb-btn lb-btn--email',
          href: buildMailtoSubmitUrl(code, profileShowcaseChoice),
          onClick: onEmailLinkClick,
          dataset: { testid: 'lb-profile-submit-email' },
        },
        tr.profileSubmitCodeEmail
      )
    )
  );

  // Showcase achievement picker: updates the submit links in place (no re-render).
  card.querySelector('.lb-profile-actions')?.before(
    buildShowcasePicker({
      lang: state.lang,
      record,
      selected: profileShowcaseChoice,
      onChange: (id) => {
        profileShowcaseChoice = id;
        card.querySelector('[data-testid="lb-profile-submit-gh"]')?.setAttribute(
          'href',
          buildPrefilledGithubSubmitUrl(code, '', id)
        );
        card.querySelector('[data-testid="lb-profile-submit-email"]')?.setAttribute(
          'href',
          buildMailtoSubmitUrl(code, id)
        );
      },
    })
  );

  slot.replaceChildren(card);
}

/* ==========================================================================
   Password-Protected Developer / Moderation Mode (In-Page Flat Modals)
   ========================================================================== */

function renderDevStatusStrip() {
  const slot = document.getElementById('lb-dev-slot');
  if (!slot) return;
  const tr = t();

  if (!state.devUnlocked) {
    slot.replaceChildren();
    setElementHidden(slot, true);
    return;
  }

  const bar = el(
    'div',
    {
      className: 'lb-dev-bar',
      role: 'status',
      'aria-live': 'polite',
      dataset: { testid: 'lb-dev-bar' },
    },
    el(
      'div',
      { className: 'lb-dev-bar-body' },
      el('span', { className: 'lb-dev-badge' }, tr.devBadge),
      el('span', { className: 'lb-dev-bar-text' }, tr.devActiveHint)
    ),
    el(
      'button',
      {
        type: 'button',
        className: 'lb-btn lb-btn--sm lb-btn--danger',
        dataset: { testid: 'lb-dev-logout' },
        onClick: () => exitDevMode(),
      },
      tr.devLogout
    )
  );

  slot.replaceChildren(bar);
  setElementHidden(slot, false);
}

function exitDevMode() {
  state.devUnlocked = false;
  state.devPassword = '';
  if (state.activeModal) {
    closeModal();
  }
  syncStaticChrome();
  renderDevStatusStrip();
  updatePopulatedShellResults();
  if (state.drawerPidHash || state.drawerCustomRecord) {
    renderDrawer();
  }
}

function openDevAuthModal(triggerEl = null) {
  if (state.devUnlocked) {
    const logoutBtn = document.querySelector('[data-testid="lb-dev-logout"]');
    if (logoutBtn && typeof logoutBtn.focus === 'function') {
      logoutBtn.focus();
    }
    return;
  }
  state.modalTriggerEl = triggerEl || document.activeElement;
  state.activeModal = {
    type: 'dev-auth',
    error: '',
    busy: false,
  };
  renderModal();
}

function openEmailOptionsModal({ mailtoUrl = EMAIL_SUBMIT_URL, gmailUrl = GMAIL_SUBMIT_URL, triggerEl = null } = {}) {
  state.modalTriggerEl = triggerEl || document.activeElement;
  state.activeModal = {
    type: 'no-mail',
    mailtoUrl,
    gmailUrl,
    copied: false,
  };
  renderModal();
}

function openDevActionModal(op, rec, triggerEl = null) {
  if (!state.devUnlocked || !state.devPassword || !rec) return;
  state.modalTriggerEl = triggerEl || document.activeElement;
  state.activeModal = {
    type: op === 'rename' ? 'dev-rename' : 'dev-delete',
    pidHash: rec.pidHash,
    currentNick: rec.u,
    draftNick: rec.u,
    error: '',
    signedToken: '',
    issueUrl: '',
    copied: false,
  };
  renderModal();
}

function closeModal() {
  const root = document.getElementById('lb-modal-root');
  if (root) {
    root.replaceChildren();
  }
  state.activeModal = null;
  if (!state.drawerPidHash && !state.drawerCustomRecord) {
    setScrollLock(false);
  }
  const returnTo = state.modalTriggerEl;
  state.modalTriggerEl = null;
  if (returnTo && typeof returnTo.focus === 'function' && returnTo.isConnected) {
    returnTo.focus();
  }
}

async function handleDevAuthSubmit(rawPassword) {
  const tr = t();
  if (!state.activeModal || state.activeModal.type !== 'dev-auth') return;
  const password = normalizeDevPassword(rawPassword);
  if (password.length < 16) {
    state.activeModal.error = tr.devEmptyPass;
    renderModal();
    return;
  }

  state.activeModal.busy = true;
  state.activeModal.error = '';
  renderModal();

  try {
    const resp = await window.fetch('./dev-meta.json', { cache: 'no-cache' });
    if (!resp.ok) {
      throw new Error('DEV_META_MISSING');
    }
    const meta = await resp.json();
    if (!meta || meta.enabled !== true) {
      if (state.activeModal?.type === 'dev-auth') {
        state.activeModal.busy = false;
        state.activeModal.error = meta?.reason === 'short' ? tr.devShortSecret : tr.devNotConfigured;
        renderModal();
      }
      return;
    }

    const ok = await verifyDevPasswordHash(password, meta);
    if (!ok) {
      if (state.activeModal?.type === 'dev-auth') {
        state.activeModal.busy = false;
        state.activeModal.error = tr.devWrongPass;
        renderModal();
      }
      return;
    }

    state.devUnlocked = true;
    state.devPassword = password;
    closeModal();
    syncStaticChrome();
    renderDevStatusStrip();
    updatePopulatedShellResults();
    if (state.drawerPidHash || state.drawerCustomRecord) {
      renderDrawer();
    }
  } catch {
    if (state.activeModal?.type === 'dev-auth') {
      state.activeModal.busy = false;
      state.activeModal.error = tr.devNotConfigured;
      renderModal();
    }
  }
}

async function handleDevRenameConfirm(rawNick) {
  const tr = t();
  const modal = state.activeModal;
  if (!modal || modal.type !== 'dev-rename') return;

  const cleanNick = String(rawNick ?? '').trim().replace(/\s+/g, ' ');
  modal.draftNick = cleanNick;
  if (cleanNick.length < 2 || cleanNick.length > 24) {
    modal.error = tr.devNickError;
    renderModal();
    return;
  }

  try {
    const token = await encodeAdminCommandToken(
      { op: 'rename', pidHash: modal.pidHash, u: cleanNick },
      state.devPassword
    );
    modal.error = '';
    modal.signedToken = token;
    modal.issueUrl = buildPrefilledGithubSubmitUrl(token, '[Leaderboard Admin] Rename');
    modal.copied = await safeCopyToClipboard(token);
    renderModal();
    if (typeof window !== 'undefined' && typeof window.open === 'function') {
      window.open(modal.issueUrl, '_blank', 'noopener,noreferrer');
    }
  } catch (err) {
    modal.error = err instanceof Error ? err.message : tr.devSignError;
    renderModal();
  }
}

async function handleDevDeleteConfirm() {
  const tr = t();
  const modal = state.activeModal;
  if (!modal || modal.type !== 'dev-delete') return;

  try {
    const token = await encodeAdminCommandToken(
      { op: 'delete', pidHash: modal.pidHash },
      state.devPassword
    );
    modal.error = '';
    modal.signedToken = token;
    modal.issueUrl = buildPrefilledGithubSubmitUrl(token, '[Leaderboard Admin] Delete');
    modal.copied = await safeCopyToClipboard(token);
    renderModal();
    if (typeof window !== 'undefined' && typeof window.open === 'function') {
      window.open(modal.issueUrl, '_blank', 'noopener,noreferrer');
    }
  } catch (err) {
    modal.error = err instanceof Error ? err.message : tr.devSignError;
    renderModal();
  }
}

function buildSignedCommandModalBody(modal) {
  const tr = t();
  const tokenBox = el('input', {
    type: 'text',
    readonly: true,
    className: 'lb-code-box',
    raw: true,
    value: modal.signedToken,
    'aria-label': tr.devSignedTitle,
    dataset: { testid: 'lb-dev-token-box' },
  });

  const copyStatusEl = el(
    'span',
    {
      className: 'lb-copy-status',
      role: 'status',
      'aria-live': 'polite',
    },
    modal.copied ? tr.devCopiedFlash : ''
  );

  return [
    el(
      'div',
      {
        className: 'lb-modal-signed',
        dataset: { testid: 'lb-dev-signed-result' },
      },
      el('div', { className: 'lb-modal-signed-title' }, tr.devSignedTitle),
      el('p', { className: 'lb-modal-text' }, tr.devSignedHint),
      tokenBox
    ),
    el(
      'div',
      { className: 'lb-modal-actions' },
      copyStatusEl,
      el(
        'button',
        {
          type: 'button',
          className: 'lb-btn lb-btn--sm',
          dataset: { testid: 'lb-dev-copy-token' },
          onClick: async () => {
            const ok = await safeCopyToClipboard(modal.signedToken);
            modal.copied = ok;
            copyStatusEl.textContent = ok ? tr.devCopiedFlash : '';
            if (typeof tokenBox.select === 'function') tokenBox.select();
          },
        },
        tr.devCopyCommand
      ),
      el(
        'a',
        {
          className: 'lb-btn lb-btn--sm lb-btn--primary',
          href: modal.issueUrl,
          target: '_blank',
          rel: 'noopener noreferrer',
          dataset: { testid: 'lb-dev-issue-link' },
        },
        tr.devOpenIssueLink
      ),
      el(
        'button',
        {
          type: 'button',
          className: 'lb-btn lb-btn--sm lb-btn--ghost',
          onClick: () => closeModal(),
        },
        tr.devClose
      )
    ),
  ];
}

function renderModal() {
  const root = document.getElementById('lb-modal-root');
  if (!root) return;
  const modal = state.activeModal;
  if (!modal) {
    root.replaceChildren();
    return;
  }

  const tr = t();
  const closeBtn = el(
    'button',
    {
      type: 'button',
      className: 'lb-btn lb-btn--icon',
      'aria-label': tr.devClose,
      dataset: { testid: 'lb-modal-close' },
      onClick: () => closeModal(),
    },
    '✕'
  );

  let titleText = '';
  let bodyNodes = [];
  let focusTarget = closeBtn;
  let testId = 'lb-dev-modal';
  let opAttr = undefined;

  if (modal.type === 'dev-auth') {
    titleText = tr.devTitle;
    testId = 'lb-dev-modal';
    const pwInput = el('input', {
      type: 'password',
      id: 'lb-dev-password',
      className: 'lb-input',
      placeholder: tr.devPlaceholder,
      autocomplete: 'off',
      disabled: modal.busy,
      dataset: {
        testid: 'lb-dev-password-input',
        invalid: modal.error ? 'true' : 'false',
      },
    });
    focusTarget = pwInput;

    const form = el(
      'form',
      {
        className: 'lb-modal-field',
        onSubmit: (e) => {
          e.preventDefault();
          void handleDevAuthSubmit(pwInput.value);
        },
      },
      el('label', { className: 'lb-modal-label-row', for: 'lb-dev-password' }, tr.devPasswordLabel),
      pwInput,
      el(
        'div',
        {
          className: 'lb-modal-error-slot',
          role: 'alert',
          dataset: { testid: 'lb-dev-error' },
        },
        modal.error || ''
      ),
      el(
        'div',
        { className: 'lb-modal-actions' },
        el(
          'button',
          {
            type: 'button',
            className: 'lb-btn lb-btn--sm lb-btn--ghost',
            onClick: () => closeModal(),
          },
          tr.devCancel
        ),
        el(
          'button',
          {
            type: 'submit',
            className: 'lb-btn lb-btn--sm lb-btn--primary',
            disabled: modal.busy,
            dataset: { testid: 'lb-dev-login-btn' },
          },
          modal.busy ? tr.devChecking : tr.devLogin
        )
      )
    );

    bodyNodes = [el('p', { className: 'lb-modal-text' }, tr.devSubtitle), form];
  } else if (modal.type === 'dev-rename') {
    titleText = tr.devRenameModalTitle;
    testId = 'lb-dev-action-modal';
    opAttr = 'rename';

    const targetBox = el(
      'div',
      { className: 'lb-modal-target' },
      el('span', { className: 'lb-modal-target-nick', raw: true }, modal.currentNick),
      el('span', { className: 'lb-modal-target-hash' }, `pidHash: ${modal.pidHash}`)
    );

    if (modal.signedToken) {
      bodyNodes = [targetBox, ...buildSignedCommandModalBody(modal)];
    } else {
      const charCountSpan = el('span', { className: 'lb-char-count' }, `${modal.draftNick.length} / 24`);
      const nickInput = el('input', {
        type: 'text',
        id: 'lb-dev-rename-input',
        className: 'lb-input',
        minlength: '2',
        maxlength: '24',
        raw: true,
        placeholder: tr.devNewNickPlaceholder,
        value: modal.draftNick,
        dataset: {
          testid: 'lb-dev-rename-input',
          invalid: modal.error ? 'true' : 'false',
        },
        onInput: (e) => {
          modal.draftNick = e.target.value;
          charCountSpan.textContent = `${e.target.value.trim().length} / 24`;
        },
      });
      focusTarget = nickInput;

      const form = el(
        'form',
        {
          className: 'lb-modal-field',
          onSubmit: (e) => {
            e.preventDefault();
            void handleDevRenameConfirm(nickInput.value);
          },
        },
        el(
          'label',
          { className: 'lb-modal-label-row', for: 'lb-dev-rename-input' },
          el('span', null, tr.devNewNickLabel),
          charCountSpan
        ),
        nickInput,
        el(
          'div',
          {
            className: 'lb-modal-error-slot',
            role: 'alert',
            dataset: { testid: 'lb-dev-action-error' },
          },
          modal.error || ''
        ),
        el(
          'div',
          { className: 'lb-modal-actions' },
          el(
            'button',
            {
              type: 'button',
              className: 'lb-btn lb-btn--sm lb-btn--ghost',
              onClick: () => closeModal(),
            },
            tr.devCancel
          ),
          el(
            'button',
            {
              type: 'submit',
              className: 'lb-btn lb-btn--sm lb-btn--primary',
              dataset: { testid: 'lb-dev-confirm-btn' },
            },
            tr.devConfirmRename
          )
        )
      );

      bodyNodes = [targetBox, form];
    }
  } else if (modal.type === 'dev-delete') {
    titleText = tr.devDeleteModalTitle;
    testId = 'lb-dev-action-modal';
    opAttr = 'delete';

    const targetBox = el(
      'div',
      { className: 'lb-modal-target' },
      el('span', { className: 'lb-modal-target-nick', raw: true }, modal.currentNick),
      el('span', { className: 'lb-modal-target-hash' }, `pidHash: ${modal.pidHash}`)
    );

    if (modal.signedToken) {
      bodyNodes = [targetBox, ...buildSignedCommandModalBody(modal)];
    } else {
      const confirmBtn = el(
        'button',
        {
          type: 'button',
          className: 'lb-btn lb-btn--sm lb-btn--danger',
          dataset: { testid: 'lb-dev-confirm-btn' },
          onClick: () => void handleDevDeleteConfirm(),
        },
        tr.devConfirmDelete
      );

      bodyNodes = [
        targetBox,
        el('div', { className: 'lb-modal-warning', role: 'note' }, tr.devDeleteWarning),
        el(
          'div',
          {
            className: 'lb-modal-error-slot',
            role: 'alert',
            dataset: { testid: 'lb-dev-action-error' },
          },
          modal.error || ''
        ),
        el(
          'div',
          { className: 'lb-modal-actions' },
          el(
            'button',
            {
              type: 'button',
              className: 'lb-btn lb-btn--sm lb-btn--ghost',
              onClick: () => closeModal(),
            },
            tr.devCancel
          ),
          confirmBtn
        ),
      ];
    }
  } else if (modal.type === 'no-mail') {
    titleText = tr.noMailModalTitle;
    testId = 'lb-no-mail-modal';

    const copyStatusEl = el(
      'span',
      {
        className: 'lb-copy-status',
        role: 'status',
        'aria-live': 'polite',
      },
      modal.copied ? tr.noMailCopiedAddr : ''
    );

    const artImg = el('img', {
      className: 'lb-no-mail-art',
      src: './assets/no-mail-client.webp',
      alt: 'Neuro',
      width: 144,
      height: 144,
    });

    const card = el(
      'div',
      { className: 'lb-no-mail-card' },
      artImg,
      el(
        'div',
        { className: 'lb-no-mail-copy' },
        el('p', { className: 'lb-no-mail-lead' }, tr.noMailLead),
        el('p', { className: 'lb-no-mail-sub' }, tr.noMailSub),
        el(
          'div',
          { className: 'lb-no-mail-addr-row' },
          (() => {
            // The address itself copies on tap; the icon flips to ✓ (fixed-width slot, no layout shift).
            const iconEl = el('span', { className: 'lb-no-mail-addr-icon', 'aria-hidden': 'true' }, modal.copied ? '✓' : '⧉');
            let resetTimer = 0;
            const addrBtn = el(
              'button',
              {
                type: 'button',
                className: `lb-no-mail-addr lb-no-mail-addr--copy${modal.copied ? ' is-copied' : ''}`,
                title: tr.noMailCopyAddr,
                'aria-label': `${tr.noMailCopyAddr}: achievementsnwero@gmail.com`,
                dataset: { testid: 'lb-no-mail-addr' },
                onClick: async () => {
                  const ok = await safeCopyToClipboard('achievementsnwero@gmail.com');
                  modal.copied = ok;
                  copyStatusEl.textContent = ok ? tr.noMailCopiedAddr : '';
                  iconEl.textContent = ok ? '✓' : '⧉';
                  addrBtn.classList.toggle('is-copied', ok);
                  clearTimeout(resetTimer);
                  resetTimer = setTimeout(() => {
                    if (!addrBtn.isConnected) return;
                    addrBtn.classList.remove('is-copied');
                    iconEl.textContent = '⧉';
                  }, 2200);
                },
              },
              el('span', { className: 'lb-no-mail-addr-text', raw: true }, 'achievementsnwero@gmail.com'),
              iconEl
            );
            return addrBtn;
          })(),
          copyStatusEl
        )
      )
    );

    bodyNodes = [
      card,
      el(
        'div',
        { className: 'lb-modal-actions' },
        el(
          'a',
          {
            className: 'lb-btn lb-btn--sm lb-btn--primary',
            href: modal.gmailUrl || GMAIL_SUBMIT_URL,
            target: '_blank',
            rel: 'noopener noreferrer',
            dataset: { testid: 'lb-no-mail-gmail' },
          },
          tr.noMailOpenGmail
        ),
        el('span', { className: 'lb-no-mail-or', 'aria-hidden': 'true' }, tr.noMailOr),
        el(
          'button',
          {
            type: 'button',
            className: 'lb-btn lb-btn--sm',
            dataset: { testid: 'lb-no-mail-copy' },
            onClick: async () => {
              const ok = await safeCopyToClipboard('achievementsnwero@gmail.com');
              modal.copied = ok;
              copyStatusEl.textContent = ok ? tr.noMailCopiedAddr : '';
            },
          },
          tr.noMailCopyAddr
        ),
        el('span', { className: 'lb-no-mail-or', 'aria-hidden': 'true' }, tr.noMailOr),
        el(
          'a',
          {
            className: 'lb-btn lb-btn--sm lb-btn--ghost',
            href: modal.mailtoUrl || EMAIL_SUBMIT_URL,
          },
          tr.noMailTrySystem
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'lb-btn lb-btn--sm lb-btn--ghost',
            onClick: () => closeModal(),
          },
          tr.devClose
        )
      ),
    ];
  }

  const dialogEl = el(
    'div',
    {
      className: modal.type === 'no-mail' ? 'lb-modal lb-modal--wide' : 'lb-modal',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'lb-modal-title',
      tabindex: '-1',
      dataset: {
        testid: testId,
        ...(opAttr ? { op: opAttr } : {}),
      },
    },
    el(
      'header',
      { className: 'lb-modal-header' },
      el('h2', { id: 'lb-modal-title', className: 'lb-modal-title' }, titleText),
      closeBtn
    ),
    el('div', { className: 'lb-modal-body' }, ...bodyNodes)
  );

  const backdrop = el(
    'div',
    {
      className: 'lb-modal-backdrop',
      role: 'presentation',
      dataset: { open: 'true', testid: 'lb-modal-backdrop' },
      onClick: (event) => {
        if (event.target === backdrop) {
          closeModal();
        }
      },
    },
    dialogEl
  );

  root.replaceChildren(backdrop);
  setScrollLock(true);
  if (focusTarget &&typeof focusTarget.focus === 'function') {
    focusTarget.focus();
  }
}

/* ==========================================================================
   Main Sections: Skeleton, Error, Empty, Stats, Podium, Toolbar, Table
   ========================================================================== */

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
            onClick: () => void loadLiveLeaderboard(),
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

  const profileActionBtn = el(
    'button',
    {
      type: 'button',
      className: 'lb-btn',
      onClick: (e) => {
        if (state.myProfile) {
          openOwnProfileDrawer(e.currentTarget);
        } else {
          const input = document.getElementById('lb-profile-input');
          if (input && typeof input.focus === 'function') {
            input.scrollIntoView({ behavior: 'smooth', block: 'center' });
            input.focus();
          }
        }
      },
    },
    state.myProfile ? tr.emptyOpenMyProfile : tr.emptyEnterCode
  );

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
      ),
      el(
        'a',
        {
          className: 'lb-btn lb-btn--email',
          href: GMAIL_SUBMIT_URL,
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        tr.submitGmail
      ),
      profileActionBtn
    )
  );
}

function openRarestFromStats(rarest, records, trigger) {
  const { ach, pct, count } = rarest;
  const holders = records
    .filter((r) => Array.isArray(r.a) && r.a.includes(ach.id))
    .map((r) => ({ u: r.u, pidHash: r.pidHash }));
  let points;
  try {
    points = achievementPoints(ach, 1);
  } catch {
    points = undefined;
  }
  openRarestReveal({
    ach,
    name: achTitle(ach),
    condition:
      Array.isArray(ach.levels) && ach.levels.length > 0
        ? `${achCondition(ach)}: ${formatInt(ach.levels[0])}`
        : achCondition(ach),
    pct,
    count,
    points,
    holders,
    lang: state.lang,
    trigger,
    onOpenPlayer: (pidHash, el2) => openDrawer(pidHash, el2 || trigger, { push: true }),
  });
}

function buildStatsGrid(stats, records = []) {
  const tr = t();

  let rarestBody;
  let rarestClickable = false;
  if (stats.rarestUnlocked && !stats.rarestUnlocked.ach?.secret) {
    const { ach, pct, count } = stats.rarestUnlocked;
    rarestClickable = true;
    rarestBody = el(
      'div',
      null,
      el(
        'div',
        { className: 'lb-stat-rarest' },
        createAchievementSprite(ach, { className: 'lb-stat-rarest-icon', size: 40, alt: '' }),
        el(
          'div',
          { className: 'lb-stat-rarest-info' },
          el('div', { className: 'lb-stat-rarest-name' }, achTitle(ach)),
          el('div', { className: 'lb-stat-rarest-rate' }, tr.statRarestRate(pct, count))
        )
      ),
      rarestHint(state.lang)
    );
  } else {
    rarestBody = el('div', { className: 'lb-stat-sub' }, tr.statRarestNone);
  }
  const openRarest = (event) => openRarestFromStats(stats.rarestUnlocked, records, event.currentTarget);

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
      rarestClickable
        ? {
            className: 'lb-stat-card lb-stat-card--rarest is-clickable',
            tabindex: '0',
            role: 'button',
            'aria-haspopup': 'dialog',
            dataset: { testid: 'lb-stat-rarest' },
            onClick: openRarest,
            onKeydown: (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openRarest(event);
              }
            },
          }
        : { className: 'lb-stat-card lb-stat-card--rarest' },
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
        el('span', {
          className: 'lb-progress-fill',
          style: { width: `${Math.min(100, Math.max(0, stats.avgCompletionPct))}%` },
        })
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

function buildBadgeStrip(rec, rarityMap, { extraClass = '', limit = 4, iconSize = 20 } = {}) {
  // Secret achievements are strictly hidden on public podium cards & table rows.
  const { visible, remainingCount } = selectHighlightBadges(rec, rarityMap, limit, false);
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
    openDrawer(pidHash, event.currentTarget, { push: true });
  });
  node.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openDrawer(pidHash, event.currentTarget, { push: true });
    }
  });
}

const PODIUM_MEDAL = { 1: 'px-emoji-trophy', 2: 'px-emoji-star', 3: 'px-emoji-star' };

function podiumAvatarAch(rec, rarityMap) {
  // The player's showcase achievement (Neuro pixel art); otherwise their rarest public one.
  if (rec.sc) {
    const sc = CATALOG.find((a) => a.id === rec.sc);
    if (sc && !sc.secret) return { ach: sc, isShowcase: true };
  }
  const { visible } = selectHighlightBadges(rec, rarityMap, 1, false);
  return visible[0] ? { ach: visible[0].ach, isShowcase: false } : null;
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
    const avatar = podiumAvatarAch(rec, rarityMap);

    const avatarNode = avatar
      ? el(
          avatar.isShowcase ? 'button' : 'span',
          {
            className: `lb-pod-avatar${avatar.isShowcase ? ' lb-pod-avatar--showcase' : ''}`,
            ...(avatar.isShowcase
              ? {
                  type: 'button',
                  title: achTitle(avatar.ach),
                  'aria-label': `${achTitle(avatar.ach)}`,
                  onClick: (event) => {
                    event.stopPropagation();
                    openDrawer(rec.pidHash, event.currentTarget, { push: true });
                    requestAchievementPlate(rec.pidHash, avatar.ach.id, { showAll: showAllDrawerAchievements });
                  },
                  onKeydown: (event) => event.stopPropagation(),
                }
              : { 'aria-hidden': 'true' }),
          },
          createAchievementSprite(avatar.ach, { size: 64, alt: avatar.isShowcase ? achTitle(avatar.ach) : '' })
        )
      : el('span', { className: 'lb-pod-avatar lb-pod-avatar--empty', 'aria-hidden': 'true' }, '?');

    const col = el(
      'article',
      {
        className: `lb-pod lb-pod--${rank}${isYou ? ' lb-pod--you' : ''}`,
        tabindex: '0',
        role: 'button',
        dataset: { pid: rec.pidHash, rank: String(rank), testid: 'lb-podium-card' },
        'aria-label': tr.podiumCardAria(rank, rec.u, formatInt(rec.s)),
      },
      rank === 1
        ? el(
            'span',
            { className: 'lb-pod-sparkles', 'aria-hidden': 'true' },
            el('img', { className: 'lb-pixel-art lb-pod-sparkle lb-pod-sparkle--a', src: './assets/icons/px-emoji-sparkles.webp', alt: '', width: 20, height: 20 }),
            el('img', { className: 'lb-pixel-art lb-pod-sparkle lb-pod-sparkle--b', src: './assets/icons/px-emoji-sparkles.webp', alt: '', width: 14, height: 14 })
          )
        : null,
      el(
        'div',
        { className: 'lb-pod-card' },
        el(
          'span',
          { className: 'lb-pod-medal', 'aria-hidden': 'true' },
          el('img', { className: 'lb-pixel-art', src: `./assets/icons/${PODIUM_MEDAL[rank] || 'px-emoji-star'}.webp`, alt: '', width: 32, height: 32 })
        ),
        avatarNode,
        el('div', { className: 'lb-pod-name', raw: true, title: rec.u }, rec.u),
        isYou ? el('span', { className: 'lb-you-pill lb-pod-you' }, tr.youBadge) : null,
        el(
          'div',
          { className: 'lb-pod-score' },
          el('span', { className: 'lb-pod-score-num' }, formatInt(rec.s)),
          el('span', { className: 'lb-pod-score-label' }, 'pts')
        ),
        el(
          'div',
          { className: 'lb-pod-details' },
          el(
            'div',
            { className: 'lb-pod-meta' },
            el('span', null, `${unlockedCount} / ${TOTAL_ACHIEVEMENTS} (${pct}%)`),
            el('span', null, tr.levelsShort(lvTotal))
          ),
          el(
            'div',
            { className: `lb-progress lb-pod-progress${rank === 1 ? ' lb-progress--gold' : ''}`, 'aria-hidden': 'true' },
            el('span', { className: 'lb-progress-fill', style: { width: `${pct}%` } })
          ),
          buildBadgeStrip(rec, rarityMap, { extraClass: 'lb-podium-badges lb-pod-badges', limit: 5, iconSize: 20 })
        )
      ),
      el('div', { className: 'lb-pod-step', 'aria-hidden': 'true' }, el('span', { className: 'lb-pod-step-num' }, String(rank)))
    );

    attachPlayerActivation(col, rec.pidHash);
    return col;
  });

  return el(
    'section',
    {
      className: 'lb-podium-section',
      'aria-label': tr.podiumAria,
      dataset: { testid: 'lb-podium' },
    },
    el('div', { className: `lb-podium2 lb-podium2--count-${top3.length}` }, ...cards)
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

  // Strictly exclude secret achievements (a03, a04, a07, a10) from the public filter dropdown.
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
    ...PUBLIC_CATALOG.map((ach) => el('option', { value: ach.id }, `${ach.id} · ${achTitle(ach)}`))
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

  const devActionsNode = state.devUnlocked
    ? el(
        'div',
        { className: 'lb-dev-row-actions' },
        el(
          'button',
          {
            type: 'button',
            className: 'lb-btn lb-btn--xs',
            dataset: { testid: 'lb-dev-rename-btn', pid: rec.pidHash },
            onClick: (event) => {
              event.stopPropagation();
              openDevActionModal('rename', rec, event.currentTarget);
            },
          },
          tr.devRenameBtn
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'lb-btn lb-btn--xs lb-btn--danger',
            dataset: { testid: 'lb-dev-delete-btn', pid: rec.pidHash },
            onClick: (event) => {
              event.stopPropagation();
              openDevActionModal('delete', rec, event.currentTarget);
            },
          },
          tr.devDeleteBtn
        )
      )
    : null;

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
        buildShowcaseBadge(rec, {
          lang: state.lang,
          onOpen: (event, achId) => {
            openDrawer(rec.pidHash, event.currentTarget, { push: true });
            requestAchievementPlate(rec.pidHash, achId, { showAll: showAllDrawerAchievements });
          },
        }),
        isYou ? el('span', { className: 'lb-you-pill' }, tr.youBadge) : null,
        hasPlatinum ? el('span', { className: 'lb-plat-tag', title: tr.platinumStarTitle }, '★') : null
      ),
      devActionsNode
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
    buildBadgeStrip(rec, rarityMap, { extraClass: 'lb-col-badges', limit: 4, iconSize: 20 }),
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
  // Keep the clear button in layout (visibility, not display:none) so toggling a
  // filter never shifts the chips under the user's finger.
  mountedShell.clearBtn.style.visibility = activeCount === 0 ? 'hidden' : 'visible';
  mountedShell.clearBtn.disabled = activeCount === 0;
  mountedShell.clearBtn.tabIndex = activeCount === 0 ? -1 : 0;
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

  // Freeze the results height across the re-render so the page cannot get
  // shorter and clamp the scroll position; released on the next interaction
  // outside the toolbar.
  const slot = mountedShell.listSlot;
  const prevHeight = slot.offsetHeight;
  if (prevHeight > 0) {
    const cur = parseFloat(slot.style.minHeight) || 0;
    slot.style.minHeight = `${Math.max(prevHeight, cur)}px`;
    if (!slot._releaseBound) {
      slot._releaseBound = true;
      const release = (ev) => {
        if (ev.target && ev.target.closest && ev.target.closest('.lb-toolbar')) return;
        slot.style.minHeight = '';
        slot._releaseBound = false;
        document.removeEventListener('pointerdown', release, true);
        document.removeEventListener('wheel', release, true);
      };
      document.addEventListener('pointerdown', release, true);
      document.addEventListener('wheel', release, true);
    }
  }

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
    return;
  }

  const rankedRecords = annotateGlobalRanks(rawRecords);
  const rarityMap = computeRarityMap(rankedRecords);
  const communityStats = computeCommunityStats(rankedRecords, rarityMap);

  const statsEl = buildStatsGrid(communityStats, rankedRecords);
  const podiumEl = buildPodiumSection(rankedRecords, rarityMap);
  const toolbarShell = createToolbarShell();
  const listSlot = el('div', { className: 'lb-list-slot', style: { minWidth: '0' } });

  mountedShell = {
    ...toolbarShell,
    rankedRecords,
    rarityMap,
    listSlot,
  };

  main.replaceChildren(statsEl, podiumEl, toolbarShell.toolbarSection, listSlot);
  updatePopulatedShellResults();
}

/* ==========================================================================
   Player Detail Drawer & Personal Profile Drawer (Strict Secret Masking)
   ========================================================================== */

function findCurrentPlayerRecord(pidHash) {
  if (!pidHash) return null;
  if (mountedShell?.rankedRecords) {
    return mountedShell.rankedRecords.find((r) => r.pidHash === pidHash) || null;
  }
  const ranked = annotateGlobalRanks(getActiveRawRecords());
  return ranked.find((r) => r.pidHash === pidHash) || null;
}

function buildDrawerAchievementCard(ach, isUnlocked, lvMap, rarityInfo, { isOwnProfile = false } = {}) {
  const tr = t();
  const pct = rarityInfo ? rarityInfo.pct : 0;
  const tier = rarityInfo ? rarityInfo.tier : 'common';

  // Strict Secret Achievement Masking:
  // - In Public Player Drawer (!isOwnProfile): ALL secrets (unlocked-by-other AND locked) stay strictly masked.
  // - In Personal Profile Drawer (isOwnProfile): own LOCKED secrets stay masked; own UNLOCKED secrets are revealed.
  if (ach.secret && (!isOwnProfile || !isUnlocked)) {
    const isHiddenOtherUnlocked = !isOwnProfile && isUnlocked;
    const cardClass = isHiddenOtherUnlocked
      ? 'lb-ach-card lb-ach-card--secret-hidden'
      : 'lb-ach-card lb-ach-card--secret-locked';
    const condText = isOwnProfile ? tr.secretOwnLockedCond : tr.secretHiddenCond;

    return el(
      'li',
      {
        className: cardClass,
        dataset: {
          open: isUnlocked ? 'true' : 'false',
          secret: 'true',
          masked: 'true',
          achId: ach.id,
        },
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
        el('div', { className: 'lb-ach-cond' }, condText),
        el(
          'div',
          { className: 'lb-ach-tags' },
          isHiddenOtherUnlocked
            ? el('span', { className: 'lb-secret-state-pill' }, tr.secretUnlockedHiddenTag)
            : null,
          el(
            'span',
            { className: 'lb-rarity-tag', title: tr.rarityTitle(pct), 'aria-label': tr.rarityTitle(pct) },
            tr.rarityLabel(pct)
          )
        )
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
    : achievementPoints(ach, 1); // locked: what unlocking (level 1) gives

  const tags = [];
  if (maxLvl > 0) {
    tags.push(el('span', { className: 'lb-level-pill' }, `Lv. ${lvl}/${maxLvl}`));
    const dots = [];
    for (let i = 0; i < maxLvl; i += 1) {
      dots.push(el('i', { className: `lb-level-dot${i < lvl ? ' is-on' : ''}` }));
    }
    tags.push(el('span', { className: 'lb-level-dots', 'aria-hidden': 'true' }, ...dots));
  }
  tags.push(
    el(
      'span',
      { className: 'lb-rarity-tag', title: tr.rarityTitle(pct), 'aria-label': tr.rarityTitle(pct) },
      tr.rarityLabel(pct)
    )
  );

  let condText = achCondition(ach);
  if (maxLvl > 0) {
    const targetIdx = isUnlocked ? Math.max(0, lvl - 1) : 0; // locked: the unlock threshold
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
        masked: 'false',
        achId: ach.id,
      },
    },
    el(
      'span',
      { className: 'lb-ach-icon-wrap' },
      createAchievementSprite(ach, { className: 'lb-ach-icon', size: 36, alt: '' })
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

function buildDrawerGroupsNodes(rec, rarityMap, { isOwnProfile = false } = {}) {
  const unlockedSet = new Set(rec.a);
  const sections = [];

  for (const groupName of CANONICAL_GROUPS) {
    const groupCatalog = CATALOG.filter((a) => a.group === groupName && (isOwnProfile || !a.secret));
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
          el(
            'span',
            {
              className: 'lb-ach-group-count',
              title: t().drawerGroupCountTitle(unlockedInGroup, groupCatalog.length),
            },
            t().drawerGroupCount(unlockedInGroup, groupCatalog.length)
          )
        ),
        el(
          'ul',
          { className: 'lb-ach-grid' },
          ...visibleItems.map((ach) =>
            buildDrawerAchievementCard(ach, unlockedSet.has(ach.id), rec.lv, rarityMap[ach.id], {
              isOwnProfile,
            })
          )
        )
      )
    );
  }

  bindAchievementDetail(sections, {
    rec,
    rarityMap,
    isOwnProfile,
    lang: state.lang,
    catalog: CATALOG,
    resolveUnlockedLevel,
    achievementPoints,
  });
  return sections;
}

function renderDrawer() {
  const root = document.getElementById('lb-drawer-root');
  if (!root) return;

  const liveRec = findCurrentPlayerRecord(state.drawerPidHash);
  const rec = state.drawerCustomRecord || liveRec;
  if (!rec) {
    root.replaceChildren();
    if (!state.activeModal) {
      setScrollLock(false);
    }
    return;
  }

  const tr = t();
  const rarityMap =
    mountedShell?.rarityMap || computeRarityMap(annotateGlobalRanks(getActiveRawRecords()));
  const rank = typeof rec.globalRank === 'number' ? rec.globalRank : null;
  const isYou = Boolean(state.myPidHash && rec.pidHash === state.myPidHash);
  const isOwnProfile = Boolean(state.myProfile && rec.pidHash === state.myProfile.pidHash);
  const visibleTotal = isOwnProfile ? TOTAL_ACHIEVEMENTS : PUBLIC_CATALOG.length;
  const unlockedCount = isOwnProfile
    ? rec.a.length
    : rec.a.filter((id) => PUBLIC_ID_SET.has(id)).length;
  const lockedCount = visibleTotal - unlockedCount;
  const pct = Math.round((unlockedCount / visibleTotal) * 100);
  const lvTotal = typeof rec.totalLevels === 'number' ? rec.totalLevels : totalLevels(rec.a, rec.lv);
  const secTotal = secretCount(rec.a);
  const breakdown = computeScoreBreakdown(rec.a, rec.lv);

  const rankMod = rank && rank >= 1 && rank <= 3 ? ` lb-rank-badge--${rank}` : '';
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
    groupsSlot.replaceChildren(...buildDrawerGroupsNodes(rec, rarityMap, { isOwnProfile }));
  };

  filterButtons.all = el(
    'button',
    {
      type: 'button',
      className: 'lb-chip',
      'aria-pressed': state.drawerFilter === 'all' ? 'true' : 'false',
      onClick: () => setDrawerTab('all'),
    },
    tr.drawerAll(visibleTotal)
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

  groupsSlot.replaceChildren(...buildDrawerGroupsNodes(rec, rarityMap, { isOwnProfile }));

  const devDrawerBar =
    state.devUnlocked && liveRec
      ? el(
          'div',
          { className: 'lb-drawer-dev-bar', dataset: { testid: 'lb-drawer-dev-bar' } },
          el('span', { className: 'lb-drawer-dev-label' }, tr.devDrawerLabel),
          el(
            'div',
            { className: 'lb-dev-drawer-actions' },
            el(
              'button',
              {
                type: 'button',
                className: 'lb-btn lb-btn--sm',
                dataset: { testid: 'lb-dev-drawer-rename' },
                onClick: (e) => openDevActionModal('rename', liveRec, e.currentTarget),
              },
              tr.devRenameBtn
            ),
            el(
              'button',
              {
                type: 'button',
                className: 'lb-btn lb-btn--sm lb-btn--danger',
                dataset: { testid: 'lb-dev-drawer-delete' },
                onClick: (e) => openDevActionModal('delete', liveRec, e.currentTarget),
              },
              tr.devDeleteBtn
            )
          )
        )
      : null;

  const publicHintNode = !isOwnProfile
    ? el(
        'div',
        {
          className: 'lb-drawer-hint',
          dataset: { testid: 'lb-drawer-secret-hint' },
        },
        tr.drawerPublicSecretHint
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
      dataset: {
        testid: 'lb-drawer',
        mode: isOwnProfile ? 'personal' : 'public',
      },
    },
    el(
      'header',
      { className: 'lb-drawer-header' },
      el(
        'div',
        { className: 'lb-drawer-title-group' },
        rank
          ? el('span', { className: `lb-rank-badge${rankMod} lb-drawer-rank` }, `#${rank}`)
          : el('span', { className: 'lb-profile-unranked lb-drawer-rank' }, tr.drawerUnrankedBadge),
        el('h2', { id: 'lb-drawer-title', className: 'lb-drawer-name', raw: true }, rec.u),
        buildShowcaseBadge(rec, {
          lang: state.lang,
          size: 24,
          extraClass: 'lb-sc-badge--drawer',
          onOpen: (_event, achId) =>
            requestAchievementPlate(rec.pidHash, achId, { showAll: showAllDrawerAchievements }),
        }),
        isOwnProfile
          ? el(
              'span',
              { className: 'lb-profile-mode-pill', dataset: { testid: 'lb-drawer-own-badge' } },
              tr.ownProfileBadge
            )
          : isYou
            ? el('span', { className: 'lb-you-pill' }, tr.youBadge)
            : null
      ),
      el(
        'div',
        { className: 'lb-drawer-header-actions' },
        liveRec && !state.drawerCustomRecord ? createShareButton(rec.pidHash, state.lang, rec.u) : null,
        closeBtn
      )
    ),
    el(
      'div',
      { className: 'lb-drawer-body' },
      devDrawerBar,
      publicHintNode,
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
          el('span', { className: 'lb-kpi-val' }, `${unlockedCount}/${visibleTotal}`),
          el('span', { className: 'lb-kpi-label' }, tr.kpiAch(pct))
        ),
        el(
          'div',
          { className: 'lb-kpi' },
          el('span', { className: 'lb-kpi-val' }, `${lvTotal}/${TOTAL_LEVELS}`),
          el('span', { className: 'lb-kpi-label' }, tr.kpiLevels)
        ),
        isOwnProfile
          ? el(
              'div',
              { className: 'lb-kpi' },
              el('span', { className: 'lb-kpi-val' }, `${secTotal}/${TOTAL_SECRETS}`),
              el('span', { className: 'lb-kpi-label' }, tr.kpiSecrets)
            )
          : null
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
        isOwnProfile
          ? el(
              'div',
              { className: 'lb-breakdown-item' },
              el('span', { className: 'lb-breakdown-label' }, tr.bdSecret),
              el('span', { className: 'lb-breakdown-val' }, `+${formatInt(breakdown.secret)}`)
            )
          : null,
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
      renderNextGoals(rec, {
        lang: state.lang,
        isOwnProfile,
        titleOf: achTitle,
        onOpen: (achId) => requestAchievementPlate(rec.pidHash, achId, { showAll: showAllDrawerAchievements }),
      }),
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
  setScrollLock(true);
  if (!state.activeModal) {
    closeBtn.focus();
  }
}

/** Reset the drawer filter to "all" and re-render (used when a requested plate's card is filtered out). */
function showAllDrawerAchievements() {
  if (state.drawerFilter === 'all') return;
  state.drawerFilter = 'all';
  renderDrawer();
}

// True while the current history entry was pushed by us for an open drawer (so Back closes it).
let drawerHistoryPushed = false;

// Back/forward while the own-profile drawer (#me, not handled by onboarding's deep links) is open.
const onOwnDrawerHistory = () => {
  if (state.drawerCustomRecord && window.location.hash !== '#me') {
    closeDrawer({ fromHistory: true });
  }
};
window.addEventListener('popstate', onOwnDrawerHistory);
window.addEventListener('hashchange', onOwnDrawerHistory);

/** opts.push: add a history entry (user actions). Deep links / hash changes reuse the current one. */
function openDrawer(pidHash, triggerEl = null, opts = {}) {
  state.drawerPidHash = pidHash;
  state.drawerCustomRecord = null;
  state.drawerFilter = 'all';
  state.drawerTriggerEl = triggerEl || document.activeElement;
  renderDrawer();
  if (opts.push && !drawerHistoryPushed) {
    try {
      if (parseProfileHash() !== pidHash) {
        window.history.pushState(null, '', `${window.location.pathname}${window.location.search}#p=${pidHash}`);
      }
      drawerHistoryPushed = true;
      return;
    } catch {
      // history API unavailable - fall back to replaceState below.
    }
  }
  syncProfileHash(pidHash);
}

/** opts.fromHistory: the entry is already gone (Back / hash change) - do not touch history again. */
function closeDrawer(opts = {}) {
  let popPushedEntry = false;
  if (drawerHistoryPushed) {
    drawerHistoryPushed = false;
    popPushedEntry = !opts.fromHistory && (Boolean(parseProfileHash()) || window.location.hash === '#me');
  }
  resetAchievementDetail();
  const root = document.getElementById('lb-drawer-root');
  if (root) {
    root.replaceChildren();
  }
  if (!state.activeModal) {
    setScrollLock(false);
  }
  const returnTo = state.drawerTriggerEl;
  if (popPushedEntry) {
    try {
      window.history.back();
    } catch {
      syncProfileHash(null);
    }
  } else {
    syncProfileHash(null);
  }
  state.drawerPidHash = null;
  state.drawerCustomRecord = null;
  state.drawerTriggerEl = null;
  if (returnTo && typeof returnTo.focus === 'function' && returnTo.isConnected) {
    returnTo.focus();
  }
}

function trapFocusInDialog(dialog, event) {
  const focusables = Array.from(
    dialog.querySelectorAll(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  );
  if (focusables.length === 0) {
    event.preventDefault();
    dialog.focus();
    return;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function handleGlobalKeyDown(event) {
  if (state.activeModal) {
    const modalEl = document.querySelector('.lb-modal');
    if (!modalEl) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
      return;
    }
    if (event.key === 'Tab') {
      trapFocusInDialog(modalEl, event);
    }
    return;
  }

  if (!state.drawerPidHash && !state.drawerCustomRecord) return;
  const drawer = document.querySelector('.lb-drawer');
  if (!drawer) return;

  if (event.key === 'Escape') {
    event.preventDefault();
    closeDrawer();
    return;
  }

  if (event.key === 'Tab') {
    trapFocusInDialog(drawer, event);
  }
}

/* ==========================================================================
   Data Fetching, Offline Cache & Initialization
   ========================================================================== */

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

async function loadLiveLeaderboard() {
  if (activeFetchController) {
    activeFetchController.abort();
  }
  const controller = new AbortController();
  activeFetchController = controller;

  state.loading = true;
  state.error = null;
  syncStaticChrome();
  renderBanners();
  if (state.liveRecords === null) {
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
      const cached = readCachedLiveSnapshot();
      if (cached !== null) {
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
  renderProfileCard();
  if (state.liveRecords !== null) {
    initDeepLinks({
      hasRecord: (pid) => Boolean(findCurrentPlayerRecord(pid)),
      open: (pid) => openDrawer(pid),
      close: () => closeDrawer({ fromHistory: true }),
      getOpenPid: () => state.drawerPidHash,
      isCustomOpen: () => Boolean(state.drawerCustomRecord),
    });
  }
}

async function resolveMyPidHash(params) {
  const meParam = (params.get('me') || '').trim().toLowerCase();
  if (PID_HASH_RE.test(meParam)) {
    safeStorageSet(STORAGE_KEYS.me, meParam);
    return meParam;
  }

  // Optional local pid lookup (if a user passes ?pid=, hash client-side and scrub URL immediately).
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

const onRefreshClick = () => {
  void loadLiveLeaderboard();
};

const onThemeClick = () => {
  applyTheme(state.theme === 'dark' ? 'light' : 'dark', true);
};

const onLangClick = () => {
  applyLang(state.lang === 'ru' ? 'en' : 'ru', true);
};

const onEmailLinkClick = (event) => {
  if (event.defaultPrevented || event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const code = state.myProfile?.code || '';
  openEmailOptionsModal({
    mailtoUrl: buildMailtoSubmitUrl(code, profileShowcaseChoice),
    gmailUrl: code ? buildPrefilledEmailSubmitUrl(code, profileShowcaseChoice) : GMAIL_SUBMIT_URL,
    triggerEl: event?.currentTarget || null,
  });
};

const onDevToggleClick = (event) => {
  openDevAuthModal(event.currentTarget);
};

const eggs = initEasterEggs({ getLang: () => state.lang });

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
  state.myProfile = restoreSavedProfile();
  state.profileError = '';
  state.profileDraft = '';
  state.devUnlocked = false;
  state.devPassword = '';
  state.activeModal = null;
  state.modalTriggerEl = null;
  mountedShell = null;

  const params = new URLSearchParams(window.location.search);

  state.theme = resolveInitialTheme();
  document.documentElement.setAttribute('data-theme', state.theme);

  state.lang = resolveInitialLang(params);
  document.documentElement.setAttribute('lang', state.lang);

  state.myPidHash = (await resolveMyPidHash(params)) || state.myProfile?.pidHash || '';

  // Wire static header & footer controls idempotently
  const refreshBtn = document.getElementById('lb-hero-refresh');
  refreshBtn?.removeEventListener('click', onRefreshClick);
  refreshBtn?.addEventListener('click', onRefreshClick);

  const themeBtn = document.getElementById('lb-theme-toggle');
  themeBtn?.removeEventListener('click', onThemeClick);
  themeBtn?.addEventListener('click', onThemeClick);

  const langBtn = document.getElementById('lb-lang-toggle');
  langBtn?.removeEventListener('click', onLangClick);
  langBtn?.addEventListener('click', onLangClick);

  const devBtn = document.getElementById('lb-dev-toggle');
  devBtn?.removeEventListener('click', onDevToggleClick);
  devBtn?.addEventListener('click', onDevToggleClick);

  for (const emailId of ['lb-hero-email', 'lb-cta-email', 'lb-footer-email']) {
    const emailEl = document.getElementById(emailId);
    emailEl?.removeEventListener('click', onEmailLinkClick);
    emailEl?.addEventListener('click', onEmailLinkClick);
  }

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
  renderDevStatusStrip();
  renderProfileCard();
  renderOnboarding(state.lang, onEmailLinkClick);
  renderModal();
  renderMain();
  await loadLiveLeaderboard();
}

export { initApp };
