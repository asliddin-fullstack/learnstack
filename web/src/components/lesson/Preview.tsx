/** Static rendered example (no scripts) shown next to explanation text. */
export function Preview({ html, css = '', height = 160, title = 'Result' }: { html: string; css?: string; height?: number; title?: string }) {
  const doc = `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;margin:16px;color:#111}${css.replace(/<\/style/gi, '')}</style></head><body>${html}</body></html>`;
  return (
    <figure className="not-prose overflow-hidden rounded-xl border border-line">
      <figcaption className="label border-b border-line bg-surface px-4 py-2">{title}</figcaption>
      <iframe title={title} sandbox="" srcDoc={doc} className="block w-full bg-white" style={{ height }} />
    </figure>
  );
}
