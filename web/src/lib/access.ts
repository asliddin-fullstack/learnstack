// Which /learn pages need an account. Course and lesson pages are open to everyone: visitors can read,
// run tasks and try quizzes, and are asked to sign in only to save progress or earn XP.
// The dashboard, review, shop, profile, analytics and the course review quiz need a session.
// A future Pro plan decides its own gates here too, so the proxy and the app shell stay in step.

const PRIVATE = [
  /^\/learn\/?$/,
  /^\/learn\/(review|shop|profile|analytics)(\/|$)/,
  /^\/learn\/[^/]+\/quiz\/?$/,
];

/** `path` is the pathname without the /ru or /uz prefix. */
export function needsAccount(path: string): boolean {
  return PRIVATE.some((re) => re.test(path));
}
