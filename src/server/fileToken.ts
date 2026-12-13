import { createHmac, timingSafeEqual } from 'node:crypto';

const LABEL = 'augmentrart:file-access:v1';
const HOUR = 60 * 60 * 1000;
function key(secret: string) { return createHmac('sha256', secret).update(LABEL).digest(); }
function signature(id: string, expiry: number, secret: string) { return createHmac('sha256', key(secret)).update(`${id}.${expiry}`).digest('hex'); }
export function issueFileToken(id: string, secret: string, now = Date.now()): string {
  const expiry = now + HOUR;
  return `${expiry}.${signature(id, expiry, secret)}`;
}
export function checkFileToken(id: string, token: string | undefined, secret: string | undefined, now = Date.now()): boolean {
  if (!secret || !token || !/^(\d+)\.([a-f0-9]{64})$/.test(token)) return false;
  const [rawExpiry, supplied] = token.split('.');
  const expiry = Number(rawExpiry);
  if (!Number.isSafeInteger(expiry) || expiry <= now || expiry > now + HOUR) return false;
  const expected = Buffer.from(signature(id, expiry, secret), 'hex');
  const actual = Buffer.from(supplied!, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
