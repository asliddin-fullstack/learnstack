import { describe, expect, it } from 'vitest';
import { buildSrcdoc, parseRunnerMessage } from '../src/lib/srcdoc';

const scripts = (doc: string) => [...doc.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);

describe('buildSrcdoc', () => {
  it('produces scripts that parse', () => {
    const doc = buildSrcdoc({ html: '<p>x</p>', css: 'p{}', js: 'console.log(1)' }, 'r1', [{ name: 't', code: 'return 1' }]);
    for (const s of scripts(doc)) expect(() => new Function(s)).not.toThrow();
  });

  it('keeps user CSS from closing the style tag', () => {
    const doc = buildSrcdoc({ css: 'a{}</style><b>x</b>' }, 'r1');
    expect(doc.split('</style>')).toHaveLength(3); // base style + user style only
  });

  it('keeps user JS from closing the script tag', () => {
    const doc = buildSrcdoc({ js: 'let s = "</script><b>x</b>"' }, 'r1', []);
    expect(doc.split('</script>')).toHaveLength(4); // harness, user js, runner
  });

  it('embeds tests as data, not markup', () => {
    const doc = buildSrcdoc({}, 'r1', [{ name: '</script><img src=x onerror=alert(1)>', code: 'return 1' }]);
    expect(doc).not.toContain('<img src=x');
  });

  it('omits the runner when there are no tests', () => {
    expect(buildSrcdoc({}, 'r1')).not.toContain('tests=');
  });
});

describe('parseRunnerMessage', () => {
  it('accepts results for the current run', () => {
    const msg = parseRunnerMessage({ source: 'rm-runner', runId: 'r1', type: 'results', results: [{ name: 'a', pass: true }] }, 'r1');
    expect(msg).toEqual({ source: 'rm-runner', runId: 'r1', type: 'results', results: [{ name: 'a', pass: true }] });
  });

  it('ignores stale runs and foreign messages', () => {
    expect(parseRunnerMessage({ source: 'rm-runner', runId: 'old', type: 'results', results: [] }, 'r1')).toBeNull();
    expect(parseRunnerMessage({ source: 'other', runId: 'r1', type: 'results', results: [] }, 'r1')).toBeNull();
    expect(parseRunnerMessage('hello', 'r1')).toBeNull();
    expect(parseRunnerMessage(null, 'r1')).toBeNull();
  });

  it('drops malformed results and validates log levels', () => {
    const msg = parseRunnerMessage({ source: 'rm-runner', runId: 'r1', type: 'results', results: [{ name: 'a', pass: 'yes' }, { name: 'b', pass: false }] }, 'r1');
    expect(msg && msg.type === 'results' && msg.results).toEqual([{ name: 'b', pass: false }]);
    expect(parseRunnerMessage({ source: 'rm-runner', runId: 'r1', type: 'log', line: { level: 'nope', text: 'x' } }, 'r1')).toBeNull();
    const log = parseRunnerMessage({ source: 'rm-runner', runId: 'r1', type: 'log', line: { level: 'log', text: 'hi' } }, 'r1');
    expect(log).toMatchObject({ type: 'log', line: { level: 'log', text: 'hi' } });
  });
});
