import crypto from 'node:crypto';

export const SHOWROOM_COOKIE_NAME = 'stinnzo_showroom_auth';

function getSecret(): string {
  return process.env.SHOWROOM_AUTH_SECRET ?? 'stinnzo-showroom-session-secret-v1';
}

function getExpectedPassword(): string {
  return process.env.SHOWROOM_PASSWORD ?? 'admin';
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyShowroomPassword(candidate: string): boolean {
  return safeEqual(candidate, getExpectedPassword());
}

export function createShowroomToken(): string {
  const payload = 'authorized';
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifyShowroomToken(token: string | undefined): boolean {
  if (!token) return false;
  const expected = createShowroomToken();
  return safeEqual(token, expected);
}
