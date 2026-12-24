import { newKey } from '../send/gmail';
import type { Connection } from '../send/types';
import { getSecret, putSecret } from '../storage/db';

/* The family's link to their script at Google and the key inside it: kept with the other secrets. */

const LINK = 'gmail-script';
const KEY = 'gmail-key';

export async function getConnection(): Promise<Connection | null> {
  const link = await getSecret(LINK).catch(() => undefined);
  return link ? withKey(link) : null;
}
export const withKey = async (link: string): Promise<Connection> => ({ link, key: (await getSecret(KEY).catch(() => undefined)) ?? '' });
export async function saveConnection(c: Connection): Promise<void> {
  await putSecret(LINK, c.link);
  if (c.key) await putSecret(KEY, c.key);
}

/** One key for good, so copying the script again fits the one already at Google. */
export async function keyForScript(): Promise<string> {
  const have = await getSecret(KEY);
  if (have) return have;
  const key = newKey();
  await putSecret(KEY, key);
  return key;
}
