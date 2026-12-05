// Builds the 1200x630 share images in images/og/ from cards.json, in design E.
// Run from the repo root: node tools/og/build.js
// Set PW_CHANNEL=chrome to use an installed Chrome instead of Playwright's Chromium.
const { chromium } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
const os = require('os');

const root = path.resolve(__dirname, '../..');
const cards = JSON.parse(fs.readFileSync(path.join(__dirname, 'cards.json'), 'utf8'));
const accents = { peach: '#f3cda4', yellow: '#f5dfa0', blue: '#bfdde0', pink: '#f2c4ce' };
const font = (pkg, file) => 'file://' + path.join(root, 'node_modules/@fontsource', pkg, 'files', file);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function html(card) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Outfit; font-weight: 500; src: url(${font('outfit', 'outfit-latin-500-normal.woff2')}); }
@font-face { font-family: Inter; font-weight: 500; src: url(${font('inter', 'inter-latin-500-normal.woff2')}); }
@font-face { font-family: Inter; font-weight: 600; src: url(${font('inter', 'inter-latin-600-normal.woff2')}); }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; background: #f4ece1; color: #1e2d4f; font-family: Inter, sans-serif; overflow: hidden; }
.top { background: ${accents[card.accent]}; height: 452px; padding: 48px 72px; display: flex; flex-direction: column; justify-content: center; }
.eyebrow { font-size: 19px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; }
h1 { font-family: Outfit; font-weight: 500; font-size: 76px; line-height: 1.05; letter-spacing: -0.015em; margin-top: 22px; max-width: 1000px; }
.sub { font-size: 28px; font-weight: 500; line-height: 1.4; margin-top: 22px; max-width: 940px; color: #1e2d4f; }
.banner { height: 56px; background: #1e2d4f; color: #f4ece1; font-family: Outfit; font-weight: 500; font-size: 24px; line-height: 56px; padding-left: 72px; letter-spacing: 0.02em; white-space: nowrap; }
.banner b { font-weight: 500; color: #f3cda4; }
.banner span, .banner b { margin-right: 30px; }
.who { padding: 34px 72px 0; font-size: 22px; font-weight: 600; }
.who span { font-weight: 500; color: #3b4660; }
</style></head><body>
<div class="top"><p class="eyebrow">${esc(card.eyebrow)}</p><h1>${esc(card.title)}</h1><p class="sub">${esc(card.sub)}</p></div>
<div class="banner"><span>Assume.</span><b>Verify.</b><span>Guess.</span><b>Validate.</b></div>
<p class="who">Zenzi Ali <span>· zenziali.com</span></p>
</body></html>`;
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const card of cards) {
    // Load from a temp file so the local font files are allowed to load.
    const tmp = path.join(os.tmpdir(), 'og-card.html');
    fs.writeFileSync(tmp, html(card));
    await page.goto('file://' + tmp, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    // Shrink the headline until the top block's text fits.
    await page.evaluate(() => {
      const top = document.querySelector('.top');
      const h1 = document.querySelector('h1');
      let size = 76;
      while (top.scrollHeight > top.clientHeight && size > 40) {
        size -= 2;
        h1.style.fontSize = size + 'px';
      }
    });
    const out = path.join(root, 'images/og', card.file + '.png');
    await page.screenshot({ path: out });
    console.log('wrote', path.relative(root, out));
  }
  await browser.close();
})();
