import { UserError } from './errors';

/** Turns 0712 345 678, 712345678 or 254712345678 into +254712345678. */
export function cleanPhone(raw: string): string {
  const d = raw.replace(/[\s()+.-]/g, '');
  const m = /^(?:254|0)?([17]\d{8})$/.exec(d);
  if (!m) throw new UserError('Enter a Kenyan phone number, like 0712 345 678');
  return '+254' + m[1];
}

export const showPhone = (p: string) => `0${p.slice(4, 7)} ${p.slice(7, 10)} ${p.slice(10)}`;
