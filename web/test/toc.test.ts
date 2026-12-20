import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { idMaker, lessonHeadings, nodeText, slugify } from '../src/lib/toc';

describe('lesson table of contents', () => {
  it('lists ## headings, skips code fences and ###, and strips inline marks', () => {
    const body = [
      '## Step 1: `display` basics', 'text', '```md', '## not a heading', '```',
      '### Small', '## See [MDN](https://x.y) **now**', '## Step 1: `display` basics',
    ].join('\n');
    expect(lessonHeadings(body)).toEqual([
      { id: 'step-1-display-basics', text: 'Step 1: display basics' },
      { id: 'see-mdn-now', text: 'See MDN now' },
      { id: 'step-1-display-basics-2', text: 'Step 1: display basics' },
    ]);
  });

  it('gives the rendered h2 the same id as the list', () => {
    const next = idMaker();
    const children = ['Step 1: ', createElement('code', null, 'display'), ' basics'];
    expect(next(nodeText(children))).toBe(lessonHeadings('## Step 1: `display` basics')[0].id);
  });

  it('keeps Cyrillic and Uzbek letters', () => {
    expect(slugify('Что такое DOM?')).toBe('что-такое-dom');
    expect(slugify('Oʻzgaruvchilar')).toBe('oʻzgaruvchilar');
  });
});
