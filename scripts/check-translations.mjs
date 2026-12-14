// Content-quality pass over lessons and their ru/uz translations. Flags:
//   short     English lesson body under MIN_WORDS words (outline-sized)
//   sections  a translation whose "##" section count differs from the English
//   code      a translation whose fenced code block count differs from the English
//   length    a translation far shorter or longer than the English (prose characters, code excluded)
//   items     quiz / cards / takeaways count differs from the English
//   explain   a quiz question with an English explanation but none in the translation
// Usage: node scripts/check-translations.mjs [course-prefix]. Exit code 1 on structural issues; "short" is only a warning.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const courses = path.join(root, 'content', 'courses');
const prefix = process.argv[2] ?? '';
const MIN_WORDS = 350;
// Russian and Uzbek usually run 0.9–1.3× the English character count; outside this band something is missing or doubled.
const RATIO = [0.7, 1.6];

const fences = (body) => (body.match(/^```/gm) ?? []).length / 2;
const sections = (body) => body.replace(/^```[\s\S]*?^```/gm, '').match(/^## /gm)?.length ?? 0;
const prose = (body) => body.replace(/^```[\s\S]*?^```/gm, '').replace(/\s+/g, ' ').trim();

const issues = [];
const flag = (file, kind, detail) => issues.push({ file, kind, detail });

for (const course of fs.readdirSync(courses).sort()) {
  if (!course.startsWith(prefix.split('/')[0])) continue;
  const dir = path.join(courses, course);
  for (const f of fs.readdirSync(dir).filter((x) => /^[^.]+\.mdx$/.test(x)).sort()) {
    const id = `${course}/${f.replace('.mdx', '')}`;
    if (!id.startsWith(prefix)) continue;
    const en = matter(fs.readFileSync(path.join(dir, f), 'utf8'));
    const words = prose(en.content).split(' ').length;
    if (!en.data.stub && words < MIN_WORDS) flag(id, 'short', `${words} words`);
    for (const lang of ['ru', 'uz']) {
      const file = path.join(dir, f.replace('.mdx', `.${lang}.mdx`));
      if (!fs.existsSync(file)) continue;
      const tr = matter(fs.readFileSync(file, 'utf8'));
      const tid = `${id}.${lang}`;
      if (sections(tr.content) !== sections(en.content)) flag(tid, 'sections', `${sections(tr.content)} vs en ${sections(en.content)}`);
      if (fences(tr.content) !== fences(en.content)) flag(tid, 'code', `${fences(tr.content)} blocks vs en ${fences(en.content)}`);
      const ratio = prose(tr.content).length / Math.max(1, prose(en.content).length);
      if (ratio < RATIO[0] || ratio > RATIO[1]) flag(tid, 'length', `${ratio.toFixed(2)}× the English`);
      for (const key of ['quiz', 'cards', 'takeaways']) {
        const a = en.data[key]?.length ?? 0, b = tr.data[key]?.length ?? 0;
        if (b && a !== b) flag(tid, 'items', `${key}: ${b} vs en ${a}`);
      }
      (en.data.quiz ?? []).forEach((q, i) => {
        if (q.explain && tr.data.quiz?.[i] && !tr.data.quiz[i].explain) flag(tid, 'explain', `quiz ${i + 1} has no explanation`);
      });
    }
  }
}

const byKind = Object.groupBy(issues, (x) => x.kind);
for (const [kind, list] of Object.entries(byKind)) {
  console.log(`\n${kind} (${list.length})`);
  for (const x of list) console.log(`  ${x.file}  ${x.detail}`);
}
const structural = issues.filter((x) => x.kind !== 'short').length;
console.log(`\n${structural} structural issue(s), ${issues.length - structural} short lesson(s)`);
process.exit(structural ? 1 : 0);
