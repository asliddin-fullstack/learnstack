// Builds the sandboxed preview document for a code task and parses what it reports back.
export interface Files { html?: string; css?: string; js?: string; py?: string; sql?: string }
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

// React lessons: JSX is compiled in the preview with Babel (automatic runtime) and run as a module; React comes from esm.sh.
const BABEL = 'https://cdn.jsdelivr.net/npm/@babel/standalone@7.26.4/babel.min.js';
const REACT_IMPORTS = {
  react: 'https://esm.sh/react@19.1.0',
  'react/jsx-runtime': 'https://esm.sh/react@19.1.0/jsx-runtime',
  'react-dom/client': 'https://esm.sh/react-dom@19.1.0/client?deps=react@19.1.0',
  'react-router': 'https://esm.sh/react-router@7.6.0?deps=react@19.1.0,react-dom@19.1.0',
  zustand: 'https://esm.sh/zustand@5.0.5?deps=react@19.1.0',
  '@reduxjs/toolkit': 'https://esm.sh/@reduxjs/toolkit@2.8.2',
  'react-redux': 'https://esm.sh/react-redux@9.2.0?deps=react@19.1.0,react-dom@19.1.0',
  '@tanstack/react-query': 'https://esm.sh/@tanstack/react-query@5.80.7?deps=react@19.1.0',
};
// Compiles the user's code and runs it as a module; window.__rmReady marks "module finished" for the test runner.
const REACT_BOOT = `(function(){try{var src=document.getElementById('rm-src').textContent;var out=Babel.transform(src,{presets:[['react',{runtime:'automatic'}]],filename:'App.jsx'}).code;var m=document.createElement('script');m.type='module';m.textContent=out+'\\nwindow.__rmReady=true;';document.body.appendChild(m);}catch(e){console.error(String(e&&e.message||e));window.__rmReady=true;}})();`;

// Python lessons: CPython compiled to WebAssembly (Pyodide), loaded from the CDN on each run (the browser caches it).
const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';
// Runs main.py, then each test (Python, usually assert statements) in the same namespace; a test passes if it doesn't raise.
// print() goes to the console and the output pane; tests can read everything printed so far as _stdout.
const PY_BOOT = `(async function(){
  var out=document.getElementById('rm-out'),printed=[];
  var last=function(e){var m=String(e&&e.message||e).trim().split('\\n');return m[m.length-1];};
  var write=function(level,t){printed.push(t);out.textContent+=t+'\\n';console[level](t);};
  var tests=window.__rmPyTests,results=[];
  try{
    var py=await loadPyodide({indexURL:${JSON.stringify(PYODIDE)}});
    py.setStdout({batched:function(t){write('log',t);}});
    py.setStderr({batched:function(t){write('error',t);}});
    var ns=py.globals.get('dict')();
    try{await py.runPythonAsync(document.getElementById('rm-src').textContent,{globals:ns,filename:'main.py'});}
    catch(e){out.textContent+=String(e.message||e)+'\\n';window.__rmPost({type:'log',line:{level:'error',text:last(e)}});}
    if(tests){for(var i=0;i<tests.length;i++){var t=tests[i];
      ns.set('_stdout',printed.join('\\n'));
      try{await py.runPythonAsync(t.code,{globals:ns,filename:'test.py'});results.push({name:t.name,pass:true});}
      catch(e){results.push({name:t.name,pass:false,error:last(e)});}}}
  }catch(e){
    console.error('Could not load Python: '+last(e));
    if(tests)results=tests.map(function(t){return {name:t.name,pass:false,error:'Python did not load'};});
  }
  if(tests)window.__rmPost({type:'results',results:results});
})();`;

// SQL lessons: SQLite compiled to WebAssembly (sql.js). A fresh in-memory database per run: the task's hidden setup
// script, then the learner's query.sql. Every result set is shown as a table. Tests are JS and get
// rows (the last result set, as objects) and query(sql) (runs SQL against the database afterwards).
const SQLJS = 'https://cdn.jsdelivr.net/npm/sql.js@1.17.0/dist/';
const SQL_BOOT = `(async function(){
  var out=document.getElementById('rm-out'),tests=window.__rmSqlTests,results=[];
  var objs=function(set){return set?set.values.map(function(v){var o={};set.columns.forEach(function(c,i){o[c]=v[i];});return o;}):[];};
  var cell=function(v){var td=document.createElement('td');td.textContent=v===null?'NULL':String(v);if(v===null)td.style.color='#999';return td;};
  var table=function(set){var t=document.createElement('table'),h=document.createElement('tr');
    set.columns.forEach(function(c){var th=document.createElement('th');th.textContent=c;h.appendChild(th);});t.appendChild(h);
    set.values.forEach(function(v){var tr=document.createElement('tr');v.forEach(function(x){tr.appendChild(cell(x));});t.appendChild(tr);});out.appendChild(t);
    var n=document.createElement('p');n.textContent=set.values.length+(set.values.length===1?' row':' rows');out.appendChild(n);};
  var note=function(text,err){var p=document.createElement('p');p.textContent=text;if(err)p.style.color='#c00';out.appendChild(p);};
  try{
    var SQL=await initSqlJs({locateFile:function(f){return ${JSON.stringify(SQLJS)}+f;}});
    var db=new SQL.Database();
    if(window.__rmSqlSetup)db.exec(window.__rmSqlSetup);
    var sets=[];
    try{sets=db.exec(document.getElementById('rm-src').textContent);}
    catch(e){note('Error: '+e.message,true);console.error(e.message);}
    sets.forEach(table);
    if(!sets.length&&!out.textContent)note('Done. No rows returned (changed '+db.getRowsModified()+' rows in the last statement).');
    var rows=objs(sets[sets.length-1]);
    var query=function(q){var r=db.exec(q);return objs(r[r.length-1]);};
    if(tests){for(var i=0;i<tests.length;i++){var t=tests[i];
      try{var ok=await new Function('rows','query','logs','return (async function(){'+t.code+'\\n})()')(rows,query,window.__rmLogs);results.push({name:t.name,pass:!!ok});}
      catch(e){results.push({name:t.name,pass:false,error:String(e&&e.message||e)});}}}
  }catch(e){
    console.error('Could not load SQLite: '+(e&&e.message||e));
    if(tests)results=tests.map(function(t){return {name:t.name,pass:false,error:'SQLite did not load'};});
  }
  if(tests)window.__rmPost({type:'results',results:results});
})();`;

export function buildSrcdoc(files: Files, runId: string, tests?: TestSpec[], opts: { tailwind?: boolean; react?: boolean; python?: boolean; sqlite?: boolean; setup?: string } = {}): string {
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
  // A submit nobody prevented would reload the preview and lose the checks: stop it here (after the page's own handlers) and say why.
  window.addEventListener('submit',function(e){if(!e.defaultPrevented){e.preventDefault();console.warn('The form tried to reload the page. Call event.preventDefault() in your submit handler.');}});
  // shortcut: the sandbox has no origin, so localStorage throws; an in-memory stand-in lets storage lessons run (it resets on every run).
  try{window.localStorage;}catch(e){var m={};Object.defineProperty(window,'localStorage',{configurable:true,value:{
    getItem:function(k){k=String(k);return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null;},
    setItem:function(k,v){m[String(k)]=String(v);},removeItem:function(k){delete m[String(k)];},
    clear:function(){m={};},key:function(i){return Object.keys(m)[i]||null;},get length(){return Object.keys(m).length;}}});}
  window.__rmPost=post;
})();`;

  const runner = tests && !opts.python && !opts.sqlite
    ? `
window.addEventListener('load',function(){
  var t0=Date.now();
  (function wait(){ if(${opts.react ? 'true' : 'false'}&&!window.__rmReady&&Date.now()-t0<8000) return setTimeout(wait,30); setTimeout(run,${opts.react ? 80 : 0}); })();
});
function run(){
  var tests=${json(tests)};
  var $=function(s){return document.querySelector(s);};
  var $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s));};
  var css=function(s,p){var el=$(s);return el?getComputedStyle(el).getPropertyValue(p).trim():null;};
  // has('.card', /^p-/): the element has a class matching the pattern (Tailwind tasks check classes, not computed styles).
  var has=function(s,re){var el=typeof s==='string'?$(s):s;return !!el&&[].some.call(el.classList,function(c){return re.test(c);});};
  // tick(): let React re-render; type(el, text): set an input's value the way React notices.
  var tick=function(ms){return new Promise(function(r){setTimeout(r,ms||40);});};
  var type=function(s,v){var el=typeof s==='string'?$(s):s;var proto=el instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:el instanceof HTMLSelectElement?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));};
  // One test at a time: tests may click and wait, and must not interleave on the shared page.
  var results=[];
  tests.reduce(function(chain,t){return chain.then(function(){
    return Promise.resolve().then(function(){
      return new Function('$','$$','css','logs','has','tick','type','return (async function(){'+t.code+'\\n})()')($,$$,css,window.__rmLogs,has,tick,type);
    }).then(function(ok){return {name:t.name,pass:!!ok};},function(err){return {name:t.name,pass:false,error:String(err&&err.message||err)};});
  }).then(function(r){results.push(r);});},Promise.resolve()).then(function(){window.__rmPost({type:'results',results:results});});
}`
    : '';

  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{font-family:system-ui,sans-serif;margin:16px;color:#111}</style>
${opts.tailwind ? `<script src="${TAILWIND}"></script>\n` : ''}${opts.react ? `<script type="importmap">${JSON.stringify({ imports: REACT_IMPORTS })}</script>\n<script src="${BABEL}"></script>\n` : ''}<style${opts.tailwind ? ' type="text/tailwindcss"' : ''}>${safeCss(files.css ?? '')}</style>
<script>${harness}</script></head><body>
${files.html ?? ''}
${opts.sqlite
    ? `<style>#rm-out table{border-collapse:collapse;font:13px ui-monospace,monospace;margin:0 0 4px}#rm-out th,#rm-out td{border:1px solid #ddd;padding:3px 8px;text-align:left}#rm-out th{background:#f4f4f4}#rm-out p{margin:0 0 12px;font-size:12px;color:#666}</style>
<div id="rm-out"></div>
<script type="text/plain" id="rm-src">${safeJs(files.sql ?? '')}</script>
<script>window.__rmSqlTests=${tests ? json(tests) : 'null'};window.__rmSqlSetup=${json(opts.setup ?? '')};</script>
<script src="${SQLJS}sql-wasm.js"></script>
<script>${SQL_BOOT}</script>`
    : opts.python
    ? `<pre id="rm-out" style="margin:0;font:13px/1.5 ui-monospace,monospace;white-space:pre-wrap"></pre>
<script type="text/plain" id="rm-src">${safeJs(files.py ?? '')}</script>
<script>window.__rmPyTests=${tests ? json(tests) : 'null'};</script>
<script src="${PYODIDE}pyodide.js"></script>
<script>${PY_BOOT}</script>`
    : opts.react ? `<script type="text/plain" id="rm-src">${safeJs(files.js ?? '')}</script>\n<script>${REACT_BOOT}</script>` : `<script>${safeJs(files.js ?? '')}</script>`}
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
