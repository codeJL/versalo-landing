// End-to-end checks for the landing page requirements.
// Usage: node tests/check.mjs [url]   (default: http://localhost:4321/)
// Uses the locally installed Google Chrome via playwright-core.
import { chromium } from 'playwright-core';

const url = process.argv[2] || 'http://localhost:4321/';
let failures = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`);
  if (!cond) failures++;
};

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const res = await page.goto(url, { waitUntil: 'load' });
ok(res.status() === 200, `page loads (HTTP ${res.status()})`);

// --- Content & SEO ---
ok((await page.textContent('h1')).trim() === 'Sell in 30 languages by Friday', 'H1 headline exact');
ok((await page.locator('#benefits article').count()) === 3, 'three benefit blocks');
const priceText = await page.textContent('.price');
ok(/Starter/.test(priceText) && /\$19\s*\/month/.test(priceText), 'pricing card: Starter $19/month');

const meta = await page.evaluate(() => {
  const q = (s, a = 'content') => document.querySelector(s)?.getAttribute(a) || '';
  return {
    title: document.title,
    description: q('meta[name="description"]'),
    ogTitle: q('meta[property="og:title"]'),
    ogDescription: q('meta[property="og:description"]'),
    ogImage: q('meta[property="og:image"]'),
    canonical: q('link[rel="canonical"]', 'href'),
  };
});
for (const [k, v] of Object.entries(meta)) ok(v.length > 0, `${k}: ${v}`);
ok(/^https:\/\//.test(meta.canonical) && /^https:\/\//.test(meta.ogImage), 'canonical and og:image are absolute https URLs');
const img = await page.request.get(meta.ogImage);
ok(img.status() === 200 && /image\/png/.test(img.headers()['content-type'] || ''), `og:image reachable (${img.status()})`);

// --- Mobile layout: no horizontal scroll at 390px ---
const widths = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
ok(widths.scroll <= widths.client, `no horizontal overflow at 390px (scrollWidth ${widths.scroll}, clientWidth ${widths.client})`);

// --- Form behaviour ---
const leads = () => page.evaluate(() => window.dataLayer.filter((e) => e.event === 'generate_lead'));
await page.evaluate(() => { window.__noReload = true; });
const submit = page.locator('#lead-form button[type="submit"]');

// 1) empty form
await submit.click();
ok((await page.textContent('#name-error')).trim().length > 0, 'empty name -> error next to name field');
ok((await page.textContent('#email-error')).trim().length > 0, 'empty email -> error next to email field');
ok((await leads()).length === 0, 'no generate_lead on invalid submit');

// 2) invalid emails
for (const bad of ['foo', 'foo@', 'foo@bar', 'a b@c.com', '@x.com']) {
  await page.fill('#name', 'Anna');
  await page.fill('#email', bad);
  await submit.click();
  ok((await page.textContent('#email-error')).trim().length > 0 && (await page.textContent('#name-error')).trim() === '', `invalid email "${bad}" -> email error only`);
}
// 3) whitespace-only name
await page.fill('#name', '   ');
await page.fill('#email', 'anna@store.com');
await submit.click();
ok((await page.textContent('#name-error')).trim().length > 0, 'whitespace-only name -> error');
ok((await leads()).length === 0, 'still no generate_lead after invalid submits');

// 4) valid submit
await page.fill('#name', 'Anna');
await page.fill('#email', 'anna@store.com');
await submit.click();
ok(await page.isVisible('#success'), 'success message shown');
ok(await page.isHidden('#lead-form'), 'form hidden after success');
ok(await page.evaluate(() => window.__noReload === true), 'no page reload');
const pushed = await leads();
ok(pushed.length === 1 && JSON.stringify(pushed[0]) === JSON.stringify({ event: 'generate_lead', plan: 'starter' }),
  `dataLayer got exactly one {event:"generate_lead",plan:"starter"} -> ${JSON.stringify(pushed)}`);

// 5) Enter key / second submit does not duplicate the event
await page.evaluate(() => document.getElementById('lead-form').requestSubmit());
ok((await leads()).length === 1, 'resubmitting does not push a duplicate event');

// 6) exact source line is present in served HTML
const html = await (await page.request.get(url)).text();
ok(html.includes('window.dataLayer.push({event: "generate_lead", plan: "starter"})'), 'exact push() call present in page source');

await page.screenshot({ path: process.env.SHOT || 'tests/mobile-390.png', fullPage: true });
await browser.close();
console.log(failures ? `\n${failures} check(s) FAILED` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
