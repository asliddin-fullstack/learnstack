import { snippetCompletion as s, type Completion } from '@codemirror/autocomplete';
import { cssLanguage } from '@codemirror/lang-css';
import { htmlLanguage } from '@codemirror/lang-html';
import { javascriptLanguage } from '@codemirror/lang-javascript';

// Type the label and pick it from the completion list; Tab jumps between the ${} fields.
const JS: Completion[] = [
  s('console.log(${})', { label: 'log', detail: 'console.log()' }),
  s("document.querySelector('${}')", { label: 'qs', detail: 'querySelector' }),
  s("document.querySelectorAll('${}')", { label: 'qsa', detail: 'querySelectorAll' }),
  s("${el}.addEventListener('${click}', (event) => {\n\t${}\n});", { label: 'ael', detail: 'addEventListener' }),
  s('const ${name} = (${params}) => {\n\t${}\n};', { label: 'afn', detail: 'arrow function' }),
  s('async function ${name}(${params}) {\n\t${}\n}', { label: 'asyncfn', detail: 'async function' }),
  s('for (const ${item} of ${items}) {\n\t${}\n}', { label: 'forof', detail: 'for…of loop' }),
  s('${items}.map((${item}) => ${})', { label: 'map', detail: '.map()' }),
  s('${items}.filter((${item}) => ${})', { label: 'filter', detail: '.filter()' }),
  s("const res = await fetch('${url}');\nconst data = await res.json();", { label: 'fetch', detail: 'fetch JSON' }),
  s('try {\n\t${}\n} catch (error) {\n\tconsole.error(error);\n}', { label: 'trycatch', detail: 'try / catch' }),
];

const HTML: Completion[] = [
  s('<!DOCTYPE html>\n<html lang="en">\n<head>\n\t<meta charset="UTF-8">\n\t<meta name="viewport" content="width=device-width, initial-scale=1">\n\t<title>${Document}</title>\n</head>\n<body>\n\t${}\n</body>\n</html>', { label: '!', detail: 'HTML page' }),
  s('<div class="${}">${}</div>', { label: 'div', detail: '<div class>' }),
  s('<a href="${#}">${}</a>', { label: 'a', detail: '<a href>' }),
  s('<img src="${}" alt="${}">', { label: 'img', detail: '<img>' }),
  s('<button type="button">${}</button>', { label: 'button', detail: '<button>' }),
  s('<ul>\n\t<li>${}</li>\n</ul>', { label: 'ul', detail: 'list' }),
  s('<label for="${id}">${}</label>\n<input id="${id}" name="${id}" type="${text}">', { label: 'input', detail: 'label + input' }),
  s('<form>\n\t${}\n\t<button type="submit">${Send}</button>\n</form>', { label: 'form', detail: '<form>' }),
];

const CSS: Completion[] = [
  s('display: flex;\njustify-content: center;\nalign-items: center;', { label: 'flexcenter', detail: 'centre with flex' }),
  s('display: grid;\ngrid-template-columns: repeat(${3}, 1fr);\ngap: ${1rem};', { label: 'grid', detail: 'grid columns' }),
  s('@media (max-width: ${600px}) {\n\t${}\n}', { label: 'media', detail: '@media query' }),
  s('transition: ${all} ${0.2s} ease;', { label: 'transition', detail: 'transition' }),
  s('var(--${name})', { label: 'var', detail: 'CSS variable' }),
];

export const snippetExtensions = {
  js: javascriptLanguage.data.of({ autocomplete: JS }),
  html: htmlLanguage.data.of({ autocomplete: HTML }),
  css: cssLanguage.data.of({ autocomplete: CSS }),
};
