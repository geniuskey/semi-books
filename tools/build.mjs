import { analyticsTag, stripAnalytics } from '@euiyun/book/analytics';
/* Copyright (c) 2026 geniuskey and SemiBooks contributors. MIT. */
/* Static monorepo build. Directory home canonicals use /memory/, rather than /memory/index.html. */
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderMath, version as katexVersion } from './katex.mjs';
import { writeSearchIndex } from './search-index.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, '.book-dist');
const book = JSON.parse(await readFile(join(root, 'book.json'), 'utf8'));
const domain = (await readFile(join(root, 'CNAME'), 'utf8')).trim();
if (book.domain !== domain) throw new Error('CNAME and book.json domain disagree');
const origin = `https://${domain}`;
const excluded = new Set(['.git', '.github', '.book-dist', 'node_modules', 'tools', 'scripts', 'migration', 'package.json', 'package-lock.json', 'pnpm-lock.yaml', '.DS_Store']);

// Books written in this repository declare `meta` in their book.json. Their sources carry only <title> and
// description; canonical, Open Graph and JSON-LD are generated here, and their math is rendered to KaTeX HTML
// so the pages need only the KaTeX stylesheet. Imported books keep their own tags so
// that tools/import-books.py can still sync them byte for byte.
const generated = new Map();
for (const entry of book.books) {
  const slug = dirname(entry);
  const { meta } = JSON.parse(await readFile(join(root, entry), 'utf8'));
  if (!meta) continue;
  const js = await readFile(join(root, slug, 'js/common.js'), 'utf8');
  const chapters = [...js.matchAll(/\{\s*slug:\s*"([^"]+)",[^{}]*?\btitle:\s*"([^"]+)"/g)].map(([, slug, title]) => ({ slug, title }));
  if (!chapters.length) throw new Error(`${slug}: no CHAPTERS in js/common.js`);
  const home = await readFile(join(root, slug, 'index.html'), 'utf8');
  // A book that ships og.png (1200×630) gets it as the share image on every page.
  const image = existsSync(join(root, slug, 'og.png')) ? `${origin}/${slug}/og.png` : undefined;
  generated.set(slug, { ...meta, slug, chapters, image, title: decode(home.match(/<title>([^<]+)<\/title>/)[1]) });
}
const RESOURCE_TYPE = { glossary: '용어집, 퀴즈' };
// Tabs show each book's own favicon.svg; the home-screen icon, manifest and favicon.ico are the SemiBooks set
// at the site root. Every icon link a page ships with is replaced by these.
const ICON_LINK = /<link\b[^>]*\brel=["'](?:shortcut icon|icon|apple-touch-icon|manifest)["'][^>]*>[ \t]*\n?/gi;
const siteIcons = '<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/site.webmanifest">\n';
function icons(rel) {
  const slug = rel.includes('/') ? rel.split('/')[0] : '';
  if (slug && existsSync(join(output, slug, 'favicon.svg'))) return `<link rel="icon" type="image/svg+xml" href="/${slug}/favicon.svg">\n` + siteIcons;
  return '<link rel="icon" href="/favicon.ico" sizes="32x32">\n<link rel="icon" type="image/svg+xml" href="/favicon.svg">\n' + siteIcons;
}
const katexCss = `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@${katexVersion}/dist/katex.min.css">\n`;
const mathErrors = [];

function decode(text) {
  return text.replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[name]);
}
// Newest commit date per file, and per directory as the newest of its files, from one pass over the history.
const commitDates = new Map();
{
  let date = '';
  let log = '';
  try { log = execFileSync('git', ['-c', 'core.quotepath=off', 'log', '--format=%x00%cs', '--name-only'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }); } catch { /* not a git checkout */ }
  for (const line of log.split('\n')) {
    if (line.startsWith('\0')) { date = line.slice(1); continue; }
    for (let path = line; path && path !== '.'; path = dirname(path)) if (!(commitDates.get(path) >= date)) commitDates.set(path, date);
  }
}
// The 찾아보기 pages are generated from the books, so they are as new as the books they index.
function lastCommitDate(path) {
  if (path === 'terms.html') return book.books.map((entry) => lastCommitDate(dirname(entry))).sort().at(-1);
  if (path.endsWith('/terms.html')) return lastCommitDate(dirname(path));
  return commitDates.get(path) || today();
}
function today() { return new Date().toISOString().slice(0, 10); }

function metadata(rel, html, info, url) {
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]+)">/)?.[1];
  if (!title || !description) throw new Error(`${rel}: generated metadata needs <title> and <meta name="description">`);
  const stale = html.match(/<link\b[^>]*rel=["']canonical["']|<meta\b[^>]*(?:property=["']og:|name=["'](?:twitter:|theme-color))|application\/ld\+json/i);
  if (stale) throw new Error(`${rel}: remove "${stale[0]}" — ${info.slug}/ metadata is generated by the build`);
  const bookUrl = `${origin}/${info.slug}/`;
  const isHome = rel === `${info.slug}/index.html`;
  const chapterSlug = rel.match(/\/chapters\/([^/]+)\.html$/)?.[1];
  const position = info.chapters.findIndex((c) => c.slug === chapterSlug) + 1;
  // Other pages at the book root (AnalogBook's sims.html) are plain web pages of the book.
  const isPage = !isHome && !chapterSlug && /^[^/]+\/[^/]+\.html$/.test(rel);
  if (!isHome && !isPage && !position) throw new Error(`${rel}: not a book home, a root page or a chapter registered in CHAPTERS`);
  const common = { inLanguage: 'ko', isAccessibleForFree: true, image: info.image };
  const node = isHome
    ? { '@type': 'Book', '@id': `${bookUrl}#book`, name: info.title, alternateName: info.alternateName, url: bookUrl, ...common,
        educationalLevel: info.educationalLevel, about: info.about, description: info.summary, dateModified: lastCommitDate(info.slug),
        isPartOf: { '@type': 'WebSite', '@id': `${origin}/#site`, name: book.title, url: `${origin}/` },
        hasPart: info.chapters.map((c, i) => ({ '@type': 'Chapter', name: c.title, position: i + 1, url: `${bookUrl}chapters/${c.slug}.html` })) }
    : isPage ? { '@type': 'WebPage', '@id': `${url}#page`, name: decode(title), description: decode(description), url, ...common, dateModified: lastCommitDate(rel),
        isPartOf: { '@type': 'Book', '@id': `${bookUrl}#book`, name: info.title, url: bookUrl } }
    : { '@type': ['Chapter', 'LearningResource'], '@id': `${url}#chapter`, name: info.chapters[position - 1].title, headline: decode(title),
        description: decode(description), url, position, ...common, learningResourceType: RESOURCE_TYPE[chapterSlug] || '인터랙티브 교재',
        educationalLevel: info.educationalLevel, dateModified: lastCommitDate(rel),
        isPartOf: { '@type': 'Book', '@id': `${bookUrl}#book`, name: info.title, url: bookUrl } };
  const crumbs = isHome ? [] : [{ '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: info.siteName, item: bookUrl },
    { '@type': 'ListItem', position: 2, name: isPage ? decode(title).replace(/ · [^·]+$/, '') : info.chapters[position - 1].title, item: url }] }];
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': [node, ...crumbs] }).replace(/</g, '\\u003c');
  return [
    `<link rel="canonical" href="${url}">`,
    `<meta name="theme-color" content="${info.themeColor}">`,
    `<meta property="og:type" content="${isHome ? 'website' : 'article'}">`,
    `<meta property="og:site_name" content="${info.siteName}">`,
    '<meta property="og:locale" content="ko_KR">',
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:url" content="${url}">`,
    ...(info.image ? [`<meta property="og:image" content="${info.image}">`, '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">'] : []),
    '<meta name="twitter:card" content="summary_large_image">',
    `<script type="application/ld+json">${json}</script>`,
  ].join('\n') + '\n';
}

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const item of await readdir(root, { withFileTypes: true })) {
  if (excluded.has(item.name) || item.name.startsWith('.')) continue;
  await cp(join(root, item.name), join(output, item.name), { recursive: true,
    filter: (source) => !relative(root, source).split(sep).some((part) => excluded.has(part)) });
}
const tag = analyticsTag;
const urls = [];
async function pages(directory) {
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, item.name);
    if (item.isDirectory()) { await pages(file); continue; }
    const rel = relative(output, file).split(sep).join('/');
    // Link a home as its directory (../, ./, /memory/): a link to …/index.html is a second URL that Google
    // crawls and then files under "Alternate page with proper canonical tag".
    if (/\.(html|js)$/.test(item.name) && !rel.startsWith('node_modules/')) {
      const link = (await readFile(file, 'utf8')).match(/href=["'][^"'#?]*index\.html|\bhref:\s*[^,;\n]*["'`]index\.html|[}+]\s*["'`]?index\.html\b(?!["'`]\)\.replace)/);
      if (link) throw new Error(`${rel}: link to index.html ("${link[0]}") — link the directory instead`);
    }
    if (!item.name.endsWith('.html')) continue;
    // Search-engine ownership files must ship byte for byte and stay out of the sitemap.
    if (/^(naver|google)[0-9a-f]+\.html$/.test(rel)) continue;
    const url = `${origin}/${rel.replace(/(^|\/)index\.html$/, '$1')}`;
    let html = stripAnalytics(await readFile(file, 'utf8'));
    if (!/<\/head>/i.test(html)) throw new Error(`Missing </head>: ${rel}`);
    const info = generated.get(rel.split('/')[0]);
    if (info) {
      // Generated tags go right after the description so the head reads in the usual order.
      const description = /(<meta name="description" content="[^"]+">\n)/;
      if (!description.test(html)) throw new Error(`${rel}: <meta name="description"> must sit on its own line`);
      if (/cdn\.jsdelivr\.net\/npm\/katex@/.test(html)) throw new Error(`${rel}: remove the KaTeX tags — the build renders ${info.slug}/ math`);
      const math = renderMath(html, rel);
      mathErrors.push(...math.errors);
      html = math.html.replace(description, `$1${metadata(rel, html, info, url)}${math.count ? katexCss : ''}`);
    } else {
      const existing = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)/i)?.[1];
      if (existing && existing !== url) throw new Error(`Wrong canonical in ${rel}: ${existing} (expected ${url})`);
      if (!existing) html = html.replace(/<\/head>/i, `<link rel="canonical" href="${url}">\n</head>`);
    }
    html = html.replace(ICON_LINK, '').replace(/<\/head>/i, icons(rel) + tag + '\n</head>');
    await writeFile(file, html);
    if (!/<meta name="robots" content="noindex"/i.test(html)) urls.push({ url, lastmod: lastCommitDate(rel) });
  }
}
// Search indexes and each book's 찾아보기 (terms.html) first, so the pages pass below gives terms.html its tags.
const searchReport = await writeSearchIndex(root, output);
await pages(output);
if (mathErrors.length) throw new Error(`KaTeX could not parse ${mathErrors.length} formula(s):\n${mathErrors.join('\n')}`);
await writeFile(join(output, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.sort((a, b) => (a.url < b.url ? -1 : 1)).map(({ url, lastmod }) => `  <url><loc>${url}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n') + '\n</urlset>\n');
await writeFile(join(output, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
await writeFile(join(output, '.nojekyll'), '');
console.log(searchReport);
console.log(`Built ${urls.length} pages across ${book.books.length} books for ${domain}`);
