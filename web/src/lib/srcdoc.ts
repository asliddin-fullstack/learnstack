// Builds the sandboxed preview document for a code task and parses what it reports back.
export interface Files { html?: string; css?: string; js?: string }
export interface TestSpec { name: string; code: string }
export interface TestResult { name: string; pass: boolean; error?: string }
export interface LogLine { level: 'log' | 'warn' | 'error'; text: string }

export type RunnerMessage =
  | { source: 'rm-runner'; runId: string; type: 'log'; line: LogLine }
  | { source: 'rm-runner'; runId: string; type: 'results'; results: TestResult[] };

// Keep user text from closing our <style>/<script> tags early.
const safeCss = (s: string) => s.replace(/<\/style/gi, '<\\/style');
const safeJs = (s: string) => s.replace(/<\/script/gi, '<\\/script');
const json = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');

// Tailwind's in-browser build for Tailwind lessons. Tests check class names, so they pass even if the CDN is unreachable.
const TAILWIND = 'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4';

export function buildSrcdoc(files: Files, runId: string, tests?: TestSpec[], opts: { tailwind?: boolean } = {}): string {
  const harness = `
(function(){
  var RUN=${json(runId)};
  var post=function(m){m.source='rm-runner';m.runId=RUN;parent.postMessage(m,'*');};
  var fmt=function(a){try{return typeof a==='string'?a:JSON.stringify(a);}catch(e){return String(a);}};
  window.__rmLogs=[];
  ['log','warn','error'].forEach(function(level){
    var orig=console[level];
    console[level]=function(){
      var text=[].map.call(arguments,fmt).join(' ');
      window.__rmLogs.push(text);
      post({type:'log',line:{level:level,text:text}});
      orig.apply(console,arguments);
    };
  });
  window.addEventListener('error',function(e){post({type:'log',line:{level:'error',text:String(e.message)}});});
  // shortcut: the sandbox has no origin, so localStorage throws; an in-memory stand-in lets storage lessons run (it resets on every run).
  try{window.localStorage;}catch(e){var m={};Object.defineProperty(window,'localStorage',{configurable:true,value:{
    getItem:function(k){k=String(k);return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null;},
    setItem:function(k,v){m[String(k)]=String(v);},removeItem:function(k){delete m[String(k)];},
    clear:function(){m={};},key:function(i){return Object.keys(m)[i]||null;},get length(){return Object.keys(m).length;}}});}
  window.__rmPost=post;
})();`;

  const runner = tests
    ? `
window.addEventListener('load',function(){
  var tests=${json(tests)};
  var $=function(s){return document.querySelector(s);};
  var $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s));};
  var css=function(s,p){var el=$(s);return el?getComputedStyle(el).getPropertyValue(p).trim():null;};
  // has('.card', /^p-/): the element has a class matching the pattern (Tailwind tasks check classes, not computed styles).
  var has=function(s,re){var el=typeof s==='string'?$(s):s;return !!el&&[].some.call(el.classList,function(c){return re.test(c);});};
  Promise.all(tests.map(function(t){
    return Promise.resolve().then(function(){
      return new Function('$','$$','css','logs','has','return (async function(){'+t.code+'\\n})()')($,$$,css,window.__rmLogs,has);
    }).then(function(ok){return {name:t.name,pass:!!ok};},function(err){return {name:t.name,pass:false,error:String(err&&err.message||err)};});
  })).then(function(results){window.__rmPost({type:'results',results:results});});
});`
    : '';

  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{font-family:system-ui,sans-serif;margin:16px;color:#111}</style>
${opts.tailwind ? `<script src="${TAILWIND}"></script>\n` : ''}<style${opts.tailwind ? ' type="text/tailwindcss"' : ''}>${safeCss(files.css ?? '')}</style>
<script>${harness}</script></head><body>
${files.html ?? ''}
<script>${safeJs(files.js ?? '')}</script>
<script>${runner}</script>
</body></html>`;
}

export function parseRunnerMessage(data: unknown, runId: string): RunnerMessage | null {
  if (typeof data !== 'object' || data === null) return null;
  const m = data as Record<string, unknown>;
  if (m.source !== 'rm-runner' || m.runId !== runId) return null;
  if (m.type === 'results' && Array.isArray(m.results)) {
    const results = m.results.filter(
      (r): r is TestResult => typeof r === 'object' && r !== null && typeof r.name === 'string' && typeof r.pass === 'boolean',
    );
    return { source: 'rm-runner', runId, type: 'results', results };
  }
  if (m.type === 'log' && typeof m.line === 'object' && m.line !== null) {
    const line = m.line as Record<string, unknown>;
    if (typeof line.text === 'string' && ['log', 'warn', 'error'].includes(line.level as string)) {
      return { source: 'rm-runner', runId, type: 'log', line: { level: line.level as LogLine['level'], text: line.text.slice(0, 2000) } };
    }
  }
  return null;
}
