import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, expect, it, vi } from 'vitest';

await vi.hoisted(async () => {
  globalThis.Blob = (await import('node:buffer')).Blob as unknown as typeof Blob;
});

/** Start the app as if the page had just been opened, on this device's storage. */
async function start(languages: string[]) {
  vi.resetModules();
  vi.stubGlobal('fetch', () => Promise.resolve(new Response('', { status: 404 })));
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages);
  await (await import('./boot')).boot();
  const { getApp } = await import('./state/store');
  await new Promise((r) => setTimeout(r, 50));
  return { getApp, db: await import('./storage/db') };
}
beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

it('a first start uses the browser’s language, says it is a draft once, and remembers it', async () => {
  const first = await start(['de-AT', 'en']);
  expect(first.getApp().settings).toMatchObject({ locale: 'de-AT', rootBoardId: 'ttg-daily-care-de' });
  expect(first.getApp().notice).toContain('erster Entwurf');
  const again = await start(['en-US']);
  expect(again.getApp().settings.locale).toBe('de-AT');
  expect(again.getApp().notice).toBeNull();
});

it('someone who already used the app in English keeps English', async () => {
  const { db } = await start(['en-GB']);
  await db.saveSettings({ ...(await db.loadSettings()), locale: undefined } as never);
  expect((await start(['fr-FR'])).getApp().settings.locale).toBe('en-US');
});
