import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

type Account = {
  id: string;
  twoFactorSecret: string | null;
  passwordHash: string | null;
};
function sign(user: Account, data: string) {
  if (!user.twoFactorSecret) throw Error('Incomplete second factor');
  return createHmac('sha256', user.twoFactorSecret)
    .update('playforge-login:' + data + ':' + (user.passwordHash || ''))
    .digest();
}
export async function beginChallenge(user: Account) {
  const data = [
    user.id,
    Date.now() + 600000,
    randomBytes(18).toString('hex'),
  ].join('.');
  const store = await cookies();
  store.set('pending_2fa_user', data + '.' + sign(user, data).toString('hex'), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 600,
    path: '/',
  });
}
export function validChallenge(user: Account, value: string) {
  const parts = value.split('.');
  if (
    parts.length !== 4 ||
    parts[0] !== user.id ||
    !/^\d+$/.test(parts[1]) ||
    Number(parts[1]) <= Date.now() ||
    !/^[a-f0-9]{64}$/.test(parts[3])
  )
    return false;
  return timingSafeEqual(
    sign(user, parts.slice(0, 3).join('.')),
    Buffer.from(parts[3], 'hex'),
  );
}
