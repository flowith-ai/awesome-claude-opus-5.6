// Render the README's hero picture from hero.html with the numbers in the data: assets/hero.webp and assets/hero.zh-CN.webp.
// Uses the local Chrome (headless) and cwebp. Our own design: no one's cover or video is in it.
//   node scripts/hero/render.mjs '{"en":{...},"zh":{...}}'   (build.mjs calls it with the numbers)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, '../..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const fill = JSON.parse(process.argv[2]);
const tpl = fs.readFileSync(path.join(here, 'hero.html'), 'utf8');
for (const [lang, v] of Object.entries(fill)) {
  const spec = v.spec.map(([n, l]) => `<div><div class="n">${n}</div><div class="l">${l}</div></div>`).join('');
  const html = tpl.replace('{{lang}}', lang).replace('{{kicker}}', v.kicker).replace('{{sub}}', v.sub).replace('{{spec}}', spec).replace('{{foot}}', v.foot);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'opus56-hero-'));
  const file = path.join(dir, 'hero.html');
  fs.writeFileSync(file, html);
  const png = path.join(dir, 'hero.png');
  const out = path.join(root, 'assets', lang === 'en' ? 'hero.webp' : `hero.${lang}.webp`);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${path.join(dir, 'profile')}`, '--default-background-color=00000000',
    '--force-device-scale-factor=2', '--window-size=1280,500', `--screenshot=${png}`, `file://${file}`], { stdio: 'ignore' });
  execFileSync(process.env.CWEBP || 'cwebp', ['-quiet', '-q', '90', '-alpha_q', '100', png, '-o', out]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('wrote', path.relative(root, out));
}
