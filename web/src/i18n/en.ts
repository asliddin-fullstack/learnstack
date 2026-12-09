const s = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const en = {
  meta: {
    title: 'Route Map — learn full-stack development',
    description: '22 courses from HTML to system design, with plain explanations, real-life examples, an in-browser code editor and spaced-repetition review.',
  },
  nav: {
    analytics: 'Analytics', dashboard: 'Dashboard', review: 'Review', profile: 'Profile', signOut: 'Sign out', signIn: 'Sign in',
    search: 'Search lessons', settings: 'Settings', main: 'Main',
    expand: 'Expand sidebar', collapse: 'Collapse sidebar', account: 'Account',
  },
  header: {
    xpTitle: 'Experience points', streakKept: 'Streak kept today', streakTodo: 'Earn XP today to keep your streak',
    due: (n: number) => `${n} due`, dueTitle: 'Flashcards due', days: (n: number) => `${n}d`,
  },
  common: {
    min: (n: number) => `${n} min`, xp: (n: number) => `+${n} xp`, lessons: (n: number) => s(n, 'lesson', 'lessons'),
    lessonsOf: (a: number, b: number) => `${a}/${b} lessons`, practice: 'practice', outline: 'outline', optional: 'optional',
    tracks: { frontend: 'Frontend', backend: 'Backend', fullstack: 'Fullstack & production', ai: 'AI engineering', ml: 'ML engineering', se: 'Software engineering' },
    backToDashboard: 'Back to dashboard', close: 'Close',
  },
  home: {
    stats: (c: number, l: number) => `${c} courses · ${l} lessons · HTML → system design`,
    title: 'Learn full-stack development, one clear lesson at a time.',
    lead: 'A structured route from your first HTML tag to production systems — with explanations you can follow, examples from real life and exercises you run in the browser.',
    start: 'Start learning', seeRoute: 'See the route', route: 'The route',
    features: [
      { title: 'Plain explanations', body: 'Every idea explained in everyday words first, then in code — no jargon without a definition.' },
      { title: 'Real-life examples', body: 'A box model is a framed photo. A promise is a restaurant buzzer. Analogies that make concepts stick.' },
      { title: 'Code in the browser', body: 'Edit HTML, CSS and JavaScript next to a live preview. Automatic checks tell you exactly what is missing.' },
      { title: 'Spaced review', body: 'Flashcards come back right before you would forget them, so what you learn stays learned.' },
    ],
    languages: 'Available in English, Russian and Uzbek.',
  },
  login: {
    title: 'Sign in to continue', lead: 'Your progress, streak and review cards are saved to your account.',
    footBefore: 'We only read your name, email and profile photo from Google. See the ', privacy: 'privacy policy', and: ' and ', terms: 'terms', footAfter: '.',
    googleMissing: 'Google sign-in is not configured (NEXT_PUBLIC_GOOGLE_CLIENT_ID is missing).',
    noCredential: 'Google did not return a credential', cancelled: 'Google sign-in was cancelled or failed',
    signingIn: 'Signing you in…', dev: 'Dev login (local only)',
    slow: 'The server is waking up — the first sign-in can take up to a minute.',
  },
  dashboard: {
    morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening',
    continueWith: 'Continue where you left off', startWith: 'Start with', upNext: 'Up next', resume: 'Resume', begin: 'Begin',
    finished: 'You have finished the whole route.', level: (n: number | string) => `Level ${n}`,
    xpOf: (a: string, b: string) => `${a} / ${b} xp`, levelProgress: 'Progress to next level',
    activity: 'Activity', dayStreak: (_n: number) => 'day streak', best: (n: number) => `best ${n}d`,
    cardsDue: (n: number) => s(n, 'flashcard due', 'flashcards due'), route: (n: number) => `The route · ${n} courses`, now: 'now',
  },
  course: {
    label: (n: string) => `course ${n}`, hours: (h: number) => `about ${h} h`, upNext: 'up next',
    progress: (a: number, b: number) => `${a} of ${b} lessons done`,
  },
  lesson: {
    practice: 'practice', tasks: (n: number) => s(n, 'task', 'tasks'), takeaways: 'Key takeaways', flashcards: 'Flashcards',
    flashcardsHint: 'Added to your review queue when you complete the lesson.',
    notTranslated: 'This lesson has not been translated yet, so it is shown in English.',
    contents: 'Course contents', analogy: 'In real life', note: 'Note', warning: 'Watch out', outline: 'Outline',
    outlineText: 'This lesson is an outline from the syllabus. The full explanation, examples and exercises are coming in a later batch — the key points and flashcard below are ready to use.',
    result: 'Result',
  },
  actions: {
    complete: 'Mark as complete', saving: 'Saving…', done: 'Lesson complete', next: 'Next lesson',
    prevShort: 'Previous', nextShort: 'Next', nav: 'Lesson navigation',
  },
  quiz: {
    title: 'Quick check', best: (a: number, b: number) => `best ${a}/${b}`, correct: 'correct', retry: 'Try again',
    answered: (a: number, b: number) => `${a}/${b} answered`, check: 'Check answers', checking: 'Checking…',
    start: 'Start', next: 'Next', back: 'Back', finish: 'See result', question: (n: number, total: number) => `Question ${n} of ${total}`,
    intro: (n: number) => s(n, 'question', 'questions'), keys: 'Keys 1–4 pick, Enter goes on',
  },
  cards: {
    flip: 'Click to flip', question: 'Question', answer: 'Answer', prev: 'Previous card', next: 'Next card', swipe: 'Swipe a flipped card: ← again, → good',
  },
  task: {
    yourTurn: 'Your turn', console: 'Console', openEditor: 'Open the editor', passed: 'passed', tab: (n: number) => `Task ${n}`, tasks: 'Tasks', label: (t: string) => `Task: ${t}`,
    reset: 'Reset to starter code', run: 'Run checks', running: 'Running…', preview: 'Preview', editor: (f: string) => `${f} editor`,
    timeout: 'The checks did not finish in time. Is there an endless loop in your code?',
    summary: (p: number, f: number) => `${p} passed, ${f} failed`, nice: 'nice work', stuck: 'Stuck? Show solution',
    ready: 'Press “Run checks” when you’re ready.',
  },
  review: {
    label: 'Review', done: (n: number) => `Done — ${s(n, 'card', 'cards')} reviewed.`, nothing: 'Nothing due right now.',
    doneHint: 'Cards come back when they are about to slip from memory.', emptyHint: 'Complete lessons to add their flashcards to your queue.',
    again: 'Check again', show: 'Show answer', space: 'space',
    grades: { again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' },
    hints: { again: '10 min', hard: 'sooner', good: 'on time', easy: 'later' },
  },
  profile: {
    level: 'Level', totalXp: 'Total XP', streak: 'Current streak', longest: 'Longest streak',
    lessonsDone: 'Lessons done', cardsReviewed: 'Cards reviewed', weeks: 'Last 12 weeks', badges: 'Badges',
    edit: 'Edit profile', name: 'Display name', bio: 'About you', bioPlaceholder: 'What are you learning for?', avatar: 'Avatar',
    photo: 'Google photo', initials: 'Initials', save: 'Save', saving: 'Saving…', cancel: 'Cancel', saved: 'Profile saved',
    saveFailed: 'Could not save. Try again.', chars: (n: number, max: number) => `${n}/${max}`,
  },
  heatmap: {
    less: 'less', more: 'more', aria: (n: number) => `Activity over the last 12 weeks: ${s(n, 'active day', 'active days')}`,
  },
  badges: {
    'first-lesson': ['First step', 'Complete your first lesson'],
    'first-task': ['Hello, world', 'Pass your first code task'],
    'ten-lessons': ['On the road', 'Complete 10 lessons'],
    'course-complete': ['Course finisher', 'Complete every lesson in a course'],
    'streak-7': ['Seven days', 'Keep a 7-day streak'],
    'streak-30': ['Habit formed', 'Keep a 30-day streak'],
    'cards-50': ['Good memory', 'Review 50 flashcards'],
    'xp-1000': ['Four digits', 'Earn 1,000 XP'],
  } as Record<string, [string, string]>,
  toast: { badge: (t: string) => `Badge unlocked: ${t}` },
  errors: {
    signedOut: 'Your session has ended. Please sign in again.', tooMany: 'Too many requests — wait a moment and try again.',
    server: 'The server is not responding. It may be waking up — try again in a minute.', generic: 'Something went wrong. Please try again.',
  },
  settings: {
    title: 'Settings', theme: 'Theme', dark: 'Dark', light: 'Light', system: 'System',
    language: 'Language', textSize: 'Text size', small: 'Small', medium: 'Medium', large: 'Large', tour: 'Show the intro again',
  },
  search: { placeholder: 'Search courses and lessons…', empty: 'Nothing found.', open: 'Search', course: 'course' },
  tour: {
    next: 'Next', back: 'Back', skip: 'Skip', finish: 'Let’s start',
    steps: [
      { title: 'Welcome to Route Map', body: 'A step-by-step route from your first HTML tag to production systems. 22 courses, each split into short lessons.' },
      { title: 'How a lesson works', body: 'Read the explanation and the “In real life” example, try the code task in the editor, answer the quick check, then mark the lesson complete to earn XP.' },
      { title: 'Review a little every day', body: 'Completed lessons add flashcards to your Review queue. They come back right before you would forget them. Earn some XP each day to keep your streak.' },
      { title: 'Make it yours', body: 'Use the gear button at the top to switch language, light or dark theme and text size. Press Ctrl+K (or the search button) to jump to any lesson.' },
    ],
  },
  notFound: { title: 'This page is not on the route.' },
  legal: {
    updated: (d: string) => `Last updated ${d}`, contact: 'Contact', contactLead: 'Questions or requests:',
    contactFallback: 'Questions or requests: use the support email shown on the Google sign-in screen.',
    date: '5 December 2026',
    privacyTitle: 'Privacy policy',
    privacy: [
      ['', 'Route Map is a free learning app. This page explains what we store about you and why. The short version: only what is needed to save your progress, and nothing is sold or used for advertising.'],
      ['What we collect', 'From Google sign-in: your name, email address, profile photo and Google account ID. We do not see your Google password and get no access to your Gmail, Drive or anything else. Your learning progress: lessons you complete, code you submit when a task passes, quiz scores, flashcard reviews, XP, streaks, badges, and the dates you were active.'],
      ['How we use it', 'Only to run the app: to sign you in, show your progress, schedule your flashcards and award XP and badges. The site owner also sees combined statistics built from this progress data (for example, how many learners finished a lesson or how a quiz scores on average) to improve the courses. We do not use third-party analytics, advertising or tracking tools, and we do not sell or share your data.'],
      ['Cookies and local storage', 'One cookie, rm_session, keeps you signed in for up to 7 days. It is required for the app to work. There are no tracking or third-party cookies. Your browser’s local storage keeps your code drafts and your theme, text size and intro settings; drafts never leave your device until a task passes.'],
      ['Where it is stored', 'Your data is stored in a PostgreSQL database hosted by Supabase in the EU (Frankfurt). The app runs on Render (Frankfurt) and Vercel. These providers process data only to host the service.'],
      ['Your choices', 'You can sign out at any time. To have your account and all of your progress deleted, contact us (below) from the email you signed in with, and we will delete it.'],
    ] as [string, string][],
    termsTitle: 'Terms of service',
    terms: [
      ['', 'By using Route Map you agree to these terms.'],
      ['The service', 'Route Map is a free educational app for learning web development. We may change, add or remove lessons and features, and we may pause or end the service. It is provided “as is”, without guarantees that it will always be available or free of mistakes.'],
      ['Your account', 'You sign in with your Google account and are responsible for activity under it. Please use the app for learning: do not try to break it, overload it, get around its limits, or access other people’s data. We may suspend accounts that do.'],
      ['Your code', 'Code you write in exercises is yours. Exercises run only in your own browser. You give us permission to store the code you submit so we can show your progress.'],
      ['Lesson content', 'Lessons, exercises and other content are provided for your personal learning.'],
      ['Privacy', 'How we handle your data is described in the privacy policy.'],
    ] as [string, string][],
  },
};

export type Dict = typeof en;
