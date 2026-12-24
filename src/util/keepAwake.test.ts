import { expect, it, vi } from 'vitest';
import { initKeepAwake, keepAwake } from './keepAwake';

const settle = () => new Promise((done) => setTimeout(done, 0));

it('keeps the screen on, asks again after the browser let go, and stops when turned off', async () => {
  const locks: (EventTarget & { release: () => Promise<void> })[] = [];
  const request = vi.fn(async () => {
    const l = Object.assign(new EventTarget(), { release: vi.fn(async () => void l.dispatchEvent(new Event('release'))) });
    locks.push(l);
    return l;
  });
  Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true });
  initKeepAwake();
  keepAwake(true);
  await settle();
  document.dispatchEvent(new Event('visibilitychange'));
  await settle();
  expect(request).toHaveBeenCalledTimes(1); // already on
  locks[0]!.dispatchEvent(new Event('release')); // the page was hidden
  document.dispatchEvent(new Event('visibilitychange'));
  await settle();
  expect(request).toHaveBeenCalledTimes(2);
  keepAwake(false);
  expect(locks[1]!.release).toHaveBeenCalled();
  request.mockRejectedValueOnce(new Error('low battery'));
  keepAwake(true); // no error reaches the person
  await settle();
  document.dispatchEvent(new Event('visibilitychange'));
  await settle();
  expect(request).toHaveBeenCalledTimes(4);
  keepAwake(false);
});
