import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

function derivePassword(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, (error, key) => error ? reject(error) : resolve(key));
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = await derivePassword(password, salt);
  return `${salt}:${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string) {
  const [salt, encodedHash] = storedHash.split(':');
  if (!salt || !encodedHash || !/^[a-f0-9]{32}$/i.test(salt) || !/^[a-f0-9]{128}$/i.test(encodedHash)) return false;
  const expected = Buffer.from(encodedHash, 'hex');
  const actual = await derivePassword(password, salt);
  return timingSafeEqual(actual, expected);
}
