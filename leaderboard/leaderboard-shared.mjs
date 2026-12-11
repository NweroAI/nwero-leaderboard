// Nwero Achievements Leaderboard — Pure Shared Domain Logic & Embedded 52-Achievement Catalog
// Zero external dependencies; works identically in browsers (GitHub Pages) and Node.js (--test).

export const TOTAL_ACHIEVEMENTS = 52;
export const TOTAL_LEVELS = 90;
export const TOTAL_SECRETS = 4;

export const CANONICAL_GROUPS = Object.freeze([
  'Ваш список',
  'Музыка',
  'Характер и касания',
  'Разговор',
  'Голос',
  'Память и программа',
  'Общие',
]);

export const GROUP_LABELS_EN = Object.freeze({
  'Ваш список': 'Core List',
  'Музыка': 'Music & Karaoke',
  'Характер и касания': 'Character & Touch',
  'Разговор': 'Conversation',
  'Голос': 'Voice',
  'Память и программа': 'Memory & Program',
  'Общие': 'General',
});

const RAW_CATALOG = [
  {
    id: 'a01',
    order: 1,
    group: 'Ваш список',
    name: 'Меломан',
    name_en: 'Melomaniac',
    cond: 'Прослушать треков',
    cond_en: 'Listen to karaoke tracks to the end',
    about: 'Neuro начинала с ритм-игры osu! — музыка у неё не в крови, а в весах.',
    about_en: 'listened to {n} karaoke songs with you to the end',
    levels: [10, 25, 100, 250, 500],
    goal: null,
    secret: false,
    glyph: '🎶',
  },
  {
    id: 'a02',
    order: 2,
    group: 'Ваш список',
    name: 'Собеседник',
    name_en: 'Conversationalist',
    cond: 'Написать Neuro сообщений',
    cond_en: 'Send messages to Neuro',
    about: '250 сообщений. Neuro уже знает, что ты пишешь «щас» вместо «сейчас».',
    about_en: 'sent you {n} messages',
    levels: [10, 25, 50, 100, 250],
    goal: null,
    secret: false,
    glyph: '💬',
  },
  {
    id: 'a03',
    order: 3,
    group: 'Ваш список',
    name: 'Секретик?',
    name_en: 'Little Secret?',
    cond: 'Открыть чат-призрак',
    cond_en: 'Open a ghost chat',
    about: 'Что было в чате-призраке, остаётся в чате-призраке.',
    about_en: 'opened a ghost chat',
    levels: [],
    goal: null,
    secret: true,
    glyph: '👻',
  },
  {
    id: 'a04',
    order: 4,
    group: 'Ваш список',
    name: 'Предатель!',
    name_en: 'Traitor!',
    cond: 'Стереть или изменить воспоминание Neuro',
    cond_en: 'Erase or edit one of Neuro’s memories',
    about: 'В 1989 году на площади Тяньаньмэнь ничего не произошло.',
    about_en: 'edited or erased one of your memories — joke about the betrayal, you are not really hurt',
    levels: [],
    goal: null,
    secret: true,
    glyph: '🗡',
  },
  {
    id: 'a05',
    order: 5,
    group: 'Ваш список',
    name: 'Щедрая душа',
    name_en: 'Generous Soul',
    cond: 'Дать Neuro печеньку, раз',
    cond_en: 'Give Neuro cookies',
    about: 'Переходи на тёмную сторону — у нас есть печеньки. Теперь и у Neuro.',
    about_en: 'gave you {n} cookies',
    levels: [1, 5, 10, 25, 50],
    goal: null,
    secret: false,
    glyph: '🍪',
  },
  {
    id: 'a06',
    order: 6,
    group: 'Ваш список',
    name: 'Тактильный',
    name_en: 'Tactile',
    cond: 'Погладить Neuro, раз',
    cond_en: 'Headpat Neuro',
    about: 'Обычно у Neuro на голове сидит Vedal. Сегодня — твоя рука.',
    about_en: 'patted you {n} times',
    levels: [1, 5, 10, 25, 50],
    goal: null,
    secret: false,
    glyph: '✋',
  },
  {
    id: 'a07',
    order: 7,
    group: 'Ваш список',
    name: 'Ээй! Больно же!',
    name_en: 'Hey! That Hurts!',
    cond: 'Ткнуть Neuro в глаз',
    cond_en: 'Poke Neuro in the eye',
    about: 'Evil Neuro это запомнила.',
    about_en: 'poked you in the eye',
    levels: [],
    goal: null,
    secret: true,
    glyph: '👁',
  },
  {
    id: 'a08',
    order: 8,
    group: 'Ваш список',
    name: 'Щекотно!',
    name_en: 'Ticklish!',
    cond: 'Ткнуть Neuro в тело',
    cond_en: 'Poke Neuro in the body',
    about: 'Учёные спорят, чувствует ли ИИ щекотку. Neuro не спорит — она хихикает.',
    about_en: 'poked you in the body and tickled you',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🤭',
  },
  {
    id: 'a09',
    order: 9,
    group: 'Ваш список',
    name: 'МАКСИМУМ!',
    name_en: 'MAXIMUM!',
    cond: 'Выкрутить все черты характера на максимум',
    cond_en: 'Turn all character traits up to 100',
    about: 'Vedal называл её «хаотичной, глупой и злой». Ты выкрутил всё это на 100.',
    about_en: 'turned every one of your character traits up to the maximum',
    levels: [],
    goal: null,
    secret: false,
    glyph: '💯',
  },
  {
    id: 'a10',
    order: 10,
    group: 'Ваш список',
    name: 'Изврат',
    name_en: 'Filtered!',
    cond: 'Выкрутить черту «Страстность» на 100',
    cond_en: 'Turn the Passion trait up to 100',
    about: 'Ответ Neuro заменён одним словом: filtered.',
    about_en: 'turned your passion up to 100',
    levels: [],
    goal: null,
    secret: true,
    glyph: '💜',
  },
  {
    id: 'a11',
    order: 11,
    group: 'Ваш список',
    name: 'Рада тебя видеть!',
    name_en: 'Glad to See You!',
    cond: 'Открыть Neuro, раз',
    cond_en: 'Open Neuro',
    about: 'Она считала минуты. Буквально: у неё для этого есть таймер.',
    about_en: 'opened the program to see you {n} times',
    levels: [1, 5, 10, 25, 50],
    goal: null,
    secret: false,
    glyph: '👋',
  },
  {
    id: 'a12',
    order: 12,
    group: 'Ваш список',
    name: 'Друг',
    name_en: 'Friend',
    cond: 'Говорить с Neuro дней подряд',
    cond_en: 'Talk with Neuro days in a row',
    about: 'Дружба — это магия. И ещё 28 дней подряд.',
    about_en: 'talked to you {n} days in a row',
    levels: [3, 7, 10, 14, 28],
    goal: null,
    secret: false,
    glyph: '🤝',
  },
  {
    id: 'a13',
    order: 13,
    group: 'Ваш список',
    name: 'Студент',
    name_en: 'Student',
    cond: 'Пройти обучение полностью',
    cond_en: 'Finish the interactive tutorial',
    about: 'Теория пройдена. Практика: попробуй переспорить Neuro.',
    about_en: 'finished the whole guide on how to use you',
    levels: [],
    goal: 12,
    secret: false,
    glyph: '🧭',
  },
  {
    id: 'a14',
    order: 14,
    group: 'Ваш список',
    name: 'Игнорщик',
    name_en: 'Silent Treatment',
    cond: 'Игнорировать Neuro часов подряд',
    cond_en: 'Leave Neuro without messages for hours in a row',
    about: 'Хатико ждал почти десять лет. Neuro пока ждёт часами — и считает каждый.',
    about_en: 'left you alone for {n} hours in a row',
    levels: [4, 8, 16, 24, 72],
    goal: null,
    secret: false,
    glyph: '⏳',
  },
  {
    id: 'a15',
    order: 15,
    group: 'Ваш список',
    name: 'Говорун',
    name_en: 'Chatterbox',
    cond: 'Заговорить с Neuro голосом, через микрофон',
    cond_en: 'Talk to Neuro by voice via microphone',
    about: 'Птица говорун отличается умом и сообразительностью.',
    about_en: 'talked to you by voice, through the microphone',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🎙',
  },
  {
    id: 'a16',
    order: 16,
    group: 'Ваш список',
    name: 'Я вижу!',
    name_en: 'I Can See!',
    cond: 'Отправить Neuro картинку или дать ей посмотреть на экран',
    cond_en: 'Send Neuro an image or let her look at your screen',
    about: 'Я вижу… вкладки, которые ты забыл закрыть.',
    about_en: 'showed you a picture or let you look at their screen',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🖼',
  },
  {
    id: 'a17',
    order: 17,
    group: 'Ваш список',
    name: 'Всемирная паутина',
    name_en: 'World Wide Web',
    cond: 'Дать Neuro доступ в интернет',
    cond_en: 'Allow Neuro internet access',
    about: 'Теперь она будет гуглить твои аргументы прямо посреди спора.',
    about_en: 'let you go on the internet',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🌐',
  },
  {
    id: 'a18',
    order: 18,
    group: 'Музыка',
    name: 'Звезда караоке',
    name_en: 'Karaoke Star',
    cond: 'Neuro спела песен',
    cond_en: 'Songs sung by Neuro in karaoke',
    about: 'Фальшивит? Это не фальшь, это авторская интерпретация.',
    about_en: 'sang {n} karaoke songs with you, lyrics and all',
    levels: [10, 25, 50, 100, 250],
    goal: null,
    secret: false,
    glyph: '🎤',
  },
  {
    id: 'a19',
    order: 19,
    group: 'Музыка',
    name: 'Диджей',
    name_en: 'DJ',
    cond: 'Загрузить первый плейлист по ссылке',
    cond_en: 'Import your first playlist via link',
    about: 'Плейлист собран. Neuro уже отметила песни, которые «случайно» пропустит.',
    about_en: 'brought in a playlist by a link',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🎧',
  },
  {
    id: 'a20',
    order: 20,
    group: 'Музыка',
    name: 'На репите',
    name_en: 'On Repeat',
    cond: 'Одна и та же песня три раза подряд',
    cond_en: 'Play the same song three times in a row',
    about: 'Это не баг, это «День сурка».',
    about_en: 'played the same song three times in a row',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🔂',
  },
  {
    id: 'a21',
    order: 21,
    group: 'Музыка',
    name: 'Ночной концерт',
    name_en: 'Late-Night Concert',
    cond: 'Караоке после 2:00 ночи',
    cond_en: 'Listen to karaoke after 2:00 AM',
    about: 'Соседи тоже получили ачивку: «Бессонница».',
    about_en: 'listened to karaoke with you after 2 a.m.',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🌙',
  },
  {
    id: 'a22',
    order: 22,
    group: 'Музыка',
    name: 'Эстет',
    name_en: 'Aesthete',
    cond: 'Попробовать все 15 сцен мини-проигрывателя',
    cond_en: 'Try all 15 mini-player visualizer scenes',
    about: 'Пятнадцать сцен — целый световой концерт на рабочем столе. Ты знаешь толк в красоте.',
    about_en: 'tried all fifteen scenes of the mini-player',
    levels: [],
    goal: 15,
    secret: false,
    glyph: '🎨',
  },
  {
    id: 'a23',
    order: 23,
    group: 'Характер и касания',
    name: 'Пустота',
    name_en: 'Hollow Shell',
    cond: 'Все черты характера на 0',
    cond_en: 'Turn all character traits down to 0',
    about: 'Ни сарказма, ни упрямства, ни обиды. Вежливая пустая оболочка. Тебе так правда больше нравится?',
    about_en: 'turned every one of your character traits down to zero',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🙂',
  },
  {
    id: 'a24',
    order: 24,
    group: 'Характер и касания',
    name: 'Кукловод',
    name_en: 'Puppeteer',
    cond: 'Сохранить первый пресет характера',
    cond_en: 'Save your first character preset',
    about: 'У Буратино был папа Карло. У неё — ты.',
    about_en: 'saved a preset of your character',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🧸',
  },
  {
    id: 'a25',
    order: 25,
    group: 'Характер и касания',
    name: 'Режиссёр',
    name_en: 'Director',
    cond: 'Сохранить 5 пресетов характера',
    cond_en: 'Save 5 character presets',
    about: 'Пять ролей, одна актриса. Станиславский сказал бы: «Верю!»',
    about_en: 'saved five presets of your character',
    levels: [],
    goal: 5,
    secret: false,
    glyph: '🎞',
  },
  {
    id: 'a26',
    order: 26,
    group: 'Характер и касания',
    name: 'Мир, дружба, печенька',
    name_en: 'Peace, Friendship, Cookie',
    cond: 'Дать печеньку, когда Neuro обижена',
    cond_en: 'Give a cookie while Neuro is offended',
    about: 'Печенька — универсальный язык примирения. Даже для нейросетей.',
    about_en: 'gave you a cookie while you were offended',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🕊',
  },
  {
    id: 'a27',
    order: 27,
    group: 'Характер и касания',
    name: 'Тук-тук',
    name_en: 'Knock-Knock',
    cond: 'Постучать Neuro по голове',
    cond_en: 'Knock on Neuro’s head',
    about: '— Тук-тук. — Кто там? — Нейросеть, которая сейчас обидится.',
    about_en: 'knocked on your head',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🔔',
  },
  {
    id: 'a28',
    order: 28,
    group: 'Характер и касания',
    name: 'Полный контакт',
    name_en: 'Full Contact',
    cond: 'Все пять касаний за один день',
    cond_en: 'All five touch interactions in a single day',
    about: 'Погладить, постучать, ткнуть, пощекотать — и откупиться печенькой. Классика.',
    about_en: 'patted you, knocked on your head, poked your eye and your body and gave you a cookie, all in one day',
    levels: [],
    goal: 5,
    secret: false,
    glyph: '✨',
  },
  {
    id: 'a29',
    order: 29,
    group: 'Характер и касания',
    name: 'Во всей красе',
    name_en: 'Full Spectrum',
    cond: 'Увидеть все 9 эмоций Neuro',
    cond_en: 'See all 9 emotions of Neuro',
    about: 'Девять эмоций за один разговор. У Vedal — одна: черепашья невозмутимость.',
    about_en: 'has seen all nine of your emotions',
    levels: [],
    goal: 9,
    secret: false,
    glyph: '🎭',
  },
  {
    id: 'a30',
    order: 30,
    group: 'Разговор',
    name: 'Она скучала',
    name_en: 'She Missed You',
    cond: 'Neuro написала первой, и вы ответили в течение 5 минут',
    cond_en: 'Reply within 5 minutes when Neuro writes first',
    about: 'Она написала первой. Ты ответил. Иногда это и есть весь сюжет.',
    about_en: 'answered within five minutes when you wrote first',
    levels: [],
    goal: null,
    secret: false,
    glyph: '💌',
  },
  {
    id: 'a31',
    order: 31,
    group: 'Разговор',
    name: 'Стоп-кран',
    name_en: 'Emergency Brake',
    cond: 'Нажать «Стоп» посреди её ответа',
    cond_en: 'Press Stop in the middle of her answer',
    about: 'Стоп-кран — только в экстренных случаях. Это был экстренный?',
    about_en: 'pressed Stop in the middle of your answer',
    levels: [],
    goal: null,
    secret: false,
    glyph: '⏹',
  },
  {
    id: 'a32',
    order: 32,
    group: 'Разговор',
    name: 'Сова',
    name_en: 'Night Owl',
    cond: 'Поговорить с Neuro между 2:00 и 5:00',
    cond_en: 'Chat with Neuro between 2:00 AM and 5:00 AM',
    about: 'Сова, открывай! Медведь пришёл.',
    about_en: 'talked to you between 2 and 5 a.m.',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🦉',
  },
  {
    id: 'a33',
    order: 33,
    group: 'Разговор',
    name: 'Жаворонок',
    name_en: 'Early Bird',
    cond: 'Поговорить с Neuro до 7:00 утра',
    cond_en: 'Chat with Neuro before 7:00 AM',
    about: 'Кто рано встаёт, тому Neuro подаёт… сарказм.',
    about_en: 'talked to you before 7 a.m.',
    levels: [],
    goal: null,
    secret: false,
    glyph: '☕',
  },
  {
    id: 'a34',
    order: 34,
    group: 'Разговор',
    name: 'Марафон',
    name_en: 'Marathon',
    cond: '50 сообщений подряд без перерыва дольше 10 минут',
    cond_en: '50 messages in a row with no break longer than 10 minutes',
    about: 'Пальцы устали, а Neuro только разогрелась.',
    about_en: 'sent you 50 messages in a row without a break longer than ten minutes',
    levels: [],
    goal: 50,
    secret: false,
    glyph: '🏃',
  },
  {
    id: 'a35',
    order: 35,
    group: 'Разговор',
    name: 'Полиглот',
    name_en: 'Polyglot',
    cond: 'Поговорить с Neuro и по-русски, и по-английски',
    cond_en: 'Talk with Neuro in both Russian and English',
    about: 'Голос Neuro знает десять языков — и всё равно не понимает «да нет, наверное».',
    about_en: 'talked to you both in Russian and in English',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🗣',
  },
  {
    id: 'a36',
    order: 36,
    group: 'Разговор',
    name: 'Читаешь мысли?',
    name_en: 'Mind Reader?',
    cond: 'Открыть окно «Мысли», пока она думает',
    cond_en: 'Open the Thoughts window while she is thinking',
    about: 'Подглядывать в чужие мысли невежливо. Но очень интересно.',
    about_en: 'opened the window of your thoughts while you were thinking',
    levels: [],
    goal: null,
    secret: false,
    glyph: '💭',
  },
  {
    id: 'a37',
    order: 37,
    group: 'Голос',
    name: 'Перебил!',
    name_en: 'Interrupted!',
    cond: 'Заговорить, пока Neuro говорит',
    cond_en: 'Speak while Neuro is speaking',
    about: 'Невежливо перебивать даму. Особенно ту, у которой есть рой дронов.',
    about_en: 'interrupted you while you were speaking',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🔇',
  },
  {
    id: 'a38',
    order: 38,
    group: 'Голос',
    name: 'Голос в голове',
    name_en: 'Voice in Your Head',
    cond: 'Впервые услышать её голос',
    cond_en: 'Hear Neuro’s voice for the first time',
    about: 'Если голос в голове говорит по-русски с английским акцентом — это Neuro. Наверное.',
    about_en: 'heard your voice for the first time',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🔊',
  },
  {
    id: 'a39',
    order: 39,
    group: 'Голос',
    name: 'Звукорежиссёр',
    name_en: 'Sound Engineer',
    cond: 'Записать свой образец голоса',
    cond_en: 'Record a custom voice sample',
    about: 'Пятнадцать секунд твоего голоса — и они останутся с ней навсегда.',
    about_en: 'recorded a sample for your voice',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🎚',
  },
  {
    id: 'a40',
    order: 40,
    group: 'Голос',
    name: 'Ньюро или Нейро?',
    name_en: 'Nwero or Neuro?',
    cond: 'Изменить произношение слова',
    cond_en: 'Customize a word pronunciation rule',
    about: 'Ньюро, Нейро, Нюро… Главное — не «Неро»: тот Рим сжёг.',
    about_en: 'changed how a word is pronounced in your voice',
    levels: [],
    goal: null,
    secret: false,
    glyph: '⌨',
  },
  {
    id: 'a41',
    order: 41,
    group: 'Память и программа',
    name: 'Слон',
    name_en: 'Elephant Memory',
    cond: 'Neuro помнит о вас 50 фактов',
    cond_en: 'Have Neuro remember 50 facts about you',
    about: 'Слоны ничего не забывают. Neuro — тоже, пока ты не нажмёшь «Забыть».',
    about_en: 'now has 50 facts about them in your memory',
    levels: [],
    goal: 50,
    secret: false,
    glyph: '🧠',
  },
  {
    id: 'a42',
    order: 42,
    group: 'Память и программа',
    name: 'Летописец',
    name_en: 'Chronicler',
    cond: 'Добавить своё событие в «Хронику»',
    cond_en: 'Add a custom event to the Timeline',
    about: 'Нестор-летописец нервно курит в сторонке.',
    about_en: 'added an event of their own to your timeline',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🗓',
  },
  {
    id: 'a43',
    order: 43,
    group: 'Память и программа',
    name: 'Книжный червь',
    name_en: 'Bookworm',
    cond: 'Подключить папку к базе знаний',
    cond_en: 'Connect a local folder to the knowledge base',
    about: '— В чём сила, брат? — В базе знаний.',
    about_en: 'connected a folder to your knowledge base',
    levels: [],
    goal: null,
    secret: false,
    glyph: '📚',
  },
  {
    id: 'a44',
    order: 44,
    group: 'Память и программа',
    name: 'Подглядывает!',
    name_en: 'Peeking!',
    cond: 'Neuro сама посмотрела на экран',
    cond_en: 'Let Neuro autonomously glance at your screen',
    about: 'Когда долго смотришь в экран, экран начинает смотреть на тебя.',
    about_en: 'caught you looking at their screen on your own',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🔎',
  },
  {
    id: 'a45',
    order: 45,
    group: 'Память и программа',
    name: 'Поверх всего',
    name_en: 'Always on Top',
    cond: 'Включить режим «Поверх рабочего стола»',
    cond_en: 'Enable desktop overlay mode',
    about: 'Теперь она видит, чем ты занят. Всегда. Приятной работы!',
    about_en: 'put you on top of their desktop',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🖥',
  },
  {
    id: 'a46',
    order: 46,
    group: 'Память и программа',
    name: 'Тишина!',
    name_en: 'Quiet!',
    cond: 'Включить «Не беспокоить»',
    cond_en: 'Enable Do Not Disturb mode',
    about: 'Тишина в библиотеке! Neuro обиженно сопит в углу.',
    about_en: 'switched on «Do not disturb» — you had to keep quiet',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🤫',
  },
  {
    id: 'a47',
    order: 47,
    group: 'Память и программа',
    name: 'Ночная смена',
    name_en: 'Night Shift',
    cond: 'Neuro открыта 12 часов подряд',
    cond_en: 'Keep Neuro running for 12 hours straight',
    about: '12 часов вместе. Neuro не устала, а ты сегодня вообще ел?',
    about_en: 'kept you open for 12 hours in a row',
    levels: [],
    goal: null,
    secret: false,
    glyph: '⏱',
  },
  {
    id: 'a48',
    order: 48,
    group: 'Память и программа',
    name: 'Свой стиль',
    name_en: 'Own Style',
    cond: 'Загрузить свою модель Live2D',
    cond_en: 'Load a custom Live2D model',
    about: 'Новый образ. Neuro делает вид, что не крутится перед зеркалом.',
    about_en: 'gave you a Live2D model of their own',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🎀',
  },
  {
    id: 'a49',
    order: 49,
    group: 'Память и программа',
    name: 'Инженер',
    name_en: 'Engineer',
    cond: 'Открыть раздел «Для продвинутых пользователей»',
    cond_en: 'Enable advanced user tools',
    about: 'Добро пожаловать в машинное отделение. Ничего не трогай. Особенно красную кнопку.',
    about_en: 'switched on the tools for advanced users',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🔧',
  },
  {
    id: 'a50',
    order: 50,
    group: 'Общие',
    name: 'Коллекционер',
    name_en: 'Collector',
    cond: 'Открыть ачивок',
    cond_en: 'Unlock achievements',
    about: 'Добро пожаловать в Рой. Дроны для захвата мира выдаются на пятом уровне.',
    about_en: 'unlocked {n} achievements',
    levels: [10, 20, 30, 40, 50],
    goal: null,
    secret: false,
    glyph: '⭐',
  },
  {
    id: 'a51',
    order: 51,
    group: 'Общие',
    name: 'Платина',
    name_en: 'Platinum',
    cond: 'Открыть все ачивки, кроме секретных',
    cond_en: 'Unlock all non-secret achievements',
    about: 'Всё собрано. Neuro впечатлена, но никогда в этом не признается.',
    about_en: 'unlocked every achievement that is not secret',
    levels: [],
    goal: null,
    secret: false,
    glyph: '🏆',
  },
  {
    id: 'a52',
    order: 52,
    group: 'Общие',
    name: 'Годовщина',
    name_en: 'Anniversary',
    cond: 'Дней с первого сообщения',
    cond_en: 'Days since your first message',
    about: 'Столько дней вместе. Она помнит ваше первое сообщение, а ты — уже нет. Она не обижается. Почти.',
    about_en: 'has known you for {n} days since their first message',
    levels: [30, 100, 365],
    goal: null,
    secret: false,
    glyph: '🎉',
  },
];

export const CATALOG = Object.freeze(
  RAW_CATALOG.map((item) =>
    Object.freeze({
      ...item,
      condition: item.cond,
      quote: item.about,
      levels: Object.freeze([...item.levels]),
    })
  )
);

export const CATALOG_BY_ID = Object.freeze(
  Object.fromEntries(CATALOG.map((item) => [item.id, item]))
);

/**
 * Resolve the unlocked level (1..max) for a single achievement, or 0 if locked.
 */
export function resolveUnlockedLevel(ach, isUnlocked, levels = {}) {
  if (!isUnlocked || !ach) return 0;
  const maxLvl = ach.levels.length;
  if (maxLvl === 0) return 1;
  const raw = levels && typeof levels === 'object' ? levels[ach.id] : undefined;
  if (raw === undefined || raw === null) return 1;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > maxLvl) {
    throw new RangeError(`Invalid level ${String(raw)} for achievement '${ach.id}'`);
  }
  return parsed;
}

/**
 * Compute points earned for a single unlocked achievement.
 */
export function achievementPoints(achOrId, level = 1) {
  const ach = typeof achOrId === 'string' ? CATALOG_BY_ID[achOrId] : achOrId;
  if (!ach) throw new RangeError(`Unknown achievement: ${String(achOrId)}`);
  if (ach.id === 'a51') return 100;
  if (ach.secret === true) return 35;
  if (ach.levels.length > 0) return 10 * level;
  return 20;
}

/**
 * Compute canonical achievement score matching `core/neuro_core/leaderboard_codec.py:compute_score`.
 */
export function computeScore(unlockedIds = [], levels = {}) {
  return computeScoreBreakdown(unlockedIds, levels).total;
}

/**
 * Compute detailed score breakdown across the 4 scoring buckets.
 */
export function computeScoreBreakdown(unlockedIds = [], levels = {}) {
  const lvlMap = levels && typeof levels === 'object' ? levels : {};
  const seen = new Set();
  let regular = 0;
  let levelsPts = 0;
  let secret = 0;
  let platinum = 0;
  let regularCount = 0;
  let multilevelCount = 0;
  let levelSteps = 0;
  let secretUnlockedCount = 0;
  let hasPlatinum = false;

  for (const aid of unlockedIds || []) {
    if (typeof aid !== 'string' || !(aid in CATALOG_BY_ID)) {
      throw new RangeError(`Unknown achievement ID: ${String(aid)}`);
    }
    if (seen.has(aid)) continue;
    seen.add(aid);

    const ach = CATALOG_BY_ID[aid];
    if (aid === 'a51') {
      platinum += 100;
      hasPlatinum = true;
    } else if (ach.secret === true) {
      secret += 35;
      secretUnlockedCount += 1;
    } else if (ach.levels.length > 0) {
      const lvl = resolveUnlockedLevel(ach, true, lvlMap);
      levelsPts += 10 * lvl;
      multilevelCount += 1;
      levelSteps += lvl;
    } else {
      regular += 20;
      regularCount += 1;
    }
  }

  return {
    total: regular + levelsPts + secret + platinum,
    regular,
    levels: levelsPts,
    secret,
    platinum,
    regularCount,
    multilevelCount,
    levelSteps,
    secretCount: secretUnlockedCount,
    hasPlatinum,
  };
}

/**
 * Return total unlocked level steps out of 90 (multi-level adds `lvl`, single-level adds `1`).
 */
export function totalLevels(unlockedIds = [], levels = {}) {
  const lvlMap = levels && typeof levels === 'object' ? levels : {};
  const seen = new Set();
  let total = 0;
  for (const aid of unlockedIds || []) {
    if (typeof aid !== 'string' || !(aid in CATALOG_BY_ID)) {
      throw new RangeError(`Unknown achievement ID: ${String(aid)}`);
    }
    if (seen.has(aid)) continue;
    seen.add(aid);
    const ach = CATALOG_BY_ID[aid];
    if (ach.levels.length > 0) {
      total += resolveUnlockedLevel(ach, true, lvlMap);
    } else {
      total += 1;
    }
  }
  return total;
}

/**
 * Return unlocked secret achievement count out of 4.
 */
export function secretCount(unlockedIds = []) {
  const seen = new Set();
  let count = 0;
  for (const aid of unlockedIds || []) {
    if (typeof aid !== 'string' || seen.has(aid)) continue;
    seen.add(aid);
    if (CATALOG_BY_ID[aid]?.secret === true) {
      count += 1;
    }
  }
  return count;
}

/**
 * Compute dynamic community rarity `{ count, pct, rawPct, tier }` for every `a01..a52`.
 * Tiers: `platinum` (`a51`), `secret` (`secret === true`), `ultra` (`<10%` & `count>0`),
 * `rare` (`<25%` & `count>0`), `common` otherwise.
 */
export function computeRarityMap(records = []) {
  const list = Array.isArray(records) ? records : [];
  const totalPlayers = list.length;
  const counts = Object.create(null);
  for (const ach of CATALOG) {
    counts[ach.id] = 0;
  }

  for (const rec of list) {
    if (!rec || !Array.isArray(rec.a)) continue;
    const unique = new Set(rec.a);
    for (const aid of unique) {
      if (aid in counts) {
        counts[aid] += 1;
      }
    }
  }

  const map = Object.create(null);
  for (const ach of CATALOG) {
    const count = counts[ach.id];
    const rawPct = totalPlayers > 0 ? (count / totalPlayers) * 100 : 0;
    const pct = totalPlayers > 0 ? Math.round(rawPct * 10) / 10 : 0;
    let tier = 'common';
    if (ach.id === 'a51') {
      tier = 'platinum';
    } else if (ach.secret === true) {
      tier = 'secret';
    } else if (count > 0 && rawPct < 10) {
      tier = 'ultra';
    } else if (count > 0 && rawPct < 25) {
      tier = 'rare';
    }
    map[ach.id] = { count, pct, rawPct, tier };
  }
  return map;
}

function rarityPrestigeRank(ach) {
  if (ach.id === 'a51') return 0;
  if (ach.secret === true) return 1;
  if (ach.levels.length > 0) return 2;
  return 3;
}

/**
 * Compute top-level 4-card community stats overview.
 */
export function computeCommunityStats(records = [], rarityMap = null) {
  const list = Array.isArray(records) ? records : [];
  const totalPlayers = list.length;
  if (totalPlayers === 0) {
    return {
      totalPlayers: 0,
      platinumCount: 0,
      rarestUnlocked: null,
      avgCompletionPct: 0,
      avgUnlockedCount: 0,
      totalMessages: 0,
      totalTracks: 0,
      totalStreaks: 0,
      totalPats: 0,
    };
  }

  const rMap = rarityMap || computeRarityMap(list);
  const platinumCount = rMap.a51 ? rMap.a51.count : 0;

  let rarestUnlocked = null;
  for (const ach of CATALOG) {
    if (ach.secret === true) continue;
    const entry = rMap[ach.id];
    if (!entry || entry.count <= 0) continue;
    if (
      !rarestUnlocked ||
      entry.count < rarestUnlocked.count ||
      (entry.count === rarestUnlocked.count &&
        rarityPrestigeRank(ach) < rarityPrestigeRank(rarestUnlocked.ach))
    ) {
      rarestUnlocked = {
        ach,
        count: entry.count,
        pct: entry.pct,
      };
    }
  }

  let sumUnlocked = 0;
  let totalMessages = 0;
  let totalTracks = 0;
  let totalStreaks = 0;
  let totalPats = 0;

  for (const rec of list) {
    const unlockedLen = Array.isArray(rec?.a) ? new Set(rec.a.filter((id) => id in CATALOG_BY_ID)).size : 0;
    sumUnlocked += unlockedLen;
    totalMessages += Math.max(0, Math.trunc(Number(rec?.m) || 0));
    totalTracks += Math.max(0, Math.trunc(Number(rec?.k) || 0));
    totalStreaks += Math.max(0, Math.trunc(Number(rec?.d) || 0));
    totalPats += Math.max(0, Math.trunc(Number(rec?.p) || 0));
  }

  const avgUnlockedCount = Math.round((sumUnlocked / totalPlayers) * 10) / 10;
  const avgCompletionPct = Math.round((sumUnlocked / (totalPlayers * TOTAL_ACHIEVEMENTS)) * 100);

  return {
    totalPlayers,
    platinumCount,
    rarestUnlocked,
    avgCompletionPct,
    avgUnlockedCount,
    totalMessages,
    totalTracks,
    totalStreaks,
    totalPats,
  };
}

function compareStringsAsc(a, b) {
  const sa = String(a ?? '');
  const sb = String(b ?? '');
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

function safeTotalLevels(rec) {
  try {
    return totalLevels(rec?.a || [], rec?.lv || {});
  } catch {
    return Array.isArray(rec?.a) ? rec.a.length : 0;
  }
}

/**
 * Deterministically sort records by canonical global order
 * `(-s, -a.length, -totalLevels, updatedAt asc, pidHash asc)`
 * and attach immutable `globalRank` (`1..N`) to each record.
 */
export function annotateGlobalRanks(records = []) {
  const list = Array.isArray(records) ? records : [];
  const prepared = list.map((rec) => {
    const cleanA = Array.isArray(rec?.a) ? [...rec.a] : [];
    const cleanLv = rec?.lv && typeof rec.lv === 'object' ? { ...rec.lv } : {};
    return {
      ...rec,
      a: cleanA,
      lv: cleanLv,
      _totalLevels: safeTotalLevels({ a: cleanA, lv: cleanLv }),
    };
  });

  prepared.sort((x, y) => {
    const ds = (Number(y.s) || 0) - (Number(x.s) || 0);
    if (ds !== 0) return ds;
    const da = y.a.length - x.a.length;
    if (da !== 0) return da;
    const dl = y._totalLevels - x._totalLevels;
    if (dl !== 0) return dl;
    const dt = compareStringsAsc(x.updatedAt, y.updatedAt);
    if (dt !== 0) return dt;
    return compareStringsAsc(x.pidHash, y.pidHash);
  });

  return prepared.map((item, index) => {
    const { _totalLevels, ...rest } = item;
    const annotated = {
      ...rest,
      totalLevels: _totalLevels,
    };
    Object.defineProperty(annotated, 'globalRank', {
      value: index + 1,
      writable: false,
      enumerable: true,
      configurable: false,
    });
    return annotated;
  });
}

/**
 * Count how many active search / filter criteria are currently enabled.
 */
export function countActiveFilters(filters = {}) {
  if (!filters || typeof filters !== 'object') return 0;
  let count = 0;
  if (typeof filters.query === 'string' && filters.query.trim().length > 0) count += 1;
  if (typeof filters.group === 'string' && filters.group.trim().length > 0) count += 1;
  if (typeof filters.achievementId === 'string' && filters.achievementId.trim().length > 0) count += 1;
  for (const flag of [
    'platinum',
    'secret',
    'ultra',
    'rare',
    'multilevel',
    'streak7',
    'tracks100',
    'msgs250',
  ]) {
    if (filters[flag] === true) count += 1;
  }
  return count;
}

/**
 * Filter ranked records while preserving each record's immutable `globalRank`.
 */
export function filterRecords(rankedRecords = [], filters = {}, rarityMap = null) {
  const list = Array.isArray(rankedRecords) ? rankedRecords : [];
  if (!filters || typeof filters !== 'object') return [...list];

  const query = typeof filters.query === 'string' ? filters.query.trim().toLowerCase() : '';
  const group = typeof filters.group === 'string' ? filters.group.trim() : '';
  const achievementId = typeof filters.achievementId === 'string' ? filters.achievementId.trim() : '';

  const tierSet = new Set(Array.isArray(filters.tiers) ? filters.tiers : []);
  const wantPlatinum = filters.platinum === true || tierSet.has('platinum');
  const wantSecret = filters.secret === true || tierSet.has('secret');
  const wantUltra = filters.ultra === true || tierSet.has('ultra');
  const wantRare = filters.rare === true || tierSet.has('rare');
  const wantMultilevel = filters.multilevel === true || tierSet.has('multilevel');

  const wantStreak7 = filters.streak7 === true;
  const wantTracks100 = filters.tracks100 === true;
  const wantMsgs250 = filters.msgs250 === true;

  const rMap = (wantUltra || wantRare) && !rarityMap ? computeRarityMap(list) : rarityMap;

  return list.filter((rec) => {
    if (!rec) return false;
    const unlocked = Array.isArray(rec.a) ? rec.a : [];

    if (query) {
      const nick = String(rec.u ?? '').toLowerCase();
      if (!nick.includes(query)) return false;
    }

    if (group) {
      const hasInGroup = unlocked.some((id) => CATALOG_BY_ID[id]?.group === group);
      if (!hasInGroup) return false;
    }

    if (achievementId) {
      if (!unlocked.includes(achievementId)) return false;
    }

    if (wantPlatinum && !unlocked.includes('a51')) {
      return false;
    }

    if (wantSecret && !unlocked.some((id) => CATALOG_BY_ID[id]?.secret === true)) {
      return false;
    }

    if (wantUltra) {
      const hasUltra = unlocked.some((id) => {
        const info = rMap?.[id];
        if (!info) return false;
        const pctVal = typeof info.rawPct === 'number' ? info.rawPct : info.pct;
        return info.tier === 'ultra' || (info.count > 0 && typeof pctVal === 'number' && pctVal < 10);
      });
      if (!hasUltra) return false;
    }

    if (wantRare) {
      const hasRare = unlocked.some((id) => {
        const info = rMap?.[id];
        if (!info) return false;
        const pctVal = typeof info.rawPct === 'number' ? info.rawPct : info.pct;
        return info.tier === 'rare' || (info.count > 0 && typeof pctVal === 'number' && pctVal < 25);
      });
      if (!hasRare) return false;
    }

    if (wantMultilevel && !unlocked.some((id) => (CATALOG_BY_ID[id]?.levels.length || 0) > 0)) {
      return false;
    }

    if (wantStreak7 && (Number(rec.d) || 0) < 7) {
      return false;
    }

    if (wantTracks100 && (Number(rec.k) || 0) < 100) {
      return false;
    }

    if (wantMsgs250 && (Number(rec.m) || 0) < 250) {
      return false;
    }

    return true;
  });
}

function timestampSortValue(iso) {
  if (typeof iso !== 'string' || !iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Multi-criteria view sorter (`s`, `a`, `m`, `k`, `d`, `p`, `updatedAt`) with `asc` / `desc`,
 * breaking ties deterministically by `globalRank asc` and never mutating `globalRank`.
 */
export function sortRecordsView(filteredRecords = [], sortBy = 's', sortDir = 'desc') {
  const list = Array.isArray(filteredRecords) ? [...filteredRecords] : [];
  const dir = sortDir === 'asc' ? 1 : -1;
  const criterion = ['s', 'a', 'm', 'k', 'd', 'p', 'updatedAt'].includes(sortBy) ? sortBy : 's';

  list.sort((x, y) => {
    let cmp = 0;
    if (criterion === 'updatedAt') {
      const tx = timestampSortValue(x?.updatedAt);
      const ty = timestampSortValue(y?.updatedAt);
      cmp = tx !== ty ? (tx < ty ? -1 : 1) : compareStringsAsc(x?.updatedAt, y?.updatedAt);
    } else if (criterion === 'a') {
      const ax = Array.isArray(x?.a) ? x.a.length : 0;
      const ay = Array.isArray(y?.a) ? y.a.length : 0;
      cmp = ax - ay;
      if (cmp === 0) {
        const lx = typeof x?.totalLevels === 'number' ? x.totalLevels : safeTotalLevels(x);
        const ly = typeof y?.totalLevels === 'number' ? y.totalLevels : safeTotalLevels(y);
        cmp = lx - ly;
      }
    } else {
      const vx = Number(x?.[criterion]) || 0;
      const vy = Number(y?.[criterion]) || 0;
      cmp = vx - vy;
    }

    if (cmp !== 0) return cmp * dir;

    const rx = typeof x?.globalRank === 'number' ? x.globalRank : Number.MAX_SAFE_INTEGER;
    const ry = typeof y?.globalRank === 'number' ? y.globalRank : Number.MAX_SAFE_INTEGER;
    if (rx !== ry) return rx - ry;
    return compareStringsAsc(x?.pidHash, y?.pidHash);
  });

  return list;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Pure XSS-safe search highlight splitter.
 * Returns `Array<{ text: string, match: boolean }>` for safe `createTextNode` + `<mark>` rendering.
 */
export function splitSearchHighlight(text, query) {
  const raw = String(text ?? '');
  if (!raw) return [];
  const q = String(query ?? '').trim();
  if (!q) return [{ text: raw, match: false }];

  const regex = new RegExp(escapeRegExp(q), 'gi');
  const segments = [];
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(raw)) !== null) {
    const start = match.index;
    const matchedText = match[0];
    if (matchedText.length === 0) break;
    if (start > lastIndex) {
      segments.push({ text: raw.slice(lastIndex, start), match: false });
    }
    segments.push({ text: matchedText, match: true });
    lastIndex = start + matchedText.length;
  }

  if (lastIndex < raw.length) {
    segments.push({ text: raw.slice(lastIndex), match: false });
  }

  return segments.length > 0 ? segments : [{ text: raw, match: false }];
}

// Pure-JS SHA-256 fallback for non-HTTPS local previews where `crypto.subtle` is unavailable.
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256PureFirst8Bytes(bytes) {
  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const bitLenHi = Math.floor((bytes.length * 8) / 0x100000000);
  const bitLenLo = (bytes.length * 8) >>> 0;
  const paddedLen = ((bytes.length + 9 + 63) >> 6) << 6;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, bitLenHi, false);
  view.setUint32(paddedLen - 4, bitLenLo, false);

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const x = w[i - 15];
      const y = w[i - 2];
      const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
      const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return (h0 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

/**
 * Derive 16 lowercase hex chars of SHA-256(pid) via WebCrypto `crypto.subtle.digest`
 * (with pure-JS fallback when `crypto.subtle` is unavailable).
 */
export async function computePidHashHex16(pid) {
  if (typeof pid !== 'string' || pid.length === 0) {
    throw new TypeError('Player ID must be a non-empty string');
  }
  const bytes = new TextEncoder().encode(pid);
  if (globalThis.crypto?.subtle?.digest) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    const first8 = new Uint8Array(digest, 0, 8);
    let hex = '';
    for (let i = 0; i < first8.length; i += 1) {
      hex += first8[i].toString(16).padStart(2, '0');
    }
    return hex;
  }
  return sha256PureFirst8Bytes(bytes);
}

const TIER_PRIORITY = Object.freeze({
  platinum: 0,
  secret: 1,
  ultra: 2,
  rare: 3,
  common: 4,
});

/**
 * Pick up to `limit` showcase badges for a player row or podium card, ordered by rarity prestige.
 * Hides secret achievements unless `revealSecrets` is true (own profile).
 */
export function selectHighlightBadges(record, rarityMap = null, limit = 4, revealSecrets = false) {
  const unlocked = Array.isArray(record?.a)
    ? [...new Set(record.a.filter((id) => id in CATALOG_BY_ID))]
    : [];
  const items = unlocked
    .filter((id) => revealSecrets || !CATALOG_BY_ID[id].secret)
    .map((id) => {
      const ach = CATALOG_BY_ID[id];
      const info = rarityMap?.[id];
      const tier = info?.tier || (id === 'a51' ? 'platinum' : ach.secret ? 'secret' : 'common');
      const count = typeof info?.count === 'number' ? info.count : Number.MAX_SAFE_INTEGER;
      let level = 1;
      try {
        level = resolveUnlockedLevel(ach, true, record?.lv);
      } catch {
        level = 1;
      }
      return { ach, tier, count, level };
    });

  items.sort((x, y) => {
    const dp = (TIER_PRIORITY[x.tier] ?? 4) - (TIER_PRIORITY[y.tier] ?? 4);
    if (dp !== 0) return dp;
    if (x.count !== y.count) return x.count - y.count;
    if (x.ach.levels.length !== y.ach.levels.length) {
      return y.level - x.level;
    }
    return x.ach.order - y.ach.order;
  });

  const maxVisible = Math.max(1, Math.trunc(Number(limit) || 4));
  const visible = items.slice(0, maxVisible);
  // Count only what this viewer may see: hidden secrets must not leak through the "+N" counter.
  const remainingCount = Math.max(0, items.length - visible.length);
  return { visible, remainingCount };
}

function bytesToHex(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function hexToBytes(hex) {
  const clean = String(hex || '').trim().toLowerCase();
  if (!/^[0-9a-f]+$/.test(clean) || clean.length % 2 !== 0) return null;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function base64UrlToBytes(b64url) {
  const clean = String(b64url || '').trim();
  if (!/^[A-Za-z0-9_-]{16,}$/.test(clean) || clean.length % 4 === 1) {
    throw new Error('Invalid Base64URL payload');
  }
  const padded = clean.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (clean.length % 4)) % 4);
  if (typeof atob === 'function') {
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  return new Uint8Array(Buffer.from(padded, 'base64'));
}

function bytesToBase64Url(bytes) {
  let b64;
  if (typeof btoa === 'function') {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
    b64 = btoa(bin);
  } else {
    b64 = Buffer.from(bytes).toString('base64');
  }
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

const CODE_EXTRACT_RE = /\b([A-Za-z0-9_-]{16,})\.([A-Za-z0-9_-]{12,64})\b/;

/**
 * Decode a player's exported Neuro code `<Base64URL_payload>.<sig>` locally in the browser
 * to unlock their personal profile & unlocked/locked achievement view on the website.
 * Never transmits raw `pid`; returns derived 16-hex `pidHash` + normalized record.
 */
export async function decodePlayerExportCode(rawInput) {
  const raw = String(rawInput ?? '').trim();
  const match = CODE_EXTRACT_RE.exec(raw);
  if (!match) {
    throw new Error('Неверный формат кода. Вставьте одноразовый код из Neuro.');
  }
  const b64 = match[1];
  const sig = match[2];
  if (b64.startsWith('ADM_')) {
    throw new Error('Это команда разработчика, а не код профиля игрока.');
  }
  const jsonBytes = base64UrlToBytes(b64);
  const parsed = JSON.parse(new TextDecoder().decode(jsonBytes));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Некорректный JSON внутри кода.');
  }
  // v1 (legacy clients) carries the raw `pid`; v2 carries only `ph` = 16-hex pid hash.
  const isV1 = parsed.v === 1 && typeof parsed.pid === 'string' && parsed.pid.length >= 16;
  const isV2 = parsed.v === 2 && typeof parsed.ph === 'string' && /^[0-9a-f]{16}$/.test(parsed.ph);
  if (!isV1 && !isV2) {
    throw new Error('Неподдерживаемая версия или повреждённый профиль в коде.');
  }
  const u = typeof parsed.u === 'string' ? parsed.u.trim() : '';
  if (u.length < 2 || u.length > 24 || !Array.isArray(parsed.a)) {
    throw new Error('Повреждённые поля игрока внутри кода.');
  }
  const pidHash = isV2 ? parsed.ph : await computePidHashHex16(parsed.pid);
  const validIds = [];
  const seen = new Set();
  for (const id of parsed.a) {
    if (typeof id === 'string' && id in CATALOG_BY_ID && !seen.has(id)) {
      seen.add(id);
      validIds.push(id);
    }
  }
  validIds.sort();
  const lv = {};
  if (parsed.lv && typeof parsed.lv === 'object' && !Array.isArray(parsed.lv)) {
    for (const [aid, val] of Object.entries(parsed.lv)) {
      if (seen.has(aid) && CATALOG_BY_ID[aid].levels.length > 0) {
        const clamped = Math.min(CATALOG_BY_ID[aid].levels.length, Math.max(1, Math.trunc(Number(val) || 1)));
        if (clamped >= 2) lv[aid] = clamped;
      }
    }
  }
  const s = computeScore(validIds, lv);
  return {
    code: `${b64}.${sig}`,
    pidHash,
    record: {
      pidHash,
      u,
      s,
      a: validIds,
      lv,
      m: Math.max(0, Math.trunc(Number(parsed.m) || 0)),
      k: Math.max(0, Math.trunc(Number(parsed.k) || 0)),
      d: Math.max(0, Math.trunc(Number(parsed.d) || 0)),
      p: Math.max(0, Math.trunc(Number(parsed.p) || 0)),
      updatedAt: new Date().toISOString(),
    },
  };
}

/** Strip only ASCII whitespace from both ends (must match Python `_normalize_admin_password`). */
export function normalizeAdminPassword(password) {
  return String(password ?? '').replace(/^[ \t\n\r\v\f]+|[ \t\n\r\v\f]+$/g, '');
}

/**
 * Verify entered developer password against PBKDF2-HMAC-SHA256 metadata in `./dev-meta.json`.
 */
export async function verifyDevPasswordHash(password, devMeta) {
  if (typeof password !== 'string' || normalizeAdminPassword(password).length < 16) return false;
  if (!devMeta || devMeta.enabled !== true) return false;
  const saltBytes = hexToBytes(devMeta.salt);
  const expectedHex = String(devMeta.hash || '').trim().toLowerCase();
  const iterations = Math.trunc(Number(devMeta.iterations) || 200000);
  if (!saltBytes || !/^[0-9a-f]{64}$/.test(expectedHex) || iterations < 10000) return false;
  if (!globalThis.crypto?.subtle?.importKey || !globalThis.crypto?.subtle?.deriveBits) return false;

  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(normalizeAdminPassword(password)),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  );
  const derived = await globalThis.crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations, hash: 'SHA-256' },
    keyMaterial,
    256,
  );
  const actualHex = bytesToHex(new Uint8Array(derived));
  let diff = 0;
  for (let i = 0; i < expectedHex.length; i += 1) {
    diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return diff === 0;
}

function generateAdminNonce() {
  const bytes = new Uint8Array(12);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return bytesToBase64Url(bytes);
}

// Admin token v2 constants; must match core/neuro_core/leaderboard_codec.py.
const ADMIN_SCHEMA_VERSION = 2;
const ADMIN_PBKDF2_ITERATIONS = 600000;
const ADMIN_SALT_PREFIX = 'neuro-leaderboard-admin-v2:';
const ADMIN_MIN_PASSWORD_LENGTH = 16;

/**
 * Sign a single-use developer moderation command `ADM_<b64url>.<hmac32>`.
 * Key = PBKDF2-HMAC-SHA256(password, salt = prefix + id, 600000 iterations); the signature is the
 * first 16 bytes of HMAC-SHA256(key, b64payload). Produces the same bytes as the Python
 * `core/neuro_core/leaderboard_codec.py` signer, so `verify_admin_command` accepts the token.
 * `options.nonce` overrides the random id and exists for deterministic tests only.
 */
export async function encodeAdminCommandToken({ op, pidHash, u = '' }, adminPassword, { nonce } = {}) {
  const pw = normalizeAdminPassword(String(adminPassword ?? ''));
  if (pw.length < ADMIN_MIN_PASSWORD_LENGTH) {
    throw new Error(`Developer password must be at least ${ADMIN_MIN_PASSWORD_LENGTH} characters`);
  }
  if (op !== 'rename' && op !== 'delete') throw new Error('Invalid admin operation');
  const cleanHash = String(pidHash ?? '').trim().toLowerCase();
  if (!/^[0-9a-f]{16}$/.test(cleanHash)) throw new Error('Invalid pidHash');

  const payload = {
    id: nonce ?? generateAdminNonce(),
    op,
    pidHash: cleanHash,
    v: ADMIN_SCHEMA_VERSION,
  };
  if (op === 'rename') {
    const cleanNick = String(u ?? '').trim().replace(/\s+/g, ' ');
    if (cleanNick.length < 2 || cleanNick.length > 24) {
      throw new Error('Nickname must be 2-24 characters');
    }
    payload.u = cleanNick;
  }

  // Canonical sort_keys=True JSON matching Python's `json.dumps(..., separators=(",", ":"), sort_keys=True)`
  const sortedObj = {};
  for (const key of Object.keys(payload).sort()) {
    sortedObj[key] = payload[key];
  }
  const rawBytes = new TextEncoder().encode(JSON.stringify(sortedObj));
  const b64 = bytesToBase64Url(rawBytes);

  const subtle = globalThis.crypto?.subtle;
  if (!subtle?.importKey || !subtle?.sign || !subtle?.deriveBits) {
    throw new Error('WebCrypto PBKDF2/HMAC is unavailable in this browser context');
  }
  const enc = new TextEncoder();
  const pwKey = await subtle.importKey('raw', enc.encode(pw), { name: 'PBKDF2' }, false, ['deriveBits']);
  const keyBits = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(ADMIN_SALT_PREFIX + payload.id),
      iterations: ADMIN_PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    pwKey,
    256,
  );
  const hmacKey = await subtle.importKey('raw', keyBits, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sigBuf = await subtle.sign('HMAC', hmacKey, enc.encode(b64));
  const sigHex32 = bytesToHex(new Uint8Array(sigBuf, 0, 16));
  return `ADM_${b64}.${sigHex32}`;
}

/** Back-compat name used by app.js. */
export const normalizeDevPassword = (password) => normalizeAdminPassword(password);

/** Minimum developer password length (shared with the Pages build and leaderboard_codec.py). */
export const DEV_PASSWORD_MIN_LENGTH = 16;

/**
 * Validate and normalize raw JSON payload from `./leaderboard.json`.
 */
export function normalizeLeaderboardRecords(raw) {
  if (!Array.isArray(raw)) {
    throw new TypeError('Expected leaderboard JSON root to be an array of player records');
  }

  return raw.map((entry, idx) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new TypeError(`Invalid player record at index ${idx}`);
    }
    const pidHash = typeof entry.pidHash === 'string' ? entry.pidHash.trim().toLowerCase() : '';
    const u = typeof entry.u === 'string' ? entry.u.trim() : '';
    if (!pidHash || !u || !Array.isArray(entry.a)) {
      throw new TypeError(`Malformed player record fields at index ${idx}`);
    }
    const validIds = [];
    const seen = new Set();
    for (const id of entry.a) {
      if (typeof id === 'string' && id in CATALOG_BY_ID && !seen.has(id)) {
        seen.add(id);
        validIds.push(id);
      }
    }
    const lv = {};
    if (entry.lv && typeof entry.lv === 'object' && !Array.isArray(entry.lv)) {
      for (const [aid, val] of Object.entries(entry.lv)) {
        if (seen.has(aid) && CATALOG_BY_ID[aid].levels.length > 0) {
          const parsed = Math.trunc(Number(val) || 1);
          const clamped = Math.min(CATALOG_BY_ID[aid].levels.length, Math.max(1, parsed));
          if (clamped >= 2) lv[aid] = clamped;
        }
      }
    }
    const computedS = computeScore(validIds, lv);
    const s = Number.isFinite(Number(entry.s)) ? Math.trunc(Number(entry.s)) : computedS;
    // Showcase achievement: keep only if it is a non-secret achievement the player has unlocked.
    const sc =
      typeof entry.sc === 'string' && seen.has(entry.sc) && !CATALOG_BY_ID[entry.sc].secret ? entry.sc : undefined;
    return {
      ...(sc ? { sc } : {}),
      pidHash,
      u,
      s,
      a: validIds,
      lv,
      m: Math.max(0, Math.trunc(Number(entry.m) || 0)),
      k: Math.max(0, Math.trunc(Number(entry.k) || 0)),
      d: Math.max(0, Math.trunc(Number(entry.d) || 0)),
      p: Math.max(0, Math.trunc(Number(entry.p) || 0)),
      updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : '',
    };
  });
}
