// Build the hosted edition without changing the HTML used for offline packaging.
const { cpSync, readdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join, resolve } = require('node:path');
const input = join(__dirname, 'dist');
const output = process.argv[2] ? resolve(process.argv[2]) : join(__dirname, 'web');

const pages = new Set();
function collect(folder = '') {
  for (const item of readdirSync(join(input, folder), { withFileTypes: true })) {
    const file = folder + item.name;
    if (item.isDirectory()) collect(file + '/');
    else if (file.endsWith('.html')) pages.add('/' + file);
  }
}
collect();

function linkForWeb(href, page) {
  // Keep fragment-only links, external websites, assets and document examples intact.
  if (!/^(?!\/\/)[\w./-]+\.html(?:[?#]|$)/.test(href)) return href;
  const path = href.split(/[?#]/, 1)[0];
  const target = new URL(path, 'https://site.invalid' + page).pathname;
  if (!pages.has(target)) throw new Error('Missing page ' + href + ' in ' + page);
  const route = target === '/index.html' ? '/' : target.slice(0, -5);
  return route + href.slice(path.length);
}

cpSync(input, output, { recursive: true });
for (const page of pages) {
  let html = readFileSync(join(input, page), 'utf8');
  // Opt in before any linked styles arrive so a cold page can receive the
  // previous page's cover/title transition. Also respect reduced motion.
  if (!html.includes('@view-transition')) {
    const transition = '<style>@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style>';
    html = html.replace(/<meta\s+charset=[^>]+>/i, tag => tag + transition);
  }
  const result = html.replace(/(<a\b[^>]*?\shref\s*=\s*)(["'])([^"']*)\2/gi,
    (_, start, quote, href) => start + quote + linkForWeb(href, page) + quote);
  writeFileSync(join(output, page), result);
}

// Search results, quick links and concert entries are built from page literals.
const script = readFileSync(join(input, 'site.js'), 'utf8');
writeFileSync(join(output, 'site.js'), script.replace(
  /(["'])([\w./-]+\.html(?:[?#][^"'\r\n]*)?)\1/g,
  (_, quote, href) => quote + linkForWeb(href, '/index.html') + quote
));

// The host may serve a legacy URL with a query string without applying its redirect.
// Clean only the visible path in that case. Keep the original query, hash and history.
const normalizeLegacyURL = `(() => {
  const url = new URL(location.href);
  if (!/^https?:$/.test(url.protocol) || !url.pathname.endsWith('.html')) return;
  url.pathname = url.pathname === '/index.html' ? '/' : url.pathname.slice(0, -5);
  history.replaceState(history.state, '', url);
})();
`;
writeFileSync(join(output, 'folio.js'), normalizeLegacyURL + readFileSync(join(input, 'folio.js'), 'utf8'));
console.log('Built ' + pages.size + ' web pages.');
