'use strict';

// Render the same storefront for a direct /musica visit, including social cards
// for clients that never execute JavaScript or send a fragment to the server.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const title = 'Canciones personalizadas · La Tuks Music';
const description = 'Tu historia, hecha canción. Crea un regalo único en español o inglés y elige el género, la voz y los recuerdos que quieres incluir.';
const url = 'https://latuks.vercel.app/musica';
const image = 'https://latuks.vercel.app/assets/la-tuks-musica.jpg';
const alt = 'Tu historia, hecha canción. Disco de vinilo con un corazón y un anillo rosa de La Tuks Music.';

let page = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
function replaceOnce(pattern, value) {
  if (!pattern || !page.includes(pattern) || page.indexOf(pattern) !== page.lastIndexOf(pattern)) {
    throw new Error('Expected exactly one match in index.html for ' + pattern);
  }
  page = page.replace(pattern, () => value);
}

replaceOnce(page.match(/<title>[^<]*<\/title>/)?.[0],
  '<title>' + title + '</title>\n<link rel="canonical" href="' + url + '">');
const metadata = {
  description, 'og:title': title, 'og:description': description, 'og:url': url,
  'og:image': image, 'og:image:alt': alt, 'og:image:width': '1200', 'og:image:height': '630',
  'twitter:image': image
};
for (const [name, value] of Object.entries(metadata)) {
  const key = name.startsWith('og:') ? 'property' : 'name';
  const start = '<meta ' + key + '="' + name + '" content="';
  const tag = page.split('\n').find(line => line.startsWith(start));
  replaceOnce(tag, start + value + '">');
}

replaceOnce('<body data-page="inicio">', '<body data-page="tienda">');
replaceOnce('<section id="inicio" class="page">', '<section id="inicio" class="page" hidden>');
replaceOnce('class="page marohe-shop" hidden', 'class="page marohe-shop"');
replaceOnce('<div id="shop-catalog">', '<div id="shop-catalog" hidden>');
replaceOnce('aria-labelledby="song-title" hidden', 'aria-labelledby="song-title"');
replaceOnce('fetchpriority="high"', 'loading="lazy"');
replaceOnce('alt="" decoding="async" loading="lazy"', 'alt="" decoding="async" fetchpriority="high"');
// Absolute local assets also work when the host accepts a trailing slash.
page = page.replace(/(src|href|poster)="(?:\.\/)?(assets|src|vendor|manifest\.webmanifest)\b/g, '$1="/$2');
// Publish only the browser files. Vercel handles api/ separately.
const output = path.join(root, 'public');
fs.mkdirSync(output, { recursive: true });
for (const file of ['index.html', 'manifest.webmanifest', 'sw.js', 'assets', 'src', 'peliculas', 'vendor']) {
  fs.cpSync(path.join(root, file), path.join(output, file), { recursive: true });
}
fs.writeFileSync(path.join(output, 'musica.html'), page);
