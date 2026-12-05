import type { Dict } from './en';

// Uzbek (Latin). Nouns after numbers stay singular: "5 ta dars".
export const uz: Dict = {
  meta: {
    title: 'Route Map — full-stack dasturlashni oʻrganing',
    description: 'HTMLdan tizim dizaynigacha 22 ta kurs: sodda tushuntirishlar, hayotiy misollar, brauzerdagi kod muharriri va oraliqli takrorlash.',
  },
  nav: {
    dashboard: 'Bosh sahifa', review: 'Takrorlash', profile: 'Profil', signOut: 'Chiqish', signIn: 'Kirish',
    search: 'Darslarni qidirish', settings: 'Sozlamalar', main: 'Asosiy menyu',
  },
  header: {
    xpTitle: 'Tajriba ballari', streakKept: 'Bugungi seriya saqlandi', streakTodo: 'Seriyani saqlash uchun bugun XP toʻplang',
    due: (n) => `${n} ta takrorlash`, dueTitle: 'Takrorlanadigan kartalar', days: (n) => `${n} kun`,
  },
  common: {
    min: (n) => `${n} daq`, xp: (n) => `+${n} xp`, lessons: (n) => `${n} ta dars`,
    lessonsOf: (a, b) => `${a}/${b} dars`, practice: 'amaliyot', outline: 'konspekt',
    backToDashboard: 'Bosh sahifaga qaytish', close: 'Yopish',
  },
  home: {
    stats: (c, l) => `${c} ta kurs · ${l} ta dars · HTMLdan tizim dizaynigacha`,
    title: 'Full-stack dasturlashni bitta tushunarli darsdan boshlab oʻrganing.',
    lead: 'Birinchi HTML tegidan production tizimlargacha boʻlgan izchil yoʻl: oson tushuniladigan izohlar, hayotiy misollar va brauzerda bajariladigan mashqlar.',
    start: 'Oʻrganishni boshlash', seeRoute: 'Yoʻnalishni koʻrish', route: 'Yoʻnalish',
    features: [
      { title: 'Sodda tushuntirishlar', body: 'Har bir gʻoya avval oddiy soʻzlar bilan, keyin kod bilan tushuntiriladi. Izohsiz atamalar yoʻq.' },
      { title: 'Hayotiy misollar', body: 'Box model — ramkadagi surat. Promise — kafedagi chaqiruv qurilmasi. Mavzuni esda qoldiradigan oʻxshatishlar.' },
      { title: 'Brauzerda kod yozish', body: 'HTML, CSS va JavaScriptni jonli koʻrinish yonida tahrirlang. Avtomatik tekshiruvlar nima yetishmayotganini aytadi.' },
      { title: 'Oraliqli takrorlash', body: 'Kartalar siz ularni unutishingizdan sal oldin qaytadi, shuning uchun bilim uzoq saqlanadi.' },
    ],
    languages: 'Ingliz, rus va oʻzbek tillarida mavjud.',
  },
  login: {
    title: 'Davom etish uchun kiring', lead: 'Natijalaringiz, seriyangiz va takrorlash kartalaringiz hisobingizda saqlanadi.',
    footBefore: 'Googledan faqat ismingiz, email manzilingiz va profil rasmingizni olamiz. Batafsil: ', privacy: 'maxfiylik siyosati', and: ' va ', terms: 'foydalanish shartlari', footAfter: '.',
    googleMissing: 'Google orqali kirish sozlanmagan (NEXT_PUBLIC_GOOGLE_CLIENT_ID yoʻq).',
    noCredential: 'Google kirish maʼlumotlarini qaytarmadi', cancelled: 'Google orqali kirish bekor qilindi yoki amalga oshmadi',
    signingIn: 'Kirilmoqda…', dev: 'Dasturchi kirishi (faqat lokal)',
    slow: 'Server uygʻonmoqda — birinchi kirish bir daqiqagacha choʻzilishi mumkin.',
  },
  dashboard: {
    morning: 'Xayrli tong', afternoon: 'Xayrli kun', evening: 'Xayrli kech',
    continueWith: 'Toʻxtagan joyingizdan davom eting', startWith: 'Shundan boshlang', upNext: 'Keyingi dars', resume: 'Davom etish', begin: 'Boshlash',
    finished: 'Siz butun yoʻnalishni tugatdingiz.', level: (n) => `${n}-daraja`,
    xpOf: (a, b) => `${a} / ${b} xp`, levelProgress: 'Keyingi darajagacha',
    activity: 'Faollik', dayStreak: () => 'kunlik seriya', best: (n) => `rekord ${n} kun`,
    cardsDue: (n) => `${n} ta karta takrorlash kerak`, route: (n) => `Yoʻnalish · ${n} ta kurs`, now: 'hozir',
  },
  course: {
    label: (n) => `${n}-kurs`, hours: (h) => `taxminan ${h} soat`, upNext: 'keyingisi',
    progress: (a, b) => `${b} tadan ${a} tasi tugallandi`,
  },
  lesson: {
    practice: 'amaliyot', tasks: (n) => `${n} ta topshiriq`, takeaways: 'Asosiy xulosalar', flashcards: 'Kartalar',
    flashcardsHint: 'Darsni tugatganingizda takrorlash navbatiga qoʻshiladi.',
    notTranslated: 'Bu dars hali oʻzbek tiliga tarjima qilinmagan, shuning uchun ingliz tilida koʻrsatilmoqda.',
    contents: 'Kurs mundarijasi', analogy: 'Hayotda', note: 'Eslatma', warning: 'Ehtiyot boʻling', outline: 'Konspekt',
    outlineText: 'Bu dars hozircha dastur boʻyicha konspekt. Toʻliq tushuntirish, misollar va mashqlar keyinroq qoʻshiladi; quyidagi asosiy fikrlar va karta allaqachon tayyor.',
    result: 'Natija',
  },
  actions: {
    complete: 'Tugallangan deb belgilash', saving: 'Saqlanmoqda…', done: 'Dars tugallandi', next: 'Keyingi dars',
    prevShort: 'Oldingi', nextShort: 'Keyingi', nav: 'Darslar boʻyicha navigatsiya',
  },
  quiz: {
    title: 'Oʻzingizni tekshiring', best: (a, b) => `eng yaxshi ${a}/${b}`, correct: 'toʻgʻri', retry: 'Qayta urinish',
    answered: (a, b) => `${a}/${b} ta javob berildi`, check: 'Javoblarni tekshirish', checking: 'Tekshirilmoqda…',
  },
  task: {
    yourTurn: 'Endi siz', passed: 'bajarildi', tab: (n) => `${n}-topshiriq`, tasks: 'Topshiriqlar', label: (t) => `Topshiriq: ${t}`,
    reset: 'Boshlangʻich kodga qaytarish', run: 'Tekshirish', running: 'Tekshirilmoqda…', preview: 'Koʻrinish', editor: (f) => `${f} muharriri`,
    timeout: 'Tekshiruvlar vaqtida tugamadi. Kodingizda cheksiz sikl yoʻqmi?',
    summary: (p, f) => `${p} ta oʻtdi, ${f} ta oʻtmadi`, nice: 'barakalla', stuck: 'Qiynalyapsizmi? Yechimni koʻrsatish',
    ready: 'Tayyor boʻlgach, “Tekshirish” tugmasini bosing.',
  },
  review: {
    label: 'Takrorlash', done: (n) => `Tayyor — ${n} ta karta takrorlandi.`, nothing: 'Hozircha takrorlash uchun hech narsa yoʻq.',
    doneHint: 'Kartalar esdan chiqa boshlaganda yana qaytadi.', emptyHint: 'Darslarni tugating — ularning kartalari takrorlash navbatiga qoʻshiladi.',
    again: 'Yana tekshirish', show: 'Javobni koʻrsatish', space: 'boʻsh joy',
    grades: { again: 'Yana', hard: 'Qiyin', good: 'Yaxshi', easy: 'Oson' },
    hints: { again: '10 daq', hard: 'tezroq', good: 'oʻz vaqtida', easy: 'keyinroq' },
  },
  profile: {
    level: 'Daraja', totalXp: 'Jami XP', streak: 'Joriy seriya', longest: 'Eng uzun seriya',
    lessonsDone: 'Tugallangan darslar', cardsReviewed: 'Takrorlangan kartalar', weeks: 'Soʻnggi 12 hafta', badges: 'Nishonlar',
  },
  heatmap: {
    less: 'kam', more: 'koʻp', aria: (n) => `Soʻnggi 12 haftadagi faollik: ${n} ta faol kun`,
  },
  badges: {
    'first-lesson': ['Birinchi qadam', 'Birinchi darsingizni tugating'],
    'first-task': ['Hello, world', 'Birinchi kod topshirigʻini bajaring'],
    'ten-lessons': ['Yoʻlda', '10 ta darsni tugating'],
    'course-complete': ['Kurs bitiruvchisi', 'Bitta kursning barcha darslarini tugating'],
    'streak-7': ['Yetti kun', '7 kun ketma-ket shugʻullaning'],
    'streak-30': ['Odat', '30 kun ketma-ket shugʻullaning'],
    'cards-50': ['Yaxshi xotira', '50 ta kartani takrorlang'],
    'xp-1000': ['Toʻrt xonali', '1000 XP toʻplang'],
  },
  toast: { badge: (t) => `Yangi nishon: ${t}` },
  errors: {
    signedOut: 'Seans tugadi. Iltimos, qaytadan kiring.', tooMany: 'Soʻrovlar juda koʻp — biroz kutib, qayta urinib koʻring.',
    server: 'Server javob bermayapti. U uygʻonayotgan boʻlishi mumkin — bir daqiqadan soʻng urinib koʻring.', generic: 'Nimadir xato ketdi. Qayta urinib koʻring.',
  },
  settings: {
    title: 'Sozlamalar', theme: 'Mavzu', dark: 'Qorongʻi', light: 'Yorugʻ', system: 'Tizim',
    language: 'Til', textSize: 'Matn oʻlchami', small: 'Kichik', medium: 'Oʻrta', large: 'Katta', tour: 'Tanishuvni qayta koʻrsatish',
  },
  search: { placeholder: 'Kurs va darslarni qidirish…', empty: 'Hech narsa topilmadi.', open: 'Qidiruv', course: 'kurs' },
  tour: {
    next: 'Keyingi', back: 'Orqaga', skip: 'Oʻtkazib yuborish', finish: 'Boshladik',
    steps: [
      { title: 'Route Mapga xush kelibsiz', body: 'Birinchi HTML tegidan production tizimlargacha bosqichma-bosqich yoʻnalish. 22 ta kurs, har biri qisqa darslarga boʻlingan.' },
      { title: 'Dars qanday tuzilgan', body: 'Tushuntirish va “Hayotda” misolini oʻqing, muharrirda kod topshirigʻini bajaring, savollarga javob bering, soʻng XP olish uchun darsni tugallangan deb belgilang.' },
      { title: 'Har kuni ozgina takrorlang', body: 'Tugallangan darslar “Takrorlash” boʻlimiga kartalar qoʻshadi. Ular siz unutishingizdan sal oldin qaytadi. Seriyani uzmaslik uchun har kuni ozgina XP toʻplang.' },
      { title: 'Oʻzingizga moslang', body: 'Yuqoridagi tishli gʻildirak tugmasi orqali tilni, yorugʻ yoki qorongʻi mavzuni va matn oʻlchamini oʻzgartiring. Istalgan darsga oʻtish uchun Ctrl+K (yoki qidiruv tugmasi)ni bosing.' },
    ],
  },
  notFound: { title: 'Bunday sahifa yoʻnalishda yoʻq.' },
  legal: {
    updated: (d) => `Yangilangan sana: ${d}`, contact: 'Aloqa', contactLead: 'Savollar va soʻrovlar:',
    contactFallback: 'Savollar va soʻrovlar: Google kirish oynasida koʻrsatilgan yordam manziliga yozing.',
    date: '2026-yil 5-dekabr',
    privacyTitle: 'Maxfiylik siyosati',
    privacy: [
      ['', 'Route Map — bepul taʼlim ilovasi. Bu sahifada siz haqingizda nimalarni saqlashimiz va nima uchunligi tushuntiriladi. Qisqasi: faqat natijalaringizni saqlash uchun kerakli maʼlumotlar; hech narsa sotilmaydi va reklama uchun ishlatilmaydi.'],
      ['Nimalarni yigʻamiz', 'Google orqali kirishda: ismingiz, email manzilingiz, profil rasmingiz va Google hisobingiz IDsi. Biz Google parolingizni koʻrmaymiz va Gmail, Drive yoki boshqa xizmatlaringizga kira olmaymiz. Oʻqish natijalaringiz: tugatilgan darslar, topshiriq bajarilganda yuborilgan kod, test natijalari, kartalarni takrorlash, XP, seriyalar, nishonlar va faol boʻlgan kunlaringiz.'],
      ['Qanday foydalanamiz', 'Faqat ilova ishlashi uchun: tizimga kiritish, natijalarni koʻrsatish, kartalarni rejalashtirish hamda XP va nishonlar berish. Biz analitika, reklama yoki kuzatuv vositalaridan foydalanmaymiz va maʼlumotlaringizni sotmaymiz yoki boshqalarga bermaymiz.'],
      ['Cookie va lokal xotira', 'Bitta cookie — rm_session — sizni 7 kungacha tizimda saqlaydi. U ilova ishlashi uchun zarur. Kuzatuvchi yoki uchinchi tomon cookielari yoʻq. Brauzeringizning lokal xotirasida kod qoralamalari hamda mavzu, matn oʻlchami va tanishuv sozlamalari saqlanadi; qoralamalar topshiriq bajarilmaguncha qurilmangizdan chiqmaydi.'],
      ['Qayerda saqlanadi', 'Maʼlumotlaringiz Supabase tomonidan YeIda (Frankfurt) joylashtirilgan PostgreSQL bazasida saqlanadi. Ilova Render (Frankfurt) va Vercelda ishlaydi. Bu provayderlar maʼlumotlarni faqat xizmatni ishlatish uchun qayta ishlaydi.'],
      ['Sizning tanlovingiz', 'Istalgan vaqtda tizimdan chiqishingiz mumkin. Hisobingiz va barcha natijalaringizni oʻchirish uchun kirgan email manzilingizdan bizga (quyida) yozing — biz ularni oʻchiramiz.'],
    ],
    termsTitle: 'Foydalanish shartlari',
    terms: [
      ['', 'Route Mapdan foydalanib, siz ushbu shartlarga rozilik bildirasiz.'],
      ['Xizmat', 'Route Map — veb-dasturlashni oʻrganish uchun bepul taʼlim ilovasi. Biz darslar va imkoniyatlarni oʻzgartirishimiz, qoʻshishimiz yoki olib tashlashimiz, xizmatni toʻxtatib turishimiz yoki tugatishimiz mumkin. Xizmat “boricha” taqdim etiladi, doimo ishlashi yoki xatosiz boʻlishi kafolatlanmaydi.'],
      ['Hisobingiz', 'Siz Google hisobingiz orqali kirasiz va undagi harakatlar uchun javobgarsiz. Ilovadan oʻqish uchun foydalaning: uni buzishga, ortiqcha yuklashga, cheklovlarni chetlab oʻtishga yoki boshqalarning maʼlumotlariga kirishga urinmang. Bunday hisoblarni bloklashimiz mumkin.'],
      ['Kodingiz', 'Mashqlarda yozgan kodingiz sizniki. Mashqlar faqat oʻz brauzeringizda bajariladi. Natijalaringizni koʻrsatish uchun yuborgan kodingizni saqlashimizga ruxsat berasiz.'],
      ['Dars materiallari', 'Darslar, mashqlar va boshqa materiallar shaxsiy oʻqishingiz uchun taqdim etiladi.'],
      ['Maxfiylik', 'Maʼlumotlaringiz bilan qanday ishlashimiz maxfiylik siyosatida yozilgan.'],
    ],
  },
};
