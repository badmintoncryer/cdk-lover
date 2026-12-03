import { cookies } from 'next/headers';
import { isLang, type Lang } from './i18n';

const LANG = 'cl_lang';
const MAX_AGE = 60 * 60 * 24 * 30;

/** English unless the visitor picked a language with the toggle (the event was at re:Invent). */
export async function getLang(): Promise<Lang> {
  const c = (await cookies()).get(LANG)?.value;
  return isLang(c) ? c : 'en';
}

export async function setLangCookie(lang: Lang) {
  (await cookies()).set(LANG, lang, { secure: true, sameSite: 'lax', path: '/', maxAge: MAX_AGE });
}
