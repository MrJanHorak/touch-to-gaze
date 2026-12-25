/*
 * Takes the pictures in docs/screenshots again, from the real app. All names and emails are invented,
 * and nothing goes to Google: this script gives the answers itself.
 *
 *   npm run build && npm run preview          (in one terminal)
 *   npx -y -p playwright playwright install chromium
 *   NODE_PATH=<where playwright is installed> node scripts/screenshots.cjs [part of a name]
 *
 * Look at every picture before committing it.
 */
const { chromium } = require('playwright');
const path = require('node:path');

const APP = process.env.APP_URL ?? 'http://localhost:4173';
const OUT = path.join(__dirname, '../docs/screenshots');
const only = process.argv[2] ?? '';

const HOUR = 3600e3;
const MAILS = [
  { id: 'm1', from: 'anna', name: 'Anna', subject: 'Sunday lunch', at: Date.now() - HOUR, unread: true, text: 'Hi Dad,\n\nshall we come over on Sunday around noon? Ben brings the soup you like, and the children have drawn something for you.\n\nLove, Anna', attachments: [{ i: 0, type: 'image/jpeg', name: 'drawing.jpg', size: 90000 }] },
  { id: 'm2', from: 'ben', name: 'Ben', subject: 'The garden', at: Date.now() - 27 * HOUR, unread: false, text: 'The first tulips are out.', attachments: [] },
];
const google = (route) => {
  const ask = JSON.parse(route.request().postData());
  const answer = { people: { people: [{ id: 'anna', name: 'Anna' }, { id: 'ben', name: 'Ben' }, { id: 'miller', name: 'Dr. Miller' }] }, mail: { mails: MAILS, version: 99 } }[ask.do] ?? {};
  return route.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { app: 'touch-to-gaze', ok: true, ...answer } });
};

const shots = {
  async 'touch-typing'(a) { await a.type('inw'); },
  async 'learned-words'(a) { await a.type('tomorow '); },
  async 'switch-scan'(a) { await a.settings('input', 'Switch scan'); await a.page.keyboard.press('Space'); await a.page.waitForTimeout(2600); },
  async 'gaze-board-overview'(a) { await a.gaze(); },
  async 'gaze-board-zoomed'(a) { await a.gaze(); await a.click('board-quad-0'); },
  async pause(a) { await a.click('side-snooze'); },
  async 'settings-boards'(a) { await a.open('boards'); },
  async 'make-my-voice'(a) { await a.open('voice'); await a.text('Offline voice'); await a.click('voice-studio'); },
  async 'message-bank-tips'(a) { await a.bank(); },
  async 'message-bank-own-words'(a) { await a.type('see you later alligator'); await a.bank(); await a.click('bank-start'); },
  async 'my-voice-board'(a) { await a.bank(); await a.click('bank-goal-10'); await a.click('bank-start'); await a.record(9); await a.click('bank-close'); if (await a.tile('set-close').count()) await a.click('set-close'); await a.click('side-my-voice'); },
  async 'edit-choose-place'(a) { await a.edit(); },
  async 'edit-button'(a) { await a.edit(); await a.click('cell-2-2'); },
  async 'edit-type-words'(a) { await a.edit(); await a.click('cell-2-2'); await a.click('ed-words'); await a.click('u-clear'); await a.type('Please open the window', true); },
  async 'edit-done'(a) { await a.edit(); await a.click('cell-2-2'); await a.click('ed-words'); await a.click('u-clear'); await a.type('Please open the window', true); await a.click('u-save'); if (await a.tile('u-undo').count() && await a.tile('ed-board').count() === 0) await a.click('u-back'); },
  async listen(a) { await a.click('side-listen'); },
  async 'messages-email'(a) { await a.connect(); await a.click('se-m-m1'); },
  async 'language-german'(a) { await a.language('de-DE', 'ich bin muede ich brauche '); },
  async 'language-spanish'(a) { await a.language('es-ES', 'manana '); },
};

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  for (const [name, steps] of Object.entries(shots).filter(([n]) => n.includes(only))) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: name.startsWith('language-') ? { german: 'de-DE', spanish: 'es-ES', settings: 'fr-FR' }[name.split('-')[1]] : 'en-US', permissions: ['microphone', 'clipboard-read', 'clipboard-write'], serviceWorkers: 'block' });
    await context.route('https://script.google.com/**', google);
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    const a = {
      page,
      tile: (id) => page.locator(`[data-target-id="${id}"]`),
      click: async (id) => { await a.tile(id).click(); await page.waitForTimeout(250); },
      text: async (t) => { await page.getByRole('button', { name: t, exact: true }).first().click(); await page.waitForTimeout(250); },
      type: async (words) => { for (const ch of words.toLowerCase()) await a.tile(ch === ' ' ? 'key-space' : `key-${ch}`).click(); await page.waitForTimeout(250); },
      open: async (section) => { await a.click('side-settings'); await a.click(`set-nav-${section}`); },
      settings: async (section, choice) => { await a.open(section); await a.text(choice); await a.click('set-close'); },
      gaze: () => a.settings('input', 'Webcam gaze'),
      bank: async () => { await a.open('voice'); await a.click('bank-open'); },
      record: async (n) => { for (let i = 0; i < n; i++) { await a.click('bank-rec'); await page.waitForTimeout(1300); await a.click('bank-stop'); await a.click('bank-keep'); await page.waitForTimeout(400); } },
      edit: async () => { await a.open('boards'); await a.click('edit-boards'); await a.click('ed-boards'); await page.locator('[data-target-id^="ed-to-"]').filter({ hasText: 'Family' }).first().click(); await page.waitForTimeout(250); },
      connect: async () => {
        await a.click('side-send'); await a.click('se-start'); await a.click('se-allow'); await a.click('se-copy');
        await page.evaluate(() => navigator.clipboard.writeText(`https://script.google.com/macros/s/${'AKfycb'.repeat(8)}/exec`));
        await a.click('se-connect'); await a.tile('se-m-m1').waitFor();
      },
      language: async (_locale, words) => { await page.waitForTimeout(1500); await a.type(words); },
    };
    try {
      await page.goto(APP);
      await a.tile('side-settings').waitFor();
      await steps(a);
      // Short notes would cover part of the picture.
      await page.waitForFunction(() => !document.querySelector('[role=status].fixed')?.textContent, null, { timeout: 15000 });
      await page.waitForTimeout(300);
      await page.mouse.move(2, 2);
      await page.screenshot({ path: path.join(OUT, `${name}.png`) });
      console.log('ok ', name);
    } catch (e) {
      console.log('NO ', name, String(e).split('\n').slice(0, 3).join(' | '));
      await page.screenshot({ path: `/tmp/failed-${name}.png` });
      process.exitCode = 1;
    }
    await context.close();
  }
  await browser.close();
})();
