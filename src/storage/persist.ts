/**
 * Browsers may clear a site's storage when the disk runs low, unless the site has
 * "persistent" storage. Message-bank recordings cannot be made again once speech is
 * gone, so ask for that protection as soon as there is something to protect (D-025).
 */

/** protected: the browser will not clear it by itself · unprotected: it might · unknown: it can't say. */
export type StorageProtection = 'protected' | 'unprotected' | 'unknown';

type Storage = Pick<StorageManager, 'persist' | 'persisted'>;

function manager(): Storage | undefined {
  return typeof navigator !== 'undefined' && typeof navigator.storage?.persist === 'function' ? navigator.storage : undefined;
}

export async function storageProtection(s: Storage | undefined = manager()): Promise<StorageProtection> {
  try {
    return s ? ((await s.persisted()) ? 'protected' : 'unprotected') : 'unknown';
  } catch {
    return 'unknown';
  }
}

export async function protectStorage(s: Storage | undefined = manager()): Promise<StorageProtection> {
  try {
    if (!s) return 'unknown';
    return (await s.persisted()) || (await s.persist()) ? 'protected' : 'unprotected';
  } catch {
    return 'unknown';
  }
}
