// Shop catalogue, shared by the API (prices, ownership checks) and the web app (names, previews).
// Learners pay with coins: 1 coin for every XP they earn. Items are cosmetic only.
// The look of each item lives in the web app (web/src/components/shop/*), keyed by id.
// Never change an id once shipped: it is stored in the database for learners who bought it.

export const SHOP_KINDS = ['avatar', 'frame', 'background', 'title'];

/** Price by rarity, in coins. A lesson gives about 40, a code task 15. */
export const RARITY_PRICE = { common: 150, rare: 400, epic: 900, legendary: 2000 };

const item = (id, kind, rarity, en, ru, uz) => ({ id, kind, rarity, price: RARITY_PRICE[rarity], name: { en, ru, uz } });

/** @type {import('./shop').ShopItem[]} */
export const SHOP_ITEMS = [
  // Avatars: original cartoon art in the spirit of developer memes.
  item('avatar-duck', 'avatar', 'common', 'Rubber duck', 'Резиновая уточка', 'Rezina oʻrdakcha'),
  item('avatar-coffee', 'avatar', 'common', 'Coffee-powered', 'На кофеине', 'Kofe quvvatida'),
  item('avatar-cat', 'avatar', 'common', 'Cat on the keyboard', 'Кот на клавиатуре', 'Klaviaturadagi mushuk'),
  item('avatar-ghost', 'avatar', 'rare', '404 ghost', 'Призрак 404', '404 arvohi'),
  item('avatar-bug', 'avatar', 'rare', 'Friendly bug', 'Дружелюбный баг', 'Doʻstona bag'),
  item('avatar-potato', 'avatar', 'rare', 'Potato PC', 'Картофельный ПК', 'Kartoshka kompyuter'),
  item('avatar-llama', 'avatar', 'rare', 'Prompt llama', 'Лама-промптер', 'Prompt lama'),
  item('avatar-robot', 'avatar', 'epic', 'Overfit robot', 'Переобученный робот', 'Ortiqcha oʻrgangan robot'),
  item('avatar-sweat', 'avatar', 'epic', 'Friday deploy', 'Деплой в пятницу', 'Jumadagi deploy'),
  item('avatar-frog', 'avatar', 'epic', 'Code frog', 'Лягушка-кодер', 'Koder qurbaqa'),
  item('avatar-brain', 'avatar', 'legendary', 'Galaxy brain', 'Галактический мозг', 'Galaktik miya'),
  item('avatar-shades', 'avatar', 'legendary', 'Deal with it', 'Смирись', 'Koʻnikib ol'),

  // Frames around the avatar, most of them animated.
  item('frame-gold', 'frame', 'common', 'Gold ring', 'Золотое кольцо', 'Oltin halqa'),
  item('frame-loading', 'frame', 'rare', 'Loading…', 'Загрузка…', 'Yuklanmoqda…'),
  item('frame-neon', 'frame', 'rare', 'Neon pulse', 'Неоновый пульс', 'Neon puls'),
  item('frame-fire', 'frame', 'epic', 'On fire', 'В огне', 'Olovda'),
  item('frame-rainbow', 'frame', 'epic', 'Rainbow spin', 'Радужный вихрь', 'Kamalak girdobi'),
  item('frame-matrix', 'frame', 'legendary', 'The Matrix', 'Матрица', 'Matritsa'),
  item('frame-glitch', 'frame', 'legendary', 'Glitch', 'Глитч', 'Glitch'),

  // Backgrounds behind the profile header.
  item('bg-sunset', 'background', 'common', 'Sunset', 'Закат', 'Shom'),
  item('bg-blueprint', 'background', 'common', 'Blueprint', 'Чертёж', 'Chizma'),
  item('bg-terminal', 'background', 'rare', 'Old terminal', 'Старый терминал', 'Eski terminal'),
  item('bg-stars', 'background', 'rare', 'Starfield', 'Звёздное небо', 'Yulduzli osmon'),
  item('bg-ocean', 'background', 'rare', 'Ocean', 'Океан', 'Okean'),
  item('bg-aurora', 'background', 'epic', 'Aurora', 'Северное сияние', 'Qutb yogʻdusi'),
  item('bg-synthwave', 'background', 'epic', 'Synthwave', 'Синтвейв', 'Sintveyv'),
  item('bg-matrix', 'background', 'legendary', 'Digital rain', 'Цифровой дождь', 'Raqamli yomgʻir'),

  // Titles shown under your name.
  item('title-hello', 'title', 'common', 'Hello, World', 'Hello, World', 'Hello, World'),
  item('title-machine', 'title', 'rare', 'Works on my machine', 'У меня всё работает', 'Mening kompyuterimda ishlaydi'),
  item('title-copypaste', 'title', 'rare', 'Senior copy-paster', 'Старший копипастер', 'Katta kopipastachi'),
  item('title-bugs', 'title', 'epic', 'Bug whisperer', 'Заклинатель багов', 'Baglar sehrgari'),
  item('title-prompt', 'title', 'epic', 'Prompt wizard', 'Маг промптов', 'Prompt sehrgari'),
  item('title-10x', 'title', 'legendary', '10x engineer', '10x-инженер', '10x muhandis'),
  item('title-force', 'title', 'legendary', 'git push --force', 'git push --force', 'git push --force'),
];

const byId = new Map(SHOP_ITEMS.map((i) => [i.id, i]));
export const getShopItem = (id) => byId.get(id) ?? null;
